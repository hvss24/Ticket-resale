import User from '../models/User.js';
import { apiResponse } from '../utils/apiResponse.js';
import { generateToken } from '../utils/generateToken.js';

const COOKIE_NAME = 'token';
const COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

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
