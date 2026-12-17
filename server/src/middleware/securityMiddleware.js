import cors from 'cors';
import mongoSanitize from 'express-mongo-sanitize';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';

const allowedOrigin = process.env.CLIENT_URL || 'http://localhost:5173';
const mongoSanitizeMiddleware = mongoSanitize();

function sanitizeRequest(req, res, next) {
  // Express 5 exposes req.query through a getter. Shadow it with the parsed
  // query object so express-mongo-sanitize can safely replace it.
  Object.defineProperty(req, 'query', {
    configurable: true,
    enumerable: true,
    writable: true,
    value: req.query,
  });

  return mongoSanitizeMiddleware(req, res, next);
}

export const securityMiddleware = [
  helmet(),
  cors({
    origin: allowedOrigin,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }),
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
  }),
  sanitizeRequest,
];
