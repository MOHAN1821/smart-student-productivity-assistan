import User from '../models/User.js';
import asyncHandler from '../utils/asyncHandler.js';

/**
 * GET /api/users/profile  (protected)
 */
export const getProfile = asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user });
});

/**
 * PUT /api/users/profile  (protected)
 * Only the name can be changed. Email is shown but kept fixed.
 */
export const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { name: req.body.name },
    { returnDocument: 'after', runValidators: true }
  );
  res.json({ success: true, message: 'Profile updated', user });
});
