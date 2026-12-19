import 'dotenv/config';
import app from './app.js';
import connectDB from './config/db.js';

const PORT = process.env.PORT || 5000;

if (!process.env.JWT_SECRET) {
  console.error('WARNING: JWT_SECRET is not set. Login and registration will fail until it is configured.');
}

// Start listening first so the platform health check passes, then connect to MongoDB
// (connectDB retries on failure instead of crashing the process).
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

connectDB();

// Log unexpected errors instead of silently dying.
process.on('unhandledRejection', (err) => console.error('Unhandled rejection:', err));
