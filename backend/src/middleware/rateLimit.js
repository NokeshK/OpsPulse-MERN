import { AppError } from './errorHandler.js';
import { env } from '../config/env.js';

/**
 * Minimal dependency-free fixed-window rate limiter keyed by client IP.
 * Intended to slow down credential brute-force attempts against auth routes.
 *
 * By default it is disabled during automated tests; pass an explicit `skip`
 * predicate to override the default behaviour.
 */
export function rateLimit({ windowMs = 15 * 60 * 1000, max = 20, message, skip } = {}) {
  const hits = new Map();
  const shouldSkip = skip || (() => env.nodeEnv === 'test');

  function evictExpired(now) {
    for (const [key, entry] of hits) {
      if (entry.resetAt <= now) hits.delete(key);
    }
  }

  return (req, _res, next) => {
    if (shouldSkip(req)) return next();

    const now = Date.now();
    const key = req.ip || req.socket?.remoteAddress || 'unknown';
    const entry = hits.get(key);

    if (!entry || entry.resetAt <= now) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    entry.count += 1;
    if (entry.count > max) {
      return next(
        new AppError(
          message || 'Too many attempts. Please try again later.',
          429,
          'RATE_LIMITED'
        )
      );
    }

    // Opportunistically drop expired keys to bound memory usage.
    if (hits.size > 5000) evictExpired(now);
    return next();
  };
}
