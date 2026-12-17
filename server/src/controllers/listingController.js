import mongoose from 'mongoose';
import { CITIES, LISTING_CATEGORIES, TICKET_TYPES } from '../config/constants.js';
import {
  deleteTicketImage,
  ticketImagePreview,
  uploadTicketImage,
} from '../config/cloudinary.js';
import Listing from '../models/Listing.js';
import { apiResponse } from '../utils/apiResponse.js';

const editableFields = [
  'title',
  'category',
  'city',
  'venue',
  'eventDate',
  'ticketType',
  'quantity',
  'originalPrice',
  'sellingPrice',
  'description',
];

function previewListing(listing) {
  const data = typeof listing.toObject === 'function' ? listing.toObject() : listing;
  const { ticketImagePublicId, ...publicData } = data;
  return {
    ...publicData,
    ticketImage: ticketImagePreview(ticketImagePublicId),
  };
}

function parsePositiveInteger(value, fallback, maximum = Number.MAX_SAFE_INTEGER) {
  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed > 0 ? Math.min(parsed, maximum) : fallback;
}

function parseDateFilter(value, field, endOfDay = false) {
  if (!value) return null;
  // Listing cards show event dates in India time. Interpret a date-only filter
  // as the full calendar day in that same timezone, even if the browser uses UTC.
  const indiaDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const date = new Date(indiaDateOnly
    ? `${value}T${endOfDay ? '23:59:59.999' : '00:00:00'}+05:30`
    : value);
  if (Number.isNaN(date.getTime())) {
    const error = new Error(`${field} must be a valid date.`);
    error.statusCode = 400;
    throw error;
  }
  return date;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function validateListFilters(query) {
  if (query.city && !CITIES.includes(query.city)) {
    const error = new Error('Choose a supported city.');
    error.statusCode = 400;
    throw error;
  }
  if (query.category && !LISTING_CATEGORIES.includes(query.category)) {
    const error = new Error('Choose a supported category.');
    error.statusCode = 400;
    throw error;
  }
}

function listingSort(sort) {
  const sorts = {
    price_asc: { sellingPrice: 1 },
    price_desc: { sellingPrice: -1 },
    date_asc: { eventDate: 1 },
    date_desc: { eventDate: -1 },
    newest: { createdAt: -1 },
  };
  return sorts[sort] || sorts.date_asc;
}

export async function getListings(req, res, next) {
  try {
    const {
      city,
      category,
      minPrice,
      maxPrice,
      dateFrom,
      dateTo,
      search,
      sort,
    } = req.query;
    validateListFilters(req.query);

    const page = parsePositiveInteger(req.query.page, 1);
    const limit = parsePositiveInteger(req.query.limit, 12, 50);
    const filter = {
      status: 'active',
      eventDate: { $gt: new Date() },
    };

    if (city) filter.city = city;
    if (category) filter.category = category;

    const priceFilter = {};
    if (minPrice !== undefined) {
      const value = Number(minPrice);
      if (!Number.isFinite(value) || value < 0) {
        const error = new Error('minPrice must be a non-negative number.');
        error.statusCode = 400;
        throw error;
      }
      priceFilter.$gte = value;
    }
    if (maxPrice !== undefined) {
      const value = Number(maxPrice);
      if (!Number.isFinite(value) || value < 0) {
        const error = new Error('maxPrice must be a non-negative number.');
        error.statusCode = 400;
        throw error;
      }
      priceFilter.$lte = value;
    }
    if (priceFilter.$gte !== undefined && priceFilter.$lte !== undefined && priceFilter.$gte > priceFilter.$lte) {
      const error = new Error('minPrice cannot exceed maxPrice.');
      error.statusCode = 400;
      throw error;
    }
    if (Object.keys(priceFilter).length) filter.sellingPrice = priceFilter;

    const from = parseDateFilter(dateFrom, 'dateFrom');
    const to = parseDateFilter(dateTo, 'dateTo', true);
    if (from && to && from > to) {
      const error = new Error('dateFrom cannot be later than dateTo.');
      error.statusCode = 400;
      throw error;
    }
    if (from) filter.eventDate.$gte = from;
    if (to) filter.eventDate.$lte = to;

    if (typeof search === 'string' && search.trim()) {
      const expression = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [
        { title: expression },
        { venue: expression },
        { description: expression },
      ];
    }

    const [listings, total] = await Promise.all([
      Listing.find(filter)
        .sort(listingSort(sort))
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('seller', 'name city')
        .lean(),
      Listing.countDocuments(filter),
    ]);

    return apiResponse(res, {
      message: 'Listings loaded.',
      data: {
        listings: listings.map(previewListing),
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function getListing(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      const error = new Error('Listing not found.');
      error.statusCode = 404;
      return next(error);
    }

    const listing = await Listing.findOne({
      _id: req.params.id,
      status: 'active',
      eventDate: { $gt: new Date() },
    }).populate('seller', 'name city');

    if (!listing) {
      const error = new Error('Listing not found.');
      error.statusCode = 404;
      return next(error);
    }

    return apiResponse(res, {
      message: 'Listing loaded.',
      data: { listing: previewListing(listing) },
    });
  } catch (error) {
    return next(error);
  }
}

export async function createListing(req, res, next) {
  let uploadedImage;
  try {
    if (!req.file) {
      const error = new Error('A ticket image is required.');
      error.statusCode = 400;
      return next(error);
    }

    if (Number(req.body.sellingPrice) > Number(req.body.originalPrice) * 1.1) {
      const error = new Error('Selling price cannot exceed 10% above the original price.');
      error.statusCode = 400;
      return next(error);
    }

    uploadedImage = await uploadTicketImage(req.file.buffer);
    const listing = await Listing.create({
      seller: req.user.id,
      title: req.body.title,
      category: req.body.category,
      city: req.body.city,
      venue: req.body.venue,
      eventDate: req.body.eventDate,
      ticketType: req.body.ticketType,
      quantity: req.body.quantity,
      originalPrice: req.body.originalPrice,
      sellingPrice: req.body.sellingPrice,
      ticketImage: uploadedImage.secure_url,
      ticketImagePublicId: uploadedImage.public_id,
      description: req.body.description,
      status: 'active',
    });

    return apiResponse(res, {
      statusCode: 201,
      message: 'Listing published and available to buyers.',
      data: { listing: previewListing(listing) },
    });
  } catch (error) {
    if (uploadedImage?.public_id) {
      await deleteTicketImage(uploadedImage.public_id).catch((cleanupError) => {
        console.error('Unable to remove an unused Cloudinary image:', cleanupError.message);
      });
    }
    return next(error);
  }
}

export async function updateListing(req, res, next) {
  let uploadedImage;
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      const error = new Error('Listing not found.');
      error.statusCode = 404;
      return next(error);
    }

    const listing = await Listing.findById(req.params.id);
    if (!listing) {
      const error = new Error('Listing not found.');
      error.statusCode = 404;
      return next(error);
    }
    if (listing.seller.toString() !== req.user.id) {
      const error = new Error('You can only edit your own listings.');
      error.statusCode = 403;
      return next(error);
    }

    const hasEditableField = editableFields.some((field) => req.body[field] !== undefined);
    if (!hasEditableField && !req.file) {
      const error = new Error('Provide at least one listing field or a replacement image.');
      error.statusCode = 400;
      return next(error);
    }

    for (const field of editableFields) {
      if (req.body[field] !== undefined) listing[field] = req.body[field];
    }
    if (Number(listing.sellingPrice) > Number(listing.originalPrice) * 1.1) {
      const error = new Error('Selling price cannot exceed 10% above the original price.');
      error.statusCode = 400;
      return next(error);
    }

    const oldPublicId = listing.ticketImagePublicId;
    if (req.file) {
      uploadedImage = await uploadTicketImage(req.file.buffer);
      listing.ticketImage = uploadedImage.secure_url;
      listing.ticketImagePublicId = uploadedImage.public_id;
    }
    // Keep an already published listing public after edits. Rejected or pending
    // listings still return to the review queue when the seller changes them.
    if (listing.status === 'rejected' || listing.status === 'pending') {
      listing.status = 'pending';
    } else {
      listing.status = 'active';
    }
    await listing.save();

    if (uploadedImage && oldPublicId) {
      await deleteTicketImage(oldPublicId).catch((cleanupError) => {
        console.error('Unable to remove the replaced Cloudinary image:', cleanupError.message);
      });
    }

    return apiResponse(res, {
      message: listing.status === 'active'
        ? 'Listing updated and remains available to buyers.'
        : 'Listing updated and submitted for admin approval.',
      data: { listing: previewListing(listing) },
    });
  } catch (error) {
    if (uploadedImage?.public_id) {
      await deleteTicketImage(uploadedImage.public_id).catch((cleanupError) => {
        console.error('Unable to remove an unused Cloudinary image:', cleanupError.message);
      });
    }
    return next(error);
  }
}

export async function deleteListing(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      const error = new Error('Listing not found.');
      error.statusCode = 404;
      return next(error);
    }

    const listing = await Listing.findById(req.params.id);
    if (!listing) {
      const error = new Error('Listing not found.');
      error.statusCode = 404;
      return next(error);
    }
    if (listing.seller.toString() !== req.user.id) {
      const error = new Error('You can only delete your own listings.');
      error.statusCode = 403;
      return next(error);
    }

    await listing.deleteOne();
    await deleteTicketImage(listing.ticketImagePublicId).catch((cleanupError) => {
      console.error('Unable to remove the deleted listing image:', cleanupError.message);
    });

    return apiResponse(res, { message: 'Listing deleted.' });
  } catch (error) {
    return next(error);
  }
}

export async function getMyListings(req, res, next) {
  try {
    const page = parsePositiveInteger(req.query.page, 1);
    const limit = parsePositiveInteger(req.query.limit, 12, 50);
    const filter = { seller: req.user.id };
    const [listings, total] = await Promise.all([
      Listing.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Listing.countDocuments(filter),
    ]);

    return apiResponse(res, {
      message: 'Your listings loaded.',
      data: {
        listings: listings.map(previewListing),
        pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      },
    });
  } catch (error) {
    return next(error);
  }
}
