import jwt from 'jsonwebtoken';

/**
 * Creates a signed JWT that contains only the user's id.
 * The secret never leaves the server; the client just stores and sends the token.
 */
const generateToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

export default generateToken;
