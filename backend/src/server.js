// Entry point: connect to Redis, make sure a staff account exists, then start listening.

import { env } from './config/env.js';
import { connectRedis, disconnectRedis } from './config/redis.js';
import { ensureStaffAccount } from './services/authService.js';
import { createApp } from './app.js';

const app = createApp();

async function start() {
  // Start listening first, so /api/health can always answer - even while Redis is unreachable.
  const server = app.listen(env.port, () => {
    console.log(`[server] API listening on port ${env.port} (${env.nodeEnv})`);
  });

  try {
    // If Redis is down, the client keeps retrying in the background; routes answer 503 until it is back.
    await connectRedis();
    await ensureStaffAccount();
  } catch (error) {
    console.error(`[startup] Redis problem: ${error.message}`);
  }

  // Render sends SIGTERM when it restarts or redeploys the service.
  const shutdown = async (signal) => {
    console.log(`[server] ${signal} received, shutting down`);
    server.close();
    await disconnectRedis();
    process.exit(0);
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

start();
