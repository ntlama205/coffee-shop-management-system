// The ONE place where the backend connects to Redis.
// Only the Express backend talks to Redis; the React app never sees these credentials.

import { createClient } from 'redis';
import { env } from './env.js';

let client = null;

// Builds a readable version of the URL for logs, with the password hidden.
function safeUrl(url) {
  try {
    const parsed = new URL(url);
    if (parsed.password) parsed.password = '****';
    return parsed.toString();
  } catch {
    return '(invalid REDIS_URL)';
  }
}

export async function connectRedis(url = env.redisUrl) {
  client = createClient({
    url,
    socket: {
      connectTimeout: 10000,
      // If the connection drops, try again: wait 0.5s, 1s, 1.5s ... up to 5s between tries.
      reconnectStrategy: (retries) => Math.min(retries * 500, 5000)
    }
  });

  client.on('error', (error) => {
    // Log the problem, but never print the connection string (it contains the password).
    console.error(`[redis] ${error.message}`);
  });
  client.on('ready', () => console.log(`[redis] connected to ${safeUrl(url)}`));
  client.on('reconnecting', () => console.warn('[redis] reconnecting...'));

  await client.connect();
  return client;
}

export function getRedis() {
  if (!client) {
    throw new Error('Redis client has not been created. Call connectRedis() first.');
  }
  return client;
}

// True only when Redis is connected and able to accept commands.
export function isRedisReady() {
  return Boolean(client && client.isReady);
}

// Sends PING and measures how long Redis takes to answer. Used by /api/health.
export async function pingRedis() {
  if (!isRedisReady()) {
    return { connected: false };
  }

  const started = Date.now();
  const reply = await client.ping();
  return { connected: reply === 'PONG', latencyMs: Date.now() - started };
}

export async function disconnectRedis() {
  if (client) {
    // close() lets pending commands finish first (redis v5).
    if (client.isOpen) await client.close();
    client = null;
  }
}
