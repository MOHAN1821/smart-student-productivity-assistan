import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

/**
 * Protects a route. Expects the header:  Authorization: Bearer <token>
 * On success it attaches the logged-in user to req.user; otherwise responds 401.
 */
const protect = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.trim().split(/\s+/);

  // The auth scheme is case-insensitive (RFC 7235), so accept "Bearer" and "bearer".
  if (!scheme || scheme.toLowerCase() !== 'bearer' || !token) {
    throw new ApiError(401, 'Not authorized, no token provided');
  }

  let decoded;
  try {
    // Only accept the algorithm we sign with (prevents algorithm-switching tokens).
    decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch (err) {
    const message = err.name === 'TokenExpiredError' ? 'Session expired, please log in again' : 'Not authorized, invalid token';
    throw new ApiError(401, message);
  }

  // Make sure the user still exists (e.g. account was not deleted after the token was issued).
  const user = await User.findById(decoded.id);
  if (!user) throw new ApiError(401, 'Not authorized, user no longer exists');

  req.user = user;
  next();
});

export default protect;
