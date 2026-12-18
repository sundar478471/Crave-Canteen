import { Request, Response, NextFunction } from 'express';
import { config } from '../config/env';

export function errorHandler(err: any, _req: Request, res: Response, _next: NextFunction) {
  const status = Number(err?.statusCode || err?.status || 500);
  if (status >= 500) {
    console.error('Server Error:', err);
  }

  let errorMessage = err?.message || 'Internal Server Error';
  if (errorMessage.includes('535-5.7.8')) {
    errorMessage = 'Invalid SMTP credentials configured.';
  } else if (status >= 500 && config.isProduction) {
    errorMessage = 'An unexpected server error occurred.';
  }

  res.status(status).json({ error: errorMessage });
}
