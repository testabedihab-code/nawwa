import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config, isProduction } from './config';
import { initDatabase } from './services/database';
import { initCache } from './services/cache';
import { globalRateLimiter } from './middleware/rateLimit';

import chatRoutes from './routes/chat';
import authRoutes from './routes/auth';
import adminRoutes from './routes/admin';
import clientRoutes from './routes/client';
import webhookRoutes from './routes/webhook';

const app = express();

app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: isProduction ? undefined : false,
}));

app.use(cors({
  origin: isProduction ? config.frontendUrl : '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-api-key'],
  credentials: true,
}));

app.use('/api/webhook', express.raw({ type: 'application/json' }), webhookRoutes);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

app.use('/v1', globalRateLimiter);

app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'nawwa-code-api',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: config.nodeEnv,
  });
});

app.use('/v1/chat', chatRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/client', clientRoutes);

app.use((_req, res) => {
  res.status(404).json({
    error: 'Not found',
    message: 'The requested endpoint does not exist.',
    available: {
      chat: 'POST /v1/chat',
      health: 'GET /health',
      docs: 'GET /api/docs',
    },
  });
});

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: isProduction ? 'An unexpected error occurred.' : err.message,
  });
});

async function start() {
  try {
    console.log('Initializing Nawwa Code API...');

    initDatabase();
    console.log('Database initialized.');

    try {
      initCache();
      console.log('Cache initialized.');
    } catch (cacheErr) {
      console.warn('Cache initialization skipped (Redis not available):', (cacheErr as Error).message);
    }

    app.listen(config.port, () => {
      console.log(`
========================================
  Nawwa Code API Server
  Version: 1.0.0
  Environment: ${config.nodeEnv}
  Port: ${config.port}
  API: ${config.apiUrl}
  Dashboard: ${config.frontendUrl}
========================================
      `);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

start();

export default app;
