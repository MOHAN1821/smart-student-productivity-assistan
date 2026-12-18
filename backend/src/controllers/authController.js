import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import generateToken from '../utils/generateToken.js';

/**
 * POST /api/auth/register
 * Creates a user (password is hashed by the model's pre-save hook) and returns a token.
 */
export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const exists = await User.findOne({ email });
  if (exists) throw new ApiError(409, 'An account with this email already exists');

  const user = await User.create({ name, email, password });

  res.status(201).json({
    success: true,
    token: generateToken(user._id),
    user,
  });
});

/**
 * POST /api/auth/login
 * Checks email + password. Uses one generic message so attackers can't tell
 * whether an email is registered.
 */
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.matchPassword(password))) {
    throw new ApiError(401, 'Invalid email or password');
  }

  res.json({
    success: true,
    token: generateToken(user._id),
    user,
  });
});

/**
 * GET /api/auth/me  (protected)
 * Returns the user that owns the token. Used by the frontend on page load.
 */
export const getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user });
});
