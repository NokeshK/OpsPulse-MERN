import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError, asyncHandler } from './errorHandler.js';

/**
 * Require a valid Bearer JWT and attach the authenticated user to req.user.
 */
export const requireAuth = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
  }

  const token = authHeader.slice(7).trim();
  // Pin the accepted algorithm so a forged token cannot downgrade/switch it.
  const payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
  const user = await User.findById(payload.sub);

  if (!user) {
    throw new AppError('User account no longer exists', 401, 'UNAUTHORIZED');
  }

  req.user = user;
  next();
});

/**
 * Restrict access to users holding one of the permitted roles.
 */
export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(
        new AppError(
          'You do not have permission to perform this action',
          403,
          'FORBIDDEN'
        )
      );
    }
    return next();
  };
}
