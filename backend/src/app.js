import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import authRoutes from './routes/authRoutes.js';
import taskRoutes from './routes/taskRoutes.js';
import userRoutes from './routes/userRoutes.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import { dbState, isDbConnected } from './config/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Built React app (created by `npm run build` in /frontend)
const FRONTEND_DIST = path.resolve(__dirname, '../../frontend/dist');

const app = express();

// Behind Render etc. the real client IP is in X-Forwarded-For (needed by the rate limiter).
app.set('trust proxy', 1);

// Security headers. The CSP allows our own files, Google Fonts and inline styles (used by charts/toasts).
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:'],
        connectSrc: ["'self'"],
      },
    },
  })
);

// CORS is only needed when the frontend runs on a different origin (e.g. Vite dev server without proxy).
// In production the React app is served by this same server, so requests are same-origin.
const allowedOrigins = ['http://localhost:5173', ...(process.env.CLIENT_URL || '').split(',')]
  .map((o) => o.trim().replace(/\/$/, ''))
  .filter(Boolean);
app.use(
  cors({
    origin(origin, callback) {
      callback(null, !origin || allowedOrigins.includes(origin));
    },
  })
);

app.use(express.json({ limit: '10kb' }));
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));

// Health check: also reports whether the database is connected.
app.get('/api/health', (_req, res) => {
  const database = isDbConnected() ? 'connected' : 'disconnected';
  res.json({
    success: true,
    status: 'ok',
    database,
    ...(database === 'disconnected' && dbState.lastError ? { databaseError: dbState.lastError } : {}),
    time: new Date().toISOString(),
  });
});

// While MongoDB is not connected, answer API calls with a clear 503 instead of hanging.
app.use('/api', (req, res, next) => {
  if (isDbConnected()) return next();
  return res.status(503).json({ success: false, message: 'Database is not connected yet. Please try again in a moment.' });
});

app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/users', userRoutes);
app.use('/api', notFound); // unknown /api/* routes -> JSON 404

// Serve the React app (single deployment). Any non-API route returns index.html
// so React Router can handle /dashboard, /tasks, etc.
if (fs.existsSync(path.join(FRONTEND_DIST, 'index.html'))) {
  app.use(express.static(FRONTEND_DIST, { index: false, maxAge: '1h' }));
  app.get('*', (_req, res) => res.sendFile(path.join(FRONTEND_DIST, 'index.html')));
} else {
  app.get('/', (_req, res) => {
    res.json({
      success: true,
      name: 'Smart Student Productivity Assistant API',
      health: '/api/health',
      note: 'Frontend build not found. Run "npm run build" from the project root to serve the React app here.',
    });
  });
}

app.use(notFound);
app.use(errorHandler);

export default app;
