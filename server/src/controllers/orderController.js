import mongoose from 'mongoose';
import crypto from 'node:crypto';
import { getRazorpayClient, getRazorpayKeyId } from '../config/razorpay.js';
import Listing from '../models/Listing.js';
import Order from '../models/Order.js';
import { ticketImagePreview } from '../config/cloudinary.js';
import { apiResponse } from '../utils/apiResponse.js';

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function presentOrder(order) {
  const data = typeof order.toObject === 'function' ? order.toObject() : order;
  if (!data.listing) return data;

  const { ticketImagePublicId, ...listing } = data.listing;
  const ticketImage = data.paymentStatus === 'paid'
    ? listing.ticketImage
    : ticketImagePreview(ticketImagePublicId);

  return {
    ...data,
    listing: { ...listing, ticketImage },
  };
}

export async function createOrder(req, res, next) {
  try {
    const { listing: listingId, quantity } = req.body;
    const listing = await Listing.findOne({
      _id: listingId,
      status: 'active',
      eventDate: { $gt: new Date() },
    });

    if (!listing) {
      return next(httpError(404, 'This listing is no longer available.'));
    }
    if (listing.seller.toString() === req.user.id) {
      return next(httpError(400, 'You cannot buy your own listing.'));
    }
    if (quantity > listing.quantity) {
      return next(httpError(400, 'Requested quantity exceeds the available tickets.'));
    }

    const order = await Order.create({
      buyer: req.user.id,
      listing: listing.id,
      quantity,
      amount: listing.sellingPrice * quantity,
    });

    let gatewayOrder;
    try {
      gatewayOrder = await getRazorpayClient().orders.create({
        amount: Math.round(order.amount * 100),
        currency: 'INR',
        receipt: order.id,
        notes: { internalOrderId: order.id },
      });
    } catch (error) {
      await order.deleteOne();
      throw error;
    }

    return apiResponse(res, {
      statusCode: 201,
      message: 'Order created. Complete payment to receive the full ticket image.',
      data: {
        order: presentOrder({
          ...order.toObject(),
          listing: listing.toObject(),
        }),
        razorpay: {
          keyId: getRazorpayKeyId(),
          orderId: gatewayOrder.id,
          amount: gatewayOrder.amount,
          currency: gatewayOrder.currency,
        },
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function verifyRazorpayPayment(req, res, next) {
  try {
    const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    if (!mongoose.isValidObjectId(orderId)) {
      return next(httpError(404, 'Order not found.'));
    }

    const order = await Order.findOne({ _id: orderId, buyer: req.user.id });
    if (!order) return next(httpError(404, 'Order not found.'));
    if (order.paymentStatus === 'paid') {
      return apiResponse(res, { message: 'Payment was already confirmed.', data: { order } });
    }

    const razorpay = getRazorpayClient();
    const gatewayOrder = await razorpay.orders.fetch(razorpay_order_id);
    const expectedAmount = Math.round(order.amount * 100);
    if (
      gatewayOrder.notes?.internalOrderId !== order.id ||
      gatewayOrder.amount !== expectedAmount ||
      gatewayOrder.currency !== 'INR'
    ) {
      return next(httpError(400, 'Payment does not match this ticket order.'));
    }

    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${gatewayOrder.id}|${razorpay_payment_id}`)
      .digest('hex');
    const actualSignature = Buffer.from(razorpay_signature || '', 'utf8');
    const expectedSignatureBuffer = Buffer.from(expectedSignature, 'utf8');
    if (
      actualSignature.length !== expectedSignatureBuffer.length ||
      !crypto.timingSafeEqual(actualSignature, expectedSignatureBuffer)
    ) {
      return next(httpError(400, 'Payment signature could not be verified.'));
    }

    let payment = await razorpay.payments.fetch(razorpay_payment_id);
    if (
      payment.order_id !== gatewayOrder.id ||
      payment.amount !== expectedAmount ||
      payment.currency !== 'INR'
    ) {
      return next(httpError(400, 'Payment details do not match this ticket order.'));
    }
    if (payment.status === 'authorized') {
      payment = await razorpay.payments.capture(payment.id, payment.amount, payment.currency);
    }
    if (payment.status !== 'captured') {
      return next(httpError(409, 'Payment has not been captured yet.'));
    }

    const paidOrder = await markOrderPaid(order.id);
    return apiResponse(res, {
      message: 'Payment confirmed. Your ticket image is now available.',
      data: { order: paidOrder },
    });
  } catch (error) {
    return next(error);
  }
}

export async function getMyOrders(req, res, next) {
  try {
    const orders = await Order.find({ buyer: req.user.id })
      .sort({ createdAt: -1 })
      .populate('listing')
      .lean();

    return apiResponse(res, {
      message: 'Your orders loaded.',
      data: { orders: orders.map(presentOrder) },
    });
  } catch (error) {
    return next(error);
  }
}

export async function getOrder(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return next(httpError(404, 'Order not found.'));
    }

    const order = await Order.findOne({
      _id: req.params.id,
      buyer: req.user.id,
    }).populate('listing');

    if (!order) {
      return next(httpError(404, 'Order not found.'));
    }

    return apiResponse(res, {
      message: 'Order loaded.',
      data: { order: presentOrder(order) },
    });
  } catch (error) {
    return next(error);
  }
}

// Called only after a trusted payment confirmation is verified in Step 12.
export async function markOrderPaid(orderId) {
  const session = await mongoose.startSession();
  let paidOrder;

  try {
    await session.withTransaction(async () => {
      const order = await Order.findById(orderId).session(session);
      if (!order) throw httpError(404, 'Order not found.');
      if (order.paymentStatus === 'paid') {
        paidOrder = order;
        return;
      }
      if (order.orderStatus === 'cancelled') {
        throw httpError(409, 'Cancelled orders cannot be paid.');
      }

      const listing = await Listing.findOneAndUpdate(
        {
          _id: order.listing,
          status: 'active',
          eventDate: { $gt: new Date() },
        },
        { $set: { status: 'sold' } },
        { new: true, runValidators: true, session },
      );
      if (!listing) {
        throw httpError(409, 'The listing is no longer available for purchase.');
      }

      order.paymentStatus = 'paid';
      order.orderStatus = 'completed';
      await order.save({ session });
      paidOrder = order;
    });

    return paidOrder;
  } finally {
    await session.endSession();
  }
}
