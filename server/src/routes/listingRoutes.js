import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import { CITIES, LISTING_CATEGORIES, TICKET_TYPES } from '../config/constants.js';
import {
  createListing,
  deleteListing,
  getListing,
  getListings,
  getMyListings,
  updateListing,
} from '../controllers/listingController.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { uploadTicketImageMiddleware } from '../middleware/uploadMiddleware.js';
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

function listingValidation(partial = false) {
  const requiredFields = partial ? [] : [
    body('title').exists().withMessage('Title is required.'),
    body('category').exists().withMessage('Category is required.'),
    body('city').exists().withMessage('City is required.'),
    body('venue').exists().withMessage('Venue is required.'),
    body('eventDate').exists().withMessage('Event date is required.'),
    body('ticketType').exists().withMessage('Ticket type is required.'),
    body('quantity').exists().withMessage('Quantity is required.'),
    body('originalPrice').exists().withMessage('Original price is required.'),
    body('sellingPrice').exists().withMessage('Selling price is required.'),
  ];

  return [...requiredFields,
    body('title').if((value) => value !== undefined).isString().trim().notEmpty().withMessage('Title is required.'),
    body('category').if((value) => value !== undefined).isIn(LISTING_CATEGORIES).withMessage('Choose a supported category.'),
    body('city').if((value) => value !== undefined).isIn(CITIES).withMessage('Choose a supported city.'),
    body('venue').if((value) => value !== undefined).isString().trim().notEmpty().withMessage('Venue is required.'),
    body('eventDate')
      .if((value) => value !== undefined)
      .isISO8601()
      .withMessage('Enter a valid event date.')
      .bail()
      .custom((value) => new Date(value).getTime() > Date.now())
      .withMessage('Event date must be in the future.'),
    body('ticketType').if((value) => value !== undefined).isIn(TICKET_TYPES).withMessage('Choose a supported ticket type.'),
    body('quantity').if((value) => value !== undefined).isInt({ min: 1 }).withMessage('Quantity must be a positive whole number.').toInt(),
    body('originalPrice').if((value) => value !== undefined).isFloat({ min: 0.01 }).withMessage('Original price must be greater than zero.').toFloat(),
    body('sellingPrice').if((value) => value !== undefined).isFloat({ min: 0.01 }).withMessage('Selling price must be greater than zero.').toFloat(),
    body('description').if((value) => value !== undefined).isString().withMessage('Description must be text.').trim(),
  ];
}

router.get('/my', authMiddleware, getMyListings);
router.get('/', getListings);
router.get('/:id', getListing);
router.post(
  '/',
  authMiddleware,
  uploadTicketImageMiddleware.single('ticketImage'),
  listingValidation(),
  handleValidation,
  createListing,
);
router.put(
  '/:id',
  authMiddleware,
  uploadTicketImageMiddleware.single('ticketImage'),
  listingValidation(true),
  handleValidation,
  updateListing,
);
router.delete('/:id', authMiddleware, deleteListing);

export default router;
