import { Response, NextFunction } from 'express';
import { getDb } from '../db/database';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import { generateRandomHex, hashPassword } from '../utils/crypto';
import { AuditService } from '../services/audit/audit.service';

const ALLOWED_ROLES = new Set(['STUDENT', 'FACULTY', 'STAFF', 'KITCHEN_STAFF', 'CANTEEN_MANAGER', 'ADMIN']);

export class UserController {
  static listUsers(_req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    try {
      const db = getDb();
      const rows = db.prepare(`
        SELECT id, name, email, role_name as role, student_id as studentId, employee_id as employeeId,
               department, phone_number as phoneNumber, status, last_login_at as lastLoginAt,
               created_at as createdAt, updated_at as updatedAt
        FROM users
        ORDER BY created_at DESC
      `).all();
      res.json({ users: rows });
    } catch (e) {
      next(e);
    }
  }

  static createUser(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    try {
      const { name, email, password, role, department, employeeId, studentId, phoneNumber } = req.body || {};
      const cleanEmail = (email || '').trim().toLowerCase();
      const cleanName = (name || '').trim();
      const targetRole = String(role || 'STAFF').toUpperCase();

      if (!cleanName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        res.status(400).json({ error: 'Valid name and email are required' });
        return;
      }
      if (!password || String(password).length < 8) {
        res.status(400).json({ error: 'Password must be at least 8 characters' });
        return;
      }
      if (!ALLOWED_ROLES.has(targetRole)) {
        res.status(400).json({ error: 'Invalid role specified' });
        return;
      }

      const db = getDb();
      const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
      if (existing) {
        res.status(409).json({ error: 'A user with this email already exists' });
        return;
      }

      const roleRow = db.prepare('SELECT id FROM roles WHERE name = ?').get(targetRole) as { id: string } | undefined;
      if (!roleRow) {
        res.status(400).json({ error: 'Role does not exist' });
        return;
      }

      const now = Date.now();
      const id = `usr_${generateRandomHex(8)}`;
      db.prepare(`
        INSERT INTO users (
          id, name, email, password_hash, role_id, role_name, student_id, employee_id,
          department, phone_number, status, failed_login_attempts, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', 0, ?, ?)
      `).run(
        id,
        cleanName,
        cleanEmail,
        hashPassword(String(password)),
        roleRow.id,
        targetRole,
        studentId || null,
        employeeId || null,
        department || null,
        phoneNumber || null,
        now,
        now
      );

      AuditService.log({
        actorId: req.user!.id,
        actorRole: req.user!.role,
        action: 'ADMIN_USER_CREATED',
        entityType: 'users',
        entityId: id,
        details: { email: cleanEmail, role: targetRole },
        ipAddress: req.ip,
      });

      const created = db.prepare(`
        SELECT id, name, email, role_name as role, student_id as studentId, employee_id as employeeId,
               department, phone_number as phoneNumber, status, created_at as createdAt, updated_at as updatedAt
        FROM users WHERE id = ?
      `).get(id);
      res.status(201).json({ user: created });
    } catch (e) {
      next(e);
    }
  }

  static updateStatus(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    try {
      const targetId = String(req.params.id);
      const status = String(req.body?.status || '').toUpperCase();
      if (!['ACTIVE', 'SUSPENDED', 'INACTIVE'].includes(status)) {
        res.status(400).json({ error: 'Invalid status' });
        return;
      }
      if (targetId === req.user!.id && status !== 'ACTIVE') {
        res.status(400).json({ error: 'You cannot suspend your own active admin account' });
        return;
      }

      const db = getDb();
      const upd = db.prepare('UPDATE users SET status = ?, updated_at = ? WHERE id = ?').run(status, Date.now(), targetId);
      if (upd.changes === 0) {
        res.status(404).json({ error: 'User not found' });
        return;
      }

      if (status !== 'ACTIVE') {
        db.prepare('UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL').run(Date.now(), targetId);
      }

      AuditService.log({
        actorId: req.user!.id,
        actorRole: req.user!.role,
        action: 'ADMIN_USER_STATUS_UPDATED',
        entityType: 'users',
        entityId: targetId,
        details: { status },
        ipAddress: req.ip,
      });

      res.json({ success: true, status });
    } catch (e) {
      next(e);
    }
  }
}
