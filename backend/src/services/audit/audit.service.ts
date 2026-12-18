import { getDb } from '../../db/database';
import { generateRandomHex } from '../../utils/crypto';

export interface AuditEntry {
  actorId?: string | null;
  actorRole?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: Record<string, unknown>;
  ipAddress?: string | null;
}

export class AuditService {
  static log(entry: AuditEntry): void {
    try {
      const db = getDb();
      db.prepare(`
        INSERT INTO audit_logs (
          id, actor_id, actor_role, action, entity_type, entity_id, details_json, ip_address, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        `aud_${generateRandomHex(8)}`,
        entry.actorId || null,
        entry.actorRole || null,
        entry.action,
        entry.entityType,
        entry.entityId || null,
        entry.details ? JSON.stringify(entry.details) : null,
        entry.ipAddress || null,
        Date.now()
      );
    } catch (err) {
      console.error('Audit log error:', err);
    }
  }

  static list(limit = 100): Array<Record<string, unknown>> {
    const db = getDb();
    const rows = db.prepare(`
      SELECT id, actor_id, actor_role, action, entity_type, entity_id, details_json, ip_address, created_at
      FROM audit_logs
      ORDER BY created_at DESC
      LIMIT ?
    `).all(Math.min(Math.max(1, limit), 500)) as Array<Record<string, unknown>>;

    return rows.map((row) => ({
      ...row,
      details: row.details_json ? JSON.parse(String(row.details_json)) : null,
    }));
  }
}
