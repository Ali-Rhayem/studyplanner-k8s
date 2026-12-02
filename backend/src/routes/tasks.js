import { Router } from 'express';
import { pool } from '../db.js';

const router = Router();

const STATUSES = ['todo', 'in_progress', 'done'];
const PRIORITIES = ['low', 'medium', 'high'];

const SELECT_TASKS = `
  SELECT t.*, c.code AS course_code, c.color AS course_color
    FROM tasks t
    LEFT JOIN courses c ON c.id = t.course_id`;

async function courseBelongsToUser(courseId, userId) {
  if (courseId === null) return true;
  const [rows] = await pool.query('SELECT id FROM courses WHERE id = ? AND user_id = ?', [courseId, userId]);
  return rows.length > 0;
}

// GET /api/tasks?status=todo&course=3&q=report
router.get('/', async (req, res) => {
  const where = ['t.user_id = ?'];
  const params = [req.user.id];

  if (STATUSES.includes(req.query.status)) {
    where.push('t.status = ?');
    params.push(req.query.status);
  }
  if (req.query.course) {
    where.push('t.course_id = ?');
    params.push(Number(req.query.course));
  }
  if (req.query.q) {
    where.push('t.title LIKE ?');
    params.push(`%${req.query.q}%`);
  }

  const [rows] = await pool.query(
    `${SELECT_TASKS} WHERE ${where.join(' AND ')}
     ORDER BY t.status = 'done', t.due_date IS NULL, t.due_date, t.id DESC`,
    params
  );
  res.json(rows);
});

router.get('/:id', async (req, res) => {
  const [rows] = await pool.query(`${SELECT_TASKS} WHERE t.id = ? AND t.user_id = ?`, [
    req.params.id,
    req.user.id,
  ]);
  if (!rows.length) return res.status(404).json({ error: 'Task not found' });
  res.json(rows[0]);
});

router.post('/', async (req, res) => {
  const title = (req.body.title || '').trim();
  const description = (req.body.description || '').trim() || null;
  const courseId = req.body.course_id ? Number(req.body.course_id) : null;
  const dueDate = req.body.due_date || null;
  const priority = PRIORITIES.includes(req.body.priority) ? req.body.priority : 'medium';

  if (!title) return res.status(400).json({ error: 'Task title is required' });
  if (dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
    return res.status(400).json({ error: 'due_date must be YYYY-MM-DD' });
  }
  if (!(await courseBelongsToUser(courseId, req.user.id))) {
    return res.status(400).json({ error: 'Unknown course' });
  }

  const [result] = await pool.query(
    'INSERT INTO tasks (user_id, course_id, title, description, due_date, priority) VALUES (?, ?, ?, ?, ?, ?)',
    [req.user.id, courseId, title, description, dueDate, priority]
  );
  const [rows] = await pool.query(`${SELECT_TASKS} WHERE t.id = ?`, [result.insertId]);
  res.status(201).json(rows[0]);
});

// partial update, e.g. { "status": "done" }
router.patch('/:id', async (req, res) => {
  const fields = [];
  const params = [];
  const b = req.body;

  if (b.title !== undefined) {
    if (!String(b.title).trim()) return res.status(400).json({ error: 'Title cannot be empty' });
    fields.push('title = ?');
    params.push(String(b.title).trim());
  }
  if (b.description !== undefined) {
    fields.push('description = ?');
    params.push(b.description || null);
  }
  if (b.status !== undefined) {
    if (!STATUSES.includes(b.status)) return res.status(400).json({ error: 'Invalid status' });
    fields.push('status = ?');
    params.push(b.status);
  }
  if (b.priority !== undefined) {
    if (!PRIORITIES.includes(b.priority)) return res.status(400).json({ error: 'Invalid priority' });
    fields.push('priority = ?');
    params.push(b.priority);
  }
  if (b.due_date !== undefined) {
    fields.push('due_date = ?');
    params.push(b.due_date || null);
  }
  if (b.course_id !== undefined) {
    const courseId = b.course_id ? Number(b.course_id) : null;
    if (!(await courseBelongsToUser(courseId, req.user.id))) {
      return res.status(400).json({ error: 'Unknown course' });
    }
    fields.push('course_id = ?');
    params.push(courseId);
  }

  if (!fields.length) return res.status(400).json({ error: 'Nothing to update' });

  const [result] = await pool.query(`UPDATE tasks SET ${fields.join(', ')} WHERE id = ? AND user_id = ?`, [
    ...params,
    req.params.id,
    req.user.id,
  ]);
  if (!result.affectedRows) return res.status(404).json({ error: 'Task not found' });

  const [rows] = await pool.query(`${SELECT_TASKS} WHERE t.id = ?`, [req.params.id]);
  res.json(rows[0]);
});

router.delete('/:id', async (req, res) => {
  const [result] = await pool.query('DELETE FROM tasks WHERE id = ? AND user_id = ?', [
    req.params.id,
    req.user.id,
  ]);
  if (!result.affectedRows) return res.status(404).json({ error: 'Task not found' });
  res.status(204).end();
});

export default router;
