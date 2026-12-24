import crypto from 'node:crypto';
import User from '../models/User.js';
import { sendPasswordResetEmail } from '../utils/sendEmail.js';
import { apiResponse } from '../utils/apiResponse.js';
import { generateToken } from '../utils/generateToken.js';

const COOKIE_NAME = 'token';
const COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;
const RESET_TOKEN_MAX_AGE = 30 * 60 * 1000;

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  };
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    city: user.city,
    isBanned: user.isBanned,
    createdAt: user.createdAt,
  };
}

function setAuthCookie(res, user) {
  const token = generateToken(user.id);
  res.cookie(COOKIE_NAME, token, {
    ...cookieOptions(),
    maxAge: COOKIE_MAX_AGE,
  });
}

export async function register(req, res, next) {
  try {
    const { name, email, phone, password, city } = req.body;
    const user = await User.create({ name, email, phone, password, city });

    setAuthCookie(res, user);
    return apiResponse(res, {
      statusCode: 201,
      message: 'Account created successfully.',
      data: { user: publicUser(user) },
    });
  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.email) {
      error.statusCode = 409;
      error.message = 'An account with this email already exists.';
    }
    return next(error);
  }
}

export async function login(req, res, next) {
  try {
    const email = req.body.email.toLowerCase();
    const user = await User.findOne({ email }).select('+password');

    if (!user || !(await user.comparePassword(req.body.password))) {
      const error = new Error('Email or password is incorrect.');
      error.statusCode = 401;
      return next(error);
    }

    if (user.isBanned) {
      const error = new Error('This account is banned.');
      error.statusCode = 403;
      return next(error);
    }

    setAuthCookie(res, user);
    return apiResponse(res, {
      message: 'Logged in successfully.',
      data: { user: publicUser(user) },
    });
  } catch (error) {
    return next(error);
  }
}

export function logout(req, res) {
  res.clearCookie(COOKIE_NAME, cookieOptions());
  return apiResponse(res, { message: 'Logged out successfully.' });
}

export function me(req, res) {
  return apiResponse(res, {
    message: 'Current account loaded.',
    data: { user: publicUser(req.user) },
  });
}

export async function forgotPassword(req, res, next) {
  try {
    const user = await User.findOne({ email: req.body.email.toLowerCase() });

    if (user && !user.isBanned) {
      // Only the hash is stored, so a database leak does not expose usable links.
      const token = crypto.randomBytes(32).toString('hex');
      await User.updateOne(
        { _id: user._id },
        {
          resetPasswordTokenHash: hashToken(token),
          resetPasswordExpires: new Date(Date.now() + RESET_TOKEN_MAX_AGE),
        },
      );

      const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, '');
      // Not awaited, so the response time does not reveal whether the account exists.
      sendPasswordResetEmail(user, `${clientUrl}/reset-password?token=${token}`)
        .catch((error) => console.error('Unable to send the password reset email:', error.message));
    }

    return apiResponse(res, {
      message: 'If an account exists for that email, a reset link has been sent.',
    });
  } catch (error) {
    return next(error);
  }
}

export async function resetPassword(req, res, next) {
  try {
    // Clearing the token in the same query that finds it makes each link single-use.
    const user = await User.findOneAndUpdate(
      {
        resetPasswordTokenHash: hashToken(req.body.token),
        resetPasswordExpires: { $gt: new Date() },
        isBanned: false,
      },
      { $unset: { resetPasswordTokenHash: 1, resetPasswordExpires: 1 } },
    );

    if (!user) {
      const error = new Error('This reset link is invalid or has expired. Request a new one.');
      error.statusCode = 400;
      return next(error);
    }

    user.password = req.body.password;
    user.passwordChangedAt = new Date();
    await user.save();

    res.clearCookie(COOKIE_NAME, cookieOptions());
    return apiResponse(res, { message: 'Password updated. Log in with your new password.' });
  } catch (error) {
    return next(error);
  }
}
