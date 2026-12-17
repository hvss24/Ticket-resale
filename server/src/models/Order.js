import mongoose from 'mongoose';
import { ORDER_STATUSES, PAYMENT_STATUSES } from '../config/constants.js';

const orderSchema = new mongoose.Schema({
  buyer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  listing: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Listing',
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
  amount: {
    type: Number,
    required: true,
    min: [0.01, 'Amount must be greater than zero.'],
  },
  paymentStatus: {
    type: String,
    enum: PAYMENT_STATUSES,
    default: 'pending',
    required: true,
  },
  orderStatus: {
    type: String,
    enum: ORDER_STATUSES,
    default: 'placed',
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

orderSchema.index({ buyer: 1, createdAt: -1 });

const Order = mongoose.models.Order || mongoose.model('Order', orderSchema);

export default Order;
