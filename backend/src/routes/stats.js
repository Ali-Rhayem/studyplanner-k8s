import { Router } from 'express';
import { pool } from '../db.js';

const router = Router();

router.get('/', async (req, res) => {
  const uid = req.user.id;

  const [[totals]] = await pool.query(
    `SELECT COUNT(*) AS total,
            COALESCE(SUM(status = 'done'), 0) AS done,
            COALESCE(SUM(status = 'in_progress'), 0) AS in_progress,
            COALESCE(SUM(status <> 'done' AND due_date < CURDATE()), 0) AS overdue
       FROM tasks WHERE user_id = ?`,
    [uid]
  );

  const [[{ courses }]] = await pool.query('SELECT COUNT(*) AS courses FROM courses WHERE user_id = ?', [uid]);

  const [upcoming] = await pool.query(
    `SELECT t.id, t.title, t.due_date, t.priority, c.code AS course_code, c.color AS course_color
       FROM tasks t LEFT JOIN courses c ON c.id = t.course_id
      WHERE t.user_id = ? AND t.status <> 'done' AND t.due_date IS NOT NULL
      ORDER BY t.due_date
      LIMIT 5`,
    [uid]
  );

  const n = (v) => Number(v) || 0;
  res.json({
    courses: n(courses),
    tasks: {
      total: n(totals.total),
      done: n(totals.done),
      in_progress: n(totals.in_progress),
      todo: n(totals.total) - n(totals.done) - n(totals.in_progress),
      overdue: n(totals.overdue),
    },
    completion: totals.total ? Math.round((n(totals.done) / n(totals.total)) * 100) : 0,
    upcoming,
  });
});

export default router;
