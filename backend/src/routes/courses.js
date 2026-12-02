import { Router } from 'express';
import { pool } from '../db.js';

const router = Router();
const colorRegex = /^#[0-9a-fA-F]{6}$/;

function validate(body) {
  const code = (body.code || '').trim();
  const title = (body.title || '').trim();
  const instructor = (body.instructor || '').trim() || null;
  const color = colorRegex.test(body.color || '') ? body.color : '#4f46e5';

  if (!code || !title) return { error: 'Course code and title are required' };
  if (code.length > 20 || title.length > 150) return { error: 'Code or title is too long' };
  return { code, title, instructor, color };
}

router.get('/', async (req, res) => {
  const [rows] = await pool.query(
    `SELECT c.*,
            COUNT(t.id) AS task_count,
            COALESCE(SUM(t.status = 'done'), 0) AS done_count
       FROM courses c
       LEFT JOIN tasks t ON t.course_id = c.id
      WHERE c.user_id = ?
      GROUP BY c.id
      ORDER BY c.code`,
    [req.user.id]
  );
  res.json(rows.map((r) => ({ ...r, task_count: Number(r.task_count), done_count: Number(r.done_count) })));
});

router.post('/', async (req, res) => {
  const data = validate(req.body);
  if (data.error) return res.status(400).json(data);

  const [result] = await pool.query(
    'INSERT INTO courses (user_id, code, title, instructor, color) VALUES (?, ?, ?, ?, ?)',
    [req.user.id, data.code, data.title, data.instructor, data.color]
  );
  const [rows] = await pool.query('SELECT * FROM courses WHERE id = ?', [result.insertId]);
  res.status(201).json(rows[0]);
});

router.put('/:id', async (req, res) => {
  const data = validate(req.body);
  if (data.error) return res.status(400).json(data);

  const [result] = await pool.query(
    'UPDATE courses SET code = ?, title = ?, instructor = ?, color = ? WHERE id = ? AND user_id = ?',
    [data.code, data.title, data.instructor, data.color, req.params.id, req.user.id]
  );
  if (!result.affectedRows) return res.status(404).json({ error: 'Course not found' });

  const [rows] = await pool.query('SELECT * FROM courses WHERE id = ?', [req.params.id]);
  res.json(rows[0]);
});

router.delete('/:id', async (req, res) => {
  const [result] = await pool.query('DELETE FROM courses WHERE id = ? AND user_id = ?', [
    req.params.id,
    req.user.id,
  ]);
  if (!result.affectedRows) return res.status(404).json({ error: 'Course not found' });
  res.status(204).end();
});

export default router;
