import { ApiError } from '../utils/ApiError.js';
import { logger } from '../config/logger.js';

export const errorHandler = (err, req, res, next) => {
  // 1. Log EVERYTHING first (so it shows up in Render logs)
  logger.error(`Error on ${req.method} ${req.originalUrl}: ${err.message}`, {
    stack: err.stack,
    body: req.body,
    code: err.code,
  });

  // 2. Known API errors
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      message: err.message,
      ...(err.details && { details: err.details }),
    });
  }

  // 3. Prisma unique constraint
  if (err.code === 'P2002') {
    return res.status(409).json({
      message: 'A record with this value already exists.',
    });
  }

  // 4. Everything else
  res.status(500).json({ 
    message: 'Internal server error',
    // Only show the real error in development
    ...(process.env.NODE_ENV !== 'production' && { error: err.message, stack: err.stack }),
  });
};

export const notFound = (req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
};
