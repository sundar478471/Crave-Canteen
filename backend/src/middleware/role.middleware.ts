import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from './auth.middleware';

export const STAFF_ROLES = ['STAFF', 'KITCHEN_STAFF', 'COUNTER_STAFF', 'CANTEEN_MANAGER', 'ADMIN', 'SUPER_ADMIN'];
export const ADMIN_ROLES = ['ADMIN', 'SUPER_ADMIN', 'CANTEEN_MANAGER'];
export const CUSTOMER_ROLES = ['STUDENT', 'FACULTY', 'CUSTOMER'];

export function requireRole(allowedRoles: string[]) {
  const allowed = new Set(allowedRoles.map((r) => r.toUpperCase()));
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    const userRole = req.user?.role?.toUpperCase();
    if (!userRole || !allowed.has(userRole)) {
      res.status(403).json({ error: 'Forbidden: insufficient permissions' });
      return;
    }
    next();
  };
}
