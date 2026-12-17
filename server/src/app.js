import express from 'express';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import authRoutes from './routes/authRoutes.js';
import listingRoutes from './routes/listingRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import { apiResponse } from './utils/apiResponse.js';
import {
  errorMiddleware,
  notFoundMiddleware,
} from './middleware/errorMiddleware.js';
import { securityMiddleware } from './middleware/securityMiddleware.js';

const app = express();

app.disable('x-powered-by');
app.use(...securityMiddleware.slice(0, 3));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));
app.use(cookieParser());
app.use(securityMiddleware[3]);

app.get('/api/health', (req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1;

  return apiResponse(res, {
    statusCode: databaseConnected ? 200 : 503,
    success: databaseConnected,
    message: databaseConnected ? 'API is healthy' : 'Database is unavailable',
    data: {
      service: 'TicketSwap India API',
      database: databaseConnected ? 'connected' : 'disconnected',
    },
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/listings', listingRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFoundMiddleware);
app.use(errorMiddleware);

export default app;
