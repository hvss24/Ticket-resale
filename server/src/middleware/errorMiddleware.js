import { apiResponse } from '../utils/apiResponse.js';

export function notFoundMiddleware(req, res, next) {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
}

export function errorMiddleware(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  const statusCode = Number.isInteger(error.statusCode)
    ? error.statusCode
    : ['ValidationError', 'CastError'].includes(error.name)
      ? 400
    : error.name === 'MulterError'
      ? error.code === 'LIMIT_FILE_SIZE' ? 413 : 400
      : 500;
  const message = statusCode >= 500 ? 'Internal server error' : error.message;

  if (statusCode >= 500) {
    console.error(error);
  }

  return apiResponse(res, {
    statusCode,
    success: false,
    message,
  });
}
