import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import authRoutes from './routes/authRoutes.js';
import taskRoutes from './routes/taskRoutes.js';
import userRoutes from './routes/userRoutes.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

const app = express();

// Behind Render/Railway etc. the real client IP is in X-Forwarded-For (needed by the rate limiter).
app.set('trust proxy', 1);

// Security headers
app.use(helmet());

// CORS: only the frontend origin(s) listed in CLIENT_URL may call the API.
// The deployed frontend and local dev are always allowed; CLIENT_URL can add more (comma-separated).
const DEFAULT_ORIGINS = ['https://ssp-frontend-yvdt.onrender.com', 'http://localhost:5173'];
const allowedOrigins = [
  ...DEFAULT_ORIGINS,
  ...(process.env.CLIENT_URL || '').split(','),
]
  .map((o) => o.trim().replace(/\/$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Allow tools like Postman/curl (no Origin header) and listed origins.
      // Other origins get no CORS headers, so the browser blocks the response.
      return callback(null, !origin || allowedOrigins.includes(origin));
    },
  })
);

app.use(express.json({ limit: '10kb' }));
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));

// Friendly response for the bare URL, so visitors do not see a 404.
app.get('/', (_req, res) => {
  res.json({
    success: true,
    name: 'Smart Student Productivity Assistant API',
    health: '/api/health',
    docs: 'https://github.com/MOHAN1821/smart-student-productivity-assistan#api-reference',
  });
});

app.get('/api/health', (_req, res) => {
  res.json({ success: true, status: 'ok', time: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/users', userRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
