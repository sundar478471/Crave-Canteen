import dotenv from 'dotenv';
import path from 'path';
import crypto from 'crypto';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const ephemeralSecret = crypto.randomBytes(32).toString('hex');

export const config = {
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production' || process.argv.includes('--prod'),
  isTest: process.env.NODE_ENV === 'test',
  appUrl: process.env.APP_URL || 'http://localhost:3000',
  databasePath: process.env.DATABASE_PATH || path.resolve(process.cwd(), 'database', 'cravecanteen.db'),
  sessionSecret: process.env.SESSION_SECRET || ephemeralSecret,
  voucherSecret: process.env.VOUCHER_SECRET || process.env.SESSION_SECRET || ephemeralSecret,
  sessionTtlMs: parseInt(process.env.SESSION_TTL_HOURS || '24', 10) * 60 * 60 * 1000,
  tokenTtlMs: parseInt(process.env.TOKEN_TTL_MINUTES || '15', 10) * 60 * 1000,
  allowedOrigins: (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),

  // SMTP Config
  smtp: {
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    host: (process.env.SMTP_HOST && process.env.SMTP_HOST !== 'smtp.host.com') ? process.env.SMTP_HOST : 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '465', 10),
  },

  // Gemini API Key
  geminiApiKey: process.env.API_KEY || process.env.GEMINI_API_KEY || '',

  // Razorpay Payment Gateway
  razorpay: {
    keyId: (process.env.RAZORPAY_KEY_ID || '').trim(),
    keySecret: (process.env.RAZORPAY_KEY_SECRET || '').trim(),
    webhookSecret: (process.env.RAZORPAY_WEBHOOK_SECRET || '').trim(),
    currency: (process.env.RAZORPAY_CURRENCY || 'INR').trim().toUpperCase(),
  },
};
