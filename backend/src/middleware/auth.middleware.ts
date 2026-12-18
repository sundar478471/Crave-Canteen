import { Request, Response, NextFunction } from 'express';
import { SessionService, SafeUser, SessionInfo } from '../services/auth/session.service';

export const SESSION_COOKIE_NAME = 'cc_session';
export const CSRF_COOKIE_NAME = 'cc_csrf';

export interface AuthenticatedRequest extends Request {
  user?: SafeUser;
  session?: SessionInfo;
  authViaCookie?: boolean;
  rawSessionToken?: string;
}

export function parseCookies(cookieHeader?: string): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const key = part.slice(0, idx).trim();
      const val = part.slice(idx + 1).trim();
      if (key) {
        try {
          result[key] = decodeURIComponent(val);
        } catch {
          result[key] = val;
        }
      }
    }
  }
  return result;
}

export function extractSessionToken(req: Request): { token: string | null; viaCookie: boolean } {
  const cookies = parseCookies(req.headers.cookie);
  if (cookies[SESSION_COOKIE_NAME]) {
    return { token: cookies[SESSION_COOKIE_NAME], viaCookie: true };
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token && token !== 'undefined' && token !== 'null') {
      return { token, viaCookie: false };
    }
  }
  return { token: null, viaCookie: false };
}

export function authMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const { token, viaCookie } = extractSessionToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const verified = SessionService.verifySession(token);
  if (!verified) {
    res.status(401).json({ error: 'Invalid or expired session' });
    return;
  }

  req.user = verified.user;
  req.session = verified.session;
  req.authViaCookie = viaCookie;
  req.rawSessionToken = token;
  next();
}
