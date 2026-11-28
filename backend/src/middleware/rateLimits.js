// Limits how often one IP address can call sensitive endpoints,
// to slow down password guessing and order spam.

import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

const limitResponse = (message) => ({ success: false, message });
const skipInTests = () => env.nodeEnv === 'test';

export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true, // only failed attempts count towards the limit
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: skipInTests,
  message: limitResponse('Too many login attempts. Please wait 15 minutes and try again.')
});

export const orderLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: skipInTests,
  message: limitResponse('Too many orders from this device. Please wait a few minutes.')
});
