import jwt from 'jsonwebtoken';
import User from '../models/User.js';

function clearSessionCookie(res) {
  res.clearCookie('token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  });
}

function unauthorized(message) {
  const error = new Error(message);
  error.statusCode = 401;
  return error;
}

export async function authMiddleware(req, res, next) {
  const token = req.cookies?.token;
  if (!token) return next(unauthorized('Authentication is required.'));

  if (!process.env.JWT_SECRET) {
    const error = new Error('JWT_SECRET is not configured on the server.');
    error.statusCode = 500;
    return next(error);
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    clearSessionCookie(res);
    return next(unauthorized('Your session has expired. Please log in again.'));
  }

  try {
    const user = await User.findById(payload.id);
    if (!user) {
      clearSessionCookie(res);
      return next(unauthorized('The account for this session no longer exists.'));
    }

    if (user.isBanned) {
      clearSessionCookie(res);
      const error = new Error('This account is banned.');
      error.statusCode = 403;
      return next(error);
    }

    // A password reset signs out every session that was issued before it.
    if (user.passwordChangedAt && payload.iat < Math.floor(user.passwordChangedAt.getTime() / 1000)) {
      clearSessionCookie(res);
      return next(unauthorized('Your password was changed. Please log in again.'));
    }

    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
}
