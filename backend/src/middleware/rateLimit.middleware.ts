import { Request, Response, NextFunction } from 'express';

interface RateBucket {
  count: number;
  resetTime: number;
}

export function createRateLimiter(options: { windowMs: number; max: number; message?: string }) {
  const buckets = new Map<string, RateBucket>();

  return (req: Request, res: Response, next: NextFunction): void => {
    if (process.env.DISABLE_RATE_LIMIT === 'true') {
      next();
      return;
    }
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const record = buckets.get(ip);

    if (!record || now > record.resetTime) {
      buckets.set(ip, { count: 1, resetTime: now + options.windowMs });
      next();
      return;
    }

    record.count += 1;
    if (record.count > options.max) {
      res.status(429).json({ error: options.message || 'Too many requests. Please try again later.' });
      return;
    }

    next();
  };
}

export const rateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 300,
});

export const authRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 25,
  message: 'Too many authentication attempts. Please wait a minute and try again.',
});
