import mongoose from 'mongoose';
import {
  CITIES,
  LISTING_CATEGORIES,
  LISTING_STATUSES,
  TICKET_TYPES,
} from '../config/constants.js';

const listingSchema = new mongoose.Schema({
  seller: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  title: {
    type: String,
    required: true,
    trim: true,
  },
  category: {
    type: String,
    enum: LISTING_CATEGORIES,
    required: true,
  },
  city: {
    type: String,
    enum: CITIES,
    required: true,
  },
  venue: {
    type: String,
    required: true,
    trim: true,
  },
  eventDate: {
    type: Date,
    required: true,
    validate: {
      validator: (value) => value.getTime() > Date.now(),
      message: 'Event date must be in the future.',
    },
  },
  ticketType: {
    type: String,
    enum: TICKET_TYPES,
    required: true,
  },
  quantity: {
    type: Number,
    required: true,
    min: 1,
    validate: {
      validator: Number.isInteger,
      message: 'Quantity must be a whole number.',
    },
  },
  originalPrice: {
    type: Number,
    required: true,
    min: [0.01, 'Original price must be greater than zero.'],
  },
  sellingPrice: {
    type: Number,
    required: true,
    min: [0.01, 'Selling price must be greater than zero.'],
    validate: {
      validator: function withinOriginalPrice(value) {
        return value <= this.originalPrice * 1.1;
      },
      message: 'Selling price cannot exceed 10% above the original price.',
    },
  },
  ticketImage: {
    type: String,
    required: true,
    trim: true,
  },
  ticketImagePublicId: {
    type: String,
    required: true,
    trim: true,
  },
  description: {
    type: String,
    trim: true,
  },
  status: {
    type: String,
    enum: LISTING_STATUSES,
    default: 'pending',
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

listingSchema.index({ status: 1, city: 1, category: 1, eventDate: 1 });

const Listing = mongoose.models.Listing || mongoose.model('Listing', listingSchema);

export default Listing;
