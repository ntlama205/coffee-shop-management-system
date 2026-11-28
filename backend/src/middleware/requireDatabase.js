// If Redis is down, answer straight away with 503 instead of letting requests hang.

import { isRedisReady } from '../config/redis.js';
import { ApiError } from '../utils/ApiError.js';

export function requireDatabase(req, res, next) {
  if (!isRedisReady()) {
    throw new ApiError(503, 'Database unavailable. Please try again shortly.');
  }
  next();
}
