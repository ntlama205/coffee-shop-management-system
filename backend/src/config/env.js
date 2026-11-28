// Loads and checks environment variables in ONE place.
// Every other file imports `env` from here instead of reading process.env directly.

import 'dotenv/config';

const isProduction = process.env.NODE_ENV === 'production';

function required(name, fallbackForDevelopment) {
  const value = process.env[name];

  if (value && value.trim() !== '') {
    return value.trim();
  }

  if (!isProduction && fallbackForDevelopment !== undefined) {
    return fallbackForDevelopment;
  }

  throw new Error(`Missing required environment variable: ${name}`);
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction,

  port: Number(process.env.PORT) || 5000,

  // Redis Cloud connection string, e.g. redis://default:<password>@<host>:<port>
  // Use rediss:// (two s) if TLS is enabled on your Redis Cloud database.
  redisUrl: required('REDIS_URL', 'redis://localhost:6379'),

  // Every key this app writes starts with this prefix, e.g. "cafe:menu:<id>".
  // Tests use a different prefix so they never touch real data.
  keyPrefix: process.env.KEY_PREFIX || 'cafe:',

  // Secret used to sign staff login tokens. Must be long and random in production.
  jwtSecret: required('JWT_SECRET', 'development-only-secret-change-me-please-0123456789'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',

  // First staff account, created automatically on startup if it does not exist yet.
  staffUsername: process.env.STAFF_USERNAME || 'admin',
  staffPassword: process.env.STAFF_PASSWORD || (isProduction ? '' : 'ChangeMe123!'),

  // Frontend address(es) allowed to call this API (CORS). Comma-separated.
  frontendUrls: (process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map((url) => url.trim().replace(/\/$/, ''))
  .filter(Boolean),
  // The coffee shop's local time zone. Decides what "today" means for orders and statistics.
  timeZone: process.env.TIMEZONE || 'Africa/Maseru'
};

if (env.isProduction && env.jwtSecret.length < 32) {
  throw new Error('JWT_SECRET must be at least 32 characters long in production');
}
