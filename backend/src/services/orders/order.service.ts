import { getDb, runTransaction } from '../../db/database';
import { config } from '../../config/env';
import {
  canonicalPayloadHash,
  generateRandomHex,
  generateVerificationToken,
  sha256,
} from '../../utils/crypto';
import { AuditService } from '../audit/audit.service';
import { PaymentAdapter } from '../payment/payment.adapter';
import { SafeUser } from '../auth/session.service';

export type ServerOrderStatus =
  | 'Booked'
  | 'Arrived'
  | 'Preparing'
  | 'Ready'
  | 'Collected'
  | 'Cancelled'
  | 'Expired';

export interface OrderDTO {
  id: string;
  shortCode: string;
  userId: string;
  userName: string;
  userEmail: string;
  status: ServerOrderStatus;
  totalAmount: number;
  paymentStatus: string;
  paymentMethod: string;
  paymentProviderRef: string | null;
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  refundStatus: string;
  refundId: string | null;
  pickupTimeSlot: string | null;
  pickupLocation: string;
  cancellationReason: string | null;
  version: number;
  createdAt: number;
  arrivedAt: number | null;
  preparingAt: number | null;
  readyAt: number | null;
  collectedAt: number | null;
  cancelledAt: number | null;
  expiredAt: number | null;
  expiresAt: number;
  updatedAt: number;
  items: Array<{
    id: string;
    foodId: string;
    name: string;
    price: number;
    quantity: number;
    lineTotal: number;
    itemStatus?: string;
  }>;
  itemStatuses?: Record<string, string>;
  arrivalToken?: {
    token: string;
    expiresAt: number;
    usedAt: number | null;
  } | null;
  collectionToken?: {
    token: string;
    expiresAt: number;
    usedAt: number | null;
  } | null;
  events?: Array<{
    id: string;
    fromStatus: string | null;
    toStatus: string;
    actorId: string | null;
    actorRole: string | null;
    note: string | null;
    createdAt: number;
  }>;
}

function hydrateOrder(db: ReturnType<typeof getDb>, row: Record<string, unknown>, includeTokens: boolean): OrderDTO {
  const orderId = String(row.id);
  const itemRows = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderId) as Array<Record<string, unknown>>;
  const eventRows = db.prepare('SELECT * FROM order_events WHERE order_id = ? ORDER BY created_at ASC').all(orderId) as Array<Record<string, unknown>>;

  let parsedItemStatuses: Record<string, string> = {};
  for (const ev of eventRows) {
    const noteStr = ev.note ? String(ev.note) : '';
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

  let arrivalToken: OrderDTO['arrivalToken'] = null;
  let collectionToken: OrderDTO['collectionToken'] = null;

  if (includeTokens) {
    const arrRow = db.prepare('SELECT token_value, expires_at, used_at FROM arrival_tokens WHERE order_id = ?').get(orderId) as Record<string, unknown> | undefined;
    if (arrRow) {
      arrivalToken = {
        token: String(arrRow.token_value),
        expiresAt: Number(arrRow.expires_at),
        usedAt: arrRow.used_at ? Number(arrRow.used_at) : null,
      };
    }

    const colRow = db.prepare('SELECT token_value, expires_at, used_at FROM collection_tokens WHERE order_id = ?').get(orderId) as Record<string, unknown> | undefined;
    if (colRow) {
      collectionToken = {
        token: String(colRow.token_value),
        expiresAt: Number(colRow.expires_at),
        usedAt: colRow.used_at ? Number(colRow.used_at) : null,
      };
    }
  }

  return {
    id: orderId,
    shortCode: String(row.short_code),
    userId: String(row.user_id),
    userName: String(row.user_name),
    userEmail: String(row.user_email),
    status: String(row.status) as ServerOrderStatus,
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
    items: itemRows.map((i) => {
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
    events: eventRows.map((e) => ({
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

export class OrderService {
  /**
   * Releases reserved stock for any Booked orders whose arrival window has expired.
   */
  static expireStaleOrders(now = Date.now()): number {
    return runTransaction((db) => {
      const stale = db.prepare(`
        SELECT id, version FROM orders WHERE status = 'Booked' AND expires_at < ?
      `).all(now) as Array<{ id: string; version: number }>;

      let count = 0;
      for (const ord of stale) {
        const items = db.prepare('SELECT food_item_id, quantity FROM order_items WHERE order_id = ?').all(ord.id) as Array<{ food_item_id: string; quantity: number }>;
        for (const item of items) {
          db.prepare(`
            UPDATE inventory
            SET reserved_quantity = MAX(0, reserved_quantity - ?), version = version + 1, updated_at = ?
            WHERE food_item_id = ?
          `).run(item.quantity, now, item.food_item_id);

          db.prepare(`
            INSERT INTO inventory_movements (id, food_item_id, delta_stock, delta_reserved, reason, reference_id, actor_id, created_at)
            VALUES (?, ?, 0, ?, 'ORDER_EXPIRED_RELEASE', ?, 'SYSTEM', ?)
          `).run(`mov_${generateRandomHex(8)}`, item.food_item_id, -item.quantity, ord.id, now);
        }

        const res = db.prepare(`
          UPDATE orders
          SET status = 'Expired', expired_at = ?, version = version + 1, updated_at = ?
          WHERE id = ? AND status = 'Booked' AND version = ?
        `).run(now, now, ord.id, ord.version);

        if (res.changes > 0) {
          db.prepare(`
            INSERT INTO order_events (id, order_id, from_status, to_status, actor_id, actor_role, note, created_at)
            VALUES (?, ?, 'Booked', 'Expired', 'SYSTEM', 'SYSTEM', 'Arrival token expired; reserved stock released', ?)
          `).run(`evt_${generateRandomHex(8)}`, ord.id, now);
          count++;
        }
      }
      return count;
    });
  }

  /**
   * Server-authoritative atomic order creation with durable idempotency.
   */
  static createOrder(
    user: SafeUser,
    input: {
      items: Array<{ foodId: string; quantity: number }>;
      pickupTimeSlot?: string;
      pickupLocation?: string;
      paymentMethod?: 'RAZORPAY' | 'COUNTER' | 'WALLET';
    },
    idempotencyKey?: string,
    ipAddress?: string
  ): { order: OrderDTO; replayed: boolean; payment: ReturnType<typeof PaymentAdapter.initiatePayment> } {
    if (!Array.isArray(input.items) || input.items.length === 0) {
      throw Object.assign(new Error('Order must contain at least one item'), { statusCode: 400 });
    }

    // Aggregate quantities per foodId and validate
    const qtyByFood = new Map<string, number>();
    for (const rawItem of input.items) {
      const foodId = String(rawItem?.foodId || '').trim();
      const qty = Number(rawItem?.quantity);
      if (!foodId || !Number.isInteger(qty) || qty <= 0 || qty > 50) {
        throw Object.assign(new Error('Each order item must have a valid foodId and integer quantity (1-50)'), { statusCode: 400 });
      }
      qtyByFood.set(foodId, (qtyByFood.get(foodId) || 0) + qty);
    }

    const normalizedPayload = {
      items: Array.from(qtyByFood.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([foodId, quantity]) => ({ foodId, quantity })),
      pickupTimeSlot: input.pickupTimeSlot || null,
      pickupLocation: input.pickupLocation || 'Main Canteen Counter',
    };
    const payloadHash = canonicalPayloadHash(normalizedPayload);
    const effectiveIdemKey = (idempotencyKey || '').trim() || `auto_${generateRandomHex(12)}`;

    this.expireStaleOrders();

    const txResult = runTransaction((db) => {
      // 1. Check durable idempotency record
      const existingIdem = db.prepare(`
        SELECT payload_hash, status_code, response_json
        FROM idempotency_requests
        WHERE idempotency_key = ? AND user_id = ? AND endpoint = 'POST /api/orders'
      `).get(effectiveIdemKey, user.id) as { payload_hash: string; status_code: number; response_json: string } | undefined;

      if (existingIdem) {
        if (existingIdem.payload_hash !== payloadHash) {
          throw Object.assign(
            new Error('Idempotency key reused with a different request payload'),
            { statusCode: 409 }
          );
        }
        const parsed = JSON.parse(existingIdem.response_json);
        return { order: parsed.order as OrderDTO, replayed: true, payment: parsed.payment };
      }

      const now = Date.now();
      const expiresAt = now + config.tokenTtlMs;
      const orderId = `ORD-${now}-${generateRandomHex(3).toUpperCase()}`;
      const shortCode = `CC-${generateRandomHex(3).toUpperCase()}`;

      let totalAmount = 0;
      const resolvedItems: Array<{ foodId: string; name: string; price: number; quantity: number; lineTotal: number }> = [];

      // 2. Validate items, compute server-authoritative prices, and reserve stock atomically
      for (const [foodId, quantity] of normalizedPayload.items.map((i) => [i.foodId, i.quantity] as const)) {
        const foodRow = db.prepare(`
          SELECT f.id, f.name, f.price, f.is_available, f.is_active, i.stock_quantity, i.reserved_quantity
          FROM food_items f
          JOIN inventory i ON i.food_item_id = f.id
          WHERE f.id = ?
        `).get(foodId) as Record<string, unknown> | undefined;

        if (!foodRow) {
          throw Object.assign(new Error(`Food item '${foodId}' not found`), { statusCode: 404 });
        }
        if (!foodRow.is_active || !foodRow.is_available) {
          throw Object.assign(new Error(`Food item '${String(foodRow.name)}' is currently unavailable`), { statusCode: 409 });
        }

        const reserveRes = db.prepare(`
          UPDATE inventory
          SET reserved_quantity = reserved_quantity + ?, version = version + 1, updated_at = ?
          WHERE food_item_id = ? AND (stock_quantity - reserved_quantity) >= ?
        `).run(quantity, now, foodId, quantity);

        if (reserveRes.changes === 0) {
          const avail = Math.max(0, Number(foodRow.stock_quantity) - Number(foodRow.reserved_quantity));
          throw Object.assign(
            new Error(`Insufficient stock for '${String(foodRow.name)}'. Requested ${quantity}, available ${avail}.`),
            { statusCode: 409 }
          );
        }

        const unitPrice = Number(foodRow.price);
        const lineTotal = Math.round(unitPrice * quantity * 100) / 100;
        totalAmount = Math.round((totalAmount + lineTotal) * 100) / 100;
        resolvedItems.push({
          foodId,
          name: String(foodRow.name),
          price: unitPrice,
          quantity,
          lineTotal,
        });
      }

      const payment = PaymentAdapter.initiatePayment(orderId, totalAmount);
      const requestedWallet = input.paymentMethod === 'WALLET';
      const requestedCounter = input.paymentMethod === 'COUNTER';

      let initialPaymentStatus = requestedCounter
        ? payment.integrationStatus === 'ACTIVE'
          ? 'COUNTER'
          : 'NOT_INTEGRATED'
        : payment.paymentStatus;
      let initialPaymentMethod = requestedCounter
        ? 'COUNTER'
        : payment.integrationStatus === 'ACTIVE'
        ? 'RAZORPAY'
        : payment.integrationStatus;
      let providerRef = payment.providerReference;

      if (requestedWallet) {
        const deductRes = db
          .prepare('UPDATE wallet_accounts SET balance = balance - ?, updated_at = ? WHERE user_id = ? AND balance >= ?')
          .run(totalAmount, now, user.id, totalAmount);
        if (deductRes.changes === 0) {
          const acc = db.prepare('SELECT balance FROM wallet_accounts WHERE user_id = ?').get(user.id) as { balance: number } | undefined;
          const currentBal = Number(acc?.balance || 0);
          throw Object.assign(
            new Error(`Insufficient wallet balance (available: ₹${currentBal.toFixed(2)}, required: ₹${totalAmount.toFixed(2)}).`),
            { statusCode: 409 }
          );
        }
        db.prepare(`
          INSERT INTO wallet_transactions (id, user_id, type, amount, status, payment_method, description, created_at, updated_at)
          VALUES (?, ?, 'ORDER_PAYMENT', ?, 'COMPLETED', 'WALLET', ?, ?, ?)
        `).run(`wtx_${generateRandomHex(8)}`, user.id, totalAmount, `Order payment (${shortCode})`, now, now);

        initialPaymentStatus = 'PAID';
        initialPaymentMethod = 'WALLET';
        providerRef = `WALLET-${shortCode}`;
      }

      // 3. Persist Order
      db.prepare(`
        INSERT INTO orders (
          id, short_code, user_id, user_name, user_email, status, total_amount,
          payment_status, payment_method, payment_provider_ref, pickup_time_slot,
          pickup_location, version, created_at, expires_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, 'Booked', ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
      `).run(
        orderId,
        shortCode,
        user.id,
        user.name,
        user.email,
        totalAmount,
        initialPaymentStatus,
        initialPaymentMethod,
        providerRef,
        normalizedPayload.pickupTimeSlot,
        normalizedPayload.pickupLocation,
        now,
        expiresAt,
        now
      );

      // 4. Persist OrderItems & InventoryMovements
      for (const item of resolvedItems) {
        db.prepare(`
          INSERT INTO order_items (id, order_id, food_item_id, item_name, unit_price, quantity, line_total)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(`oi_${generateRandomHex(8)}`, orderId, item.foodId, item.name, item.price, item.quantity, item.lineTotal);

        db.prepare(`
          INSERT INTO inventory_movements (id, food_item_id, delta_stock, delta_reserved, reason, reference_id, actor_id, created_at)
          VALUES (?, ?, 0, ?, 'ORDER_RESERVATION', ?, ?, ?)
        `).run(`mov_${generateRandomHex(8)}`, item.foodId, item.quantity, orderId, user.id, now);
      }

      // 5. Generate purpose-specific, single-use Arrival Token
      const rawArrivalToken = generateVerificationToken('ARR');
      db.prepare(`
        INSERT INTO arrival_tokens (id, order_id, token_hash, token_value, expires_at, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(`arr_${generateRandomHex(8)}`, orderId, sha256(rawArrivalToken), rawArrivalToken, expiresAt, now);

      // 6. Persist OrderEvent
      db.prepare(`
        INSERT INTO order_events (id, order_id, from_status, to_status, actor_id, actor_role, note, created_at)
        VALUES (?, ?, NULL, 'Booked', ?, ?, 'Order created and stock reserved', ?)
      `).run(`evt_${generateRandomHex(8)}`, orderId, user.id, user.role, now);

      const orderRow = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as Record<string, unknown>;
      const orderDto = hydrateOrder(db, orderRow, true);

      // 7. Persist Idempotency record
      const responsePayload = { order: orderDto, payment };
      db.prepare(`
        INSERT INTO idempotency_requests (id, idempotency_key, user_id, endpoint, payload_hash, status_code, response_json, created_at)
        VALUES (?, ?, ?, 'POST /api/orders', ?, 201, ?, ?)
      `).run(`idem_${generateRandomHex(8)}`, effectiveIdemKey, user.id, payloadHash, JSON.stringify(responsePayload), now);

      return { order: orderDto, replayed: false, payment };
    });

    if (!txResult.replayed) {
      AuditService.log({
        actorId: user.id,
        actorRole: user.role,
        action: 'ORDER_CREATED',
        entityType: 'orders',
        entityId: txResult.order.id,
        details: { totalAmount: txResult.order.totalAmount, itemCount: txResult.order.items.length },
        ipAddress,
      });
    }

    return txResult;
  }

  static listOrders(user: SafeUser): OrderDTO[] {
    this.expireStaleOrders();
    const db = getDb();
    const isStaff = ['STAFF', 'KITCHEN_STAFF', 'COUNTER_STAFF', 'CANTEEN_MANAGER', 'ADMIN', 'SUPER_ADMIN'].includes(
      user.role.toUpperCase()
    );

    const rows = isStaff
      ? (db.prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT 200').all() as Array<Record<string, unknown>>)
      : (db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 100').all(user.id) as Array<Record<string, unknown>>);

    const isAdmin = ['ADMIN', 'SUPER_ADMIN'].includes(user.role.toUpperCase());
    return rows.map((r) => hydrateOrder(db, r, isAdmin || String(r.user_id) === user.id));
  }

  private static ensureBookedArrivalToken(orderRow: Record<string, unknown>): void {
    if (orderRow.status !== 'Booked') return;
    const db = getDb();
    const orderId = String(orderRow.id);
    const existing = db.prepare('SELECT id FROM arrival_tokens WHERE order_id = ?').get(orderId);
    if (existing) return;
    const now = Date.now();
    const expiresAt = Number(orderRow.expires_at) || now + config.tokenTtlMs;
    const rawArrivalToken = generateVerificationToken('ARR');
    db.prepare(`
      INSERT INTO arrival_tokens (id, order_id, token_hash, token_value, expires_at, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(`arr_${generateRandomHex(8)}`, orderId, sha256(rawArrivalToken), rawArrivalToken, expiresAt, now);
  }

  static getOrderById(orderId: string, user: SafeUser): OrderDTO {
    this.expireStaleOrders();
    const db = getDb();
    const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as Record<string, unknown> | undefined;
    if (!row) {
      throw Object.assign(new Error('Order not found'), { statusCode: 404 });
    }
    const isStaff = ['STAFF', 'KITCHEN_STAFF', 'COUNTER_STAFF', 'CANTEEN_MANAGER', 'ADMIN', 'SUPER_ADMIN'].includes(
      user.role.toUpperCase()
    );
    const isAdmin = ['ADMIN', 'SUPER_ADMIN'].includes(user.role.toUpperCase());
    if (!isStaff && String(row.user_id) !== user.id) {
      throw Object.assign(new Error('Forbidden: you cannot access another user order'), { statusCode: 403 });
    }
    this.ensureBookedArrivalToken(row);
    return hydrateOrder(db, row, isAdmin || String(row.user_id) === user.id);
  }

  /**
   * Kitchen staff verifies student's Arrival Token (ARR-...) or Order Reference (CC-...): Booked -> Arrived.
   */
  static verifyArrival(
    input: { token: string; orderId?: string; expectedVersion?: number },
    staffUser: SafeUser,
    ipAddress?: string
  ): OrderDTO {
    const rawToken = (input.token || '').trim().toUpperCase();
    if (!rawToken) {
      throw Object.assign(new Error('Arrival token or order reference is required'), { statusCode: 400 });
    }
    this.expireStaleOrders();

    const isOrderRef = /^CC-[A-Z0-9]{4,12}$/.test(rawToken);
    let verificationMode: 'ARRIVAL_TOKEN' | 'ORDER_REFERENCE' = 'ARRIVAL_TOKEN';

    const updated = runTransaction((db) => {
      const now = Date.now();
      let targetOrderId: string;
      let arrRowId: string | null = null;

      if (isOrderRef) {
        verificationMode = 'ORDER_REFERENCE';
        const matched = db
          .prepare('SELECT * FROM orders WHERE UPPER(short_code) = ?')
          .all(rawToken) as Array<Record<string, unknown>>;
        if (matched.length === 0) {
          throw Object.assign(new Error('Order not found or reference is invalid.'), { statusCode: 404 });
        }
        if (matched.length > 1) {
          throw Object.assign(new Error('Ambiguous order reference; please use the full ARR-... token.'), { statusCode: 409 });
        }
        const refOrder = matched[0];
        targetOrderId = String(refOrder.id);
        if (input.orderId && input.orderId !== targetOrderId) {
          throw Object.assign(new Error('Order reference does not match the specified order'), { statusCode: 400 });
        }
        const existingArr = db
          .prepare('SELECT id FROM arrival_tokens WHERE order_id = ? AND used_at IS NULL')
          .get(targetOrderId) as { id: string } | undefined;
        arrRowId = existingArr?.id || null;
      } else {
        const tokenHash = sha256(rawToken);
        const arrRow = db.prepare('SELECT * FROM arrival_tokens WHERE token_hash = ?').get(tokenHash) as Record<string, unknown> | undefined;

        if (!arrRow) {
          const colMatch = db.prepare('SELECT id FROM collection_tokens WHERE token_hash = ?').get(tokenHash);
          if (colMatch) {
            throw Object.assign(new Error('Collection token cannot be used for arrival verification'), { statusCode: 400 });
          }
          throw Object.assign(new Error('Invalid arrival token'), { statusCode: 400 });
        }

        if (arrRow.used_at !== null && arrRow.used_at !== undefined) {
          throw Object.assign(new Error('Arrival token has already been used (replay rejected)'), { statusCode: 409 });
        }

        if (Number(arrRow.expires_at) < now) {
          throw Object.assign(new Error('Arrival token has expired'), { statusCode: 410 });
        }

        targetOrderId = String(arrRow.order_id);
        arrRowId = String(arrRow.id);
        if (input.orderId && input.orderId !== targetOrderId) {
          throw Object.assign(new Error('Arrival token does not match the specified order'), { statusCode: 400 });
        }
      }

      const orderRow = db.prepare('SELECT * FROM orders WHERE id = ?').get(targetOrderId) as Record<string, unknown> | undefined;
      if (!orderRow) {
        throw Object.assign(new Error('Order not found or reference is invalid.'), { statusCode: 404 });
      }
      if (orderRow.status !== 'Booked') {
        throw Object.assign(new Error(`Cannot verify arrival for order in status '${String(orderRow.status)}'`), { statusCode: 409 });
      }
      if (
        (orderRow.payment_method === 'RAZORPAY' || orderRow.payment_status === 'FAILED') &&
        orderRow.payment_status !== 'PAID'
      ) {
        throw Object.assign(
          new Error(`Cannot verify arrival: online payment is not confirmed (${String(orderRow.payment_status)}).`),
          { statusCode: 409 }
        );
      }

      const currentVersion = Number(orderRow.version);
      if (input.expectedVersion !== undefined && Number(input.expectedVersion) !== currentVersion) {
        throw Object.assign(new Error('Stale order version; please refresh'), { statusCode: 409 });
      }

      if (arrRowId) {
        db.prepare('UPDATE arrival_tokens SET used_at = ?, used_by = ? WHERE id = ? AND used_at IS NULL').run(
          now,
          staffUser.id,
          arrRowId
        );
      }

      const upd = db.prepare(`
        UPDATE orders
        SET status = 'Arrived', arrived_at = ?, version = version + 1, updated_at = ?
        WHERE id = ? AND version = ? AND status = 'Booked'
      `).run(now, now, targetOrderId, currentVersion);

      if (upd.changes === 0) {
        throw Object.assign(new Error('Concurrent order modification detected'), { statusCode: 409 });
      }

      const note =
        verificationMode === 'ORDER_REFERENCE'
          ? `Arrival verified via order reference ${rawToken} by kitchen staff`
          : 'Arrival token verified by kitchen staff';

      db.prepare(`
        INSERT INTO order_events (id, order_id, from_status, to_status, actor_id, actor_role, note, created_at)
        VALUES (?, ?, 'Booked', 'Arrived', ?, ?, ?, ?)
      `).run(`evt_${generateRandomHex(8)}`, targetOrderId, staffUser.id, staffUser.role, note, now);

      const refreshed = db.prepare('SELECT * FROM orders WHERE id = ?').get(targetOrderId) as Record<string, unknown>;
      return hydrateOrder(db, refreshed, false);
    });

    AuditService.log({
      actorId: staffUser.id,
      actorRole: staffUser.role,
      action: 'ORDER_ARRIVAL_VERIFIED',
      entityType: 'orders',
      entityId: updated.id,
      details: { verificationMode, reference: rawToken },
      ipAddress,
    });

    return updated;
  }

  /**
   * Kitchen staff starts preparation: Arrived -> Preparing (strictly rejects Booked!).
   */
  static startPreparing(
    orderId: string,
    expectedVersion: number | undefined,
    staffUser: SafeUser,
    ipAddress?: string
  ): OrderDTO {
    const updated = runTransaction((db) => {
      const orderRow = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as Record<string, unknown> | undefined;
      if (!orderRow) throw Object.assign(new Error('Order not found'), { statusCode: 404 });

      if (orderRow.status !== 'Arrived') {
        throw Object.assign(
          new Error(`Cannot start preparation from status '${String(orderRow.status)}'. Arrival must be verified first.`),
          { statusCode: 409 }
        );
      }

      if (
        (orderRow.payment_method === 'RAZORPAY' || orderRow.payment_status === 'FAILED') &&
        orderRow.payment_status !== 'PAID'
      ) {
        throw Object.assign(
          new Error(`Cannot start food preparation: online payment is not confirmed (${String(orderRow.payment_status)}).`),
          { statusCode: 409 }
        );
      }

      const currentVersion = Number(orderRow.version);
      if (expectedVersion !== undefined && Number(expectedVersion) !== currentVersion) {
        throw Object.assign(new Error('Stale order version; please refresh'), { statusCode: 409 });
      }

      const now = Date.now();
      const res = db.prepare(`
        UPDATE orders
        SET status = 'Preparing', preparing_at = ?, version = version + 1, updated_at = ?
        WHERE id = ? AND version = ? AND status = 'Arrived'
      `).run(now, now, orderId, currentVersion);

      if (res.changes === 0) {
        throw Object.assign(new Error('Concurrent order modification detected'), { statusCode: 409 });
      }

      db.prepare(`
        INSERT INTO order_events (id, order_id, from_status, to_status, actor_id, actor_role, note, created_at)
        VALUES (?, ?, 'Arrived', 'Preparing', ?, ?, 'Kitchen started preparation', ?)
      `).run(`evt_${generateRandomHex(8)}`, orderId, staffUser.id, staffUser.role, now);

      const refreshed = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as Record<string, unknown>;
      return hydrateOrder(db, refreshed, false);
    });

    AuditService.log({
      actorId: staffUser.id,
      actorRole: staffUser.role,
      action: 'ORDER_PREPARING_STARTED',
      entityType: 'orders',
      entityId: orderId,
      ipAddress,
    });

    return updated;
  }

  /**
   * Kitchen staff marks order ready and issues single-use Collection Token: Preparing -> Ready.
   */
  static markReady(
    orderId: string,
    expectedVersion: number | undefined,
    staffUser: SafeUser,
    ipAddress?: string
  ): OrderDTO {
    const updated = runTransaction((db) => {
      const orderRow = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as Record<string, unknown> | undefined;
      if (!orderRow) throw Object.assign(new Error('Order not found'), { statusCode: 404 });

      if (orderRow.status !== 'Preparing') {
        throw Object.assign(
          new Error(`Cannot mark ready from status '${String(orderRow.status)}'. Order must be Preparing.`),
          { statusCode: 409 }
        );
      }

      const currentVersion = Number(orderRow.version);
      if (expectedVersion !== undefined && Number(expectedVersion) !== currentVersion) {
        throw Object.assign(new Error('Stale order version; please refresh'), { statusCode: 409 });
      }

      const now = Date.now();
      const res = db.prepare(`
        UPDATE orders
        SET status = 'Ready', ready_at = ?, version = version + 1, updated_at = ?
        WHERE id = ? AND version = ? AND status = 'Preparing'
      `).run(now, now, orderId, currentVersion);

      if (res.changes === 0) {
        throw Object.assign(new Error('Concurrent order modification detected'), { statusCode: 409 });
      }

      const rawCollectionToken = generateVerificationToken('COL');
      const colExpiresAt = now + config.tokenTtlMs;
      db.prepare(`
        INSERT INTO collection_tokens (id, order_id, token_hash, token_value, expires_at, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(`col_${generateRandomHex(8)}`, orderId, sha256(rawCollectionToken), rawCollectionToken, colExpiresAt, now);

      db.prepare(`
        INSERT INTO order_events (id, order_id, from_status, to_status, actor_id, actor_role, note, created_at)
        VALUES (?, ?, 'Preparing', 'Ready', ?, ?, 'Order marked ready and collection token issued', ?)
      `).run(`evt_${generateRandomHex(8)}`, orderId, staffUser.id, staffUser.role, now);

      const refreshed = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as Record<string, unknown>;
      return hydrateOrder(db, refreshed, false);
    });

    AuditService.log({
      actorId: staffUser.id,
      actorRole: staffUser.role,
      action: 'ORDER_MARKED_READY',
      entityType: 'orders',
      entityId: orderId,
      ipAddress,
    });

    return updated;
  }

  /**
   * Kitchen staff verifies student's Collection Token: Ready -> Collected and finalizes stock deduction.
   */
  static verifyCollection(
    input: { token: string; orderId?: string; expectedVersion?: number },
    staffUser: SafeUser,
    ipAddress?: string
  ): OrderDTO {
    const rawToken = (input.token || '').trim().toUpperCase();
    if (!rawToken) {
      throw Object.assign(new Error('Collection token is required'), { statusCode: 400 });
    }

    const updated = runTransaction((db) => {
      const tokenHash = sha256(rawToken);
      const colRow = db.prepare('SELECT * FROM collection_tokens WHERE token_hash = ?').get(tokenHash) as Record<string, unknown> | undefined;

      if (!colRow) {
        const arrMatch = db.prepare('SELECT id FROM arrival_tokens WHERE token_hash = ?').get(tokenHash);
        if (arrMatch) {
          throw Object.assign(new Error('Arrival token cannot be used for collection verification'), { statusCode: 400 });
        }
        throw Object.assign(new Error('Invalid collection token'), { statusCode: 400 });
      }

      if (colRow.used_at !== null && colRow.used_at !== undefined) {
        throw Object.assign(new Error('Collection token has already been used (replay rejected)'), { statusCode: 409 });
      }

      const now = Date.now();
      if (Number(colRow.expires_at) < now) {
        throw Object.assign(new Error('Collection token has expired'), { statusCode: 410 });
      }

      const targetOrderId = String(colRow.order_id);
      if (input.orderId && input.orderId !== targetOrderId) {
        throw Object.assign(new Error('Collection token does not match the specified order'), { statusCode: 400 });
      }

      const orderRow = db.prepare('SELECT * FROM orders WHERE id = ?').get(targetOrderId) as Record<string, unknown> | undefined;
      if (!orderRow) throw Object.assign(new Error('Order not found'), { statusCode: 404 });
      if (orderRow.status !== 'Ready') {
        throw Object.assign(new Error(`Cannot verify collection for order in status '${String(orderRow.status)}'`), { statusCode: 409 });
      }

      const currentVersion = Number(orderRow.version);
      if (input.expectedVersion !== undefined && Number(input.expectedVersion) !== currentVersion) {
        throw Object.assign(new Error('Stale order version; please refresh'), { statusCode: 409 });
      }

      db.prepare('UPDATE collection_tokens SET used_at = ?, used_by = ? WHERE id = ? AND used_at IS NULL').run(
        now,
        staffUser.id,
        String(colRow.id)
      );

      // Finalize stock deduction and release reservation
      const items = db.prepare('SELECT food_item_id, quantity FROM order_items WHERE order_id = ?').all(targetOrderId) as Array<{ food_item_id: string; quantity: number }>;
      for (const item of items) {
        db.prepare(`
          UPDATE inventory
          SET stock_quantity = MAX(0, stock_quantity - ?),
              reserved_quantity = MAX(0, reserved_quantity - ?),
              version = version + 1,
              updated_at = ?
          WHERE food_item_id = ?
        `).run(item.quantity, item.quantity, now, item.food_item_id);

        db.prepare(`
          INSERT INTO inventory_movements (id, food_item_id, delta_stock, delta_reserved, reason, reference_id, actor_id, created_at)
          VALUES (?, ?, ?, ?, 'ORDER_COLLECTED_FULFILLMENT', ?, ?, ?)
        `).run(`mov_${generateRandomHex(8)}`, item.food_item_id, -item.quantity, -item.quantity, targetOrderId, staffUser.id, now);
      }

      const upd = db.prepare(`
        UPDATE orders
        SET status = 'Collected', collected_at = ?, version = version + 1, updated_at = ?
        WHERE id = ? AND version = ? AND status = 'Ready'
      `).run(now, now, targetOrderId, currentVersion);

      if (upd.changes === 0) {
        throw Object.assign(new Error('Concurrent order modification detected'), { statusCode: 409 });
      }

      db.prepare(`
        INSERT INTO order_events (id, order_id, from_status, to_status, actor_id, actor_role, note, created_at)
        VALUES (?, ?, 'Ready', 'Collected', ?, ?, 'Collection token verified and order handed over', ?)
      `).run(`evt_${generateRandomHex(8)}`, targetOrderId, staffUser.id, staffUser.role, now);

      const refreshed = db.prepare('SELECT * FROM orders WHERE id = ?').get(targetOrderId) as Record<string, unknown>;
      return hydrateOrder(db, refreshed, false);
    });

    AuditService.log({
      actorId: staffUser.id,
      actorRole: staffUser.role,
      action: 'ORDER_COLLECTION_VERIFIED',
      entityType: 'orders',
      entityId: updated.id,
      ipAddress,
    });

    return updated;
  }

  /**
   * Cancels an order ONLY before arrival is recorded (status === 'Booked') and releases reserved stock.
   * If the order was paid via Razorpay, requests a real provider refund and records the disposition.
   */
  static async cancelOrder(
    orderId: string,
    input: { reason?: string; expectedVersion?: number },
    actor: SafeUser,
    ipAddress?: string
  ): Promise<OrderDTO> {
    this.expireStaleOrders();

    const updated = runTransaction((db) => {
      const orderRow = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as Record<string, unknown> | undefined;
      if (!orderRow) throw Object.assign(new Error('Order not found'), { statusCode: 404 });

      const isStaff = ['STAFF', 'KITCHEN_STAFF', 'COUNTER_STAFF', 'CANTEEN_MANAGER', 'ADMIN', 'SUPER_ADMIN'].includes(
        actor.role.toUpperCase()
      );
      if (!isStaff && String(orderRow.user_id) !== actor.id) {
        throw Object.assign(new Error('Forbidden: you cannot cancel another user order'), { statusCode: 403 });
      }

      if (orderRow.status !== 'Booked') {
        throw Object.assign(
          new Error(`Cancellation is only permitted before arrival is recorded (current status: '${String(orderRow.status)}')`),
          { statusCode: 409 }
        );
      }

      const currentVersion = Number(orderRow.version);
      if (input.expectedVersion !== undefined && Number(input.expectedVersion) !== currentVersion) {
        throw Object.assign(new Error('Stale order version; please refresh'), { statusCode: 409 });
      }

      const now = Date.now();
      const items = db.prepare('SELECT food_item_id, quantity FROM order_items WHERE order_id = ?').all(orderId) as Array<{ food_item_id: string; quantity: number }>;
      for (const item of items) {
        db.prepare(`
          UPDATE inventory
          SET reserved_quantity = MAX(0, reserved_quantity - ?), version = version + 1, updated_at = ?
          WHERE food_item_id = ?
        `).run(item.quantity, now, item.food_item_id);

        db.prepare(`
          INSERT INTO inventory_movements (id, food_item_id, delta_stock, delta_reserved, reason, reference_id, actor_id, created_at)
          VALUES (?, ?, 0, ?, 'ORDER_CANCELLED_RELEASE', ?, ?, ?)
        `).run(`mov_${generateRandomHex(8)}`, item.food_item_id, -item.quantity, orderId, actor.id, now);
      }

      const res = db.prepare(`
        UPDATE orders
        SET status = 'Cancelled', cancelled_at = ?, cancellation_reason = ?, version = version + 1, updated_at = ?
        WHERE id = ? AND version = ? AND status = 'Booked'
      `).run(now, (input.reason || 'Cancelled by user').trim(), now, orderId, currentVersion);

      if (res.changes === 0) {
        throw Object.assign(new Error('Concurrent order modification detected'), { statusCode: 409 });
      }

      db.prepare(`
        INSERT INTO order_events (id, order_id, from_status, to_status, actor_id, actor_role, note, created_at)
        VALUES (?, ?, 'Booked', 'Cancelled', ?, ?, ?, ?)
      `).run(`evt_${generateRandomHex(8)}`, orderId, actor.id, actor.role, (input.reason || 'Order cancelled').trim(), now);

      const refreshed = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as Record<string, unknown>;
      return hydrateOrder(db, refreshed, String(orderRow.user_id) === actor.id);
    });

    let finalOrder = updated;
    if (updated.paymentMethod === 'WALLET' && updated.paymentStatus === 'PAID') {
      const now = Date.now();
      const refundRef = `WREF-${updated.shortCode}`;
      finalOrder = runTransaction((db) => {
        db.prepare(
          'INSERT INTO wallet_accounts (user_id, balance, updated_at) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET balance = balance + excluded.balance, updated_at = excluded.updated_at'
        ).run(updated.userId, updated.totalAmount, now);
        db.prepare(`
          INSERT INTO wallet_transactions (id, user_id, type, amount, status, payment_method, description, created_at, updated_at)
          VALUES (?, ?, 'REFUND', ?, 'COMPLETED', 'WALLET', ?, ?, ?)
        `).run(`wtx_${generateRandomHex(8)}`, updated.userId, updated.totalAmount, `Refund for cancelled order ${updated.shortCode}`, now, now);
        db.prepare(`
          UPDATE orders
          SET refund_status = 'PROCESSED', refund_id = ?, payment_status = 'REFUNDED', updated_at = ?
          WHERE id = ?
        `).run(refundRef, now, orderId);
        const refreshed = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as Record<string, unknown>;
        return hydrateOrder(db, refreshed, updated.userId === actor.id);
      });
    } else if (updated.paymentStatus === 'PAID' && updated.razorpayPaymentId) {
      const refund = await PaymentAdapter.requestRefund(updated.razorpayPaymentId, updated.totalAmount);
      const now = Date.now();
      finalOrder = runTransaction((db) => {
        const nextPayStatus = refund.refundStatus === 'PROCESSED' ? 'REFUNDED' : 'PAID';
        db.prepare(`
          UPDATE orders
          SET refund_status = ?, refund_id = ?, payment_status = ?, updated_at = ?
          WHERE id = ?
        `).run(refund.refundStatus, refund.providerReference, nextPayStatus, now, orderId);

        if (refund.providerReference) {
          db.prepare(`
            UPDATE payments
            SET status = ?, refund_id = ?, updated_at = ?
            WHERE razorpay_payment_id = ?
          `).run(refund.refundStatus === 'PROCESSED' ? 'REFUNDED' : 'REFUND_PENDING', refund.providerReference, now, updated.razorpayPaymentId);
        }

        const refreshed = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as Record<string, unknown>;
        return hydrateOrder(db, refreshed, updated.userId === actor.id);
      });
    }

    AuditService.log({
      actorId: actor.id,
      actorRole: actor.role,
      action: 'ORDER_CANCELLED',
      entityType: 'orders',
      entityId: orderId,
      details: { reason: input.reason || 'Cancelled by user', refundStatus: finalOrder.refundStatus },
      ipAddress,
    });

    return finalOrder;
  }

  /**
   * Admin reactivates an Expired order back to Booked, atomically re-reserving stock and issuing a fresh arrival token.
   */
  static reactivateExpiredOrder(
    orderId: string,
    expectedVersion: number | undefined,
    adminUser: SafeUser,
    ipAddress?: string
  ): OrderDTO {
    const reactivated = runTransaction((db) => {
      const orderRow = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as Record<string, unknown> | undefined;
      if (!orderRow) throw Object.assign(new Error('Order not found'), { statusCode: 404 });

      if (orderRow.status !== 'Expired') {
        throw Object.assign(
          new Error(`Only Expired orders can be reactivated (current status: '${String(orderRow.status)}')`),
          { statusCode: 409 }
        );
      }

      const currentVersion = Number(orderRow.version);
      if (expectedVersion !== undefined && Number(expectedVersion) !== currentVersion) {
        throw Object.assign(new Error('Stale order version; please refresh'), { statusCode: 409 });
      }

      const now = Date.now();
      const expiresAt = now + config.tokenTtlMs;
      const items = db
        .prepare('SELECT food_item_id, item_name, quantity FROM order_items WHERE order_id = ?')
        .all(orderId) as Array<{ food_item_id: string; item_name: string; quantity: number }>;

      for (const item of items) {
        const reserveRes = db
          .prepare(`
            UPDATE inventory
            SET reserved_quantity = reserved_quantity + ?, version = version + 1, updated_at = ?
            WHERE food_item_id = ? AND (stock_quantity - reserved_quantity) >= ?
          `)
          .run(item.quantity, now, item.food_item_id, item.quantity);

        if (reserveRes.changes === 0) {
          throw Object.assign(
            new Error(`Insufficient stock to reactivate order for '${item.item_name}'.`),
            { statusCode: 409 }
          );
        }

        db.prepare(`
          INSERT INTO inventory_movements (id, food_item_id, delta_stock, delta_reserved, reason, reference_id, actor_id, created_at)
          VALUES (?, ?, 0, ?, 'ORDER_REACTIVATED_RESERVE', ?, ?, ?)
        `).run(`mov_${generateRandomHex(8)}`, item.food_item_id, item.quantity, orderId, adminUser.id, now);
      }

      const upd = db
        .prepare(`
          UPDATE orders
          SET status = 'Booked', expired_at = NULL, expires_at = ?, version = version + 1, updated_at = ?
          WHERE id = ? AND version = ? AND status = 'Expired'
        `)
        .run(expiresAt, now, orderId, currentVersion);

      if (upd.changes === 0) {
        throw Object.assign(new Error('Concurrent order modification detected'), { statusCode: 409 });
      }

      const rawArrivalToken = generateVerificationToken('ARR');
      db.prepare('DELETE FROM arrival_tokens WHERE order_id = ? AND used_at IS NULL').run(orderId);
      db.prepare(`
        INSERT INTO arrival_tokens (id, order_id, token_hash, token_value, expires_at, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(`arr_${generateRandomHex(8)}`, orderId, sha256(rawArrivalToken), rawArrivalToken, expiresAt, now);

      db.prepare(`
        INSERT INTO order_events (id, order_id, from_status, to_status, actor_id, actor_role, note, created_at)
        VALUES (?, ?, 'Expired', 'Booked', ?, ?, 'Expired order reactivated by admin; stock re-reserved and new arrival token issued', ?)
      `).run(`evt_${generateRandomHex(8)}`, orderId, adminUser.id, adminUser.role, now);

      const refreshed = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as Record<string, unknown>;
      return hydrateOrder(db, refreshed, true);
    });

    AuditService.log({
      actorId: adminUser.id,
      actorRole: adminUser.role,
      action: 'ORDER_REACTIVATED',
      entityType: 'orders',
      entityId: orderId,
      ipAddress,
    });

    return reactivated;
  }

  /**
   * Admin POS Terminal sale: creates a server-authoritative PAID walk-in counter order.
   * Supports 'KITCHEN_QUEUE' (Arrived, stock reserved) and 'INSTANT_HANDOVER' (Collected, stock deducted).
   */
  static createPosOrder(
    adminUser: SafeUser,
    input: {
      items: Array<{ foodId: string; quantity: number }>;
      customerName?: string;
      paymentMethod?: 'COUNTER_CASH' | 'COUNTER_UPI';
      fulfillmentMode?: 'KITCHEN_QUEUE' | 'INSTANT_HANDOVER';
      notes?: string;
    },
    ipAddress?: string
  ): OrderDTO {
    if (!Array.isArray(input.items) || input.items.length === 0) {
      throw Object.assign(new Error('POS bill must contain at least one item'), { statusCode: 400 });
    }

    const qtyMap = new Map<string, number>();
    for (const item of input.items) {
      const fid = String(item?.foodId || '').trim();
      const qty = Number(item?.quantity);
      if (!fid || !Number.isInteger(qty) || qty <= 0 || qty > 50) {
        throw Object.assign(new Error('Invalid POS item quantity (must be integer 1..50)'), { statusCode: 400 });
      }
      qtyMap.set(fid, (qtyMap.get(fid) || 0) + qty);
    }

    const paymentMethod = input.paymentMethod === 'COUNTER_UPI' ? 'COUNTER_UPI' : 'COUNTER_CASH';
    const fulfillmentMode = input.fulfillmentMode === 'INSTANT_HANDOVER' ? 'INSTANT_HANDOVER' : 'KITCHEN_QUEUE';
    const customerName = String(input.customerName || '').trim() || 'Walk-in Counter Customer';
    const notes = String(input.notes || '').trim();

    const created = runTransaction((db) => {
      const now = Date.now();
      const orderId = `ORD-${now}-${generateRandomHex(3).toUpperCase()}`;
      const shortCode = `CC-${generateRandomHex(3).toUpperCase()}`;

      let totalAmount = 0;
      const resolvedItems: Array<{ foodId: string; name: string; price: number; quantity: number; lineTotal: number }> = [];

      for (const [foodId, quantity] of qtyMap.entries()) {
        const foodRow = db
          .prepare(`
            SELECT f.id, f.name, f.price, f.is_available, f.is_active, i.stock_quantity, i.reserved_quantity
            FROM food_items f
            JOIN inventory i ON i.food_item_id = f.id
            WHERE f.id = ?
          `)
          .get(foodId) as Record<string, unknown> | undefined;

        if (!foodRow) throw Object.assign(new Error(`Food item '${foodId}' not found`), { statusCode: 404 });
        if (!foodRow.is_active || !foodRow.is_available) {
          throw Object.assign(new Error(`Food item '${String(foodRow.name)}' is currently unavailable`), { statusCode: 409 });
        }

        if (fulfillmentMode === 'INSTANT_HANDOVER') {
          const deductRes = db
            .prepare(`
              UPDATE inventory
              SET stock_quantity = stock_quantity - ?, version = version + 1, updated_at = ?
              WHERE food_item_id = ? AND (stock_quantity - reserved_quantity) >= ?
            `)
            .run(quantity, now, foodId, quantity);
          if (deductRes.changes === 0) {
            const avail = Math.max(0, Number(foodRow.stock_quantity) - Number(foodRow.reserved_quantity));
            throw Object.assign(new Error(`Insufficient stock for '${String(foodRow.name)}' (available: ${avail}).`), { statusCode: 409 });
          }
          db.prepare(`
            UPDATE food_items
            SET is_available = CASE WHEN (SELECT stock_quantity - reserved_quantity FROM inventory WHERE food_item_id = ?) > 0 THEN 1 ELSE 0 END,
                updated_at = ?
            WHERE id = ?
          `).run(foodId, now, foodId);
          db.prepare(`
            INSERT INTO inventory_movements (id, food_item_id, delta_stock, delta_reserved, reason, reference_id, actor_id, created_at)
            VALUES (?, ?, ?, 0, 'POS_SALE_COMPLETED', ?, ?, ?)
          `).run(`mov_${generateRandomHex(8)}`, foodId, -quantity, orderId, adminUser.id, now);
        } else {
          const reserveRes = db
            .prepare(`
              UPDATE inventory
              SET reserved_quantity = reserved_quantity + ?, version = version + 1, updated_at = ?
              WHERE food_item_id = ? AND (stock_quantity - reserved_quantity) >= ?
            `)
            .run(quantity, now, foodId, quantity);
          if (reserveRes.changes === 0) {
            const avail = Math.max(0, Number(foodRow.stock_quantity) - Number(foodRow.reserved_quantity));
            throw Object.assign(new Error(`Insufficient stock for '${String(foodRow.name)}' (available: ${avail}).`), { statusCode: 409 });
          }
          db.prepare(`
            INSERT INTO inventory_movements (id, food_item_id, delta_stock, delta_reserved, reason, reference_id, actor_id, created_at)
            VALUES (?, ?, 0, ?, 'POS_ORDER_RESERVE', ?, ?, ?)
          `).run(`mov_${generateRandomHex(8)}`, foodId, quantity, orderId, adminUser.id, now);
        }

        const unitPrice = Number(foodRow.price);
        const lineTotal = Math.round(unitPrice * quantity * 100) / 100;
        totalAmount = Math.round((totalAmount + lineTotal) * 100) / 100;
        resolvedItems.push({ foodId, name: String(foodRow.name), price: unitPrice, quantity, lineTotal });
      }

      const targetStatus = fulfillmentMode === 'INSTANT_HANDOVER' ? 'Collected' : 'Arrived';
      const collectedAt = fulfillmentMode === 'INSTANT_HANDOVER' ? now : null;
      const expiresAt = now + config.tokenTtlMs;

      db.prepare(`
        INSERT INTO orders (
          id, short_code, user_id, user_name, user_email, status, total_amount,
          payment_status, payment_method, payment_provider_ref, pickup_time_slot,
          pickup_location, cancellation_reason, version, created_at, arrived_at, collected_at, expires_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'PAID', ?, ?, 'Counter Walk-in', 'POS Counter', ?, 1, ?, ?, ?, ?, ?)
      `).run(
        orderId,
        shortCode,
        adminUser.id,
        customerName,
        adminUser.email,
        targetStatus,
        totalAmount,
        paymentMethod,
        `POS-${shortCode}`,
        notes || null,
        now,
        now,
        collectedAt,
        expiresAt,
        now
      );

      for (const item of resolvedItems) {
        db.prepare(`
          INSERT INTO order_items (id, order_id, food_item_id, item_name, unit_price, quantity, line_total)
          VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(`oi_${generateRandomHex(8)}`, orderId, item.foodId, item.name, item.price, item.quantity, item.lineTotal);
      }

      db.prepare(`
        INSERT INTO order_events (id, order_id, from_status, to_status, actor_id, actor_role, note, created_at)
        VALUES (?, ?, NULL, ?, ?, ?, ?, ?)
      `).run(
        `evt_${generateRandomHex(8)}`,
        orderId,
        targetStatus,
        adminUser.id,
        adminUser.role,
        `POS counter sale (${paymentMethod}, ${fulfillmentMode})`,
        now
      );

      const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as Record<string, unknown>;
      return hydrateOrder(db, row, true);
    });

    AuditService.log({
      actorId: adminUser.id,
      actorRole: adminUser.role,
      action: 'POS_ORDER_CREATED',
      entityType: 'orders',
      entityId: created.id,
      details: { totalAmount: created.totalAmount, paymentMethod, fulfillmentMode },
      ipAddress,
    });

    return created;
  }

  /**
   * Look up an order from a scanned Bill QR payload (`CRAVE:BILL:<id>:<shortCode>`),
   * order reference (`CC-...`), order ID (`ORD-...`), or arrival token (`ARR-...`).
   */
  static lookupOrderByScanRef(rawRef: string, staffUser: SafeUser): OrderDTO {
    this.expireStaleOrders();
    const cleaned = String(rawRef || '').trim();
    if (!cleaned) throw Object.assign(new Error('Scan reference is required'), { statusCode: 400 });

    let candidate = cleaned;
    if (cleaned.toUpperCase().startsWith('CRAVE:BILL:')) {
      const parts = cleaned.split(':');
      candidate = (parts[2] || parts[3] || '').trim();
    }

    const db = getDb();
    const upper = candidate.toUpperCase();
    let orderRow = db.prepare('SELECT * FROM orders WHERE id = ?').get(candidate) as Record<string, unknown> | undefined;

    if (!orderRow && /^CC-[A-Z0-9]{4,12}$/.test(upper)) {
      orderRow = db.prepare('SELECT * FROM orders WHERE UPPER(short_code) = ?').get(upper) as Record<string, unknown> | undefined;
    }

    if (!orderRow && upper.startsWith('ARR-')) {
      const arr = db.prepare('SELECT order_id FROM arrival_tokens WHERE token_hash = ?').get(sha256(upper)) as { order_id: string } | undefined;
      if (arr) {
        orderRow = db.prepare('SELECT * FROM orders WHERE id = ?').get(arr.order_id) as Record<string, unknown> | undefined;
      }
    }

    if (!orderRow) {
      throw Object.assign(new Error('Order not found for scanned QR or reference.'), { statusCode: 404 });
    }

    const isAdmin = ['ADMIN', 'SUPER_ADMIN'].includes(staffUser.role.toUpperCase());
    return hydrateOrder(db, orderRow, isAdmin || String(orderRow.user_id) === staffUser.id);
  }

  /**
   * Update individual or all items in an order (`Arrived` / `Preparing` / `Ready` / `Collected`),
   * advancing the overall order status once all items reach that stage.
   */
  static fulfillOrderItems(
    orderId: string,
    input: { itemIds: string[]; targetStatus: 'Arrived' | 'Preparing' | 'Ready' | 'Collected' },
    staffUser: SafeUser,
    ipAddress?: string
  ): OrderDTO {
    const stages = ['Booked', 'Arrived', 'Preparing', 'Ready', 'Collected'] as const;
    const target = input.targetStatus;
    const targetIdx = stages.indexOf(target);
    if (targetIdx <= 0) {
      throw Object.assign(new Error('Invalid target fulfillment status'), { statusCode: 400 });
    }
    if (!Array.isArray(input.itemIds) || input.itemIds.length === 0) {
      throw Object.assign(new Error('Select at least one item to update'), { statusCode: 400 });
    }

    const result = runTransaction((db) => {
      const orderRow = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as Record<string, unknown> | undefined;
      if (!orderRow) throw Object.assign(new Error('Order not found'), { statusCode: 404 });

      const currentOrderStatus = String(orderRow.status);
      if (['Cancelled', 'Expired'].includes(currentOrderStatus)) {
        throw Object.assign(new Error(`Cannot fulfill items on a ${currentOrderStatus} order`), { statusCode: 409 });
      }

      if (
        targetIdx >= 1 &&
        (orderRow.payment_method === 'RAZORPAY' || orderRow.payment_status === 'FAILED') &&
        orderRow.payment_status !== 'PAID'
      ) {
        throw Object.assign(
          new Error(`Cannot advance order: online payment is not confirmed (${String(orderRow.payment_status)}).`),
          { statusCode: 409 }
        );
      }

      const hydratedBefore = hydrateOrder(db, orderRow, false);
      const itemMap: Record<string, string> = { ...(hydratedBefore.itemStatuses || {}) };
      for (const it of hydratedBefore.items) {
        if (!itemMap[it.foodId]) itemMap[it.foodId] = currentOrderStatus;
      }

      const validFoodIds = new Set(hydratedBefore.items.map((i) => i.foodId));
      for (const fid of input.itemIds) {
        if (!validFoodIds.has(fid)) {
          throw Object.assign(new Error(`Item '${fid}' does not belong to this order`), { statusCode: 400 });
        }
        const curIdx = stages.indexOf((itemMap[fid] || currentOrderStatus) as any);
        if (curIdx > targetIdx) continue;
        if (targetIdx - curIdx > 1 && currentOrderStatus === 'Booked' && target !== 'Arrived') {
          throw Object.assign(new Error('Arrival must be verified before starting preparation'), { statusCode: 409 });
        }
        itemMap[fid] = target;
      }

      const now = Date.now();
      db.prepare(`
        INSERT INTO order_events (id, order_id, from_status, to_status, actor_id, actor_role, note, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        `evt_${generateRandomHex(8)}`,
        orderId,
        currentOrderStatus,
        currentOrderStatus,
        staffUser.id,
        staffUser.role,
        JSON.stringify({ type: 'ITEM_FULFILLMENT', targetStatus: target, itemIds: input.itemIds, itemStatuses: itemMap }),
        now
      );

      // Advance overall order status if all items have reached >= targetIdx
      const minStageIdx = Math.min(
        ...hydratedBefore.items.map((it) => Math.max(0, stages.indexOf((itemMap[it.foodId] || currentOrderStatus) as any)))
      );
      const currentOrderIdx = stages.indexOf(currentOrderStatus as any);

      if (minStageIdx > currentOrderIdx) {
        const nextOrderStatus = stages[minStageIdx];
        if (nextOrderStatus === 'Arrived') {
          db.prepare('UPDATE arrival_tokens SET used_at = COALESCE(used_at, ?), used_by = COALESCE(used_by, ?) WHERE order_id = ?').run(now, staffUser.id, orderId);
          db.prepare("UPDATE orders SET status = 'Arrived', arrived_at = COALESCE(arrived_at, ?), version = version + 1, updated_at = ? WHERE id = ?").run(now, now, orderId);
        } else if (nextOrderStatus === 'Preparing') {
          db.prepare("UPDATE orders SET status = 'Preparing', arrived_at = COALESCE(arrived_at, ?), preparing_at = COALESCE(preparing_at, ?), version = version + 1, updated_at = ? WHERE id = ?").run(now, now, now, orderId);
        } else if (nextOrderStatus === 'Ready') {
          db.prepare("UPDATE orders SET status = 'Ready', arrived_at = COALESCE(arrived_at, ?), preparing_at = COALESCE(preparing_at, ?), ready_at = COALESCE(ready_at, ?), version = version + 1, updated_at = ? WHERE id = ?").run(now, now, now, now, orderId);
          const existingCol = db.prepare('SELECT id FROM collection_tokens WHERE order_id = ?').get(orderId);
          if (!existingCol) {
            const rawCol = generateVerificationToken('COL');
            db.prepare('INSERT INTO collection_tokens (id, order_id, token_hash, token_value, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(
              `col_${generateRandomHex(8)}`,
              orderId,
              sha256(rawCol),
              rawCol,
              now + config.tokenTtlMs,
              now
            );
          }
        } else if (nextOrderStatus === 'Collected') {
          db.prepare('UPDATE collection_tokens SET used_at = COALESCE(used_at, ?), used_by = COALESCE(used_by, ?) WHERE order_id = ?').run(now, staffUser.id, orderId);
          for (const it of hydratedBefore.items) {
            db.prepare(`
              UPDATE inventory
              SET stock_quantity = MAX(0, stock_quantity - ?),
                  reserved_quantity = MAX(0, reserved_quantity - ?),
                  version = version + 1,
                  updated_at = ?
              WHERE food_item_id = ?
            `).run(it.quantity, it.quantity, now, it.foodId);
          }
          db.prepare("UPDATE orders SET status = 'Collected', arrived_at = COALESCE(arrived_at, ?), preparing_at = COALESCE(preparing_at, ?), ready_at = COALESCE(ready_at, ?), collected_at = COALESCE(collected_at, ?), version = version + 1, updated_at = ? WHERE id = ?").run(now, now, now, now, now, orderId);
        }

        db.prepare(`
          INSERT INTO order_events (id, order_id, from_status, to_status, actor_id, actor_role, note, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(`evt_${generateRandomHex(8)}`, orderId, currentOrderStatus, nextOrderStatus, staffUser.id, staffUser.role, `All items marked ${nextOrderStatus} via QR scanner`, now);
      }

      const refreshed = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as Record<string, unknown>;
      const isAdmin = ['ADMIN', 'SUPER_ADMIN'].includes(staffUser.role.toUpperCase());
      return hydrateOrder(db, refreshed, isAdmin || String(orderRow.user_id) === staffUser.id);
    });

    AuditService.log({
      actorId: staffUser.id,
      actorRole: staffUser.role,
      action: 'ORDER_ITEMS_FULFILLED',
      entityType: 'orders',
      entityId: orderId,
      details: { targetStatus: target, itemIds: input.itemIds },
      ipAddress,
    });

    return result;
  }

  /**
   * POS Counter Cash Acceptance: marks a pending counter/cash order as PAID (COUNTER_CASH)
   * and confirms it into the Arrived kitchen queue if it was Booked.
   */
  static acceptCounterCash(
    orderId: string,
    expectedVersion: number | undefined,
    staffUser: SafeUser,
    ipAddress?: string
  ): OrderDTO {
    const now = Date.now();

    const updated = runTransaction((db) => {
      const orderRow = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as Record<string, unknown> | undefined;
      if (!orderRow) {
        throw Object.assign(new Error('Order not found'), { statusCode: 404 });
      }
      if (expectedVersion !== undefined && Number(orderRow.version) !== expectedVersion) {
        throw Object.assign(new Error('Order was modified concurrently. Please refresh.'), { statusCode: 409 });
      }

      const currentStatus = String(orderRow.status);
      if (['Cancelled', 'Expired', 'Payment Failed', 'Refunded'].includes(currentStatus)) {
        throw Object.assign(new Error(`Cannot accept cash for ${currentStatus} order`), { statusCode: 409 });
      }

      const currentPayStatus = String(orderRow.payment_status || 'PENDING').toUpperCase();
      if (currentPayStatus === 'PAID') {
        throw Object.assign(new Error('Order is already paid'), { statusCode: 409 });
      }

      const currentPayMethod = String(orderRow.payment_method || 'COUNTER').toUpperCase();
      if (!['COUNTER', 'COUNTER_CASH', 'CASH'].includes(currentPayMethod)) {
        throw Object.assign(
          new Error(`Cash acceptance is only for counter/cash orders (current method: ${currentPayMethod})`),
          { statusCode: 409 }
        );
      }

      const nextStatus = currentStatus === 'Booked' ? 'Arrived' : currentStatus;

      db.prepare(`
        UPDATE orders
        SET payment_method = 'COUNTER_CASH',
            payment_status = 'PAID',
            status = ?,
            arrived_at = CASE WHEN status = 'Booked' THEN COALESCE(arrived_at, ?) ELSE arrived_at END,
            version = version + 1,
            updated_at = ?
        WHERE id = ?
      `).run(nextStatus, now, now, orderId);

      if (currentStatus === 'Booked') {
        db.prepare('UPDATE arrival_tokens SET used_at = COALESCE(used_at, ?) WHERE order_id = ?').run(now, orderId);
      }

      db.prepare(`
        INSERT INTO order_events (id, order_id, from_status, to_status, actor_id, actor_role, note, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        `evt_${generateRandomHex(8)}`,
        orderId,
        currentStatus,
        nextStatus,
        staffUser.id,
        staffUser.role,
        'Counter cash accepted & order confirmed at POS',
        now
      );

      const refreshed = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as Record<string, unknown>;
      const isAdmin = ['ADMIN', 'SUPER_ADMIN'].includes(staffUser.role.toUpperCase());
      return hydrateOrder(db, refreshed, isAdmin || String(orderRow.user_id) === staffUser.id);
    });

    AuditService.log({
      actorId: staffUser.id,
      actorRole: staffUser.role,
      action: 'POS_CASH_ACCEPTED',
      entityType: 'orders',
      entityId: orderId,
      details: { totalAmount: updated.totalAmount, status: updated.status },
      ipAddress,
    });

    return updated;
  }
}
