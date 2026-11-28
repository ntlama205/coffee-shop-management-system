import { pingRedis } from '../config/redis.js';
import { businessDate } from '../utils/dates.js';
import { env } from '../config/env.js';

// GET /api/health
// Reports the REAL database state: it sends PING to Redis and only says
// "connected" if Redis answers. Returns 503 when the database is unreachable,
// so Render's health check notices the problem.
export async function health(req, res) {
  let database;
  try {
    database = await pingRedis();
  } catch (error) {
    database = { connected: false };
  }

  const healthy = database.connected;

  res.status(healthy ? 200 : 503).json({
    success: healthy,
    message: healthy ? 'API is running and the database is connected' : 'API is running but the database is unavailable',
    data: {
      status: healthy ? 'ok' : 'degraded',
      api: 'running',
      database: {
        type: 'Redis (key-value NoSQL)',
        status: healthy ? 'connected' : 'disconnected',
        ...(healthy ? { latencyMs: database.latencyMs } : {})
      },
      environment: env.nodeEnv,
      businessDate: businessDate(),
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString()
    }
  });
}
