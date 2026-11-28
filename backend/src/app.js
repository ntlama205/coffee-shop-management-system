// Builds the Express application (middleware + routes).
// server.js starts it; the tests import it directly without opening a port.
//
// Request flow:  Route -> Middleware (auth, validation) -> Controller -> Service -> Redis -> JSON response

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { health } from './controllers/healthController.js';
import { requireDatabase } from './middleware/requireDatabase.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import menuRoutes from './routes/menuRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import authRoutes from './routes/authRoutes.js';
import statsRoutes from './routes/statsRoutes.js';

export function createApp() {
  const app = express();

  // Render puts a proxy in front of the app; this lets rate limiting see the real visitor IP.
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(helmet()); // sensible security headers

  // CORS: only our own frontend(s) may call the API from a browser.
  app.use(cors({
    origin(origin, callback) {
      // Requests without an Origin header (curl, Postman, Render health checks) are allowed.
      if (!origin || env.frontendUrls.includes(origin)) return callback(null, true);
      return callback(new Error('Not allowed by CORS'));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization']
  }));

  app.use(express.json({ limit: '20kb' }));

  app.get('/', (req, res) => {
    res.json({ success: true, message: 'Coffee Shop Management API. See /api/health' });
  });

  // Health works even when Redis is down (it reports the problem).
  app.get('/api/health', health);

  // Every other API route needs the database.
  app.use('/api', requireDatabase);
  app.use('/api/auth', authRoutes);
  app.use('/api/menu', menuRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/stats', statsRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
