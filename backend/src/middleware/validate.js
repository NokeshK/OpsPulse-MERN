import mongoose from 'mongoose';
import { AppError } from './errorHandler.js';

/**
 * Validate request body, query, or params against a Zod schema.
 */
export function validateRequest(schema, source = 'body') {
  return (req, _res, next) => {
    const parsed = schema.parse(req[source]);
    req[source] = parsed;
    next();
  };
}

/**
 * Validate that a route parameter is a valid MongoDB ObjectId.
 */
export function validateObjectId(paramName = 'id') {
  return (req, _res, next) => {
    const value = req.params[paramName];
    if (!mongoose.Types.ObjectId.isValid(value)) {
      return next(new AppError(`Invalid ${paramName} parameter`, 400, 'INVALID_OBJECT_ID'));
    }
    return next();
  };
}
