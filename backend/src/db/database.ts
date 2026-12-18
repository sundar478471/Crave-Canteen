import { DatabaseSync } from 'node:sqlite';
import fs from 'fs';
import path from 'path';
import { config } from '../config/env';
import { hashPassword } from '../utils/crypto';
import { MENU_ITEMS, CATEGORIES } from '../../../shared/constants/index.js';

let dbInstance: DatabaseSync | null = null;

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS roles (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  role_id TEXT NOT NULL REFERENCES roles(id),
  role_name TEXT NOT NULL,
  student_id TEXT,
  employee_id TEXT,
  department TEXT,
  phone_number TEXT,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'SUSPENDED', 'INACTIVE', 'PENDING')),
  failed_login_attempts INTEGER NOT NULL DEFAULT 0,
  locked_until INTEGER,
  last_login_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  csrf_token TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  revoked_at INTEGER,
  ip_address TEXT,
  user_agent TEXT,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE COLLATE NOCASE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS food_items (
  id TEXT PRIMARY KEY,
  item_code TEXT UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  price REAL NOT NULL CHECK (price >= 0),
  category_id TEXT REFERENCES categories(id),
  category_name TEXT NOT NULL,
  meal_time TEXT DEFAULT 'All Day',
  food_type TEXT DEFAULT 'Veg',
  image_url TEXT NOT NULL DEFAULT '',
  preparation_time INTEGER NOT NULL DEFAULT 10,
  is_available INTEGER NOT NULL DEFAULT 1,
  is_active INTEGER NOT NULL DEFAULT 1,
  is_vegetarian INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS inventory (
  food_item_id TEXT PRIMARY KEY REFERENCES food_items(id) ON DELETE CASCADE,
  stock_quantity INTEGER NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  reserved_quantity INTEGER NOT NULL DEFAULT 0 CHECK (reserved_quantity >= 0),
  low_stock_threshold INTEGER NOT NULL DEFAULT 5 CHECK (low_stock_threshold >= 0),
  unit TEXT NOT NULL DEFAULT 'portions',
  version INTEGER NOT NULL DEFAULT 1,
  updated_at INTEGER NOT NULL,
  CHECK (reserved_quantity <= stock_quantity)
);

CREATE TABLE IF NOT EXISTS inventory_movements (
  id TEXT PRIMARY KEY,
  food_item_id TEXT NOT NULL REFERENCES food_items(id) ON DELETE CASCADE,
  delta_stock INTEGER NOT NULL DEFAULT 0,
  delta_reserved INTEGER NOT NULL DEFAULT 0,
  reason TEXT NOT NULL,
  reference_id TEXT,
  actor_id TEXT,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  short_code TEXT NOT NULL UNIQUE,
  user_id TEXT NOT NULL REFERENCES users(id),
  user_name TEXT NOT NULL,
  user_email TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Booked', 'Arrived', 'Preparing', 'Ready', 'Collected', 'Cancelled', 'Expired')),
  total_amount REAL NOT NULL CHECK (total_amount >= 0),
  payment_status TEXT NOT NULL DEFAULT 'NOT_INTEGRATED',
  payment_method TEXT NOT NULL DEFAULT 'NOT_INTEGRATED',
  payment_provider_ref TEXT,
  pickup_time_slot TEXT,
  pickup_location TEXT DEFAULT 'Main Canteen Counter',
  cancellation_reason TEXT,
  version INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  arrived_at INTEGER,
  preparing_at INTEGER,
  ready_at INTEGER,
  collected_at INTEGER,
  cancelled_at INTEGER,
  expired_at INTEGER,
  expires_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  food_item_id TEXT NOT NULL REFERENCES food_items(id),
  item_name TEXT NOT NULL,
  unit_price REAL NOT NULL CHECK (unit_price >= 0),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  line_total REAL NOT NULL CHECK (line_total >= 0)
);

CREATE TABLE IF NOT EXISTS arrival_tokens (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  token_value TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  used_at INTEGER,
  used_by TEXT REFERENCES users(id),
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS collection_tokens (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  token_value TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  used_at INTEGER,
  used_by TEXT REFERENCES users(id),
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS order_events (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  from_status TEXT,
  to_status TEXT NOT NULL,
  actor_id TEXT,
  actor_role TEXT,
  note TEXT,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS idempotency_requests (
  id TEXT PRIMARY KEY,
  idempotency_key TEXT NOT NULL,
  user_id TEXT NOT NULL,
  endpoint TEXT NOT NULL,
  payload_hash TEXT NOT NULL,
  status_code INTEGER NOT NULL,
  response_json TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE(idempotency_key, user_id, endpoint)
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  actor_id TEXT,
  actor_role TEXT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  details_json TEXT,
  ip_address TEXT,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS redeemed_vouchers (
  token_key TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  redeemed_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id),
  provider TEXT NOT NULL DEFAULT 'RAZORPAY',
  razorpay_order_id TEXT UNIQUE,
  razorpay_payment_id TEXT UNIQUE,
  razorpay_signature TEXT,
  amount_paise INTEGER NOT NULL CHECK (amount_paise > 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  status TEXT NOT NULL CHECK (status IN ('CREATED', 'CAPTURED', 'FAILED', 'REFUND_PENDING', 'REFUNDED')),
  refund_id TEXT,
  failure_reason TEXT,
  verified_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_sessions_token_hash ON sessions(token_hash);
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_events_order_id ON order_events(order_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payments_order_id ON payments(order_id);

CREATE TABLE IF NOT EXISTS webhook_events (
  id TEXT PRIMARY KEY,
  event_key TEXT NOT NULL UNIQUE,
  event_type TEXT NOT NULL,
  razorpay_order_id TEXT,
  razorpay_payment_id TEXT,
  payload_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PROCESSED',
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS wallet_accounts (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  balance REAL NOT NULL DEFAULT 0 CHECK (balance >= 0),
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS wallet_transactions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('TOPUP', 'ORDER_PAYMENT', 'REFUND')),
  amount REAL NOT NULL CHECK (amount > 0),
  status TEXT NOT NULL CHECK (status IN ('PENDING', 'COMPLETED', 'FAILED')),
  payment_method TEXT,
  razorpay_order_id TEXT UNIQUE,
  razorpay_payment_id TEXT,
  razorpay_signature TEXT,
  description TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
`;

function ensureOrderPaymentColumns(db: DatabaseSync): void {
  const cols = db.prepare('PRAGMA table_info(orders)').all() as Array<{ name: string }>;
  const existing = new Set(cols.map((c) => c.name));
  const additions: Array<[string, string]> = [
    ['razorpay_order_id', 'TEXT'],
    ['razorpay_payment_id', 'TEXT'],
    ['refund_status', "TEXT NOT NULL DEFAULT 'NONE'"],
    ['refund_id', 'TEXT'],
  ];
  for (const [colName, colDef] of additions) {
    if (!existing.has(colName)) {
      db.exec(`ALTER TABLE orders ADD COLUMN ${colName} ${colDef};`);
    }
  }
}

export function initDatabase(customPath?: string): DatabaseSync {
  if (dbInstance) {
    return dbInstance;
  }

  const targetPath = customPath || config.databasePath;
  if (targetPath !== ':memory:') {
    const dir = path.dirname(targetPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  const db = new DatabaseSync(targetPath);
  if (targetPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
  }
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA busy_timeout = 5000;');
  db.exec(SCHEMA_SQL);
  ensureOrderPaymentColumns(db);

  seedInitialData(db);
  dbInstance = db;
  return db;
}

export function getDb(): DatabaseSync {
  if (!dbInstance) {
    return initDatabase();
  }
  return dbInstance;
}

export function closeDatabase(): void {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

/**
 * Executes a callback inside an IMMEDIATE SQLite transaction for atomic concurrency safety.
 */
export function runTransaction<T>(fn: (db: DatabaseSync) => T): T {
  const db = getDb();
  db.exec('BEGIN IMMEDIATE;');
  try {
    const result = fn(db);
    db.exec('COMMIT;');
    return result;
  } catch (err) {
    try {
      db.exec('ROLLBACK;');
    } catch {
      // ignore rollback error if connection closed
    }
    throw err;
  }
}

function seedInitialData(db: DatabaseSync): void {
  const now = Date.now();

  const roleCount = db.prepare('SELECT COUNT(*) as cnt FROM roles').get() as { cnt: number };
  if (roleCount.cnt === 0) {
    const insertRole = db.prepare(
      'INSERT INTO roles (id, name, description, created_at) VALUES (?, ?, ?, ?)'
    );
    const roles = [
      ['role_student', 'STUDENT', 'Campus student ordering account', now],
      ['role_faculty', 'FACULTY', 'Campus faculty ordering account', now],
      ['role_staff', 'STAFF', 'Kitchen counter staff', now],
      ['role_kitchen_staff', 'KITCHEN_STAFF', 'Kitchen preparation staff', now],
      ['role_canteen_manager', 'CANTEEN_MANAGER', 'Canteen manager', now],
      ['role_admin', 'ADMIN', 'System administrator', now],
    ];
    for (const r of roles) {
      insertRole.run(...r);
    }
  }

  const catCount = db.prepare('SELECT COUNT(*) as cnt FROM categories').get() as { cnt: number };
  if (catCount.cnt === 0) {
    const insertCat = db.prepare(
      'INSERT OR IGNORE INTO categories (id, name, slug, description, display_order, is_active, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 1, ?, ?)'
    );
    const seedCats = CATEGORIES.filter((c) => c !== 'ALL');
    seedCats.forEach((name, idx) => {
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      insertCat.run(`cat_${slug}`, name, slug, `${name} items`, idx + 1, now, now);
    });
  }

  const foodCount = db.prepare('SELECT COUNT(*) as cnt FROM food_items').get() as { cnt: number };
  if (foodCount.cnt === 0) {
    const insertFood = db.prepare(`
      INSERT OR IGNORE INTO food_items (
        id, item_code, name, description, price, category_id, category_name,
        meal_time, food_type, image_url, preparation_time, is_available, is_active,
        is_vegetarian, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertInv = db.prepare(`
      INSERT OR IGNORE INTO inventory (
        food_item_id, stock_quantity, reserved_quantity, low_stock_threshold, unit, version, updated_at
      ) VALUES (?, ?, 0, ?, ?, 1, ?)
    `);
    const insertCatIfMissing = db.prepare(
      'INSERT OR IGNORE INTO categories (id, name, slug, description, display_order, is_active, created_at, updated_at) VALUES (?, ?, ?, ?, 99, 1, ?, ?)'
    );

    for (const item of MENU_ITEMS) {
      const catName = item.category || 'Other';
      const catSlug = catName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const catId = `cat_${catSlug}`;
      insertCatIfMissing.run(catId, catName, catSlug, `${catName} items`, now, now);

      const stockQty = Math.max(0, Number(item.stockQuantity ?? item.stock ?? 20));
      insertFood.run(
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
      );

      insertInv.run(
        item.id,
        stockQty,
        Number(item.lowStockThreshold || item.minimumStockLevel || 5),
        item.unit || 'portions',
        now
      );
    }
  }

  const userCount = db.prepare('SELECT COUNT(*) as cnt FROM users').get() as { cnt: number };
  if (userCount.cnt === 0) {
    const defaultPass = process.env.SEED_DEFAULT_PASSWORD || 'Crave@2026!';
    const insertUser = db.prepare(`
      INSERT INTO users (
        id, name, email, password_hash, role_id, role_name, student_id, employee_id,
        department, phone_number, status, failed_login_attempts, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', 0, ?, ?)
    `);

    const seedUsers = [
      ['usr_admin_1', 'Canteen Admin', 'admin@cravecanteen.edu', hashPassword(defaultPass), 'role_admin', 'ADMIN', null, 'EMP-ADMIN-01', 'Administration', '+919000000001'],
      ['usr_staff_1', 'Kitchen Staff', 'kitchen@cravecanteen.edu', hashPassword(defaultPass), 'role_staff', 'STAFF', null, 'EMP-KITCHEN-01', 'Kitchen Operations', '+919000000002'],
      ['usr_faculty_1', 'Dr. Priya Nair', 'faculty@cravecanteen.edu', hashPassword(defaultPass), 'role_faculty', 'FACULTY', null, 'FAC-204', 'Computer Science', '+919000000003'],
      ['usr_student_1', 'Alex Chen', 'student@cravecanteen.edu', hashPassword(defaultPass), 'role_student', 'STUDENT', 'STU-2024-101', null, 'Computer Science', '+919000000004'],
    ];

    for (const u of seedUsers) {
      insertUser.run(...u, now, now);
    }
  }
}
