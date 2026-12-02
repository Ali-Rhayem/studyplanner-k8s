import os from 'node:os';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

import { pool, initDb } from './src/db.js';
import { requireAuth } from './src/middleware/auth.js';
import authRoutes from './src/routes/auth.js';
import courseRoutes from './src/routes/courses.js';
import taskRoutes from './src/routes/tasks.js';
import statsRoutes from './src/routes/stats.js';

const app = express();
const PORT = process.env.PORT || 5000;
const VERSION = process.env.APP_VERSION || '1.0.0';

// the backend sits behind nginx (frontend container), so trust one proxy hop
app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(helmet());
app.use(express.json({ limit: '20kb' }));
app.use(
  cors({
    origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : true,
  })
);

// simple request logger -> shows up in `docker logs`
app.use((req, res, next) => {
  // skip Kubernetes liveness/readiness probes, they would flood `kubectl logs`
  if ((req.headers['user-agent'] || '').startsWith('kube-probe')) return next();
  const start = Date.now();
  res.on('finish', () => {
    console.log(`${new Date().toISOString()} ${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - start}ms`);
  });
  next();
});

// brute-force protection on login/register
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many attempts, try again in 15 minutes' },
});

app.get('/api', (req, res) => {
  res.json({
    name: 'StudyPlanner API',
    version: VERSION,
    endpoints: {
      'GET /api/health': 'service and database status (public)',
      'POST /api/auth/register': 'create an account, returns a JWT',
      'POST /api/auth/login': 'log in, returns a JWT',
      'GET /api/auth/me': 'current user (Bearer token)',
      'GET /api/stats': 'dashboard numbers (Bearer token)',
      'GET|POST /api/courses': 'list / create courses (Bearer token)',
      'PUT|DELETE /api/courses/:id': 'update / delete a course (Bearer token)',
      'GET|POST /api/tasks': 'list (filters: status, course, q) / create tasks (Bearer token)',
      'GET|PATCH|DELETE /api/tasks/:id': 'read / update / delete a task (Bearer token)',
    },
  });
});

app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    // pod = container hostname -> in Kubernetes this is the pod name, handy to see load balancing
    res.json({ status: 'ok', database: 'up', version: VERSION, pod: os.hostname(), uptime: Math.round(process.uptime()) });
  } catch {
    res.status(503).json({ status: 'error', database: 'down', version: VERSION, pod: os.hostname() });
  }
});

app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/courses', requireAuth, courseRoutes);
app.use('/api/tasks', requireAuth, taskRoutes);
app.use('/api/stats', requireAuth, statsRoutes);

app.use('/api', (req, res) => {
  res.status(404).json({ error: `No route for ${req.method} ${req.originalUrl}` });
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON body' });
  }
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

let server;

initDb()
  .then(() => {
    server = app.listen(PORT, () => console.log(`StudyPlanner API ${VERSION} listening on port ${PORT}`));
  })
  .catch((err) => {
    console.error('Could not initialise the database:', err.message);
    process.exit(1);
  });

// `docker stop` sends SIGTERM - close connections cleanly
function shutdown(signal) {
  console.log(`${signal} received, shutting down`);
  if (server) server.close();
  pool.end().finally(() => process.exit(0));
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
