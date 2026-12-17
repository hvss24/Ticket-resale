import { Router } from 'express';
import {
  approveListing,
  banUser,
  getAdminListings,
  getAdminStats,
  rejectListing,
} from '../controllers/adminController.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { roleMiddleware } from '../middleware/roleMiddleware.js';

const router = Router();
const requireAdmin = [authMiddleware, roleMiddleware('admin')];

router.get('/listings', ...requireAdmin, getAdminListings);
router.patch('/listings/:id/approve', ...requireAdmin, approveListing);
router.patch('/listings/:id/reject', ...requireAdmin, rejectListing);
router.patch('/users/:id/ban', ...requireAdmin, banUser);
router.get('/stats', ...requireAdmin, getAdminStats);

export default router;
