import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { config } from './config/env';
import { initDatabase } from './db/database';
import { errorHandler } from './middleware/error.middleware';
import { rateLimiter } from './middleware/rateLimit.middleware';
import { PaymentAdapter } from './services/payment/payment.adapter';

import authRoutes from './routes/auth.routes';
import menuRoutes from './routes/menu.routes';
import orderRoutes from './routes/order.routes';
import userRoutes from './routes/user.routes';
import adminRoutes from './routes/admin.routes';
import aiRoutes from './routes/ai.routes';
import notificationRoutes from './routes/notification.routes';
import reportRoutes from './routes/report.routes';
import paymentRoutes from './routes/payment.routes';
import walletRoutes from './routes/wallet.routes';
import { PaymentController } from './controllers/payment.controller';

export async function createApp(options?: { databasePath?: string; skipVite?: boolean }) {
  initDatabase(options?.databasePath);

  const app = express();

  const allowedOrigins = new Set<string>([
    `http://localhost:${config.port}`,
    `http://127.0.0.1:${config.port}`,
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    config.appUrl,
    ...config.allowedOrigins,
  ]);

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    const host = req.headers.host;
    const origin = req.headers.origin;
    const isLocalHost = Boolean(host && (host.startsWith('localhost:') || host.startsWith('127.0.0.1:')));
    const isSameOrigin = Boolean(
      (!config.isProduction || isLocalHost) &&
        origin &&
        host &&
        (origin === `http://${host}` || origin === `https://${host}`)
    );
    cors({
      origin: (reqOrigin, callback) => {
        if (!reqOrigin || isSameOrigin || allowedOrigins.has(reqOrigin)) {
          callback(null, true);
        } else {
          callback(new Error('CORS origin not allowed'));
        }
      },
      credentials: true,
    })(req, res, next);
  });

  // Razorpay webhooks require exact raw body buffer for HMAC-SHA256 verification
  app.post('/api/webhooks/razorpay', express.raw({ type: 'application/json' }), PaymentController.handleWebhook);
  app.post('/api/payments/razorpay/webhook', express.raw({ type: 'application/json' }), PaymentController.handleWebhook);

  app.use(express.json({ limit: '1mb' }));
  app.use('/api', rateLimiter);

  // API Routes
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      environment: config.nodeEnv,
      database: 'sqlite',
      paymentIntegration: PaymentAdapter.getStatus().status,
      timestamp: Date.now(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/menu', menuRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/payments', paymentRoutes);
  app.use('/api/wallet', walletRoutes);
  app.use('/api/ai', aiRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/reports', reportRoutes);

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found' });
  });

  app.use(errorHandler);

  const distPath = path.join(process.cwd(), 'dist');
  const distExists = fs.existsSync(distPath);

  if (!options?.skipVite && !config.isTest) {
    if (config.isProduction && distExists) {
      console.log('🚀 Crave Canteen backend serving production assets from dist/');
      app.use(express.static(distPath));
      app.use((_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    } else if (!config.isProduction) {
      console.log('⚡ Crave Canteen backend attaching Vite middleware in DEV mode');
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    }
  }

  return app;
}
