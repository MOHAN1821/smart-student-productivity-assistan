import mongoose from 'mongoose';

const RETRY_MS = 10000;

/**
 * Connects to MongoDB using MONGO_URI from the environment.
 *
 * The server keeps running even if the database is unreachable: it logs the reason
 * and retries every 10 seconds. This avoids a crash/restart loop on hosting platforms
 * and makes the real problem visible in the logs and at GET /api/health.
 */
export const dbState = { lastError: null };

const connectDB = async () => {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    dbState.lastError = 'MONGO_URI is not set';
    console.error('MONGO_URI is not set. Add it to backend/.env (local) or the host\'s environment variables.');
    return;
  }

  try {
    const conn = await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    dbState.lastError = null;
    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (err) {
    dbState.lastError = err.message;
    console.error(`MongoDB connection error: ${err.message}`);
    console.error(`Retrying in ${RETRY_MS / 1000}s... (check MONGO_URI password and Atlas Network Access)`);
    setTimeout(connectDB, RETRY_MS);
  }
};

mongoose.connection.on('disconnected', () => console.warn('MongoDB disconnected'));
mongoose.connection.on('reconnected', () => console.log('MongoDB reconnected'));

export const isDbConnected = () => mongoose.connection.readyState === 1;

export default connectDB;
