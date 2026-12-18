import crypto from 'crypto';
import { MENU_ITEMS, CATEGORIES } from '../../shared/constants/index.js';

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  run<T = unknown>(): Promise<{ success: boolean; meta: { changes?: number; last_row_id?: number } }>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = unknown>(statements: D1PreparedStatement[]): Promise<Array<{ success: boolean; results?: T[]; meta?: { changes?: number } }>>;
}

interface Env {
  DB: D1Database;
  ASSETS: { fetch(req: Request): Promise<Response> };
  NODE_ENV?: string;
  TOKEN_TTL_MINUTES?: string;
  SESSION_TTL_HOURS?: string;
  RAZORPAY_KEY_ID?: string;
  RAZORPAY_KEY_SECRET?: string;
  RAZORPAY_WEBHOOK_SECRET?: string;
  RAZORPAY_CURRENCY?: string;
  FIREBASE_SERVICE_ACCOUNT_JSON?: string;
  SEED_DEFAULT_PASSWORD?: string;
  ALLOWED_ORIGINS?: string;
}

const SESSION_COOKIE = 'cc_session';
const CSRF_COOKIE = 'cc_csrf';
const STAFF_ROLES = new Set(['STAFF', 'KITCHEN_STAFF', 'COUNTER_STAFF', 'CANTEEN_MANAGER', 'ADMIN', 'SUPER_ADMIN']);
const ADMIN_ROLES = new Set(['ADMIN', 'SUPER_ADMIN', 'CANTEEN_MANAGER']);

let seededOnce = false;

function randomHex(bytes = 16): string {
  return crypto.randomBytes(bytes).toString('hex');
}

function sha256(val: string): string {
  return crypto.createHash('sha256').update(val).digest('hex');
}

function hashPassword(password: string): string {
  const salt = randomHex(16);
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, stored: string): boolean {
  if (!stored || !stored.includes(':')) return false;
  const [salt, origHex] = stored.split(':');
  if (!salt || !origHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const orig = Buffer.from(origHex, 'hex');
    if (derived.length !== orig.length) return false;
    return crypto.timingSafeEqual(derived, orig);
  } catch {
    return false;
  }
}

function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

function canonicalHash(payload: unknown): string {
  const sortVal = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(sortVal);
    if (v && typeof v === 'object') {
      const out: Record<string, unknown> = {};
      for (const k of Object.keys(v as Record<string, unknown>).sort()) {
        out[k] = sortVal((v as Record<string, unknown>)[k]);
      }
      return out;
    }
    return v;
  };
  return sha256(JSON.stringify(sortVal(payload)));
}

function parseCookies(header: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      if (k) {
        try {
          out[k] = decodeURIComponent(v);
        } catch {
          out[k] = v;
        }
      }
    }
  }
  return out;
}

function getAllowedOrigins(env: Env): Set<string> {
  const allowed = new Set<string>([
    'https://crave-canteen.vercel.app',
    'https://cravecanteen.sundar48807.workers.dev',
    ...(env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean),
  ]);
  if (env.NODE_ENV !== 'production') {
    allowed.add('http://localhost:3000');
    allowed.add('http://localhost:5173');
    allowed.add('http://127.0.0.1:3000');
    allowed.add('http://127.0.0.1:5173');
  }
  return allowed;
}

function getCorsHeaders(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get('origin') || '';
  if (origin && getAllowedOrigins(env).has(origin)) {
    return {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Credentials': 'true',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-CSRF-Token, Idempotency-Key',
      Vary: 'Origin',
    };
  }
  return {};
}

function jsonResponse(data: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      ...headers,
    },
  });
}

function authCookiesHeaders(rawToken: string, csrfToken: string, maxAgeSec: number, isHttps: boolean): Headers {
  const h = new Headers();
  const sec = isHttps ? '; Secure' : '';
  h.append('Set-Cookie', `${SESSION_COOKIE}=${rawToken}; Path=/; Max-Age=${maxAgeSec}; HttpOnly; SameSite=Lax${sec}`);
  h.append('Set-Cookie', `${CSRF_COOKIE}=${csrfToken}; Path=/; Max-Age=${maxAgeSec}; SameSite=Lax${sec}`);
  return h;
}

function clearCookiesHeaders(): Headers {
  const h = new Headers();
  h.append('Set-Cookie', `${SESSION_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`);
  h.append('Set-Cookie', `${CSRF_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`);
  return h;
}

function paymentStatus(env: Env) {
  const keyId = (env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = (env.RAZORPAY_KEY_SECRET || '').trim();
  const currency = (env.RAZORPAY_CURRENCY || 'INR').trim().toUpperCase();
  if (!keyId || !keySecret) {
    return {
      status: 'DISABLED' as const,
      provider: 'RAZORPAY' as const,
      keyId: null,
      currency,
      message: 'Razorpay is DISABLED because RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET are not configured.',
    };
  }
  return {
    status: 'ACTIVE' as const,
    provider: 'RAZORPAY' as const,
    keyId,
    currency,
    message: 'Razorpay checkout is ACTIVE.',
  };
}

function mapUser(row: Record<string, unknown>) {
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

function mapFood(row: Record<string, unknown>) {
  const stockQuantity = Number(row.stock_quantity ?? 0);
  const reservedQuantity = Number(row.reserved_quantity ?? 0);
  const availableQuantity = Math.max(0, stockQuantity - reservedQuantity);
  const isAvailable = Boolean(row.is_available) && Boolean(row.is_active) && availableQuantity > 0;
  return {
    id: String(row.id),
    itemCode: row.item_code ? String(row.item_code) : null,
    name: String(row.name),
    description: String(row.description || ''),
    price: Number(row.price),
    categoryId: row.category_id ? String(row.category_id) : null,
    category: String(row.category_name),
    mealTime: String(row.meal_time || 'All Day'),
    foodType: String(row.food_type || 'Veg'),
    image: String(row.image_url || ''),
    imageUrl: String(row.image_url || ''),
    preparationTime: Number(row.preparation_time ?? 10),
    isAvailable,
    isActive: Boolean(row.is_active),
    isVegetarian: Boolean(row.is_vegetarian),
    stockQuantity,
    reservedQuantity,
    availableQuantity,
    lowStockThreshold: Number(row.low_stock_threshold ?? 5),
    unit: String(row.unit || 'portions'),
    version: Number(row.inv_version ?? 1),
    updatedAt: Number(row.updated_at),
  };
}

async function ensureSeeded(db: D1Database, env: Env): Promise<void> {
  if (seededOnce) return;
  const now = Date.now();

  const foodCount = await db.prepare('SELECT COUNT(*) as cnt FROM food_items').first<{ cnt: number }>();
  if ((foodCount?.cnt || 0) === 0) {
    const stmts: D1PreparedStatement[] = [];
    const seedCats = CATEGORIES.filter((c) => c !== 'ALL');
    seedCats.forEach((name, idx) => {
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      stmts.push(
        db
          .prepare('INSERT OR IGNORE INTO categories (id, name, slug, description, display_order, is_active, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 1, ?, ?)')
          .bind(`cat_${slug}`, name, slug, `${name} items`, idx + 1, now, now)
      );
    });

    for (const item of MENU_ITEMS) {
      const catName = item.category || 'Other';
      const catSlug = catName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const catId = `cat_${catSlug}`;
      const stockQty = Math.max(0, Number(item.stockQuantity ?? item.stock ?? 20));
      stmts.push(
        db
          .prepare('INSERT OR IGNORE INTO categories (id, name, slug, description, display_order, is_active, created_at, updated_at) VALUES (?, ?, ?, ?, 99, 1, ?, ?)')
          .bind(catId, catName, catSlug, `${catName} items`, now, now)
      );
      stmts.push(
        db
          .prepare(
            `INSERT OR IGNORE INTO food_items (id, item_code, name, description, price, category_id, category_name, meal_time, food_type, image_url, preparation_time, is_available, is_active, is_vegetarian, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .bind(
            item.id,
            item.itemCode || item.id.toUpperCase(),
            item.name,
            item.description || '',
            Number(item.price),
            catId,
            catName,
            item.mealTime || 'All Day',
            item.foodType || (item.isVegetarian ? 'Veg' : 'Non-Veg'),
            item.image || item.imageUrl || '',
            Number(item.preparationTime || item.estimatedTime || 10),
            item.isAvailable !== false && stockQty > 0 ? 1 : 0,
            item.isActive !== false ? 1 : 0,
            item.isVegetarian !== false ? 1 : 0,
            now,
            now
          )
      );
      stmts.push(
        db
          .prepare('INSERT OR IGNORE INTO inventory (food_item_id, stock_quantity, reserved_quantity, low_stock_threshold, unit, version, updated_at) VALUES (?, ?, 0, ?, ?, 1, ?)')
          .bind(item.id, stockQty, Number(item.lowStockThreshold || item.minimumStockLevel || 5), item.unit || 'portions', now)
      );
    }
    if (stmts.length > 0) await db.batch(stmts);
  }

  const userCount = await db.prepare('SELECT COUNT(*) as cnt FROM users').first<{ cnt: number }>();
  if ((userCount?.cnt || 0) === 0) {
    const pass = env.SEED_DEFAULT_PASSWORD || 'Crave@2026!';
    const defaultHash = hashPassword(pass);
    const seedUsers = [
      ['usr_admin_1', 'Canteen Admin', 'admin@cravecanteen.edu', defaultHash, 'role_admin', 'ADMIN', null, 'EMP-ADMIN-01', 'Administration', '+919000000001'],
      ['usr_staff_1', 'Kitchen Staff', 'kitchen@cravecanteen.edu', defaultHash, 'role_staff', 'STAFF', null, 'EMP-KITCHEN-01', 'Kitchen Operations', '+919000000002'],
      ['usr_faculty_1', 'Dr. Priya Nair', 'faculty@cravecanteen.edu', defaultHash, 'role_faculty', 'FACULTY', null, 'FAC-204', 'Computer Science', '+919000000003'],
      ['usr_student_1', 'Alex Chen', 'student@cravecanteen.edu', defaultHash, 'role_student', 'STUDENT', 'STU-2024-101', null, 'Computer Science', '+919000000004'],
    ];
    await db.batch(
      seedUsers.map((u) =>
        db
          .prepare(
            `INSERT OR IGNORE INTO users (id, name, email, password_hash, role_id, role_name, student_id, employee_id, department, phone_number, status, failed_login_attempts, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', 0, ?, ?)`
          )
          .bind(...u, now, now)
      )
    );
  }

  seededOnce = true;
}

async function logAudit(db: D1Database, entry: { actorId?: string | null; actorRole?: string | null; action: string; entityType: string; entityId?: string | null; details?: unknown; ip?: string | null }) {
  try {
    await db
      .prepare('INSERT INTO audit_logs (id, actor_id, actor_role, action, entity_type, entity_id, details_json, ip_address, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(`aud_${randomHex(8)}`, entry.actorId || null, entry.actorRole || null, entry.action, entry.entityType, entry.entityId || null, entry.details ? JSON.stringify(entry.details) : null, entry.ip || null, Date.now())
      .run();
  } catch {
    // ignore audit failure
  }
}

async function logWebhook(level: 'info' | 'warn' | 'error', event: string, details: Record<string, unknown>) {
  const entry = JSON.stringify({
    level,
    component: 'razorpay-webhook',
    event,
    timestamp: Date.now(),
    ...details,
  });
  if (level === 'error') console.error(entry);
  else if (level === 'warn') console.warn(entry);
  else console.log(entry);
}

async function syncFirestoreOrderPayment(
  env: Env,
  orderId: string,
  fields: {
    paymentStatus: string;
    paymentMethod?: string;
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
    refundStatus?: string;
    refundId?: string;
    updatedAt: number;
  }
): Promise<void> {
  const rawSa = (env.FIREBASE_SERVICE_ACCOUNT_JSON || '').trim();
  if (!rawSa) {
    await logWebhook('info', 'firebase_sync_skipped', { orderId, reason: 'FIREBASE_SERVICE_ACCOUNT_JSON not configured' });
    return;
  }

  try {
    const sa = JSON.parse(rawSa) as { project_id: string; client_email: string; private_key: string };
    if (!sa.project_id || !sa.client_email || !sa.private_key) return;

    const nowSec = Math.floor(Date.now() / 1000);
    const b64url = (obj: unknown) =>
      Buffer.from(JSON.stringify(obj)).toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');

    const header = b64url({ alg: 'RS256', typ: 'JWT' });
    const claim = b64url({
      iss: sa.client_email,
      scope: 'https://www.googleapis.com/auth/datastore',
      aud: 'https://oauth2.googleapis.com/token',
      iat: nowSec,
      exp: nowSec + 3600,
    });
    const signingInput = `${header}.${claim}`;
    const signer = crypto.createSign('RSA-SHA256');
    signer.update(signingInput);
    const jwtSig = signer.sign(sa.private_key, 'base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${signingInput}.${jwtSig}`,
    });
    const tokenData = (await tokenRes.json().catch(() => ({}))) as { access_token?: string };
    if (!tokenRes.ok || !tokenData.access_token) {
      await logWebhook('warn', 'firebase_auth_failed', { orderId, status: tokenRes.status });
      return;
    }

    const fsFields: Record<string, unknown> = {
      paymentStatus: { stringValue: fields.paymentStatus },
      updatedAt: { integerValue: String(fields.updatedAt) },
    };
    if (fields.paymentMethod) fsFields.paymentMethod = { stringValue: fields.paymentMethod };
    if (fields.razorpayOrderId) fsFields.razorpayOrderId = { stringValue: fields.razorpayOrderId };
    if (fields.razorpayPaymentId) fsFields.razorpayPaymentId = { stringValue: fields.razorpayPaymentId };
    if (fields.refundStatus) fsFields.refundStatus = { stringValue: fields.refundStatus };
    if (fields.refundId) fsFields.refundId = { stringValue: fields.refundId };

    const updateMask = Object.keys(fsFields)
      .map((k) => `updateMask.fieldPaths=${encodeURIComponent(k)}`)
      .join('&');

    const docUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(sa.project_id)}/databases/(default)/documents/orders/${encodeURIComponent(orderId)}?${updateMask}`;
    const patchRes = await fetch(docUrl, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ fields: fsFields }),
    });

    if (!patchRes.ok) {
      await logWebhook('warn', 'firebase_sync_patch_failed', { orderId, status: patchRes.status });
    } else {
      await logWebhook('info', 'firebase_sync_succeeded', { orderId, paymentStatus: fields.paymentStatus });
    }
  } catch (err: any) {
    await logWebhook('error', 'firebase_sync_error', { orderId, message: err?.message || 'Unknown error' });
  }
}

async function hydrateOrder(db: D1Database, row: Record<string, unknown>, includeTokens: boolean) {
  const orderId = String(row.id);
  const itemsRes = await db.prepare('SELECT * FROM order_items WHERE order_id = ?').bind(orderId).all();
  const eventsRes = await db.prepare('SELECT * FROM order_events WHERE order_id = ? ORDER BY created_at ASC').bind(orderId).all();

  let arrivalToken = null;
  let collectionToken = null;
  if (includeTokens) {
    const arr = await db.prepare('SELECT token_value, expires_at, used_at FROM arrival_tokens WHERE order_id = ?').bind(orderId).first();
    if (arr) arrivalToken = { token: String(arr.token_value), expiresAt: Number(arr.expires_at), usedAt: arr.used_at ? Number(arr.used_at) : null };
    const col = await db.prepare('SELECT token_value, expires_at, used_at FROM collection_tokens WHERE order_id = ?').bind(orderId).first();
    if (col) collectionToken = { token: String(col.token_value), expiresAt: Number(col.expires_at), usedAt: col.used_at ? Number(col.used_at) : null };
  }

  let parsedItemStatuses: Record<string, string> = {};
  for (const e of eventsRes.results || []) {
    const noteStr = e.note ? String(e.note) : '';
    if (noteStr.startsWith('{')) {
      try {
        const parsed = JSON.parse(noteStr);
        if (parsed?.type === 'ITEM_FULFILLMENT' && parsed.itemStatuses && typeof parsed.itemStatuses === 'object') {
          parsedItemStatuses = parsed.itemStatuses;
        }
      } catch {
        // ignore non-JSON notes
      }
    }
  }

  return {
    id: orderId,
    shortCode: String(row.short_code),
    userId: String(row.user_id),
    userName: String(row.user_name),
    userEmail: String(row.user_email),
    status: String(row.status),
    totalAmount: Number(row.total_amount),
    paymentStatus: String(row.payment_status),
    paymentMethod: String(row.payment_method),
    paymentProviderRef: row.payment_provider_ref ? String(row.payment_provider_ref) : null,
    razorpayOrderId: row.razorpay_order_id ? String(row.razorpay_order_id) : null,
    razorpayPaymentId: row.razorpay_payment_id ? String(row.razorpay_payment_id) : null,
    refundStatus: String(row.refund_status || 'NONE'),
    refundId: row.refund_id ? String(row.refund_id) : null,
    pickupTimeSlot: row.pickup_time_slot ? String(row.pickup_time_slot) : null,
    pickupLocation: String(row.pickup_location || 'Main Canteen Counter'),
    cancellationReason: row.cancellation_reason ? String(row.cancellation_reason) : null,
    version: Number(row.version),
    createdAt: Number(row.created_at),
    arrivedAt: row.arrived_at ? Number(row.arrived_at) : null,
    preparingAt: row.preparing_at ? Number(row.preparing_at) : null,
    readyAt: row.ready_at ? Number(row.ready_at) : null,
    collectedAt: row.collected_at ? Number(row.collected_at) : null,
    cancelledAt: row.cancelled_at ? Number(row.cancelled_at) : null,
    expiredAt: row.expired_at ? Number(row.expired_at) : null,
    expiresAt: Number(row.expires_at),
    updatedAt: Number(row.updated_at),
    items: (itemsRes.results || []).map((i) => {
      const fid = String(i.food_item_id);
      return {
        id: String(i.id),
        foodId: fid,
        name: String(i.item_name),
        price: Number(i.unit_price),
        quantity: Number(i.quantity),
        lineTotal: Number(i.line_total),
        itemStatus: parsedItemStatuses[fid] || String(row.status),
      };
    }),
    itemStatuses: parsedItemStatuses,
    arrivalToken,
    collectionToken,
    events: (eventsRes.results || []).map((e) => ({
      id: String(e.id),
      fromStatus: e.from_status ? String(e.from_status) : null,
      toStatus: String(e.to_status),
      actorId: e.actor_id ? String(e.actor_id) : null,
      actorRole: e.actor_role ? String(e.actor_role) : null,
      note: e.note ? String(e.note) : null,
      createdAt: Number(e.created_at),
    })),
  };
}

async function expireStaleOrders(db: D1Database, now = Date.now()) {
  const stale = await db.prepare("SELECT id, version FROM orders WHERE status = 'Booked' AND expires_at < ?").bind(now).all<{ id: string; version: number }>();
  for (const ord of stale.results || []) {
    const items = await db.prepare('SELECT food_item_id, quantity FROM order_items WHERE order_id = ?').bind(ord.id).all<{ food_item_id: string; quantity: number }>();
    const stmts: D1PreparedStatement[] = [];
    for (const item of items.results || []) {
      stmts.push(db.prepare('UPDATE inventory SET reserved_quantity = MAX(0, reserved_quantity - ?), version = version + 1, updated_at = ? WHERE food_item_id = ?').bind(item.quantity, now, item.food_item_id));
      stmts.push(db.prepare("INSERT INTO inventory_movements (id, food_item_id, delta_stock, delta_reserved, reason, reference_id, actor_id, created_at) VALUES (?, ?, 0, ?, 'ORDER_EXPIRED_RELEASE', ?, 'SYSTEM', ?)").bind(`mov_${randomHex(8)}`, item.food_item_id, -item.quantity, ord.id, now));
    }
    stmts.push(db.prepare("UPDATE orders SET status = 'Expired', expired_at = ?, version = version + 1, updated_at = ? WHERE id = ? AND status = 'Booked' AND version = ?").bind(now, now, ord.id, ord.version));
    stmts.push(db.prepare("INSERT INTO order_events (id, order_id, from_status, to_status, actor_id, actor_role, note, created_at) VALUES (?, ?, 'Booked', 'Expired', 'SYSTEM', 'SYSTEM', 'Arrival token expired; reserved stock released', ?)").bind(`evt_${randomHex(8)}`, ord.id, now));
    await db.batch(stmts);
  }
}

async function verifyAuth(req: Request, db: D1Database) {
  const cookies = parseCookies(req.headers.get('cookie'));
  const token = cookies[SESSION_COOKIE];
  if (!token) return null;
  const row = await db
    .prepare('SELECT s.id as session_id, s.csrf_token, s.expires_at, s.revoked_at, u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?')
    .bind(sha256(token))
    .first();
  if (!row) return null;
  if (row.revoked_at !== null && row.revoked_at !== undefined) return null;
  if (Number(row.expires_at) <= Date.now()) return null;
  if (row.status !== 'ACTIVE') return null;

  return {
    user: mapUser(row),
    rawToken: token,
    csrfToken: String(row.csrf_token),
    sessionId: String(row.session_id),
  };
}

function checkCsrf(req: Request, expectedCsrf: string): boolean {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method.toUpperCase())) return true;
  const hdr = req.headers.get('x-csrf-token') || '';
  return Boolean(hdr) && safeEqual(hdr, expectedCsrf);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const pathname = url.pathname;

    if (!pathname.startsWith('/api')) {
      return env.ASSETS.fetch(request);
    }

    const corsHeaders = getCorsHeaders(request, env);
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    const reqOrigin = request.headers.get('origin');
    const isWebhook = pathname === '/api/webhooks/razorpay' || pathname === '/api/payments/razorpay/webhook';
    if (!isWebhook && !['GET', 'HEAD', 'OPTIONS'].includes(request.method.toUpperCase()) && reqOrigin) {
      if (!getAllowedOrigins(env).has(reqOrigin)) {
        return jsonResponse({ error: 'Origin not allowed' }, 403);
      }
    }

    const db = env.DB;
    await ensureSeeded(db, env);
    const isHttps = url.protocol === 'https:';
    const ip = request.headers.get('cf-connecting-ip') || null;
    const tokenTtlMs = parseInt(env.TOKEN_TTL_MINUTES || '15', 10) * 60 * 1000;
    const sessionTtlMs = parseInt(env.SESSION_TTL_HOURS || '24', 10) * 60 * 60 * 1000;

    try {
      // Health
      if (pathname === '/api/health' && request.method === 'GET') {
        return jsonResponse({
          status: 'ok',
          environment: env.NODE_ENV || 'production',
          database: 'cloudflare-d1',
          paymentIntegration: paymentStatus(env).status,
          timestamp: Date.now(),
        });
      }

      // Payment status & webhook
      if (pathname === '/api/payments/status' && request.method === 'GET') {
        return jsonResponse(paymentStatus(env));
      }

      if ((pathname === '/api/webhooks/razorpay' || pathname === '/api/payments/razorpay/webhook') && request.method === 'POST') {
        const rawBody = await request.text();
        const sig = (request.headers.get('x-razorpay-signature') || '').trim();
        const webhookSecret = (env.RAZORPAY_WEBHOOK_SECRET || '').trim();

        if (!webhookSecret) {
          await logWebhook('error', 'webhook_secret_missing', { pathname });
          return jsonResponse({ error: 'Razorpay webhook secret is not configured' }, 503);
        }
        if (!sig) {
          await logWebhook('warn', 'webhook_signature_missing', { pathname });
          return jsonResponse({ error: 'Missing X-Razorpay-Signature header' }, 401);
        }

        const expected = crypto.createHmac('sha256', webhookSecret).update(rawBody).digest('hex');
        if (!safeEqual(expected, sig)) {
          await logWebhook('warn', 'webhook_signature_invalid', { pathname });
          return jsonResponse({ error: 'Invalid webhook signature' }, 401);
        }

        let payload: any;
        try {
          payload = JSON.parse(rawBody);
        } catch {
          await logWebhook('warn', 'webhook_invalid_json', { pathname });
          return jsonResponse({ error: 'Invalid JSON payload' }, 400);
        }

        const event = String(payload?.event || '');
        const payEntity = payload?.payload?.payment?.entity;
        const ordEntity = payload?.payload?.order?.entity;
        const refEntity = payload?.payload?.refund?.entity;

        const rzpOrderId = String(payEntity?.order_id || ordEntity?.id || '');
        const rzpPaymentId = String(payEntity?.id || refEntity?.payment_id || '');
        const payloadHash = sha256(rawBody);
        const headerEventId = (request.headers.get('x-razorpay-event-id') || '').trim();
        const eventKey = headerEventId || sha256(`${event}:${rzpOrderId}:${rzpPaymentId}:${payloadHash}`);

        const existingEvent = await db.prepare('SELECT id FROM webhook_events WHERE event_key = ?').bind(eventKey).first();
        if (existingEvent) {
          await logWebhook('info', 'webhook_duplicate_ignored', { event, eventKey, rzpOrderId });
          return jsonResponse({ received: true, duplicate: true, event }, 200);
        }

        const now = Date.now();
        let targetOrderId: string | null = null;

        if (event === 'payment.captured' && payEntity) {
          const payRow = await db.prepare('SELECT order_id, status FROM payments WHERE razorpay_order_id = ?').bind(rzpOrderId).first();
          targetOrderId = payRow ? String(payRow.order_id) : null;
          await db.batch([
            db.prepare("UPDATE payments SET status = 'CAPTURED', razorpay_payment_id = ?, verified_at = COALESCE(verified_at, ?), updated_at = ? WHERE razorpay_order_id = ? AND status != 'REFUNDED'").bind(rzpPaymentId, now, now, rzpOrderId),
            db.prepare("UPDATE orders SET payment_status = 'PAID', payment_method = 'RAZORPAY', payment_provider_ref = ?, razorpay_payment_id = ?, version = version + 1, updated_at = ? WHERE razorpay_order_id = ? AND payment_status != 'REFUNDED'").bind(rzpPaymentId, rzpPaymentId, now, rzpOrderId),
          ]);
          if (targetOrderId) {
            await syncFirestoreOrderPayment(env, targetOrderId, { paymentStatus: 'PAID', paymentMethod: 'RAZORPAY', razorpayOrderId: rzpOrderId, razorpayPaymentId: rzpPaymentId, updatedAt: now });
          } else if (rzpOrderId) {
            const wtx = await db.prepare("SELECT id, user_id, amount, status FROM wallet_transactions WHERE razorpay_order_id = ? AND status = 'PENDING'").bind(rzpOrderId).first<{ id: string; user_id: string; amount: number; status: string }>();
            if (wtx) {
              await db.batch([
                db.prepare("UPDATE wallet_transactions SET status = 'COMPLETED', razorpay_payment_id = ?, updated_at = ? WHERE id = ? AND status = 'PENDING'").bind(rzpPaymentId, now, wtx.id),
                db.prepare('INSERT INTO wallet_accounts (user_id, balance, updated_at) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET balance = balance + excluded.balance, updated_at = excluded.updated_at').bind(wtx.user_id, Number(wtx.amount), now),
              ]);
            }
          }
          await logWebhook('info', 'webhook_payment_captured', { orderId: targetOrderId, rzpOrderId, rzpPaymentId });
        } else if (event === 'order.paid' && (ordEntity || payEntity)) {
          const payRow = await db.prepare('SELECT order_id, status FROM payments WHERE razorpay_order_id = ?').bind(rzpOrderId).first();
          targetOrderId = payRow ? String(payRow.order_id) : null;
          await db.batch([
            db.prepare("UPDATE payments SET status = 'CAPTURED', razorpay_payment_id = COALESCE(NULLIF(?, ''), razorpay_payment_id), verified_at = COALESCE(verified_at, ?), updated_at = ? WHERE razorpay_order_id = ? AND status != 'REFUNDED'").bind(rzpPaymentId, now, now, rzpOrderId),
            db.prepare("UPDATE orders SET payment_status = 'PAID', payment_method = 'RAZORPAY', payment_provider_ref = COALESCE(NULLIF(?, ''), payment_provider_ref), razorpay_payment_id = COALESCE(NULLIF(?, ''), razorpay_payment_id), version = version + 1, updated_at = ? WHERE razorpay_order_id = ? AND payment_status != 'REFUNDED'").bind(rzpPaymentId, rzpPaymentId, now, rzpOrderId),
          ]);
          if (targetOrderId) {
            await syncFirestoreOrderPayment(env, targetOrderId, { paymentStatus: 'PAID', paymentMethod: 'RAZORPAY', razorpayOrderId: rzpOrderId, razorpayPaymentId: rzpPaymentId || undefined, updatedAt: now });
          }
          await logWebhook('info', 'webhook_order_paid', { orderId: targetOrderId, rzpOrderId, rzpPaymentId });
        } else if (event === 'payment.failed' && payEntity) {
          const reason = String(payEntity.error_description || payEntity.error_reason || 'Payment failed');
          const orderRow = await db.prepare('SELECT id, payment_status FROM orders WHERE razorpay_order_id = ?').bind(rzpOrderId).first();
          const payRow = await db.prepare('SELECT id, status FROM payments WHERE razorpay_order_id = ?').bind(rzpOrderId).first();
          targetOrderId = orderRow ? String(orderRow.id) : null;

          if (orderRow && (orderRow.payment_status === 'PAID' || orderRow.payment_status === 'REFUNDED' || payRow?.status === 'CAPTURED' || payRow?.status === 'REFUNDED')) {
            await logWebhook('warn', 'webhook_conflict_ignored', { event, orderId: targetOrderId, rzpOrderId, existingPaymentStatus: orderRow.payment_status });
          } else {
            await db.batch([
              db.prepare("UPDATE payments SET status = 'FAILED', failure_reason = ?, updated_at = ? WHERE razorpay_order_id = ? AND status NOT IN ('CAPTURED', 'REFUNDED')").bind(reason, now, rzpOrderId),
              db.prepare("UPDATE orders SET payment_status = 'FAILED', updated_at = ? WHERE razorpay_order_id = ? AND payment_status NOT IN ('PAID', 'REFUNDED')").bind(now, rzpOrderId),
            ]);
            if (targetOrderId) {
              await syncFirestoreOrderPayment(env, targetOrderId, { paymentStatus: 'FAILED', razorpayOrderId: rzpOrderId, updatedAt: now });
            }
            await logWebhook('info', 'webhook_payment_failed', { orderId: targetOrderId, rzpOrderId, reason });
          }
        } else if (event === 'refund.processed' && refEntity) {
          const refundId = String(refEntity.id || '');
          const orderRow = await db.prepare('SELECT id FROM orders WHERE razorpay_payment_id = ?').bind(rzpPaymentId).first();
          targetOrderId = orderRow ? String(orderRow.id) : null;
          await db.batch([
            db.prepare("UPDATE payments SET status = 'REFUNDED', refund_id = ?, updated_at = ? WHERE razorpay_payment_id = ?").bind(refundId, now, rzpPaymentId),
            db.prepare("UPDATE orders SET payment_status = 'REFUNDED', refund_status = 'PROCESSED', refund_id = ?, updated_at = ? WHERE razorpay_payment_id = ?").bind(refundId, now, rzpPaymentId),
          ]);
          if (targetOrderId) {
            await syncFirestoreOrderPayment(env, targetOrderId, { paymentStatus: 'REFUNDED', refundStatus: 'PROCESSED', refundId, updatedAt: now });
          }
          await logWebhook('info', 'webhook_refund_processed', { orderId: targetOrderId, rzpPaymentId, refundId });
        }

        await db
          .prepare('INSERT INTO webhook_events (id, event_key, event_type, razorpay_order_id, razorpay_payment_id, payload_hash, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
          .bind(`wh_${randomHex(8)}`, eventKey, event, rzpOrderId || null, rzpPaymentId || null, payloadHash, 'PROCESSED', now)
          .run();

        await logAudit(db, {
          actorId: 'RAZORPAY_WEBHOOK',
          actorRole: 'SYSTEM',
          action: `RAZORPAY_WEBHOOK_${event.toUpperCase()}`,
          entityType: 'payments',
          entityId: targetOrderId || rzpOrderId || null,
          details: { event, eventKey, rzpOrderId, rzpPaymentId },
          ip,
        });

        return jsonResponse({ received: true, duplicate: false, event }, 200);
      }

      // Auth: Register
      if (pathname === '/api/auth/register' && request.method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as any;
        const name = String(body.name || '').trim();
        const email = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '');
        if (name.length < 2 || name.length > 80) return jsonResponse({ error: 'Name must be between 2 and 80 characters' }, 400);
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return jsonResponse({ error: 'Valid email address is required' }, 400);
        if (password.length < 8) return jsonResponse({ error: 'Password must be at least 8 characters long' }, 400);

        const existing = await db.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
        if (existing) return jsonResponse({ error: 'An account with this email already exists' }, 409);

        const now = Date.now();
        const userId = `usr_${randomHex(8)}`;
        const rawToken = randomHex(32);
        const csrfToken = randomHex(24);
        const expiresAt = now + sessionTtlMs;

        await db.batch([
          db
            .prepare("INSERT INTO users (id, name, email, password_hash, role_id, role_name, student_id, employee_id, department, phone_number, status, failed_login_attempts, last_login_at, created_at, updated_at) VALUES (?, ?, ?, ?, 'role_student', 'STUDENT', ?, NULL, ?, ?, 'ACTIVE', 0, ?, ?, ?)")
            .bind(userId, name, email, hashPassword(password), body.studentId?.trim() || null, body.department?.trim() || null, body.phoneNumber?.trim() || null, now, now, now),
          db
            .prepare('INSERT INTO sessions (id, token_hash, user_id, csrf_token, expires_at, ip_address, user_agent, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
            .bind(`ses_${randomHex(8)}`, sha256(rawToken), userId, csrfToken, expiresAt, ip, request.headers.get('user-agent') || null, now),
        ]);

        const created = await db.prepare('SELECT * FROM users WHERE id = ?').bind(userId).first();
        await logAudit(db, { actorId: userId, actorRole: 'STUDENT', action: 'AUTH_REGISTER_STUDENT', entityType: 'users', entityId: userId, ip });
        const headers = authCookiesHeaders(rawToken, csrfToken, Math.floor(sessionTtlMs / 1000), isHttps);
        headers.set('Content-Type', 'application/json');
        return new Response(JSON.stringify({ user: mapUser(created!), csrfToken, paymentIntegration: paymentStatus(env) }), { status: 201, headers });
      }

      // Auth: Login
      if (pathname === '/api/auth/login' && request.method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as any;
        const email = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '');
        if (!email || !password) return jsonResponse({ error: 'Email and password are required' }, 400);

        const userRow = await db.prepare('SELECT * FROM users WHERE email = ?').bind(email).first();
        if (!userRow) return jsonResponse({ error: 'Invalid email or password' }, 401);
        if (userRow.status !== 'ACTIVE') return jsonResponse({ error: 'Account is not active' }, 403);

        const now = Date.now();
        if (userRow.locked_until && Number(userRow.locked_until) > now) {
          return jsonResponse({ error: 'Account temporarily locked due to multiple failed attempts' }, 423);
        }

        if (!verifyPassword(password, String(userRow.password_hash))) {
          const attempts = Number(userRow.failed_login_attempts || 0) + 1;
          const lockedUntil = attempts >= 5 ? now + 15 * 60 * 1000 : null;
          await db.prepare('UPDATE users SET failed_login_attempts = ?, locked_until = ?, updated_at = ? WHERE id = ?').bind(attempts, lockedUntil, now, String(userRow.id)).run();
          return jsonResponse({ error: 'Invalid email or password' }, 401);
        }

        const rawToken = randomHex(32);
        const csrfToken = randomHex(24);
        const expiresAt = now + sessionTtlMs;
        await db.batch([
          db.prepare('UPDATE users SET failed_login_attempts = 0, locked_until = NULL, last_login_at = ?, updated_at = ? WHERE id = ?').bind(now, now, String(userRow.id)),
          db.prepare('INSERT INTO sessions (id, token_hash, user_id, csrf_token, expires_at, ip_address, user_agent, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').bind(`ses_${randomHex(8)}`, sha256(rawToken), String(userRow.id), csrfToken, expiresAt, ip, request.headers.get('user-agent') || null, now),
        ]);

        await logAudit(db, { actorId: String(userRow.id), actorRole: String(userRow.role_name), action: 'AUTH_LOGIN_SUCCESS', entityType: 'users', entityId: String(userRow.id), ip });
        const headers = authCookiesHeaders(rawToken, csrfToken, Math.floor(sessionTtlMs / 1000), isHttps);
        headers.set('Content-Type', 'application/json');
        return new Response(JSON.stringify({ user: mapUser(userRow), csrfToken, paymentIntegration: paymentStatus(env) }), { status: 200, headers });
      }

      // Public Menu GET
      if (pathname === '/api/menu' && request.method === 'GET') {
        const auth = await verifyAuth(request, db);
        const includeInactive = url.searchParams.get('includeInactive') === 'true' && Boolean(auth && STAFF_ROLES.has(auth.user.role));
        const whereClause = includeInactive ? '' : 'WHERE f.is_active = 1';
        const res = await db
          .prepare(`SELECT f.*, i.stock_quantity, i.reserved_quantity, i.low_stock_threshold, i.unit, i.version as inv_version FROM food_items f JOIN inventory i ON i.food_item_id = f.id ${whereClause} ORDER BY f.category_name ASC, f.name ASC`)
          .all();
        return jsonResponse({ items: (res.results || []).map(mapFood) });
      }

      if (pathname === '/api/menu/categories' && request.method === 'GET') {
        const res = await db.prepare('SELECT * FROM categories ORDER BY display_order ASC, name ASC').all();
        return jsonResponse({ categories: res.results || [] });
      }

      // All remaining /api/* require authentication
      const auth = await verifyAuth(request, db);
      if (!auth) return jsonResponse({ error: 'Authentication required' }, 401);
      if (!checkCsrf(request, auth.csrfToken)) return jsonResponse({ error: 'Invalid or missing CSRF token' }, 403);

      // Auth: me, logout, profile, change-password
      if (pathname === '/api/auth/me' && request.method === 'GET') {
        return jsonResponse({ user: auth.user, csrfToken: auth.csrfToken, paymentIntegration: paymentStatus(env) });
      }

      if (pathname === '/api/auth/logout' && request.method === 'POST') {
        await db.prepare('UPDATE sessions SET revoked_at = ? WHERE token_hash = ? AND revoked_at IS NULL').bind(Date.now(), sha256(auth.rawToken)).run();
        const headers = clearCookiesHeaders();
        headers.set('Content-Type', 'application/json');
        return new Response(JSON.stringify({ success: true }), { status: 200, headers });
      }

      if (pathname === '/api/auth/profile' && request.method === 'PATCH') {
        const body = (await request.json().catch(() => ({}))) as any;
        const name = body.name !== undefined ? String(body.name).trim() : auth.user.name;
        if (name.length < 2 || name.length > 80) return jsonResponse({ error: 'Name must be between 2 and 80 characters' }, 400);
        await db
          .prepare('UPDATE users SET name = ?, phone_number = ?, department = ?, student_id = ?, employee_id = ?, updated_at = ? WHERE id = ?')
          .bind(name, body.phoneNumber ?? auth.user.phoneNumber ?? null, body.department ?? auth.user.department ?? null, body.studentId ?? auth.user.studentId ?? null, body.employeeId ?? auth.user.employeeId ?? null, Date.now(), auth.user.id)
          .run();
        const updated = await db.prepare('SELECT * FROM users WHERE id = ?').bind(auth.user.id).first();
        return jsonResponse({ user: mapUser(updated!) });
      }

      if (pathname === '/api/auth/change-password' && request.method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as any;
        if (!body.newPassword || String(body.newPassword).length < 8) return jsonResponse({ error: 'New password must be at least 8 characters' }, 400);
        const row = await db.prepare('SELECT password_hash FROM users WHERE id = ?').bind(auth.user.id).first<{ password_hash: string }>();
        if (!row || !verifyPassword(String(body.currentPassword || ''), row.password_hash)) return jsonResponse({ error: 'Current password is incorrect' }, 401);
        await db.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?').bind(hashPassword(String(body.newPassword)), Date.now(), auth.user.id).run();
        return jsonResponse({ success: true });
      }

      // Orders: list & create
      if (pathname === '/api/orders' && request.method === 'GET') {
        await expireStaleOrders(db);
        const isStaff = STAFF_ROLES.has(auth.user.role.toUpperCase());
        const isAdmin = ADMIN_ROLES.has(auth.user.role.toUpperCase());
        const res = isStaff
          ? await db.prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT 200').all()
          : await db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 100').bind(auth.user.id).all();
        const orders = await Promise.all((res.results || []).map((r) => hydrateOrder(db, r, isAdmin || String(r.user_id) === auth.user.id)));
        return jsonResponse({ orders });
      }

      if (pathname === '/api/orders' && request.method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as any;
        if (!Array.isArray(body.items) || body.items.length === 0) return jsonResponse({ error: 'Order must contain at least one item' }, 400);
        const qtyMap = new Map<string, number>();
        for (const item of body.items) {
          const fid = String(item?.foodId || '').trim();
          const q = Number(item?.quantity);
          if (!fid || !Number.isInteger(q) || q <= 0 || q > 50) return jsonResponse({ error: 'Invalid order item quantity' }, 400);
          qtyMap.set(fid, (qtyMap.get(fid) || 0) + q);
        }
        const normItems = Array.from(qtyMap.entries()).sort(([a], [b]) => a.localeCompare(b)).map(([foodId, quantity]) => ({ foodId, quantity }));
        const payloadHash = canonicalHash({ items: normItems, pickupTimeSlot: body.pickupTimeSlot || null });
        const idemKey = (request.headers.get('idempotency-key') || body.clientRequestId || `auto_${randomHex(12)}`).trim();

        const existingIdem = await db
          .prepare("SELECT payload_hash, response_json FROM idempotency_requests WHERE idempotency_key = ? AND user_id = ? AND endpoint = 'POST /api/orders'")
          .bind(idemKey, auth.user.id)
          .first<{ payload_hash: string; response_json: string }>();

        if (existingIdem) {
          if (existingIdem.payload_hash !== payloadHash) return jsonResponse({ error: 'Idempotency key reused with different payload' }, 409);
          return jsonResponse({ ...JSON.parse(existingIdem.response_json), replayed: true }, 200);
        }

        const now = Date.now();
        const expiresAt = now + tokenTtlMs;
        const orderId = `ORD-${now}-${randomHex(3).toUpperCase()}`;
        const shortCode = `CC-${randomHex(3).toUpperCase()}`;
        const reservedSoFar: Array<{ foodId: string; quantity: number; name: string; price: number; lineTotal: number }> = [];
        let totalAmount = 0;

        for (const it of normItems) {
          const fRow = await db.prepare('SELECT f.id, f.name, f.price, f.is_available, f.is_active, i.stock_quantity, i.reserved_quantity FROM food_items f JOIN inventory i ON i.food_item_id = f.id WHERE f.id = ?').bind(it.foodId).first();
          if (!fRow) {
            for (const r of reservedSoFar) await db.prepare('UPDATE inventory SET reserved_quantity = MAX(0, reserved_quantity - ?) WHERE food_item_id = ?').bind(r.quantity, r.foodId).run();
            return jsonResponse({ error: `Food item '${it.foodId}' not found` }, 404);
          }
          if (!fRow.is_active || !fRow.is_available) {
            for (const r of reservedSoFar) await db.prepare('UPDATE inventory SET reserved_quantity = MAX(0, reserved_quantity - ?) WHERE food_item_id = ?').bind(r.quantity, r.foodId).run();
            return jsonResponse({ error: `Food item '${String(fRow.name)}' is unavailable` }, 409);
          }
          const upd = await db.prepare('UPDATE inventory SET reserved_quantity = reserved_quantity + ?, version = version + 1, updated_at = ? WHERE food_item_id = ? AND (stock_quantity - reserved_quantity) >= ?').bind(it.quantity, now, it.foodId, it.quantity).run();
          if (!upd.meta?.changes) {
            for (const r of reservedSoFar) await db.prepare('UPDATE inventory SET reserved_quantity = MAX(0, reserved_quantity - ?) WHERE food_item_id = ?').bind(r.quantity, r.foodId).run();
            return jsonResponse({ error: `Insufficient stock for '${String(fRow.name)}'` }, 409);
          }
          const price = Number(fRow.price);
          const lineTotal = Math.round(price * it.quantity * 100) / 100;
          totalAmount = Math.round((totalAmount + lineTotal) * 100) / 100;
          reservedSoFar.push({ foodId: it.foodId, quantity: it.quantity, name: String(fRow.name), price, lineTotal });
        }

        const payStat = paymentStatus(env);
        const requestedWallet = body.paymentMethod === 'WALLET';
        const requestedCounter = body.paymentMethod === 'COUNTER';
        let initPayStatus = requestedCounter
          ? (payStat.status === 'ACTIVE' ? 'COUNTER' : 'NOT_INTEGRATED')
          : (payStat.status === 'ACTIVE' ? 'PENDING' : 'NOT_INTEGRATED');
        let initPayMethod = requestedCounter
          ? 'COUNTER'
          : (payStat.status === 'ACTIVE' ? 'RAZORPAY' : 'DISABLED');
        let providerRef: string | null = null;

        if (requestedWallet) {
          const wDeduct = await db
            .prepare('UPDATE wallet_accounts SET balance = balance - ?, updated_at = ? WHERE user_id = ? AND balance >= ?')
            .bind(totalAmount, now, auth.user.id, totalAmount)
            .run();
          if ((wDeduct.meta?.changes || 0) === 0) {
            for (const r of reservedSoFar) {
              await db.prepare('UPDATE inventory SET reserved_quantity = MAX(0, reserved_quantity - ?) WHERE food_item_id = ?').bind(r.quantity, r.foodId).run();
            }
            const acc = await db.prepare('SELECT balance FROM wallet_accounts WHERE user_id = ?').bind(auth.user.id).first<{ balance: number }>();
            const currentBal = Number(acc?.balance || 0);
            return jsonResponse(
              { error: `Insufficient wallet balance (available: ₹${currentBal.toFixed(2)}, required: ₹${totalAmount.toFixed(2)}).` },
              409
            );
          }
          initPayStatus = 'PAID';
          initPayMethod = 'WALLET';
          providerRef = `WALLET-${shortCode}`;
        }

        const arrToken = `ARR-${randomHex(6).toUpperCase()}`;
        const stmts: D1PreparedStatement[] = [
          db.prepare("INSERT INTO orders (id, short_code, user_id, user_name, user_email, status, total_amount, payment_status, payment_method, payment_provider_ref, pickup_time_slot, pickup_location, version, created_at, expires_at, updated_at) VALUES (?, ?, ?, ?, ?, 'Booked', ?, ?, ?, ?, ?, 'Main Canteen Counter', 1, ?, ?, ?)").bind(orderId, shortCode, auth.user.id, auth.user.name, auth.user.email, totalAmount, initPayStatus, initPayMethod, providerRef, body.pickupTimeSlot || null, now, expiresAt, now),
          db.prepare('INSERT INTO arrival_tokens (id, order_id, token_hash, token_value, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?)').bind(`arr_${randomHex(8)}`, orderId, sha256(arrToken), arrToken, expiresAt, now),
          db.prepare("INSERT INTO order_events (id, order_id, from_status, to_status, actor_id, actor_role, note, created_at) VALUES (?, ?, NULL, 'Booked', ?, ?, 'Order created and stock reserved', ?)").bind(`evt_${randomHex(8)}`, orderId, auth.user.id, auth.user.role, now),
        ];
        if (requestedWallet) {
          stmts.push(
            db.prepare("INSERT INTO wallet_transactions (id, user_id, type, amount, status, payment_method, description, created_at, updated_at) VALUES (?, ?, 'ORDER_PAYMENT', ?, 'COMPLETED', 'WALLET', ?, ?, ?)").bind(`wtx_${randomHex(8)}`, auth.user.id, totalAmount, `Order payment (${shortCode})`, now, now)
          );
        }
        for (const r of reservedSoFar) {
          stmts.push(db.prepare('INSERT INTO order_items (id, order_id, food_item_id, item_name, unit_price, quantity, line_total) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(`oi_${randomHex(8)}`, orderId, r.foodId, r.name, r.price, r.quantity, r.lineTotal));
          stmts.push(db.prepare("INSERT INTO inventory_movements (id, food_item_id, delta_stock, delta_reserved, reason, reference_id, actor_id, created_at) VALUES (?, ?, 0, ?, 'ORDER_RESERVATION', ?, ?, ?)").bind(`mov_${randomHex(8)}`, r.foodId, r.quantity, orderId, auth.user.id, now));
        }
        await db.batch(stmts);

        const orderRow = await db.prepare('SELECT * FROM orders WHERE id = ?').bind(orderId).first();
        const hydrated = await hydrateOrder(db, orderRow!, true);
        const respBody = { order: hydrated, replayed: false, payment: payStat };
        await db.prepare("INSERT INTO idempotency_requests (id, idempotency_key, user_id, endpoint, payload_hash, status_code, response_json, created_at) VALUES (?, ?, ?, 'POST /api/orders', ?, 201, ?, ?)").bind(`idem_${randomHex(8)}`, idemKey, auth.user.id, payloadHash, JSON.stringify(respBody), now).run();
        await logAudit(db, { actorId: auth.user.id, actorRole: auth.user.role, action: 'ORDER_CREATED', entityType: 'orders', entityId: orderId, details: { totalAmount }, ip });
        return jsonResponse(respBody, 201);
      }

      // Wallet endpoints
      if (pathname === '/api/wallet' && request.method === 'GET') {
        const acc = await db.prepare('SELECT balance FROM wallet_accounts WHERE user_id = ?').bind(auth.user.id).first<{ balance: number }>();
        const txs = await db
          .prepare('SELECT id, type, amount, status, payment_method as paymentMethod, razorpay_order_id as razorpayOrderId, razorpay_payment_id as razorpayPaymentId, description, created_at as createdAt FROM wallet_transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 50')
          .bind(auth.user.id)
          .all();
        return jsonResponse({ balance: Number(acc?.balance || 0), transactions: txs.results || [], gatewayStatus: paymentStatus(env) });
      }

      if (pathname === '/api/wallet/topup/create-order' && request.method === 'POST') {
        const payStat = paymentStatus(env);
        if (payStat.status !== 'ACTIVE') return jsonResponse({ error: payStat.message }, 503);
        const body = (await request.json().catch(() => ({}))) as any;
        const amount = Math.round(Number(body?.amount) * 100) / 100;
        if (!Number.isFinite(amount) || amount < 10 || amount > 10000) {
          return jsonResponse({ error: 'Top-up amount must be between ₹10 and ₹10,000.' }, 400);
        }
        const amountPaise = Math.round(amount * 100);
        const txId = `wtx_${randomHex(8)}`;
        const authHeader = Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString('base64');
        const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
          method: 'POST',
          headers: { Authorization: `Basic ${authHeader}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ amount: amountPaise, currency: payStat.currency, receipt: txId.slice(0, 40), notes: { purpose: 'WALLET_TOPUP', userId: auth.user.id } }),
        });
        const rzpData = (await rzpRes.json().catch(() => ({}))) as any;
        if (!rzpRes.ok || !rzpData?.id) return jsonResponse({ error: rzpData?.error?.description || 'Failed to create Razorpay wallet order' }, 502);

        const now = Date.now();
        await db
          .prepare("INSERT INTO wallet_transactions (id, user_id, type, amount, status, payment_method, razorpay_order_id, description, created_at, updated_at) VALUES (?, ?, 'TOPUP', ?, 'PENDING', 'RAZORPAY_UPI', ?, 'Wallet top-up via Razorpay', ?, ?)")
          .bind(txId, auth.user.id, amount, String(rzpData.id), now, now)
          .run();

        return jsonResponse({
          keyId: payStat.keyId,
          razorpayOrderId: String(rzpData.id),
          amountPaise,
          currency: payStat.currency,
          transactionId: txId,
          prefill: { name: auth.user.name, email: auth.user.email, contact: auth.user.phoneNumber || '' },
        });
      }

      if (pathname === '/api/wallet/topup/verify' && request.method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as any;
        const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = body;
        const keyId = (env.RAZORPAY_KEY_ID || '').trim();
        const keySecret = (env.RAZORPAY_KEY_SECRET || '').trim();
        if (!keyId || !keySecret || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
          return jsonResponse({ error: 'Missing wallet payment verification fields' }, 400);
        }
        const expected = crypto.createHmac('sha256', keySecret).update(`${razorpayOrderId}|${razorpayPaymentId}`).digest('hex');
        if (!safeEqual(expected, String(razorpaySignature))) return jsonResponse({ error: 'Invalid Razorpay signature' }, 400);

        const tx = await db.prepare('SELECT * FROM wallet_transactions WHERE razorpay_order_id = ? AND user_id = ?').bind(String(razorpayOrderId), auth.user.id).first<Record<string, unknown>>();
        if (!tx) return jsonResponse({ error: 'Wallet transaction not found' }, 404);
        if (tx.status === 'COMPLETED') {
          const acc = await db.prepare('SELECT balance FROM wallet_accounts WHERE user_id = ?').bind(auth.user.id).first<{ balance: number }>();
          return jsonResponse({ success: true, status: 'COMPLETED', balance: Number(acc?.balance || 0) });
        }

        const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
        const rzpPayRes = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(String(razorpayPaymentId))}`, {
          headers: { Authorization: `Basic ${authHeader}` },
        }).catch(() => null);
        const rzpPay = rzpPayRes && rzpPayRes.ok ? ((await rzpPayRes.json().catch(() => ({}))) as any) : null;
        const expectedPaise = Math.round(Number(tx.amount) * 100);
        const serverCaptured = Boolean(rzpPay && rzpPay.id === razorpayPaymentId && rzpPay.order_id === razorpayOrderId && Number(rzpPay.amount) === expectedPaise && rzpPay.status === 'captured');
        if (!serverCaptured) return jsonResponse({ success: true, status: 'PENDING', message: 'Awaiting Razorpay capture confirmation' });

        const now = Date.now();
        await db.batch([
          db.prepare("UPDATE wallet_transactions SET status = 'COMPLETED', razorpay_payment_id = ?, razorpay_signature = ?, updated_at = ? WHERE id = ? AND status = 'PENDING'").bind(String(razorpayPaymentId), String(razorpaySignature), now, String(tx.id)),
          db.prepare('INSERT INTO wallet_accounts (user_id, balance, updated_at) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET balance = balance + excluded.balance, updated_at = excluded.updated_at').bind(auth.user.id, Number(tx.amount), now),
        ]);
        const acc = await db.prepare('SELECT balance FROM wallet_accounts WHERE user_id = ?').bind(auth.user.id).first<{ balance: number }>();
        await logAudit(db, { actorId: auth.user.id, actorRole: auth.user.role, action: 'WALLET_TOPUP_COMPLETED', entityType: 'wallet_transactions', entityId: String(tx.id), details: { amount: Number(tx.amount), razorpayPaymentId }, ip });
        return jsonResponse({ success: true, status: 'COMPLETED', balance: Number(acc?.balance || 0) });
      }

      // Razorpay create-order & verify
      if (pathname === '/api/payments/razorpay/create-order' && request.method === 'POST') {
        const payStat = paymentStatus(env);
        if (payStat.status !== 'ACTIVE') return jsonResponse({ error: payStat.message }, 503);
        const body = (await request.json().catch(() => ({}))) as any;
        const orderRow = await db.prepare('SELECT * FROM orders WHERE id = ?').bind(String(body.orderId || '')).first();
        if (!orderRow) return jsonResponse({ error: 'Order not found' }, 404);
        if (String(orderRow.user_id) !== auth.user.id) return jsonResponse({ error: 'Forbidden' }, 403);
        if (orderRow.status !== 'Booked' || orderRow.payment_status === 'PAID') return jsonResponse({ error: 'Order is not eligible for payment' }, 409);

        const amountPaise = Math.round(Number(orderRow.total_amount) * 100);
        const existingPay = await db
          .prepare("SELECT razorpay_order_id, currency FROM payments WHERE order_id = ? AND status = 'CREATED' AND amount_paise = ? ORDER BY created_at DESC LIMIT 1")
          .bind(String(orderRow.id), amountPaise)
          .first<{ razorpay_order_id: string; currency: string }>();

        if (existingPay?.razorpay_order_id) {
          return jsonResponse({
            keyId: payStat.keyId,
            razorpayOrderId: existingPay.razorpay_order_id,
            amountPaise,
            currency: existingPay.currency || payStat.currency,
            orderId: String(orderRow.id),
            shortCode: String(orderRow.short_code),
            prefill: { name: auth.user.name, email: auth.user.email, contact: auth.user.phoneNumber || '' },
          });
        }

        const authHeader = Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString('base64');
        const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
          method: 'POST',
          headers: { Authorization: `Basic ${authHeader}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ amount: amountPaise, currency: payStat.currency, receipt: String(orderRow.short_code).slice(0, 40) }),
        });
        const rzpData = (await rzpRes.json().catch(() => ({}))) as any;
        if (!rzpRes.ok || !rzpData?.id) return jsonResponse({ error: rzpData?.error?.description || 'Failed to create Razorpay order' }, 502);

        const now = Date.now();
        await db.batch([
          db.prepare("INSERT INTO payments (id, order_id, user_id, provider, razorpay_order_id, amount_paise, currency, status, created_at, updated_at) VALUES (?, ?, ?, 'RAZORPAY', ?, ?, ?, 'CREATED', ?, ?)").bind(`pay_${randomHex(8)}`, String(orderRow.id), auth.user.id, rzpData.id, amountPaise, payStat.currency, now, now),
          db.prepare("UPDATE orders SET payment_method = 'RAZORPAY', payment_status = 'PENDING', razorpay_order_id = ?, updated_at = ? WHERE id = ?").bind(rzpData.id, now, String(orderRow.id)),
        ]);
        return jsonResponse({ keyId: payStat.keyId, razorpayOrderId: rzpData.id, amountPaise, currency: payStat.currency, orderId: String(orderRow.id), shortCode: String(orderRow.short_code), prefill: { name: auth.user.name, email: auth.user.email, contact: auth.user.phoneNumber || '' } });
      }

      if (pathname === '/api/payments/razorpay/verify' && request.method === 'POST') {
        const body = (await request.json().catch(() => ({}))) as any;
        const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = body;
        const keyId = (env.RAZORPAY_KEY_ID || '').trim();
        const keySecret = (env.RAZORPAY_KEY_SECRET || '').trim();
        if (!keyId || !keySecret || !orderId || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
          return jsonResponse({ error: 'Missing payment verification fields' }, 400);
        }
        const expected = crypto.createHmac('sha256', keySecret).update(`${razorpayOrderId}|${razorpayPaymentId}`).digest('hex');
        if (!safeEqual(expected, String(razorpaySignature))) return jsonResponse({ error: 'Invalid Razorpay signature' }, 400);

        const orderRow = await db.prepare('SELECT payment_status, total_amount FROM orders WHERE id = ? AND user_id = ?').bind(orderId, auth.user.id).first();
        if (!orderRow) return jsonResponse({ error: 'Order not found' }, 404);

        const expectedAmountPaise = Math.round(Number(orderRow.total_amount) * 100);
        let serverCaptured = orderRow.payment_status === 'PAID';

        if (!serverCaptured) {
          // Server-to-server authoritative check with Razorpay Payments API (never trust client status alone)
          const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
          const rzpPayRes = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(String(razorpayPaymentId))}`, {
            headers: { Authorization: `Basic ${authHeader}` },
          }).catch(() => null);
          if (rzpPayRes && rzpPayRes.ok) {
            const rzpPay = (await rzpPayRes.json().catch(() => ({}))) as any;
            if (
              rzpPay?.id === razorpayPaymentId &&
              rzpPay?.order_id === razorpayOrderId &&
              Number(rzpPay?.amount) === expectedAmountPaise &&
              rzpPay?.status === 'captured'
            ) {
              serverCaptured = true;
            }
          }
        }

        const now = Date.now();
        const nextOrderStatus = serverCaptured ? 'PAID' : 'PENDING';
        const nextPayStatus = serverCaptured ? 'CAPTURED' : 'CREATED';
        await db.batch([
          db
            .prepare("UPDATE payments SET razorpay_payment_id = ?, razorpay_signature = ?, status = CASE WHEN status = 'REFUNDED' THEN 'REFUNDED' ELSE ? END, verified_at = ?, updated_at = ? WHERE order_id = ? AND razorpay_order_id = ?")
            .bind(razorpayPaymentId, razorpaySignature, nextPayStatus, now, now, orderId, razorpayOrderId),
          db
            .prepare("UPDATE orders SET payment_method = 'RAZORPAY', payment_provider_ref = ?, razorpay_payment_id = ?, payment_status = CASE WHEN payment_status = 'REFUNDED' THEN 'REFUNDED' WHEN payment_status = 'PAID' THEN 'PAID' ELSE ? END, updated_at = ? WHERE id = ? AND user_id = ?")
            .bind(razorpayPaymentId, razorpayPaymentId, nextOrderStatus, now, orderId, auth.user.id),
        ]);

        if (serverCaptured) {
          await syncFirestoreOrderPayment(env, String(orderId), {
            paymentStatus: 'PAID',
            paymentMethod: 'RAZORPAY',
            razorpayOrderId: String(razorpayOrderId),
            razorpayPaymentId: String(razorpayPaymentId),
            updatedAt: now,
          });
        }

        return jsonResponse({ success: true, orderId, paymentStatus: nextOrderStatus, razorpayPaymentId });
      }

      if (pathname === '/api/orders/pos' && request.method === 'POST') {
        if (!ADMIN_ROLES.has(auth.user.role.toUpperCase())) return jsonResponse({ error: 'Forbidden' }, 403);
        const body = (await request.json().catch(() => ({}))) as any;
        if (!Array.isArray(body.items) || body.items.length === 0) return jsonResponse({ error: 'POS bill must contain at least one item' }, 400);

        const qtyMap = new Map<string, number>();
        for (const item of body.items) {
          const fid = String(item?.foodId || '').trim();
          const q = Number(item?.quantity);
          if (!fid || !Number.isInteger(q) || q <= 0 || q > 50) return jsonResponse({ error: 'Invalid POS item quantity' }, 400);
          qtyMap.set(fid, (qtyMap.get(fid) || 0) + q);
        }

        const paymentMethod = body.paymentMethod === 'COUNTER_UPI' ? 'COUNTER_UPI' : 'COUNTER_CASH';
        const fulfillmentMode = body.fulfillmentMode === 'INSTANT_HANDOVER' ? 'INSTANT_HANDOVER' : 'KITCHEN_QUEUE';
        const customerName = String(body.customerName || '').trim() || 'Walk-in Counter Customer';
        const notes = String(body.notes || '').trim();
        const now = Date.now();
        const ttlMin = Math.max(1, Number(env.TOKEN_TTL_MINUTES || 15));
        const expiresAt = now + ttlMin * 60 * 1000;
        const orderId = `ORD-${now}-${randomHex(3).toUpperCase()}`;
        const shortCode = `CC-${randomHex(3).toUpperCase()}`;

        let totalAmount = 0;
        const resolvedItems: Array<{ foodId: string; name: string; price: number; quantity: number; lineTotal: number }> = [];
        for (const [foodId, quantity] of qtyMap.entries()) {
          const row = await db
            .prepare('SELECT f.id, f.name, f.price, f.is_available, f.is_active, i.stock_quantity, i.reserved_quantity FROM food_items f JOIN inventory i ON i.food_item_id = f.id WHERE f.id = ?')
            .bind(foodId)
            .first<Record<string, unknown>>();
          if (!row) return jsonResponse({ error: `Food item '${foodId}' not found` }, 404);
          if (!row.is_active || !row.is_available) return jsonResponse({ error: `Food item '${String(row.name)}' is currently unavailable` }, 409);
          const avail = Number(row.stock_quantity) - Number(row.reserved_quantity);
          if (avail < quantity) return jsonResponse({ error: `Insufficient stock for '${String(row.name)}' (available: ${Math.max(0, avail)}).` }, 409);
          const price = Number(row.price);
          const lineTotal = Math.round(price * quantity * 100) / 100;
          totalAmount = Math.round((totalAmount + lineTotal) * 100) / 100;
          resolvedItems.push({ foodId, name: String(row.name), price, quantity, lineTotal });
        }

        const targetStatus = fulfillmentMode === 'INSTANT_HANDOVER' ? 'Collected' : 'Arrived';
        const collectedAt = fulfillmentMode === 'INSTANT_HANDOVER' ? now : null;
        const stmts: D1PreparedStatement[] = [
          db
            .prepare(
              `INSERT INTO orders (id, short_code, user_id, user_name, user_email, status, total_amount, payment_status, payment_method, payment_provider_ref, pickup_time_slot, pickup_location, cancellation_reason, version, created_at, arrived_at, collected_at, expires_at, updated_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, 'PAID', ?, ?, 'Counter Walk-in', 'POS Counter', ?, 1, ?, ?, ?, ?, ?)`
            )
            .bind(orderId, shortCode, auth.user.id, customerName, auth.user.email, targetStatus, totalAmount, paymentMethod, `POS-${shortCode}`, notes || null, now, now, collectedAt, expiresAt, now),
          db
            .prepare("INSERT INTO order_events (id, order_id, from_status, to_status, actor_id, actor_role, note, created_at) VALUES (?, ?, NULL, ?, ?, ?, ?, ?)")
            .bind(`evt_${randomHex(8)}`, orderId, targetStatus, auth.user.id, auth.user.role, `POS counter sale (${paymentMethod}, ${fulfillmentMode})`, now),
        ];

        for (const it of resolvedItems) {
          if (fulfillmentMode === 'INSTANT_HANDOVER') {
            stmts.push(
              db.prepare('UPDATE inventory SET stock_quantity = stock_quantity - ?, version = version + 1, updated_at = ? WHERE food_item_id = ? AND (stock_quantity - reserved_quantity) >= ?').bind(it.quantity, now, it.foodId, it.quantity),
              db.prepare("INSERT INTO inventory_movements (id, food_item_id, delta_stock, delta_reserved, reason, reference_id, actor_id, created_at) VALUES (?, ?, ?, 0, 'POS_SALE_COMPLETED', ?, ?, ?)").bind(`mov_${randomHex(8)}`, it.foodId, -it.quantity, orderId, auth.user.id, now)
            );
          } else {
            stmts.push(
              db.prepare('UPDATE inventory SET reserved_quantity = reserved_quantity + ?, version = version + 1, updated_at = ? WHERE food_item_id = ? AND (stock_quantity - reserved_quantity) >= ?').bind(it.quantity, now, it.foodId, it.quantity),
              db.prepare("INSERT INTO inventory_movements (id, food_item_id, delta_stock, delta_reserved, reason, reference_id, actor_id, created_at) VALUES (?, ?, 0, ?, 'POS_ORDER_RESERVE', ?, ?, ?)").bind(`mov_${randomHex(8)}`, it.foodId, it.quantity, orderId, auth.user.id, now)
            );
          }
          stmts.push(
            db.prepare('INSERT INTO order_items (id, order_id, food_item_id, item_name, unit_price, quantity, line_total) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(`oi_${randomHex(8)}`, orderId, it.foodId, it.name, it.price, it.quantity, it.lineTotal)
          );
        }

        await db.batch(stmts);
        await logAudit(db, {
          actorId: auth.user.id,
          actorRole: auth.user.role,
          action: 'POS_ORDER_CREATED',
          entityType: 'orders',
          entityId: orderId,
          details: { totalAmount, paymentMethod, fulfillmentMode },
          ip,
        });
        const orderRow = await db.prepare('SELECT * FROM orders WHERE id = ?').bind(orderId).first();
        return jsonResponse({ success: true, order: await hydrateOrder(db, orderRow!, true) }, 201);
      }

      if (pathname === '/api/orders/lookup' && request.method === 'GET') {
        if (!STAFF_ROLES.has(auth.user.role)) return jsonResponse({ error: 'Forbidden' }, 403);
        const rawRef = String(url.searchParams.get('ref') || '').trim();
        if (!rawRef) return jsonResponse({ error: 'Scan reference is required' }, 400);
        let candidate = rawRef;
        if (rawRef.toUpperCase().startsWith('CRAVE:BILL:')) {
          const parts = rawRef.split(':');
          candidate = (parts[2] || parts[3] || '').trim();
        }
        const upper = candidate.toUpperCase();
        let orderRow = await db.prepare('SELECT * FROM orders WHERE id = ?').bind(candidate).first<Record<string, unknown>>();
        if (!orderRow && /^CC-[A-Z0-9]{4,12}$/.test(upper)) {
          orderRow = await db.prepare('SELECT * FROM orders WHERE UPPER(short_code) = ?').bind(upper).first<Record<string, unknown>>();
        }
        if (!orderRow && upper.startsWith('ARR-')) {
          const arr = await db.prepare('SELECT order_id FROM arrival_tokens WHERE token_hash = ?').bind(sha256(upper)).first<{ order_id: string }>();
          if (arr) orderRow = await db.prepare('SELECT * FROM orders WHERE id = ?').bind(arr.order_id).first<Record<string, unknown>>();
        }
        if (!orderRow) return jsonResponse({ error: 'Order not found for scanned QR or reference.' }, 404);
        const isAdmin = ADMIN_ROLES.has(auth.user.role.toUpperCase());
        return jsonResponse({ order: await hydrateOrder(db, orderRow, isAdmin || String(orderRow.user_id) === auth.user.id) });
      }

      // Kitchen verification & transitions
      if (pathname === '/api/orders/verify-arrival' && request.method === 'POST') {
        if (!STAFF_ROLES.has(auth.user.role)) return jsonResponse({ error: 'Forbidden' }, 403);
        const body = (await request.json().catch(() => ({}))) as any;
        const rawTok = String(body.token || '').trim().toUpperCase();
        if (!rawTok) return jsonResponse({ error: 'Arrival token or order reference is required' }, 400);

        const now = Date.now();
        const isOrderRef = /^CC-[A-Z0-9]{4,12}$/.test(rawTok);
        let orderRow: Record<string, unknown> | null = null;
        let arrId: string | null = null;
        let verificationMode: 'ARRIVAL_TOKEN' | 'ORDER_REFERENCE' = 'ARRIVAL_TOKEN';

        if (isOrderRef) {
          verificationMode = 'ORDER_REFERENCE';
          const matched = await db.prepare('SELECT * FROM orders WHERE UPPER(short_code) = ?').bind(rawTok).all();
          const rows = (matched.results || []) as Array<Record<string, unknown>>;
          if (rows.length === 0) return jsonResponse({ error: 'Order not found or reference is invalid.' }, 404);
          if (rows.length > 1) return jsonResponse({ error: 'Ambiguous order reference; please use the full ARR-... token.' }, 409);
          orderRow = rows[0];
          const arr = await db.prepare('SELECT id FROM arrival_tokens WHERE order_id = ? AND used_at IS NULL').bind(String(orderRow.id)).first();
          arrId = arr ? String(arr.id) : null;
        } else {
          const arr = await db.prepare('SELECT * FROM arrival_tokens WHERE token_hash = ?').bind(sha256(rawTok)).first();
          if (!arr) return jsonResponse({ error: 'Invalid arrival token' }, 400);
          if (arr.used_at) return jsonResponse({ error: 'Arrival token already used' }, 409);
          if (Number(arr.expires_at) < now) return jsonResponse({ error: 'Arrival token expired' }, 410);
          arrId = String(arr.id);
          orderRow = (await db.prepare('SELECT * FROM orders WHERE id = ?').bind(String(arr.order_id)).first()) as Record<string, unknown> | null;
          if (!orderRow) return jsonResponse({ error: 'Order not found or reference is invalid.' }, 404);
        }

        const orderId = String(orderRow.id);
        if (orderRow.status !== 'Booked') {
          return jsonResponse({ error: `Cannot verify arrival for order in status '${String(orderRow.status)}'` }, 409);
        }
        if ((orderRow.payment_method === 'RAZORPAY' || orderRow.payment_status === 'FAILED') && orderRow.payment_status !== 'PAID') {
          return jsonResponse({ error: `Cannot verify arrival: online payment is not confirmed (${String(orderRow.payment_status)}).` }, 409);
        }

        const note =
          verificationMode === 'ORDER_REFERENCE'
            ? `Arrival verified via order reference ${rawTok}`
            : 'Arrival token verified';

        const stmts = [];
        if (arrId) {
          stmts.push(db.prepare('UPDATE arrival_tokens SET used_at = ?, used_by = ? WHERE id = ? AND used_at IS NULL').bind(now, auth.user.id, arrId));
        }
        stmts.push(
          db.prepare("UPDATE orders SET status = 'Arrived', arrived_at = ?, version = version + 1, updated_at = ? WHERE id = ? AND status = 'Booked'").bind(now, now, orderId),
          db.prepare("INSERT INTO order_events (id, order_id, from_status, to_status, actor_id, actor_role, note, created_at) VALUES (?, ?, 'Booked', 'Arrived', ?, ?, ?, ?)").bind(`evt_${randomHex(8)}`, orderId, auth.user.id, auth.user.role, note, now)
        );
        await db.batch(stmts);
        await logAudit(db, {
          actorId: auth.user.id,
          actorRole: auth.user.role,
          action: 'ORDER_ARRIVAL_VERIFIED',
          entityType: 'orders',
          entityId: orderId,
          details: { verificationMode, reference: rawTok },
          ip,
        });
        const updated = await db.prepare('SELECT * FROM orders WHERE id = ?').bind(orderId).first();
        return jsonResponse({ success: true, order: await hydrateOrder(db, updated!, false) });
      }

      if (pathname === '/api/orders/verify-collection' && request.method === 'POST') {
        if (!STAFF_ROLES.has(auth.user.role)) return jsonResponse({ error: 'Forbidden' }, 403);
        const body = (await request.json().catch(() => ({}))) as any;
        const rawTok = String(body.token || '').trim().toUpperCase();
        if (!rawTok) return jsonResponse({ error: 'Collection token is required' }, 400);
        const col = await db.prepare('SELECT * FROM collection_tokens WHERE token_hash = ?').bind(sha256(rawTok)).first();
        if (!col) return jsonResponse({ error: 'Invalid collection token' }, 400);
        if (col.used_at) return jsonResponse({ error: 'Collection token already used' }, 409);
        const now = Date.now();
        if (Number(col.expires_at) < now) return jsonResponse({ error: 'Collection token expired' }, 410);
        const orderId = String(col.order_id);
        const items = await db.prepare('SELECT food_item_id, quantity FROM order_items WHERE order_id = ?').bind(orderId).all<{ food_item_id: string; quantity: number }>();
        const stmts: D1PreparedStatement[] = [
          db.prepare('UPDATE collection_tokens SET used_at = ?, used_by = ? WHERE id = ? AND used_at IS NULL').bind(now, auth.user.id, String(col.id)),
          db.prepare("UPDATE orders SET status = 'Collected', collected_at = ?, version = version + 1, updated_at = ? WHERE id = ? AND status = 'Ready'").bind(now, now, orderId),
          db.prepare("INSERT INTO order_events (id, order_id, from_status, to_status, actor_id, actor_role, note, created_at) VALUES (?, ?, 'Ready', 'Collected', ?, ?, 'Collection verified', ?)").bind(`evt_${randomHex(8)}`, orderId, auth.user.id, auth.user.role, now),
        ];
        for (const it of items.results || []) {
          stmts.push(db.prepare('UPDATE inventory SET stock_quantity = MAX(0, stock_quantity - ?), reserved_quantity = MAX(0, reserved_quantity - ?), version = version + 1, updated_at = ? WHERE food_item_id = ?').bind(it.quantity, it.quantity, now, it.food_item_id));
        }
        await db.batch(stmts);
        const updated = await db.prepare('SELECT * FROM orders WHERE id = ?').bind(orderId).first();
        return jsonResponse({ success: true, order: await hydrateOrder(db, updated!, false) });
      }

      // Order-specific routes (/api/orders/:id/...)
      const ordMatch = pathname.match(/^\/api\/orders\/([^/]+)(?:\/(prepare|ready|cancel|reactivate|fulfill-items|accept-cash))?$/);
      if (ordMatch) {
        const orderId = decodeURIComponent(ordMatch[1]);
        const action = ordMatch[2];
        const orderRow = await db.prepare('SELECT * FROM orders WHERE id = ?').bind(orderId).first();
        if (!orderRow) return jsonResponse({ error: 'Order not found' }, 404);
        const isStaff = STAFF_ROLES.has(auth.user.role);

        if (!action && request.method === 'GET') {
          const isAdmin = ADMIN_ROLES.has(auth.user.role.toUpperCase());
          if (!isStaff && String(orderRow.user_id) !== auth.user.id) return jsonResponse({ error: 'Forbidden' }, 403);
          if (orderRow.status === 'Booked') {
            const existingArr = await db.prepare('SELECT id FROM arrival_tokens WHERE order_id = ?').bind(orderId).first();
            if (!existingArr) {
              const now = Date.now();
              const ttlMin = Math.max(1, Number(env.TOKEN_TTL_MINUTES || 15));
              const expiresAt = Number(orderRow.expires_at) || now + ttlMin * 60 * 1000;
              const rawArr = `ARR-${randomHex(6).toUpperCase()}`;
              await db
                .prepare('INSERT INTO arrival_tokens (id, order_id, token_hash, token_value, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?)')
                .bind(`arr_${randomHex(8)}`, orderId, sha256(rawArr), rawArr, expiresAt, now)
                .run();
            }
          }
          return jsonResponse({ order: await hydrateOrder(db, orderRow, isAdmin || String(orderRow.user_id) === auth.user.id) });
        }

        if (action === 'prepare' && request.method === 'POST') {
          if (!isStaff) return jsonResponse({ error: 'Forbidden' }, 403);
          if (orderRow.status !== 'Arrived') return jsonResponse({ error: 'Arrival must be verified first' }, 409);
          if (
            (orderRow.payment_method === 'RAZORPAY' || orderRow.payment_status === 'FAILED') &&
            orderRow.payment_status !== 'PAID'
          ) {
            return jsonResponse(
              { error: `Cannot start food preparation: online payment is not confirmed (${String(orderRow.payment_status)})` },
              409
            );
          }
          const now = Date.now();
          await db.batch([
            db.prepare("UPDATE orders SET status = 'Preparing', preparing_at = ?, version = version + 1, updated_at = ? WHERE id = ? AND status = 'Arrived'").bind(now, now, orderId),
            db.prepare("INSERT INTO order_events (id, order_id, from_status, to_status, actor_id, actor_role, note, created_at) VALUES (?, ?, 'Arrived', 'Preparing', ?, ?, 'Kitchen started preparation', ?)").bind(`evt_${randomHex(8)}`, orderId, auth.user.id, auth.user.role, now),
          ]);
          const updated = await db.prepare('SELECT * FROM orders WHERE id = ?').bind(orderId).first();
          return jsonResponse({ success: true, order: await hydrateOrder(db, updated!, false) });
        }

        if (action === 'ready' && request.method === 'POST') {
          if (!isStaff) return jsonResponse({ error: 'Forbidden' }, 403);
          if (orderRow.status !== 'Preparing') return jsonResponse({ error: 'Order must be Preparing' }, 409);
          const now = Date.now();
          const colToken = `COL-${randomHex(6).toUpperCase()}`;
          await db.batch([
            db.prepare("UPDATE orders SET status = 'Ready', ready_at = ?, version = version + 1, updated_at = ? WHERE id = ? AND status = 'Preparing'").bind(now, now, orderId),
            db.prepare('INSERT INTO collection_tokens (id, order_id, token_hash, token_value, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?)').bind(`col_${randomHex(8)}`, orderId, sha256(colToken), colToken, now + tokenTtlMs, now),
            db.prepare("INSERT INTO order_events (id, order_id, from_status, to_status, actor_id, actor_role, note, created_at) VALUES (?, ?, 'Preparing', 'Ready', ?, ?, 'Order ready and collection token issued', ?)").bind(`evt_${randomHex(8)}`, orderId, auth.user.id, auth.user.role, now),
          ]);
          const updated = await db.prepare('SELECT * FROM orders WHERE id = ?').bind(orderId).first();
          return jsonResponse({ success: true, order: await hydrateOrder(db, updated!, false) });
        }

        if (action === 'cancel' && request.method === 'POST') {
          if (!isStaff && String(orderRow.user_id) !== auth.user.id) return jsonResponse({ error: 'Forbidden' }, 403);
          if (orderRow.status !== 'Booked') return jsonResponse({ error: 'Cancellation only permitted before arrival' }, 409);
          const body = (await request.json().catch(() => ({}))) as any;
          const now = Date.now();
          const items = await db.prepare('SELECT food_item_id, quantity FROM order_items WHERE order_id = ?').bind(orderId).all<{ food_item_id: string; quantity: number }>();
          const stmts: D1PreparedStatement[] = [
            db.prepare("UPDATE orders SET status = 'Cancelled', cancelled_at = ?, cancellation_reason = ?, version = version + 1, updated_at = ? WHERE id = ? AND status = 'Booked'").bind(now, String(body.reason || 'Cancelled by user'), now, orderId),
            db.prepare("INSERT INTO order_events (id, order_id, from_status, to_status, actor_id, actor_role, note, created_at) VALUES (?, ?, 'Booked', 'Cancelled', ?, ?, 'Order cancelled', ?)").bind(`evt_${randomHex(8)}`, orderId, auth.user.id, auth.user.role, now),
          ];
          for (const it of items.results || []) {
            stmts.push(db.prepare('UPDATE inventory SET reserved_quantity = MAX(0, reserved_quantity - ?), version = version + 1, updated_at = ? WHERE food_item_id = ?').bind(it.quantity, now, it.food_item_id));
          }
          if (orderRow.payment_method === 'WALLET' && orderRow.payment_status === 'PAID') {
            const refundAmt = Number(orderRow.total_amount);
            const refundRef = `WREF-${String(orderRow.short_code)}`;
            stmts.push(
              db.prepare('INSERT INTO wallet_accounts (user_id, balance, updated_at) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET balance = balance + excluded.balance, updated_at = excluded.updated_at').bind(String(orderRow.user_id), refundAmt, now),
              db.prepare("INSERT INTO wallet_transactions (id, user_id, type, amount, status, payment_method, description, created_at, updated_at) VALUES (?, ?, 'REFUND', ?, 'COMPLETED', 'WALLET', ?, ?, ?)").bind(`wtx_${randomHex(8)}`, String(orderRow.user_id), refundAmt, `Refund for cancelled order ${String(orderRow.short_code)}`, now, now),
              db.prepare("UPDATE orders SET refund_status = 'PROCESSED', refund_id = ?, payment_status = 'REFUNDED', updated_at = ? WHERE id = ?").bind(refundRef, now, orderId)
            );
          }
          await db.batch(stmts);
          const updated = await db.prepare('SELECT * FROM orders WHERE id = ?').bind(orderId).first();
          return jsonResponse({ success: true, order: await hydrateOrder(db, updated!, String(orderRow.user_id) === auth.user.id || ADMIN_ROLES.has(auth.user.role.toUpperCase())) });
        }

        if (action === 'reactivate' && request.method === 'POST') {
          if (!ADMIN_ROLES.has(auth.user.role.toUpperCase())) return jsonResponse({ error: 'Forbidden' }, 403);
          if (orderRow.status !== 'Expired') {
            return jsonResponse({ error: `Only Expired orders can be reactivated (current status: '${String(orderRow.status)}')` }, 409);
          }

          const now = Date.now();
          const ttlMin = Math.max(1, Number(env.TOKEN_TTL_MINUTES || 15));
          const expiresAt = now + ttlMin * 60 * 1000;
          const itemsRes = await db.prepare('SELECT food_item_id, item_name, quantity FROM order_items WHERE order_id = ?').bind(orderId).all();
          const items = (itemsRes.results || []) as Array<{ food_item_id: string; item_name: string; quantity: number }>;

          for (const it of items) {
            const inv = await db.prepare('SELECT stock_quantity, reserved_quantity FROM inventory WHERE food_item_id = ?').bind(it.food_item_id).first<{ stock_quantity: number; reserved_quantity: number }>();
            const avail = inv ? Number(inv.stock_quantity) - Number(inv.reserved_quantity) : 0;
            if (avail < Number(it.quantity)) {
              return jsonResponse({ error: `Insufficient stock to reactivate order for '${it.item_name}'.` }, 409);
            }
          }

          const rawArr = `ARR-${randomHex(6).toUpperCase()}`;
          const stmts = items.flatMap((it) => [
            db.prepare('UPDATE inventory SET reserved_quantity = reserved_quantity + ?, version = version + 1, updated_at = ? WHERE food_item_id = ? AND (stock_quantity - reserved_quantity) >= ?').bind(it.quantity, now, it.food_item_id, it.quantity),
            db.prepare("INSERT INTO inventory_movements (id, food_item_id, delta_stock, delta_reserved, reason, reference_id, actor_id, created_at) VALUES (?, ?, 0, ?, 'ORDER_REACTIVATED_RESERVE', ?, ?, ?)").bind(`mov_${randomHex(8)}`, it.food_item_id, it.quantity, orderId, auth.user.id, now),
          ]);
          stmts.push(
            db.prepare("UPDATE orders SET status = 'Booked', expired_at = NULL, expires_at = ?, version = version + 1, updated_at = ? WHERE id = ? AND status = 'Expired'").bind(expiresAt, now, orderId),
            db.prepare('DELETE FROM arrival_tokens WHERE order_id = ? AND used_at IS NULL').bind(orderId),
            db.prepare('INSERT INTO arrival_tokens (id, order_id, token_hash, token_value, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?)').bind(`arr_${randomHex(8)}`, orderId, sha256(rawArr), rawArr, expiresAt, now),
            db.prepare("INSERT INTO order_events (id, order_id, from_status, to_status, actor_id, actor_role, note, created_at) VALUES (?, ?, 'Expired', 'Booked', ?, ?, 'Expired order reactivated by admin; stock re-reserved and new arrival token issued', ?)").bind(`evt_${randomHex(8)}`, orderId, auth.user.id, auth.user.role, now)
          );
          await db.batch(stmts);
          await logAudit(db, {
            actorId: auth.user.id,
            actorRole: auth.user.role,
            action: 'ORDER_REACTIVATED',
            entityType: 'orders',
            entityId: orderId,
            ip,
          });
          const updated = await db.prepare('SELECT * FROM orders WHERE id = ?').bind(orderId).first();
          return jsonResponse({ success: true, order: await hydrateOrder(db, updated!, true) });
        }

        if (action === 'fulfill-items' && request.method === 'POST') {
          if (!isStaff) return jsonResponse({ error: 'Forbidden' }, 403);
          const body = (await request.json().catch(() => ({}))) as any;
          const stages = ['Booked', 'Arrived', 'Preparing', 'Ready', 'Collected'] as const;
          const target = String(body.targetStatus || '') as (typeof stages)[number];
          const targetIdx = stages.indexOf(target);
          const itemIds: string[] = Array.isArray(body.itemIds) ? body.itemIds.map(String) : [];
          if (targetIdx <= 0) return jsonResponse({ error: 'Invalid target fulfillment status' }, 400);
          if (itemIds.length === 0) return jsonResponse({ error: 'Select at least one item to update' }, 400);

          const currentOrderStatus = String(orderRow.status);
          if (['Cancelled', 'Expired'].includes(currentOrderStatus)) {
            return jsonResponse({ error: `Cannot fulfill items on a ${currentOrderStatus} order` }, 409);
          }
          if ((orderRow.payment_method === 'RAZORPAY' || orderRow.payment_status === 'FAILED') && orderRow.payment_status !== 'PAID') {
            return jsonResponse({ error: `Cannot advance order: online payment is not confirmed (${String(orderRow.payment_status)}).` }, 409);
          }

          const hydratedBefore = await hydrateOrder(db, orderRow, false);
          const itemMap: Record<string, string> = { ...(hydratedBefore.itemStatuses || {}) };
          for (const it of hydratedBefore.items) {
            if (!itemMap[it.foodId]) itemMap[it.foodId] = currentOrderStatus;
          }
          const validFoodIds = new Set(hydratedBefore.items.map((i) => i.foodId));
          for (const fid of itemIds) {
            if (!validFoodIds.has(fid)) return jsonResponse({ error: `Item '${fid}' does not belong to this order` }, 400);
            const curIdx = stages.indexOf((itemMap[fid] || currentOrderStatus) as any);
            if (curIdx > targetIdx) continue;
            if (targetIdx - curIdx > 1 && currentOrderStatus === 'Booked' && target !== 'Arrived') {
              return jsonResponse({ error: 'Arrival must be verified before starting preparation' }, 409);
            }
            itemMap[fid] = target;
          }

          const now = Date.now();
          const stmts: D1PreparedStatement[] = [
            db
              .prepare('INSERT INTO order_events (id, order_id, from_status, to_status, actor_id, actor_role, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
              .bind(`evt_${randomHex(8)}`, orderId, currentOrderStatus, currentOrderStatus, auth.user.id, auth.user.role, JSON.stringify({ type: 'ITEM_FULFILLMENT', targetStatus: target, itemIds, itemStatuses: itemMap }), now),
          ];

          const minStageIdx = Math.min(...hydratedBefore.items.map((it) => Math.max(0, stages.indexOf((itemMap[it.foodId] || currentOrderStatus) as any))));
          const currentOrderIdx = stages.indexOf(currentOrderStatus as any);
          if (minStageIdx > currentOrderIdx) {
            const nextOrderStatus = stages[minStageIdx];
            if (nextOrderStatus === 'Arrived') {
              stmts.push(
                db.prepare('UPDATE arrival_tokens SET used_at = COALESCE(used_at, ?), used_by = COALESCE(used_by, ?) WHERE order_id = ?').bind(now, auth.user.id, orderId),
                db.prepare("UPDATE orders SET status = 'Arrived', arrived_at = COALESCE(arrived_at, ?), version = version + 1, updated_at = ? WHERE id = ?").bind(now, now, orderId)
              );
            } else if (nextOrderStatus === 'Preparing') {
              stmts.push(db.prepare("UPDATE orders SET status = 'Preparing', arrived_at = COALESCE(arrived_at, ?), preparing_at = COALESCE(preparing_at, ?), version = version + 1, updated_at = ? WHERE id = ?").bind(now, now, now, orderId));
            } else if (nextOrderStatus === 'Ready') {
              stmts.push(db.prepare("UPDATE orders SET status = 'Ready', arrived_at = COALESCE(arrived_at, ?), preparing_at = COALESCE(preparing_at, ?), ready_at = COALESCE(ready_at, ?), version = version + 1, updated_at = ? WHERE id = ?").bind(now, now, now, now, orderId));
              const existingCol = await db.prepare('SELECT id FROM collection_tokens WHERE order_id = ?').bind(orderId).first();
              if (!existingCol) {
                const rawCol = `COL-${randomHex(6).toUpperCase()}`;
                const ttlMin = Math.max(1, Number(env.TOKEN_TTL_MINUTES || 15));
                stmts.push(db.prepare('INSERT INTO collection_tokens (id, order_id, token_hash, token_value, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?)').bind(`col_${randomHex(8)}`, orderId, sha256(rawCol), rawCol, now + ttlMin * 60 * 1000, now));
              }
            } else if (nextOrderStatus === 'Collected') {
              stmts.push(db.prepare('UPDATE collection_tokens SET used_at = COALESCE(used_at, ?), used_by = COALESCE(used_by, ?) WHERE order_id = ?').bind(now, auth.user.id, orderId));
              for (const it of hydratedBefore.items) {
                stmts.push(
                  db.prepare('UPDATE inventory SET stock_quantity = MAX(0, stock_quantity - ?), reserved_quantity = MAX(0, reserved_quantity - ?), version = version + 1, updated_at = ? WHERE food_item_id = ?').bind(it.quantity, it.quantity, now, it.foodId)
                );
              }
              stmts.push(db.prepare("UPDATE orders SET status = 'Collected', arrived_at = COALESCE(arrived_at, ?), preparing_at = COALESCE(preparing_at, ?), ready_at = COALESCE(ready_at, ?), collected_at = COALESCE(collected_at, ?), version = version + 1, updated_at = ? WHERE id = ?").bind(now, now, now, now, now, orderId));
            }
            stmts.push(
              db.prepare('INSERT INTO order_events (id, order_id, from_status, to_status, actor_id, actor_role, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').bind(`evt_${randomHex(8)}`, orderId, currentOrderStatus, nextOrderStatus, auth.user.id, auth.user.role, `All items marked ${nextOrderStatus} via QR scanner`, now)
            );
          }

          await db.batch(stmts);
          await logAudit(db, { actorId: auth.user.id, actorRole: auth.user.role, action: 'ORDER_ITEMS_FULFILLED', entityType: 'orders', entityId: orderId, details: { targetStatus: target, itemIds }, ip });
          const updated = await db.prepare('SELECT * FROM orders WHERE id = ?').bind(orderId).first();
          return jsonResponse({ success: true, order: await hydrateOrder(db, updated!, ADMIN_ROLES.has(auth.user.role.toUpperCase()) || String(orderRow.user_id) === auth.user.id) });
        }

        if (action === 'accept-cash' && request.method === 'POST') {
          if (!STAFF_ROLES.has(auth.user.role)) return jsonResponse({ error: 'Forbidden' }, 403);
          const body = (await request.json().catch(() => ({}))) as any;
          if (body.expectedVersion !== undefined && Number(orderRow.version) !== body.expectedVersion) {
            return jsonResponse({ error: 'Order was modified concurrently. Please refresh.' }, 409);
          }
          const currentStatus = String(orderRow.status);
          if (['Cancelled', 'Expired', 'Payment Failed', 'Refunded'].includes(currentStatus)) {
            return jsonResponse({ error: `Cannot accept cash for ${currentStatus} order` }, 409);
          }
          const currentPayStatus = String(orderRow.payment_status || 'PENDING').toUpperCase();
          if (currentPayStatus === 'PAID') {
            return jsonResponse({ error: 'Order is already paid' }, 409);
          }
          const currentPayMethod = String(orderRow.payment_method || 'COUNTER').toUpperCase();
          if (!['COUNTER', 'COUNTER_CASH', 'CASH'].includes(currentPayMethod)) {
            return jsonResponse({ error: `Cash acceptance is only for counter/cash orders (current method: ${currentPayMethod})` }, 409);
          }
          const now = Date.now();
          const nextStatus = currentStatus === 'Booked' ? 'Arrived' : currentStatus;
          const stmts: D1PreparedStatement[] = [
            db.prepare(`
              UPDATE orders
              SET payment_method = 'COUNTER_CASH',
                  payment_status = 'PAID',
                  status = ?,
                  arrived_at = CASE WHEN status = 'Booked' THEN COALESCE(arrived_at, ?) ELSE arrived_at END,
                  version = version + 1,
                  updated_at = ?
              WHERE id = ?
            `).bind(nextStatus, now, now, orderId),
            db.prepare('INSERT INTO order_events (id, order_id, from_status, to_status, actor_id, actor_role, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').bind(`evt_${randomHex(8)}`, orderId, currentStatus, nextStatus, auth.user.id, auth.user.role, 'Counter cash accepted & order confirmed at POS', now),
          ];
          if (currentStatus === 'Booked') {
            stmts.push(
              db.prepare('UPDATE arrival_tokens SET used_at = COALESCE(used_at, ?) WHERE order_id = ?').bind(now, orderId)
            );
          }
          await db.batch(stmts);
          await logAudit(db, { actorId: auth.user.id, actorRole: auth.user.role, action: 'POS_CASH_ACCEPTED', entityType: 'orders', entityId: orderId, details: { totalAmount: Number(orderRow.total_amount), status: nextStatus }, ip });
          const updated = await db.prepare('SELECT * FROM orders WHERE id = ?').bind(orderId).first();
          return jsonResponse({ success: true, order: await hydrateOrder(db, updated!, ADMIN_ROLES.has(auth.user.role.toUpperCase()) || String(orderRow.user_id) === auth.user.id) });
        }
      }

      // Menu mutations (Staff/Admin)
      if (pathname === '/api/menu' && request.method === 'POST') {
        if (!STAFF_ROLES.has(auth.user.role)) return jsonResponse({ error: 'Forbidden' }, 403);
        const body = (await request.json().catch(() => ({}))) as any;
        const name = String(body.name || '').trim();
        const price = Number(body.price);
        const stockQuantity = Math.max(0, Math.floor(Number(body.stockQuantity ?? 0)));
        const category = String(body.category || 'Other').trim();
        if (!name || !Number.isFinite(price) || price < 0) return jsonResponse({ error: 'Valid name and price required' }, 400);
        const now = Date.now();
        const id = `food_${randomHex(6)}`;
        const catSlug = category.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        const catId = `cat_${catSlug}`;
        await db.batch([
          db.prepare('INSERT OR IGNORE INTO categories (id, name, slug, description, display_order, is_active, created_at, updated_at) VALUES (?, ?, ?, ?, 99, 1, ?, ?)').bind(catId, category, catSlug, `${category} items`, now, now),
          db.prepare("INSERT INTO food_items (id, item_code, name, description, price, category_id, category_name, meal_time, food_type, image_url, preparation_time, is_available, is_active, is_vegetarian, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, 'All Day', ?, ?, 10, ?, 1, ?, ?, ?)").bind(id, id.toUpperCase(), name, String(body.description || ''), price, catId, category, body.isVegetarian !== false ? 'Veg' : 'Non-Veg', String(body.imageUrl || ''), stockQuantity > 0 ? 1 : 0, body.isVegetarian !== false ? 1 : 0, now, now),
          db.prepare("INSERT INTO inventory (food_item_id, stock_quantity, reserved_quantity, low_stock_threshold, unit, version, updated_at) VALUES (?, ?, 0, 5, 'portions', 1, ?)").bind(id, stockQuantity, now),
        ]);
        const created = await db.prepare('SELECT f.*, i.stock_quantity, i.reserved_quantity, i.low_stock_threshold, i.unit, i.version as inv_version FROM food_items f JOIN inventory i ON i.food_item_id = f.id WHERE f.id = ?').bind(id).first();
        return jsonResponse({ item: mapFood(created!) }, 201);
      }

      const menuUpdateMatch = pathname.match(/^\/api\/menu\/([^/]+)$/);
      if (menuUpdateMatch && (request.method === 'PUT' || request.method === 'PATCH') && menuUpdateMatch[1] !== 'categories') {
        if (!STAFF_ROLES.has(auth.user.role)) return jsonResponse({ error: 'Forbidden' }, 403);
        const fid = decodeURIComponent(menuUpdateMatch[1]);
        const existing = await db.prepare('SELECT * FROM food_items WHERE id = ?').bind(fid).first<Record<string, unknown>>();
        if (!existing) return jsonResponse({ error: 'Food item not found' }, 404);
        const body = (await request.json().catch(() => ({}))) as any;
        const name = body.name !== undefined ? String(body.name).trim() : String(existing.name);
        const price = body.price !== undefined ? Number(body.price) : Number(existing.price);
        if (!name || !Number.isFinite(price) || price < 0) {
          return jsonResponse({ error: 'Valid name and price required' }, 400);
        }
        const category = body.category !== undefined ? String(body.category).trim() : String(existing.category_name);
        const catSlug = category.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        const catId = `cat_${catSlug}`;
        const description = body.description !== undefined ? String(body.description) : String(existing.description || '');
        const rawImage = body.imageUrl !== undefined ? body.imageUrl : body.image;
        const imageUrl = rawImage !== undefined ? String(rawImage).trim() : String(existing.image_url || '');
        const isVeg = body.isVegetarian !== undefined ? (body.isVegetarian ? 1 : 0) : Number(existing.is_vegetarian ?? 1);
        const foodType = isVeg ? 'Veg' : 'Non-Veg';
        const isAvail = body.isAvailable !== undefined ? (body.isAvailable ? 1 : 0) : Number(existing.is_available ?? 1);
        const now = Date.now();
        await db.batch([
          db.prepare('INSERT OR IGNORE INTO categories (id, name, slug, description, display_order, is_active, created_at, updated_at) VALUES (?, ?, ?, ?, 99, 1, ?, ?)').bind(catId, category, catSlug, `${category} items`, now, now),
          db.prepare('UPDATE food_items SET name = ?, description = ?, price = ?, category_id = ?, category_name = ?, food_type = ?, image_url = ?, is_available = ?, is_vegetarian = ?, updated_at = ? WHERE id = ?').bind(name, description, price, catId, category, foodType, imageUrl, isAvail, isVeg, now, fid),
        ]);
        const updated = await db.prepare('SELECT f.*, i.stock_quantity, i.reserved_quantity, i.low_stock_threshold, i.unit, i.version as inv_version FROM food_items f JOIN inventory i ON i.food_item_id = f.id WHERE f.id = ?').bind(fid).first();
        return jsonResponse({ item: mapFood(updated!) });
      }

      const stockMatch = pathname.match(/^\/api\/menu\/([^/]+)\/stock$/);
      if (stockMatch && request.method === 'POST') {
        if (!STAFF_ROLES.has(auth.user.role)) return jsonResponse({ error: 'Forbidden' }, 403);
        const fid = decodeURIComponent(stockMatch[1]);
        const body = (await request.json().catch(() => ({}))) as any;
        const inv = await db.prepare('SELECT * FROM inventory WHERE food_item_id = ?').bind(fid).first();
        if (!inv) return jsonResponse({ error: 'Inventory not found' }, 404);
        const nextStock = body.stockQuantity !== undefined ? Math.floor(Number(body.stockQuantity)) : Number(inv.stock_quantity) + Math.floor(Number(body.delta || 0));
        if (nextStock < 0 || nextStock < Number(inv.reserved_quantity)) return jsonResponse({ error: 'Invalid stock quantity' }, 409);
        const now = Date.now();
        await db.batch([
          db.prepare('UPDATE inventory SET stock_quantity = ?, version = version + 1, updated_at = ? WHERE food_item_id = ?').bind(nextStock, now, fid),
          db.prepare('UPDATE food_items SET is_available = ?, updated_at = ? WHERE id = ?').bind(nextStock - Number(inv.reserved_quantity) > 0 ? 1 : 0, now, fid),
        ]);
        const updated = await db.prepare('SELECT f.*, i.stock_quantity, i.reserved_quantity, i.low_stock_threshold, i.unit, i.version as inv_version FROM food_items f JOIN inventory i ON i.food_item_id = f.id WHERE f.id = ?').bind(fid).first();
        return jsonResponse({ item: mapFood(updated!) });
      }

      if (pathname === '/api/menu/inventory/movements' && request.method === 'GET') {
        if (!STAFF_ROLES.has(auth.user.role)) return jsonResponse({ error: 'Forbidden' }, 403);
        const res = await db.prepare('SELECT m.*, f.name as food_name FROM inventory_movements m LEFT JOIN food_items f ON f.id = m.food_item_id ORDER BY m.created_at DESC LIMIT 100').all();
        return jsonResponse({ movements: res.results || [] });
      }

      // Admin Dashboard, Users, Audit Logs
      if (pathname === '/api/admin/dashboard' && request.method === 'GET') {
        if (!ADMIN_ROLES.has(auth.user.role)) return jsonResponse({ error: 'Forbidden' }, 403);
        const o = await db.prepare("SELECT COUNT(*) as total, SUM(CASE WHEN status IN ('Booked','Arrived','Preparing','Ready') THEN 1 ELSE 0 END) as active, SUM(CASE WHEN status = 'Collected' THEN 1 ELSE 0 END) as completed, SUM(CASE WHEN status = 'Cancelled' THEN 1 ELSE 0 END) as cancelled, SUM(CASE WHEN status = 'Expired' THEN 1 ELSE 0 END) as expired FROM orders").first<Record<string, number>>();
        const i = await db.prepare('SELECT COUNT(*) as totalItems, SUM(CASE WHEN f.is_active = 1 AND (i.stock_quantity - i.reserved_quantity) > 0 THEN 1 ELSE 0 END) as availableItems, SUM(CASE WHEN (i.stock_quantity - i.reserved_quantity) <= 0 THEN 1 ELSE 0 END) as outOfStockItems, SUM(CASE WHEN (i.stock_quantity - i.reserved_quantity) > 0 AND (i.stock_quantity - i.reserved_quantity) <= i.low_stock_threshold THEN 1 ELSE 0 END) as lowStockItems FROM food_items f JOIN inventory i ON i.food_item_id = f.id').first<Record<string, number>>();
        const u = await db.prepare("SELECT COUNT(*) as total, SUM(CASE WHEN role_name IN ('STUDENT','FACULTY') THEN 1 ELSE 0 END) as customers, SUM(CASE WHEN role_name IN ('STAFF','KITCHEN_STAFF','COUNTER_STAFF','CANTEEN_MANAGER','ADMIN') THEN 1 ELSE 0 END) as staff FROM users").first<Record<string, number>>();
        const rev = await db.prepare(`
          SELECT
            COALESCE(SUM(CASE WHEN (payment_status = 'PAID' OR status = 'Collected') AND status NOT IN ('Cancelled', 'Expired', 'Refunded') AND payment_status NOT IN ('FAILED', 'REFUNDED') THEN total_amount ELSE 0 END), 0) as totalPaid,
            COALESCE(SUM(CASE WHEN (payment_status = 'PAID' OR status = 'Collected') AND status NOT IN ('Cancelled', 'Expired', 'Refunded') AND payment_status NOT IN ('FAILED', 'REFUNDED') AND UPPER(COALESCE(payment_method, 'COUNTER')) IN ('CASH', 'COUNTER_CASH', 'COUNTER') THEN total_amount ELSE 0 END), 0) as cash,
            COALESCE(SUM(CASE WHEN (payment_status = 'PAID' OR status = 'Collected') AND status NOT IN ('Cancelled', 'Expired', 'Refunded') AND payment_status NOT IN ('FAILED', 'REFUNDED') AND UPPER(COALESCE(payment_method, '')) IN ('UPI', 'COUNTER_UPI', 'RAZORPAY') THEN total_amount ELSE 0 END), 0) as upi,
            COALESCE(SUM(CASE WHEN (payment_status = 'PAID' OR status = 'Collected') AND status NOT IN ('Cancelled', 'Expired', 'Refunded') AND payment_status NOT IN ('FAILED', 'REFUNDED') AND UPPER(COALESCE(payment_method, '')) = 'WALLET' THEN total_amount ELSE 0 END), 0) as wallet,
            COALESCE(SUM(CASE WHEN (payment_status = 'PAID' OR status = 'Collected') AND status NOT IN ('Cancelled', 'Expired', 'Refunded') AND payment_status NOT IN ('FAILED', 'REFUNDED') AND UPPER(COALESCE(payment_method, 'COUNTER')) NOT IN ('CASH', 'COUNTER_CASH', 'COUNTER', 'UPI', 'COUNTER_UPI', 'RAZORPAY', 'WALLET') THEN total_amount ELSE 0 END), 0) as other,
            COALESCE(SUM(CASE WHEN payment_status NOT IN ('PAID', 'FAILED', 'REFUNDED') AND status NOT IN ('Cancelled', 'Expired', 'Collected', 'Refunded') THEN total_amount ELSE 0 END), 0) as pending
          FROM orders
        `).first<Record<string, number>>();
        return jsonResponse({
          orders: { total: Number(o?.total || 0), active: Number(o?.active || 0), completed: Number(o?.completed || 0), cancelled: Number(o?.cancelled || 0), expired: Number(o?.expired || 0) },
          revenue: {
            totalPaid: Number(rev?.totalPaid || 0),
            cash: Number(rev?.cash || 0),
            upi: Number(rev?.upi || 0),
            wallet: Number(rev?.wallet || 0),
            other: Number(rev?.other || 0),
            pending: Number(rev?.pending || 0),
          },
          inventory: { totalItems: Number(i?.totalItems || 0), availableItems: Number(i?.availableItems || 0), outOfStockItems: Number(i?.outOfStockItems || 0), lowStockItems: Number(i?.lowStockItems || 0) },
          users: { total: Number(u?.total || 0), customers: Number(u?.customers || 0), staff: Number(u?.staff || 0) },
          integrations: { payment: paymentStatus(env) },
        });
      }

      if (pathname === '/api/admin/audit-logs' && request.method === 'GET') {
        if (!ADMIN_ROLES.has(auth.user.role)) return jsonResponse({ error: 'Forbidden' }, 403);
        const res = await db.prepare('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 100').all();
        return jsonResponse({ logs: (res.results || []).map((r) => ({ ...r, details: r.details_json ? JSON.parse(String(r.details_json)) : null })) });
      }

      if (pathname === '/api/users' && request.method === 'GET') {
        if (!ADMIN_ROLES.has(auth.user.role)) return jsonResponse({ error: 'Forbidden' }, 403);
        const res = await db.prepare('SELECT id, name, email, role_name as role, student_id as studentId, employee_id as employeeId, department, phone_number as phoneNumber, status, last_login_at as lastLoginAt, created_at as createdAt, updated_at as updatedAt FROM users ORDER BY created_at DESC').all();
        return jsonResponse({ users: res.results || [] });
      }

      if (pathname === '/api/users' && request.method === 'POST') {
        if (!ADMIN_ROLES.has(auth.user.role)) return jsonResponse({ error: 'Forbidden' }, 403);
        const body = (await request.json().catch(() => ({}))) as any;
        const cleanName = String(body.name || '').trim();
        const cleanEmail = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '');
        const targetRole = String(body.role || 'STAFF').toUpperCase();
        const allowedRoles = new Set(['STUDENT', 'FACULTY', 'STAFF', 'KITCHEN_STAFF', 'CANTEEN_MANAGER', 'ADMIN']);

        if (!cleanName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
          return jsonResponse({ error: 'Valid name and email are required' }, 400);
        }
        if (password.length < 8) {
          return jsonResponse({ error: 'Password must be at least 8 characters' }, 400);
        }
        if (!allowedRoles.has(targetRole)) {
          return jsonResponse({ error: 'Invalid role specified' }, 400);
        }

        const existing = await db.prepare('SELECT id FROM users WHERE email = ?').bind(cleanEmail).first();
        if (existing) {
          return jsonResponse({ error: 'A user with this email already exists' }, 409);
        }

        const roleRow = await db.prepare('SELECT id FROM roles WHERE name = ?').bind(targetRole).first<{ id: string }>();
        if (!roleRow) {
          return jsonResponse({ error: 'Role does not exist' }, 400);
        }

        const now = Date.now();
        const id = `usr_${randomHex(8)}`;
        await db
          .prepare(
            `INSERT INTO users (id, name, email, password_hash, role_id, role_name, student_id, employee_id, department, phone_number, status, failed_login_attempts, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', 0, ?, ?)`
          )
          .bind(
            id,
            cleanName,
            cleanEmail,
            hashPassword(password),
            roleRow.id,
            targetRole,
            body.studentId || null,
            body.employeeId || null,
            body.department || null,
            body.phoneNumber || null,
            now,
            now
          )
          .run();

        await logAudit(db, {
          actorId: auth.user.id,
          actorRole: auth.user.role,
          action: 'ADMIN_USER_CREATED',
          entityType: 'users',
          entityId: id,
          details: { email: cleanEmail, role: targetRole },
          ip,
        });

        const created = await db
          .prepare('SELECT id, name, email, role_name as role, student_id as studentId, employee_id as employeeId, department, phone_number as phoneNumber, status, created_at as createdAt, updated_at as updatedAt FROM users WHERE id = ?')
          .bind(id)
          .first();
        return jsonResponse({ user: created }, 201);
      }

      const userStatusMatch = pathname.match(/^\/api\/users\/([^/]+)\/status$/);
      if (userStatusMatch && request.method === 'PATCH') {
        if (!ADMIN_ROLES.has(auth.user.role)) return jsonResponse({ error: 'Forbidden' }, 403);
        const targetId = decodeURIComponent(userStatusMatch[1]);
        const body = (await request.json().catch(() => ({}))) as any;
        const nextStatus = String(body.status || '').toUpperCase();
        if (!['ACTIVE', 'SUSPENDED', 'INACTIVE'].includes(nextStatus)) {
          return jsonResponse({ error: 'Invalid status' }, 400);
        }
        const now = Date.now();
        const upd = await db.prepare('UPDATE users SET status = ?, updated_at = ? WHERE id = ?').bind(nextStatus, now, targetId).run();
        if ((upd.meta?.changes || 0) === 0) return jsonResponse({ error: 'User not found' }, 404);
        await logAudit(db, {
          actorId: auth.user.id,
          actorRole: auth.user.role,
          action: 'ADMIN_USER_STATUS_UPDATED',
          entityType: 'users',
          entityId: targetId,
          details: { status: nextStatus },
          ip,
        });
        return jsonResponse({ success: true });
      }

      const userItemMatch = pathname.match(/^\/api\/users\/([^/]+)$/);
      if (userItemMatch && request.method === 'PATCH') {
        if (!ADMIN_ROLES.has(auth.user.role)) return jsonResponse({ error: 'Forbidden' }, 403);
        const targetId = decodeURIComponent(userItemMatch[1]);
        const body = (await request.json().catch(() => ({}))) as any;
        const cleanName = body.name !== undefined ? String(body.name).trim() : undefined;
        const cleanEmail = body.email !== undefined ? String(body.email).trim().toLowerCase() : undefined;
        const targetRole = body.role !== undefined ? String(body.role).toUpperCase() : undefined;
        const targetStatus = body.status !== undefined ? String(body.status).toUpperCase() : undefined;
        const allowedRoles = new Set(['STUDENT', 'FACULTY', 'STAFF', 'KITCHEN_STAFF', 'CANTEEN_MANAGER', 'ADMIN']);

        if (cleanName !== undefined && cleanName.length < 2) return jsonResponse({ error: 'Name must be at least 2 characters' }, 400);
        if (cleanEmail !== undefined && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) return jsonResponse({ error: 'Valid email is required' }, 400);
        if (targetRole !== undefined && !allowedRoles.has(targetRole)) return jsonResponse({ error: 'Invalid role specified' }, 400);
        if (targetStatus !== undefined && !['ACTIVE', 'SUSPENDED', 'INACTIVE'].includes(targetStatus)) return jsonResponse({ error: 'Invalid status' }, 400);
        if (body.password && String(body.password).length < 8) return jsonResponse({ error: 'Password must be at least 8 characters' }, 400);
        if (targetId === auth.user.id && targetStatus && targetStatus !== 'ACTIVE') {
          return jsonResponse({ error: 'You cannot suspend your own active admin account' }, 400);
        }

        const existing = await db.prepare('SELECT * FROM users WHERE id = ?').bind(targetId).first<Record<string, unknown>>();
        if (!existing) return jsonResponse({ error: 'User not found' }, 404);

        if (cleanEmail && cleanEmail !== String(existing.email).toLowerCase()) {
          const dup = await db.prepare('SELECT id FROM users WHERE email = ? AND id != ?').bind(cleanEmail, targetId).first();
          if (dup) return jsonResponse({ error: 'Another user with this email already exists' }, 409);
        }

        let roleId = String(existing.role_id);
        const nextRole = targetRole || String(existing.role_name);
        if (targetRole && targetRole !== String(existing.role_name)) {
          const roleRow = await db.prepare('SELECT id FROM roles WHERE name = ?').bind(targetRole).first<{ id: string }>();
          if (!roleRow) return jsonResponse({ error: 'Role does not exist' }, 400);
          roleId = roleRow.id;
        }

        const now = Date.now();
        const nextStatus = targetStatus || String(existing.status);
        const stmts = [
          db
            .prepare(
              `UPDATE users SET name = ?, email = ?, role_id = ?, role_name = ?, student_id = ?, employee_id = ?, department = ?, phone_number = ?, status = ?, updated_at = ? WHERE id = ?`
            )
            .bind(
              cleanName ?? String(existing.name),
              cleanEmail ?? String(existing.email),
              roleId,
              nextRole,
              body.studentId !== undefined ? (body.studentId || null) : existing.student_id,
              body.employeeId !== undefined ? (body.employeeId || null) : existing.employee_id,
              body.department !== undefined ? (body.department || null) : existing.department,
              body.phoneNumber !== undefined ? (body.phoneNumber || null) : existing.phone_number,
              nextStatus,
              now,
              targetId
            ),
        ];
        if (body.password && String(body.password).length >= 8) {
          stmts.push(db.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?').bind(hashPassword(String(body.password)), now, targetId));
        }
        if (nextStatus !== 'ACTIVE') {
          stmts.push(db.prepare('UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL').bind(now, targetId));
        }
        await db.batch(stmts);

        await logAudit(db, {
          actorId: auth.user.id,
          actorRole: auth.user.role,
          action: 'ADMIN_USER_UPDATED',
          entityType: 'users',
          entityId: targetId,
          details: { role: nextRole, status: nextStatus },
          ip,
        });

        const updated = await db
          .prepare('SELECT id, name, email, role_name as role, student_id as studentId, employee_id as employeeId, department, phone_number as phoneNumber, status, last_login_at as lastLoginAt, created_at as createdAt, updated_at as updatedAt FROM users WHERE id = ?')
          .bind(targetId)
          .first();
        return jsonResponse({ user: updated });
      }

      if (userItemMatch && request.method === 'DELETE') {
        if (!ADMIN_ROLES.has(auth.user.role)) return jsonResponse({ error: 'Forbidden' }, 403);
        const targetId = decodeURIComponent(userItemMatch[1]);
        if (targetId === auth.user.id) return jsonResponse({ error: 'You cannot delete your own active admin account' }, 400);

        const orderCount = await db.prepare('SELECT COUNT(*) as cnt FROM orders WHERE user_id = ?').bind(targetId).first<{ cnt: number }>();
        if ((orderCount?.cnt || 0) > 0) {
          return jsonResponse({ error: 'Cannot delete user with existing orders; suspend account instead.' }, 409);
        }

        const del = await db.prepare('DELETE FROM users WHERE id = ?').bind(targetId).run();
        if ((del.meta?.changes || 0) === 0) return jsonResponse({ error: 'User not found' }, 404);

        await logAudit(db, {
          actorId: auth.user.id,
          actorRole: auth.user.role,
          action: 'ADMIN_USER_DELETED',
          entityType: 'users',
          entityId: targetId,
          ip,
        });
        return jsonResponse({ success: true });
      }

      return jsonResponse({ error: 'API endpoint not found' }, 404);
    } catch (err: any) {
      return jsonResponse({ error: err?.message || 'Internal Server Error' }, 500);
    }
  },
};
