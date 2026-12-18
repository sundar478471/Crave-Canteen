import { Request, Response, NextFunction } from 'express';
import { SessionService } from '../services/auth/session.service';
import { PaymentAdapter } from '../services/payment/payment.adapter';
import {
  AuthenticatedRequest,
  CSRF_COOKIE_NAME,
  SESSION_COOKIE_NAME,
} from '../middleware/auth.middleware';
import { config } from '../config/env';

function setAuthCookies(res: Response, rawSessionToken: string, csrfToken: string, expiresAt: number): void {
  const maxAge = Math.max(1000, expiresAt - Date.now());
  res.cookie(SESSION_COOKIE_NAME, rawSessionToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.isProduction,
    path: '/',
    maxAge,
  });
  res.cookie(CSRF_COOKIE_NAME, csrfToken, {
    httpOnly: false,
    sameSite: 'lax',
    secure: config.isProduction,
    path: '/',
    maxAge,
  });
}

function clearAuthCookies(res: Response): void {
  res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
  res.clearCookie(CSRF_COOKIE_NAME, { path: '/' });
}

export class AuthController {
  static register(req: Request, res: Response, next: NextFunction): void {
    try {
      const { name, email, password, studentId, department, phoneNumber } = req.body || {};
      const result = SessionService.registerStudent({
        name,
        email,
        password,
        studentId,
        department,
        phoneNumber,
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
      });
      setAuthCookies(res, result.rawSessionToken, result.session.csrfToken, result.session.expiresAt);
      res.status(201).json({
        user: result.user,
        csrfToken: result.session.csrfToken,
        paymentIntegration: PaymentAdapter.getStatus(),
      });
    } catch (e) {
      next(e);
    }
  }

  static login(req: Request, res: Response, next: NextFunction): void {
    try {
      const { email, password } = req.body || {};
      const result = SessionService.login({
        email,
        password,
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
      });
      setAuthCookies(res, result.rawSessionToken, result.session.csrfToken, result.session.expiresAt);
      res.json({
        user: result.user,
        csrfToken: result.session.csrfToken,
        paymentIntegration: PaymentAdapter.getStatus(),
      });
    } catch (e) {
      next(e);
    }
  }

  static logout(req: AuthenticatedRequest, res: Response): void {
    if (req.rawSessionToken) {
      SessionService.logout(req.rawSessionToken, req.user?.id, req.ip);
    }
    clearAuthCookies(res);
    res.json({ success: true, message: 'Logged out successfully' });
  }

  static me(req: AuthenticatedRequest, res: Response): void {
    res.json({
      user: req.user,
      csrfToken: req.session?.csrfToken,
      paymentIntegration: PaymentAdapter.getStatus(),
    });
  }

  static changePassword(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    try {
      const { currentPassword, newPassword } = req.body || {};
      SessionService.changePassword(req.user!.id, currentPassword, newPassword, req.ip);
      res.json({ success: true, message: 'Password updated successfully' });
    } catch (e) {
      next(e);
    }
  }

  static updateProfile(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    try {
      const { name, phoneNumber, department, studentId, employeeId } = req.body || {};
      const user = SessionService.updateProfile(
        req.user!.id,
        { name, phoneNumber, department, studentId, employeeId },
        req.ip
      );
      res.json({ user });
    } catch (e) {
      next(e);
    }
  }
}
