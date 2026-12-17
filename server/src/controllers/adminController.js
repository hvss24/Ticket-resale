import mongoose from 'mongoose';
import { LISTING_STATUSES } from '../config/constants.js';
import Listing from '../models/Listing.js';
import Order from '../models/Order.js';
import User from '../models/User.js';
import { apiResponse } from '../utils/apiResponse.js';

function httpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

export async function getAdminListings(req, res, next) {
  try {
    const status = req.query.status || 'pending';
    if (!LISTING_STATUSES.includes(status)) {
      return next(httpError(400, 'Choose a valid listing status.'));
    }

    const listings = await Listing.find({ status })
      .sort({ createdAt: 1 })
      .populate('seller', 'name email city')
      .lean();

    return apiResponse(res, {
      message: 'Admin listings loaded.',
      data: { listings },
    });
  } catch (error) {
    return next(error);
  }
}

async function updatePendingListing(req, res, next, status, message) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return next(httpError(404, 'Listing not found.'));
    }

    const listing = await Listing.findById(req.params.id);
    if (!listing) return next(httpError(404, 'Listing not found.'));
    if (listing.status !== 'pending') {
      return next(httpError(409, 'Only pending listings can be reviewed.'));
    }

    if (status === 'active' && listing.eventDate <= new Date()) {
      listing.status = 'expired';
      await listing.save();
      return next(httpError(409, 'This event has passed; the listing was marked expired.'));
    }

    listing.status = status;
    await listing.save();
    return apiResponse(res, {
      message,
      data: { listing },
    });
  } catch (error) {
    return next(error);
  }
}

export function approveListing(req, res, next) {
  return updatePendingListing(req, res, next, 'active', 'Listing approved.');
}

export function rejectListing(req, res, next) {
  return updatePendingListing(req, res, next, 'rejected', 'Listing rejected.');
}

export async function banUser(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return next(httpError(404, 'User not found.'));
    }

    const user = await User.findById(req.params.id);
    if (!user) return next(httpError(404, 'User not found.'));
    if (user.role !== 'user') {
      return next(httpError(400, 'Only user accounts can be banned.'));
    }

    user.isBanned = true;
    await user.save();
    return apiResponse(res, {
      message: 'User banned.',
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          isBanned: user.isBanned,
        },
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function getAdminStats(req, res, next) {
  try {
    const [totalUsers, totalListings, activeListings, pendingListings, paidOrderStats] = await Promise.all([
      User.countDocuments(),
      Listing.countDocuments(),
      Listing.countDocuments({ status: 'active' }),
      Listing.countDocuments({ status: 'pending' }),
      Order.aggregate([
        { $match: { paymentStatus: 'paid' } },
        {
          $group: {
            _id: null,
            paidOrders: { $sum: 1 },
            totalRevenue: { $sum: '$amount' },
          },
        },
      ]),
    ]);
    const paid = paidOrderStats[0] || { paidOrders: 0, totalRevenue: 0 };

    return apiResponse(res, {
      message: 'Admin stats loaded.',
      data: {
        stats: {
          totalUsers,
          totalListings,
          activeListings,
          pendingListings,
          paidOrders: paid.paidOrders,
          totalRevenue: paid.totalRevenue,
        },
      },
    });
  } catch (error) {
    return next(error);
  }
}
