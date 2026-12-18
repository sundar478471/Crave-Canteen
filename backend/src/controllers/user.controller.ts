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

  static updateUser(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    try {
      const targetId = String(req.params.id);
      const { name, email, role, department, employeeId, studentId, phoneNumber, status, password } = req.body || {};
      const cleanName = name !== undefined ? String(name).trim() : undefined;
      const cleanEmail = email !== undefined ? String(email).trim().toLowerCase() : undefined;
      const targetRole = role !== undefined ? String(role).toUpperCase() : undefined;
      const targetStatus = status !== undefined ? String(status).toUpperCase() : undefined;

      if (cleanName !== undefined && cleanName.length < 2) {
        res.status(400).json({ error: 'Name must be at least 2 characters' });
        return;
      }
      if (cleanEmail !== undefined && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        res.status(400).json({ error: 'Valid email is required' });
        return;
      }
      if (targetRole !== undefined && !ALLOWED_ROLES.has(targetRole)) {
        res.status(400).json({ error: 'Invalid role specified' });
        return;
      }
      if (targetStatus !== undefined && !['ACTIVE', 'SUSPENDED', 'INACTIVE'].includes(targetStatus)) {
        res.status(400).json({ error: 'Invalid status' });
        return;
      }
      if (password && String(password).length < 8) {
        res.status(400).json({ error: 'Password must be at least 8 characters' });
        return;
      }
      if (targetId === req.user!.id && targetStatus && targetStatus !== 'ACTIVE') {
        res.status(400).json({ error: 'You cannot suspend your own active admin account' });
        return;
      }

      const db = getDb();
      const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(targetId) as Record<string, unknown> | undefined;
      if (!existing) {
        res.status(404).json({ error: 'User not found' });
        return;
      }

      if (cleanEmail && cleanEmail !== String(existing.email).toLowerCase()) {
        const dup = db.prepare('SELECT id FROM users WHERE email = ? AND id != ?').get(cleanEmail, targetId);
        if (dup) {
          res.status(409).json({ error: 'Another user with this email already exists' });
          return;
        }
      }

      let roleId = String(existing.role_id);
      const nextRole = targetRole || String(existing.role_name);
      if (targetRole && targetRole !== String(existing.role_name)) {
        const roleRow = db.prepare('SELECT id FROM roles WHERE name = ?').get(targetRole) as { id: string } | undefined;
        if (!roleRow) {
          res.status(400).json({ error: 'Role does not exist' });
          return;
        }
        roleId = roleRow.id;
      }

      const now = Date.now();
      const nextStatus = targetStatus || String(existing.status);
      db.prepare(`
        UPDATE users
        SET name = ?, email = ?, role_id = ?, role_name = ?, student_id = ?, employee_id = ?,
            department = ?, phone_number = ?, status = ?, updated_at = ?
        WHERE id = ?
      `).run(
        cleanName ?? String(existing.name),
        cleanEmail ?? String(existing.email),
        roleId,
        nextRole,
        studentId !== undefined ? (studentId || null) : existing.student_id,
        employeeId !== undefined ? (employeeId || null) : existing.employee_id,
        department !== undefined ? (department || null) : existing.department,
        phoneNumber !== undefined ? (phoneNumber || null) : existing.phone_number,
        nextStatus,
        now,
        targetId
      );

      if (password && String(password).length >= 8) {
        db.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?').run(hashPassword(String(password)), now, targetId);
      }
      if (nextStatus !== 'ACTIVE') {
        db.prepare('UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL').run(now, targetId);
      }

      AuditService.log({
        actorId: req.user!.id,
        actorRole: req.user!.role,
        action: 'ADMIN_USER_UPDATED',
        entityType: 'users',
        entityId: targetId,
        details: { role: nextRole, status: nextStatus },
        ipAddress: req.ip,
      });

      const updated = db.prepare(`
        SELECT id, name, email, role_name as role, student_id as studentId, employee_id as employeeId,
               department, phone_number as phoneNumber, status, last_login_at as lastLoginAt,
               created_at as createdAt, updated_at as updatedAt
        FROM users WHERE id = ?
      `).get(targetId);
      res.json({ user: updated });
    } catch (e) {
      next(e);
    }
  }

  static deleteUser(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
    try {
      const targetId = String(req.params.id);
      if (targetId === req.user!.id) {
        res.status(400).json({ error: 'You cannot delete your own active admin account' });
        return;
      }

      const db = getDb();
      const orderCount = db.prepare('SELECT COUNT(*) as cnt FROM orders WHERE user_id = ?').get(targetId) as { cnt: number };
      if ((orderCount?.cnt || 0) > 0) {
        res.status(409).json({ error: 'Cannot delete user with existing orders; suspend account instead.' });
        return;
      }

      const del = db.prepare('DELETE FROM users WHERE id = ?').run(targetId);
      if (del.changes === 0) {
        res.status(404).json({ error: 'User not found' });
        return;
      }

      AuditService.log({
        actorId: req.user!.id,
        actorRole: req.user!.role,
        action: 'ADMIN_USER_DELETED',
        entityType: 'users',
        entityId: targetId,
        ipAddress: req.ip,
      });

      res.json({ success: true });
    } catch (e) {
      next(e);
    }
  }
}
