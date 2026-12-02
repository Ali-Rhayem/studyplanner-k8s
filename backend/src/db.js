import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';

export const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'studyplanner',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'studyplanner',
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true,
});

const schema = [
  `CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS courses (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    code VARCHAR(20) NOT NULL,
    title VARCHAR(150) NOT NULL,
    instructor VARCHAR(100),
    color VARCHAR(7) NOT NULL DEFAULT '#4f46e5',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS tasks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    course_id INT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    due_date DATE NULL,
    priority ENUM('low','medium','high') NOT NULL DEFAULT 'medium',
    status ENUM('todo','in_progress','done') NOT NULL DEFAULT 'todo',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE SET NULL
  )`,
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// MySQL takes a few seconds to accept connections the first time the
// container starts, so keep retrying instead of crashing.
async function waitForDb(retries = 20) {
  for (let i = 1; i <= retries; i++) {
    try {
      await pool.query('SELECT 1');
      return;
    } catch (err) {
      if (i === retries) throw err;
      console.log(`Database not ready (${err.code}), retry ${i}/${retries}...`);
      await sleep(3000);
    }
  }
}

function inDays(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

async function seedDemoUser() {
  const [rows] = await pool.query('SELECT id FROM users WHERE email = ?', ['demo@studyplanner.com']);
  if (rows.length) return;

  const hash = await bcrypt.hash('demo1234', 10);
  const [user] = await pool.query(
    'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
    ['Demo Student', 'demo@studyplanner.com', hash]
  );
  const uid = user.insertId;

  const courses = [
    ['AIDE 501', 'DevOps', '#0ea5e9'],
    ['AIDE 502', 'Data Engineering & Analytics', '#f97316'],
    ['AIDE 507', 'Natural Language Processing', '#22c55e'],
  ];
  const ids = [];
  for (const [code, title, color] of courses) {
    const [c] = await pool.query(
      'INSERT INTO courses (user_id, code, title, color) VALUES (?, ?, ?, ?)',
      [uid, code, title, color]
    );
    ids.push(c.insertId);
  }

  const tasks = [
    [ids[0], 'Assignment 1 - containerize and deploy web app', inDays(1), 'high', 'in_progress'],
    [ids[0], 'Read chapter 3 - shell scripting', inDays(5), 'medium', 'todo'],
    [ids[1], 'CI/CD pipeline lab', inDays(7), 'medium', 'todo'],
    [ids[2], 'Sentiment analysis report', inDays(-2), 'high', 'done'],
    [null, 'Renew library card', inDays(10), 'low', 'todo'],
  ];
  for (const [courseId, title, due, priority, status] of tasks) {
    await pool.query(
      'INSERT INTO tasks (user_id, course_id, title, due_date, priority, status) VALUES (?, ?, ?, ?, ?, ?)',
      [uid, courseId, title, due, priority, status]
    );
  }
  console.log('Demo user created: demo@studyplanner.com / demo1234');
}

export async function initDb() {
  await waitForDb();

  // In Kubernetes several backend replicas start at the same time. A MySQL named lock
  // makes sure only one of them creates the tables / demo user, the others wait.
  const conn = await pool.getConnection();
  try {
    const [[{ locked }]] = await conn.query("SELECT GET_LOCK('studyplanner_init', 60) AS locked");
    if (locked !== 1) throw new Error('could not get the init lock');
    for (const sql of schema) {
      await conn.query(sql);
    }
    if (process.env.SEED_DEMO !== 'false') {
      await seedDemoUser();
    }
  } finally {
    await conn.query("SELECT RELEASE_LOCK('studyplanner_init')").catch(() => {});
    conn.release();
  }
  console.log('Database ready');
}
