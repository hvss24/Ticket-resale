import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import { rateLimit } from 'express-rate-limit';
import { CITIES } from '../config/constants.js';
import {
  forgotPassword,
  login,
  logout,
  me,
  register,
  resetPassword,
} from '../controllers/authController.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { apiResponse } from '../utils/apiResponse.js';

const router = Router();

const loginRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many login attempts. Try again later.',
  },
});

const passwordResetRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many password reset requests. Try again later.',
  },
});

function handleValidation(req, res, next) {
  const validation = validationResult(req);
  if (validation.isEmpty()) {
    return next();
  }

  return apiResponse(res, {
    statusCode: 400,
    success: false,
    message: 'Please check the submitted fields.',
    data: {
      errors: validation.array().map(({ path, msg }) => ({ field: path, message: msg })),
    },
  });
}

const registerValidation = [
  body('name').isString().trim().notEmpty().withMessage('Name is required.'),
  body('email').isEmail().normalizeEmail().withMessage('Enter a valid email address.'),
  body('phone').isString().trim().notEmpty().withMessage('Phone is required.'),
  body('password')
    .isString()
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long.'),
  body('city').isIn(CITIES).withMessage('Choose a supported city.'),
];

const loginValidation = [
  body('email').isEmail().normalizeEmail().withMessage('Enter a valid email address.'),
  body('password').isString().notEmpty().withMessage('Password is required.'),
];

const forgotPasswordValidation = [
  body('email').isEmail().normalizeEmail().withMessage('Enter a valid email address.'),
];

const resetPasswordValidation = [
  body('token').isString().notEmpty().withMessage('Reset token is required.'),
  body('password')
    .isString()
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long.'),
];

router.post('/register', registerValidation, handleValidation, register);
router.post('/login', loginRateLimit, loginValidation, handleValidation, login);
router.post('/logout', logout);
router.post('/forgot-password', passwordResetRateLimit, forgotPasswordValidation, handleValidation, forgotPassword);
router.post('/reset-password', passwordResetRateLimit, resetPasswordValidation, handleValidation, resetPassword);
router.get('/me', authMiddleware, me);

export default router;
