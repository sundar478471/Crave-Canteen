import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from './auth.middleware';
import { config } from '../config/env';
import { safeEqual } from '../utils/crypto';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function getAllowedOrigins(): Set<string> {
  const origins = new Set<string>([
    `http://localhost:${config.port}`,
    `http://127.0.0.1:${config.port}`,
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    config.appUrl,
  ]);
  for (const o of config.allowedOrigins) {
    origins.add(o);
  }
  return origins;
}

/**
 * Validates Origin header (when present) and CSRF token for cookie-authenticated mutations.
 */
export function csrfAndOriginMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (SAFE_METHODS.has(req.method.toUpperCase())) {
    next();
    return;
  }

  const origin = req.headers.origin;
  if (origin) {
    const host = req.headers.host;
    const isLocalHost = Boolean(host && (host.startsWith('localhost:') || host.startsWith('127.0.0.1:')));
    const isSameOrigin = Boolean(
      (!config.isProduction || isLocalHost) &&
        host &&
        (origin === `http://${host}` || origin === `https://${host}`)
    );
    const allowed = getAllowedOrigins();
    if (!isSameOrigin && !allowed.has(origin)) {
      res.status(403).json({ error: 'Origin not allowed' });
      return;
    }
  }

  // Require X-CSRF-Token when authenticated via HTTP-only cookie
  if (req.authViaCookie && req.session) {
    const headerToken = req.headers['x-csrf-token'];
    const csrfHeader = Array.isArray(headerToken) ? headerToken[0] : headerToken;
    if (!csrfHeader || !safeEqual(csrfHeader, req.session.csrfToken)) {
      res.status(403).json({ error: 'Invalid or missing CSRF token' });
      return;
    }
  }

  next();
}
