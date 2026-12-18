import { getDb, runTransaction } from '../../db/database';
import { config } from '../../config/env';
import { generateRandomHex, hashPassword, sha256, verifyPassword } from '../../utils/crypto';
import { AuditService } from '../audit/audit.service';

export interface SafeUser {
  id: string;
  name: string;
  email: string;
  role: string;
  studentId?: string | null;
  employeeId?: string | null;
  department?: string | null;
  phoneNumber?: string | null;
  status: string;
  createdAt: number;
  updatedAt: number;
  lastLoginAt?: number | null;
}

export interface SessionInfo {
  sessionId: string;
  userId: string;
  csrfToken: string;
  expiresAt: number;
}

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;

function mapUserRow(row: Record<string, unknown>): SafeUser {
  return {
    id: String(row.id),
    name: String(row.name),
    email: String(row.email),
    role: String(row.role_name),
    studentId: row.student_id ? String(row.student_id) : null,
    employeeId: row.employee_id ? String(row.employee_id) : null,
    department: row.department ? String(row.department) : null,
    phoneNumber: row.phone_number ? String(row.phone_number) : null,
    status: String(row.status),
    createdAt: Number(row.created_at),
    updatedAt: Number(row.updated_at),
    lastLoginAt: row.last_login_at ? Number(row.last_login_at) : null,
  };
}

export class SessionService {
  static registerStudent(input: {
    name: string;
    email: string;
    password: string;
    studentId?: string;
    department?: string;
    phoneNumber?: string;
    ipAddress?: string;
    userAgent?: string;
  }): { user: SafeUser; rawSessionToken: string; session: SessionInfo } {
    const name = (input.name || '').trim();
    const email = (input.email || '').trim().toLowerCase();
    const password = input.password || '';

    if (name.length < 2 || name.length > 80) {
      throw Object.assign(new Error('Name must be between 2 and 80 characters'), { statusCode: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw Object.assign(new Error('Valid email address is required'), { statusCode: 400 });
    }
    if (password.length < 8) {
      throw Object.assign(new Error('Password must be at least 8 characters long'), { statusCode: 400 });
    }

    const result = runTransaction((db) => {
      const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
      if (existing) {
        throw Object.assign(new Error('An account with this email already exists'), { statusCode: 409 });
      }

      const now = Date.now();
      const userId = `usr_${generateRandomHex(8)}`;
      const passwordHash = hashPassword(password);

      db.prepare(`
        INSERT INTO users (
          id, name, email, password_hash, role_id, role_name, student_id, employee_id,
          department, phone_number, status, failed_login_attempts, last_login_at, created_at, updated_at
        ) VALUES (?, ?, ?, ?, 'role_student', 'STUDENT', ?, NULL, ?, ?, 'ACTIVE', 0, ?, ?, ?)
      `).run(
        userId,
        name,
        email,
        passwordHash,
        input.studentId?.trim() || null,
        input.department?.trim() || null,
        input.phoneNumber?.trim() || null,
        now,
        now,
        now
      );

      const rawSessionToken = generateRandomHex(32);
      const csrfToken = generateRandomHex(24);
      const sessionId = `ses_${generateRandomHex(8)}`;
      const expiresAt = now + config.sessionTtlMs;

      db.prepare(`
        INSERT INTO sessions (id, token_hash, user_id, csrf_token, expires_at, ip_address, user_agent, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        sessionId,
        sha256(rawSessionToken),
        userId,
        csrfToken,
        expiresAt,
        input.ipAddress || null,
        input.userAgent || null,
        now
      );

      const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as Record<string, unknown>;
      return {
        user: mapUserRow(userRow),
        rawSessionToken,
        session: { sessionId, userId, csrfToken, expiresAt },
      };
    });

    AuditService.log({
      actorId: result.user.id,
      actorRole: result.user.role,
      action: 'AUTH_REGISTER_STUDENT',
      entityType: 'users',
      entityId: result.user.id,
      details: { email },
      ipAddress: input.ipAddress,
    });

    return result;
  }

  static login(input: {
    email: string;
    password: string;
    ipAddress?: string;
    userAgent?: string;
  }): { user: SafeUser; rawSessionToken: string; session: SessionInfo } {
    const email = (input.email || '').trim().toLowerCase();
    const password = input.password || '';

    if (!email || !password) {
      throw Object.assign(new Error('Email and password are required'), { statusCode: 400 });
    }

    const db = getDb();
    const userRow = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as Record<string, unknown> | undefined;
    if (!userRow) {
      AuditService.log({
        action: 'AUTH_LOGIN_FAILED',
        entityType: 'users',
        details: { email, reason: 'user_not_found' },
        ipAddress: input.ipAddress,
      });
      throw Object.assign(new Error('Invalid email or password'), { statusCode: 401 });
    }

    const now = Date.now();
    if (userRow.status !== 'ACTIVE') {
      throw Object.assign(new Error('Account is not active. Please contact administration.'), { statusCode: 403 });
    }

    const lockedUntil = userRow.locked_until ? Number(userRow.locked_until) : null;
    if (lockedUntil && lockedUntil > now) {
      throw Object.assign(new Error('Account temporarily locked due to multiple failed login attempts. Try again later.'), { statusCode: 423 });
    }

    const isValid = verifyPassword(password, String(userRow.password_hash));
    if (!isValid) {
      const nextAttempts = Number(userRow.failed_login_attempts || 0) + 1;
      const nextLock = nextAttempts >= MAX_FAILED_ATTEMPTS ? now + LOCKOUT_MS : null;
      db.prepare(`
        UPDATE users SET failed_login_attempts = ?, locked_until = ?, updated_at = ? WHERE id = ?
      `).run(nextAttempts, nextLock, now, String(userRow.id));

      AuditService.log({
        actorId: String(userRow.id),
        actorRole: String(userRow.role_name),
        action: 'AUTH_LOGIN_FAILED',
        entityType: 'users',
        entityId: String(userRow.id),
        details: { attempts: nextAttempts, locked: Boolean(nextLock) },
        ipAddress: input.ipAddress,
      });
      throw Object.assign(new Error('Invalid email or password'), { statusCode: 401 });
    }

    const rawSessionToken = generateRandomHex(32);
    const csrfToken = generateRandomHex(24);
    const sessionId = `ses_${generateRandomHex(8)}`;
    const expiresAt = now + config.sessionTtlMs;

    runTransaction((tx) => {
      tx.prepare(`
        UPDATE users SET failed_login_attempts = 0, locked_until = NULL, last_login_at = ?, updated_at = ? WHERE id = ?
      `).run(now, now, String(userRow.id));

      tx.prepare(`
        INSERT INTO sessions (id, token_hash, user_id, csrf_token, expires_at, ip_address, user_agent, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        sessionId,
        sha256(rawSessionToken),
        String(userRow.id),
        csrfToken,
        expiresAt,
        input.ipAddress || null,
        input.userAgent || null,
        now
      );
    });

    AuditService.log({
      actorId: String(userRow.id),
      actorRole: String(userRow.role_name),
      action: 'AUTH_LOGIN_SUCCESS',
      entityType: 'users',
      entityId: String(userRow.id),
      ipAddress: input.ipAddress,
    });

    const refreshed = db.prepare('SELECT * FROM users WHERE id = ?').get(String(userRow.id)) as Record<string, unknown>;
    return {
      user: mapUserRow(refreshed),
      rawSessionToken,
      session: { sessionId, userId: String(userRow.id), csrfToken, expiresAt },
    };
  }

  static verifySession(rawToken: string): { user: SafeUser; session: SessionInfo } | null {
    if (!rawToken || rawToken.length < 16) return null;
    const db = getDb();
    const now = Date.now();
    const row = db.prepare(`
      SELECT
        s.id as session_id, s.user_id, s.csrf_token, s.expires_at, s.revoked_at,
        u.*
      FROM sessions s
      JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ?
    `).get(sha256(rawToken)) as Record<string, unknown> | undefined;

    if (!row) return null;
    if (row.revoked_at !== null && row.revoked_at !== undefined) return null;
    if (Number(row.expires_at) <= now) return null;
    if (row.status !== 'ACTIVE') return null;

    return {
      user: mapUserRow(row),
      session: {
        sessionId: String(row.session_id),
        userId: String(row.user_id),
        csrfToken: String(row.csrf_token),
        expiresAt: Number(row.expires_at),
      },
    };
  }

  static logout(rawToken: string, actorId?: string, ipAddress?: string): void {
    if (!rawToken) return;
    const db = getDb();
    db.prepare('UPDATE sessions SET revoked_at = ? WHERE token_hash = ? AND revoked_at IS NULL').run(
      Date.now(),
      sha256(rawToken)
    );
    AuditService.log({
      actorId: actorId || null,
      action: 'AUTH_LOGOUT',
      entityType: 'sessions',
      ipAddress,
    });
  }

  static changePassword(userId: string, currentPassword: string, newPassword: string, ipAddress?: string): void {
    if (!newPassword || newPassword.length < 8) {
      throw Object.assign(new Error('New password must be at least 8 characters long'), { statusCode: 400 });
    }
    const db = getDb();
    const userRow = db.prepare('SELECT id, password_hash, role_name FROM users WHERE id = ?').get(userId) as Record<string, unknown> | undefined;
    if (!userRow) {
      throw Object.assign(new Error('User not found'), { statusCode: 404 });
    }
    if (!verifyPassword(currentPassword, String(userRow.password_hash))) {
      throw Object.assign(new Error('Current password is incorrect'), { statusCode: 401 });
    }

    const now = Date.now();
    db.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?').run(
      hashPassword(newPassword),
      now,
      userId
    );
    AuditService.log({
      actorId: userId,
      actorRole: String(userRow.role_name),
      action: 'AUTH_PASSWORD_CHANGED',
      entityType: 'users',
      entityId: userId,
      ipAddress,
    });
  }

  static getSafeUserById(userId: string): SafeUser | null {
    const db = getDb();
    const row = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as Record<string, unknown> | undefined;
    return row ? mapUserRow(row) : null;
  }

  static updateProfile(
    userId: string,
    input: { name?: string; phoneNumber?: string; department?: string; studentId?: string; employeeId?: string },
    ipAddress?: string
  ): SafeUser {
    const db = getDb();
    const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as Record<string, unknown> | undefined;
    if (!existing) {
      throw Object.assign(new Error('User not found'), { statusCode: 404 });
    }

    const name = input.name !== undefined ? input.name.trim() : String(existing.name);
    if (name.length < 2 || name.length > 80) {
      throw Object.assign(new Error('Name must be between 2 and 80 characters'), { statusCode: 400 });
    }

    const now = Date.now();
    db.prepare(`
      UPDATE users
      SET name = ?, phone_number = ?, department = ?, student_id = ?, employee_id = ?, updated_at = ?
      WHERE id = ?
    `).run(
      name,
      input.phoneNumber !== undefined ? (input.phoneNumber.trim() || null) : (existing.phone_number ? String(existing.phone_number) : null),
      input.department !== undefined ? (input.department.trim() || null) : (existing.department ? String(existing.department) : null),
      input.studentId !== undefined ? (input.studentId.trim() || null) : (existing.student_id ? String(existing.student_id) : null),
      input.employeeId !== undefined ? (input.employeeId.trim() || null) : (existing.employee_id ? String(existing.employee_id) : null),
      now,
      userId
    );

    AuditService.log({
      actorId: userId,
      actorRole: String(existing.role_name),
      action: 'AUTH_PROFILE_UPDATED',
      entityType: 'users',
      entityId: userId,
      ipAddress,
    });

    const refreshed = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as Record<string, unknown>;
    return mapUserRow(refreshed);
  }
}
