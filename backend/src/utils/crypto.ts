import crypto from 'crypto';

const SCRYPT_KEYLEN = 64;

/**
 * Hash a plaintext password with a random 16-byte salt using Node's built-in scrypt.
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN).toString('hex');
  return `${salt}:${derived}`;
}

/**
 * Verify a plaintext password against a stored `salt:hash` string in constant time.
 */
export function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, originalHex] = storedHash.split(':');
  if (!salt || !originalHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN);
    const original = Buffer.from(originalHex, 'hex');
    if (derived.length !== original.length) return false;
    return crypto.timingSafeEqual(derived, original);
  } catch {
    return false;
  }
}

/**
 * Generate a cryptographically random opaque token (e.g. session or verification token).
 */
export function generateRandomHex(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('hex');
}

/**
 * Generate a purpose-specific verification token (e.g. ARR-XXXXXXXXXXXX or COL-XXXXXXXXXXXX).
 */
export function generateVerificationToken(prefix: 'ARR' | 'COL'): string {
  return `${prefix}-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
}

/**
 * SHA-256 hex digest for storing tokens and idempotency payload hashes safely.
 */
export function sha256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

/**
 * Deterministic JSON hash for payload-bound idempotency verification.
 */
export function canonicalPayloadHash(payload: unknown): string {
  const sortValue = (val: unknown): unknown => {
    if (Array.isArray(val)) return val.map(sortValue);
    if (val && typeof val === 'object') {
      const sorted: Record<string, unknown> = {};
      for (const key of Object.keys(val as Record<string, unknown>).sort()) {
        sorted[key] = sortValue((val as Record<string, unknown>)[key]);
      }
      return sorted;
    }
    return val;
  };
  return sha256(JSON.stringify(sortValue(payload)));
}

/**
 * Constant-time string comparison.
 */
export function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
