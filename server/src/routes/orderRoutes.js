import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import {
  createOrder,
  getMyOrders,
  getOrder,
  verifyRazorpayPayment,
} from '../controllers/orderController.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { apiResponse } from '../utils/apiResponse.js';

const router = Router();

function handleValidation(req, res, next) {
  const validation = validationResult(req);
  if (validation.isEmpty()) return next();

  return apiResponse(res, {
    statusCode: 400,
    success: false,
    message: 'Please check the submitted fields.',
    data: {
      errors: validation.array().map(({ path, msg }) => ({ field: path, message: msg })),
    },
  });
}

router.post(
  '/',
  authMiddleware,
  [
    body('listing').isMongoId().withMessage('Choose a valid listing.'),
    body('quantity').isInt({ min: 1 }).withMessage('Quantity must be a positive whole number.').toInt(),
  ],
  handleValidation,
  createOrder,
);
router.post(
  '/verify',
  authMiddleware,
  [
    body('orderId').isMongoId().withMessage('Choose a valid order.'),
    body('razorpay_order_id').isString().notEmpty().withMessage('Razorpay order id is required.'),
    body('razorpay_payment_id').isString().notEmpty().withMessage('Razorpay payment id is required.'),
    body('razorpay_signature').isString().notEmpty().withMessage('Payment signature is required.'),
  ],
  handleValidation,
  verifyRazorpayPayment,
);
router.get('/my', authMiddleware, getMyOrders);
router.get('/:id', authMiddleware, getOrder);

export default router;
