import fs from 'fs';
import os from 'os';
import path from 'path';
import http from 'http';
import crypto from 'crypto';

process.env.NODE_ENV = 'test';
process.env.DISABLE_RATE_LIMIT = 'true';

import { createApp } from '../../backend/src/app';
import { config } from '../../backend/src/config/env';
import { closeDatabase, getDb, initDatabase } from '../../backend/src/db/database';
import { OrderService } from '../../backend/src/services/orders/order.service';

let passed = 0;
let failed = 0;

function assert(condition: boolean, label: string) {
  if (condition) {
    passed++;
    console.log(`  ✓ ${label}`);
  } else {
    failed++;
    console.error(`  ✗ FAIL: ${label}`);
  }
}

interface CookieJar {
  session?: string;
  csrf?: string;
}

function updateJar(jar: CookieJar, res: Response) {
  const setCookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
  for (const raw of setCookies) {
    if (raw.startsWith('cc_session=')) {
      const val = raw.split(';')[0].slice('cc_session='.length);
      jar.session = val || undefined;
    }
    if (raw.startsWith('cc_csrf=')) {
      const val = raw.split(';')[0].slice('cc_csrf='.length);
      jar.csrf = val || undefined;
    }
  }
}

async function apiCall(
  baseUrl: string,
  method: string,
  urlPath: string,
  jar?: CookieJar,
  body?: unknown,
  extraHeaders: Record<string, string> = {}
): Promise<{ status: number; data: any; res: Response }> {
  const headers: Record<string, string> = { ...extraHeaders };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (jar?.session) {
    const cookies: string[] = [`cc_session=${jar.session}`];
    if (jar.csrf) cookies.push(`cc_csrf=${jar.csrf}`);
    headers['Cookie'] = cookies.join('; ');
    if (!['GET', 'HEAD', 'OPTIONS'].includes(method.toUpperCase()) && jar.csrf && !('X-CSRF-Token' in extraHeaders)) {
      headers['X-CSRF-Token'] = jar.csrf;
    }
  }

  const res = await fetch(`${baseUrl}${urlPath}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (jar) updateJar(jar, res);
  const text = await res.text();
  let data: any = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text };
  }
  return { status: res.status, data, res };
}

async function main() {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cravecanteen-test-'));
  const tempDbPath = path.join(tempDir, 'test.db');

  const app = await createApp({ databasePath: tempDbPath, skipVite: true });
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const addr = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    console.log('\n🧪 Suite 1: Authentication, Cookies, CSRF & RBAC...');
    const unauth = await apiCall(baseUrl, 'GET', '/api/orders');
    assert(unauth.status === 401, 'Unauthenticated GET /api/orders returns 401');

    const studentJar: CookieJar = {};
    const reg = await apiCall(baseUrl, 'POST', '/api/auth/register', studentJar, {
      name: 'Test Student',
      email: 'test.student@campus.edu',
      password: 'Password123!',
      studentId: 'STU-999',
    });
    assert(reg.status === 201 && Boolean(studentJar.session) && Boolean(studentJar.csrf), 'Student registration succeeds & sets session + CSRF cookies');
    assert(reg.data.user?.role === 'STUDENT' && !('passwordHash' in reg.data.user), 'Registered user is STUDENT and passwordHash is not exposed');

    const me = await apiCall(baseUrl, 'GET', '/api/auth/me', studentJar);
    assert(me.status === 200 && me.data.user?.email === 'test.student@campus.edu', 'GET /api/auth/me verifies HTTP-only cookie session');

    const profUpdate = await apiCall(baseUrl, 'PATCH', '/api/auth/profile', studentJar, {
      name: 'Test Student Updated',
      department: 'ECE',
    });
    assert(profUpdate.status === 200 && profUpdate.data.user?.name === 'Test Student Updated', 'PATCH /api/auth/profile updates user profile in SQLite');

    // CSRF check
    const noCsrf = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `cc_session=${studentJar.session}; cc_csrf=${studentJar.csrf}`,
      },
      body: JSON.stringify({ items: [{ foodId: 'food_1', quantity: 1 }] }),
    });
    assert(noCsrf.status === 403, 'Cookie-authenticated mutation without X-CSRF-Token is blocked (403)');

    // RBAC checks
    const stuToStaff = await apiCall(baseUrl, 'POST', '/api/orders/verify-arrival', studentJar, { token: 'ARR-FAKE' });
    assert(stuToStaff.status === 403, 'Student accessing staff verify-arrival endpoint returns 403');

    const stuToAdmin = await apiCall(baseUrl, 'GET', '/api/admin/dashboard', studentJar);
    assert(stuToAdmin.status === 403, 'Student accessing admin dashboard returns 403');

    // Invalid login & lockout
    const missingPass = await apiCall(baseUrl, 'POST', '/api/auth/login', undefined, { email: 'test.student@campus.edu' });
    assert(missingPass.status === 400, 'Login with missing password returns 400');

    const staffJar: CookieJar = {};
    const staffLogin = await apiCall(baseUrl, 'POST', '/api/auth/login', staffJar, {
      email: 'kitchen@cravecanteen.edu',
      password: process.env.SEED_DEFAULT_PASSWORD || 'Crave@2026!',
    });
    assert(staffLogin.status === 200 && staffLogin.data.user?.role === 'STAFF', 'Staff login succeeds');

    const staffToAdmin = await apiCall(baseUrl, 'GET', '/api/admin/dashboard', staffJar);
    assert(staffToAdmin.status === 403, 'Staff accessing admin dashboard returns 403');

    const adminJar: CookieJar = {};
    const adminLogin = await apiCall(baseUrl, 'POST', '/api/auth/login', adminJar, {
      email: 'admin@cravecanteen.edu',
      password: process.env.SEED_DEFAULT_PASSWORD || 'Crave@2026!',
    });
    assert(adminLogin.status === 200 && adminLogin.data.user?.role === 'ADMIN', 'Admin login succeeds');

    // Account lockout test on dedicated user
    await apiCall(baseUrl, 'POST', '/api/auth/register', undefined, {
      name: 'Lockout User',
      email: 'lockout@campus.edu',
      password: 'Password123!',
    });
    for (let i = 0; i < 5; i++) {
      await apiCall(baseUrl, 'POST', '/api/auth/login', undefined, {
        email: 'lockout@campus.edu',
        password: 'WrongPassword!',
      });
    }
    const lockedRes = await apiCall(baseUrl, 'POST', '/api/auth/login', undefined, {
      email: 'lockout@campus.edu',
      password: 'Password123!',
    });
    assert(lockedRes.status === 423, 'Account locks (423) after 5 failed login attempts');

    console.log('\n🧪 Suite 2: Menu, Server-Authoritative Pricing & Idempotency...');
    const menuRes = await apiCall(baseUrl, 'GET', '/api/menu', studentJar);
    assert(menuRes.status === 200 && Array.isArray(menuRes.data.items) && menuRes.data.items.length > 0, 'GET /api/menu returns DB items');
    const targetItem = menuRes.data.items[0];

    const idemKey = 'idem-order-test-1';
    const orderCreate = await apiCall(
      baseUrl,
      'POST',
      '/api/orders',
      studentJar,
      { items: [{ foodId: targetItem.id, quantity: 2 }], totalAmount: 0.01 }, // attempt price tampering
      { 'Idempotency-Key': idemKey }
    );
    const createdOrder = orderCreate.data.order;
    assert(orderCreate.status === 201 && createdOrder.totalAmount === targetItem.price * 2, 'Order created with server-authoritative total (client price ignored)');
    assert(createdOrder.status === 'Booked' && Boolean(createdOrder.arrivalToken?.token), 'Order starts in Booked with single-use arrivalToken');
    assert(createdOrder.paymentStatus === 'NOT_INTEGRATED', 'Payment status honestly reports NOT_INTEGRATED');

    const replayOrder = await apiCall(
      baseUrl,
      'POST',
      '/api/orders',
      studentJar,
      { items: [{ foodId: targetItem.id, quantity: 2 }] },
      { 'Idempotency-Key': idemKey }
    );
    assert(replayOrder.status === 200 && replayOrder.data.replayed === true && replayOrder.data.order.id === createdOrder.id, 'Duplicate submission with same idempotency key replays original order');

    const modifiedIdem = await apiCall(
      baseUrl,
      'POST',
      '/api/orders',
      studentJar,
      { items: [{ foodId: targetItem.id, quantity: 3 }] },
      { 'Idempotency-Key': idemKey }
    );
    assert(modifiedIdem.status === 409, 'Reused idempotency key with modified payload is rejected (409)');

    const badFood = await apiCall(baseUrl, 'POST', '/api/orders', studentJar, {
      items: [{ foodId: 'nonexistent-food-999', quantity: 1 }],
    });
    assert(badFood.status === 404, 'Invalid food item returns 404');

    console.log('\n🧪 Suite 3: Concurrency & Atomic Last-Item Stock Reservation...');
    const raceItemRes = await apiCall(baseUrl, 'POST', '/api/menu', adminJar, {
      name: 'Limited Edition Biryani',
      price: 150,
      category: 'Lunch',
      stockQuantity: 1,
    });
    assert(raceItemRes.status === 201, 'Admin creates test item with stock = 1');
    const raceFoodId = raceItemRes.data.item.id;

    const concurrentAttempts = await Promise.all(
      [1, 2, 3, 4, 5].map((idx) =>
        apiCall(
          baseUrl,
          'POST',
          '/api/orders',
          studentJar,
          { items: [{ foodId: raceFoodId, quantity: 1 }] },
          { 'Idempotency-Key': `race-${idx}` }
        )
      )
    );
    const successes = concurrentAttempts.filter((r) => r.status === 201);
    const conflicts = concurrentAttempts.filter((r) => r.status === 409);
    assert(successes.length === 1 && conflicts.length === 4, `Concurrent last-item ordering: 1 succeeded, 4 rejected (${successes.length}/${conflicts.length})`);

    console.log('\n🧪 Suite 4: Order State Machine, Token Separation & Replay Protection...');
    const ord = createdOrder;
    const arrToken = ord.arrivalToken.token;

    // Cannot prepare before arrival
    const prepEarly = await apiCall(baseUrl, 'POST', `/api/orders/${ord.id}/prepare`, staffJar, { expectedVersion: ord.version });
    assert(prepEarly.status === 409, 'Starting preparation before arrival is rejected (409)');

    // Invalid arrival token
    const badArr = await apiCall(baseUrl, 'POST', '/api/orders/verify-arrival', staffJar, { token: 'ARR-INVALID0000' });
    assert(badArr.status === 400, 'Invalid arrival token rejected (400)');

    // Arrival token cannot be used for collection
    const arrForCol = await apiCall(baseUrl, 'POST', '/api/orders/verify-collection', staffJar, { token: arrToken });
    assert(arrForCol.status === 400, 'Arrival token cannot be used for collection verification (400)');

    // Valid arrival verification
    const arrOk = await apiCall(baseUrl, 'POST', '/api/orders/verify-arrival', staffJar, { token: arrToken, expectedVersion: ord.version });
    assert(arrOk.status === 200 && arrOk.data.order.status === 'Arrived', 'Booked -> Arrived via arrival token');

    // Replayed arrival token
    const arrReplay = await apiCall(baseUrl, 'POST', '/api/orders/verify-arrival', staffJar, { token: arrToken });
    assert(arrReplay.status === 409, 'Replayed arrival token rejected (409)');

    // Stale version check
    const stalePrep = await apiCall(baseUrl, 'POST', `/api/orders/${ord.id}/prepare`, staffJar, { expectedVersion: 1 });
    assert(stalePrep.status === 409, 'Stale expectedVersion rejected (409)');

    // Cancel after arrival rejected
    const cancelAfterArr = await apiCall(baseUrl, 'POST', `/api/orders/${ord.id}/cancel`, studentJar, {});
    assert(cancelAfterArr.status === 409, 'Cancellation after arrival is rejected (409)');

    // Arrived -> Preparing -> Ready -> Collected
    const prepOk = await apiCall(baseUrl, 'POST', `/api/orders/${ord.id}/prepare`, staffJar, { expectedVersion: arrOk.data.order.version });
    assert(prepOk.status === 200 && prepOk.data.order.status === 'Preparing', 'Arrived -> Preparing');

    const readyOk = await apiCall(baseUrl, 'POST', `/api/orders/${ord.id}/ready`, staffJar, { expectedVersion: prepOk.data.order.version });
    assert(readyOk.status === 200 && readyOk.data.order.status === 'Ready', 'Preparing -> Ready');

    // Student fetches order to get collection token
    const studentOrderView = await apiCall(baseUrl, 'GET', `/api/orders/${ord.id}`, studentJar);
    const colToken = studentOrderView.data.order?.collectionToken?.token;
    assert(Boolean(colToken), 'Student receives single-use collection token when Ready');

    // Collection token cannot be used for arrival
    const colForArr = await apiCall(baseUrl, 'POST', '/api/orders/verify-arrival', staffJar, { token: colToken });
    assert(colForArr.status === 400, 'Collection token cannot be used for arrival verification (400)');

    // Valid collection verification
    const colOk = await apiCall(baseUrl, 'POST', '/api/orders/verify-collection', staffJar, { token: colToken });
    assert(colOk.status === 200 && colOk.data.order.status === 'Collected', 'Ready -> Collected via collection token');

    // Replayed collection token
    const colReplay = await apiCall(baseUrl, 'POST', '/api/orders/verify-collection', staffJar, { token: colToken });
    assert(colReplay.status === 409, 'Replayed collection token rejected (409)');

    console.log('\n🧪 Suite 5: Cancellation, Expiry Stock Release, Admin Stats & Persistence...');
    // Cancel the race order (still Booked) -> stock should return to 1
    const raceOrdId = successes[0].data.order.id;
    const cancelOk = await apiCall(baseUrl, 'POST', `/api/orders/${raceOrdId}/cancel`, studentJar, { reason: 'Changed mind' });
    assert(cancelOk.status === 200 && cancelOk.data.order.status === 'Cancelled', 'Student cancels Booked order');

    const itemAfterCancel = await apiCall(baseUrl, 'GET', `/api/menu/${raceFoodId}`, studentJar);
    assert(itemAfterCancel.data.item.availableQuantity === 1, 'Cancellation releases reserved stock back to availableQuantity');

    // Expiry test
    const expOrdRes = await apiCall(baseUrl, 'POST', '/api/orders', studentJar, {
      items: [{ foodId: raceFoodId, quantity: 1 }],
    });
    const expOrdId = expOrdRes.data.order.id;
    getDb().prepare('UPDATE orders SET expires_at = ? WHERE id = ?').run(Date.now() - 1000, expOrdId);
    const expiredCount = OrderService.expireStaleOrders();
    const itemAfterExpire = await apiCall(baseUrl, 'GET', `/api/menu/${raceFoodId}`, studentJar);
    assert(expiredCount >= 1 && itemAfterExpire.data.item.availableQuantity === 1, 'Expired order releases reserved stock');

    // Admin dashboard & audit logs
    const dashRes = await apiCall(baseUrl, 'GET', '/api/admin/dashboard', adminJar);
    assert(dashRes.status === 200 && dashRes.data.orders.completed >= 1, 'Admin dashboard returns real DB order counts');

    const auditRes = await apiCall(baseUrl, 'GET', '/api/admin/audit-logs', adminJar);
    assert(auditRes.status === 200 && Array.isArray(auditRes.data.logs) && auditRes.data.logs.length > 0, 'Audit logs recorded in DB');

    // Logout & session invalidation
    const logoutRes = await apiCall(baseUrl, 'POST', '/api/auth/logout', studentJar);
    assert(logoutRes.status === 200, 'Logout succeeds');
    const afterLogout = await apiCall(baseUrl, 'GET', '/api/auth/me', studentJar);
    assert(afterLogout.status === 401, 'Session invalidated after logout (401)');

    // Restart persistence check
    closeDatabase();
    initDatabase(tempDbPath);
    const persistedOrder = getDb().prepare('SELECT status FROM orders WHERE id = ?').get(ord.id) as { status: string } | undefined;
    assert(persistedOrder?.status === 'Collected', 'Database records persist across close & restart');

    console.log('\n🧪 Suite 6: Razorpay Payment Integration, Signature & Webhook Verification...');
    const payStatusDisabled = await apiCall(baseUrl, 'GET', '/api/payments/status');
    assert(payStatusDisabled.status === 200 && payStatusDisabled.data.status === 'DISABLED', 'GET /api/payments/status reports DISABLED when Razorpay keys are unset');

    // Create a fresh student session & order for Razorpay tests
    const rzpJar: CookieJar = {};
    await apiCall(baseUrl, 'POST', '/api/auth/login', rzpJar, {
      email: 'test.student@campus.edu',
      password: 'Password123!',
    });
    const rzpOrdRes = await apiCall(baseUrl, 'POST', '/api/orders', rzpJar, {
      items: [{ foodId: targetItem.id, quantity: 1 }],
    });
    const rzpOrderId = rzpOrdRes.data.order.id;

    const disabledCreate = await apiCall(baseUrl, 'POST', '/api/payments/razorpay/create-order', rzpJar, {
      orderId: rzpOrderId,
    });
    assert(disabledCreate.status === 503, 'POST /api/payments/razorpay/create-order returns 503 when Razorpay keys are unset');

    // Configure test Razorpay secrets in memory and seed a Razorpay payment record to test HMAC verification & webhook
    config.razorpay.keyId = 'rzp_test_crave123';
    config.razorpay.keySecret = 'rzp_test_secret_456';
    config.razorpay.webhookSecret = 'rzp_webhook_secret_789';

    const payStatusActive = await apiCall(baseUrl, 'GET', '/api/payments/status');
    assert(payStatusActive.status === 200 && payStatusActive.data.status === 'ACTIVE' && payStatusActive.data.keyId === 'rzp_test_crave123', 'GET /api/payments/status reports ACTIVE with public keyId (no secret exposed)');

    const fakeRzpOrderId = 'order_RzpTest001';
    const fakeRzpPaymentId = 'pay_RzpTest001';
    getDb().prepare(`
      INSERT INTO payments (id, order_id, user_id, provider, razorpay_order_id, amount_paise, currency, status, created_at, updated_at)
      VALUES (?, ?, ?, 'RAZORPAY', ?, ?, 'INR', 'CREATED', ?, ?)
    `).run('pay_test_1', rzpOrderId, rzpOrdRes.data.order.userId, fakeRzpOrderId, Math.round(rzpOrdRes.data.order.totalAmount * 100), Date.now(), Date.now());
    getDb().prepare(`UPDATE orders SET razorpay_order_id = ?, payment_status = 'PENDING' WHERE id = ?`).run(fakeRzpOrderId, rzpOrderId);

    const invalidSigRes = await apiCall(baseUrl, 'POST', '/api/payments/razorpay/verify', rzpJar, {
      orderId: rzpOrderId,
      razorpayOrderId: fakeRzpOrderId,
      razorpayPaymentId: fakeRzpPaymentId,
      razorpaySignature: 'tampered_signature_000',
    });
    assert(invalidSigRes.status === 400, 'Invalid Razorpay checkout signature is rejected (400)');

    const validSig = crypto
      .createHmac('sha256', config.razorpay.keySecret)
      .update(`${fakeRzpOrderId}|${fakeRzpPaymentId}`)
      .digest('hex');

    const validSigRes = await apiCall(baseUrl, 'POST', '/api/payments/razorpay/verify', rzpJar, {
      orderId: rzpOrderId,
      razorpayOrderId: fakeRzpOrderId,
      razorpayPaymentId: fakeRzpPaymentId,
      razorpaySignature: validSig,
    });
    assert(validSigRes.status === 200 && validSigRes.data.paymentStatus === 'PENDING', 'Frontend verify does NOT mark order PAID alone (remains PENDING until webhook)');

    const signHook = (body: string) =>
      crypto.createHmac('sha256', config.razorpay.webhookSecret).update(body).digest('hex');

    // 1. Missing & invalid signature rejection on /api/webhooks/razorpay
    const missingSigHook = await fetch(`${baseUrl}/api/webhooks/razorpay`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event: 'payment.captured' }),
    });
    assert(missingSigHook.status === 401, 'POST /api/webhooks/razorpay rejects missing signature (401)');

    const badSigHook = await fetch(`${baseUrl}/api/webhooks/razorpay`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Razorpay-Signature': 'bad_sig' },
      body: JSON.stringify({ event: 'payment.captured' }),
    });
    assert(badSigHook.status === 401, 'POST /api/webhooks/razorpay rejects invalid signature (401)');

    // 2. payment.captured webhook marks order PAID
    const capturedBody = JSON.stringify({
      event: 'payment.captured',
      payload: { payment: { entity: { id: fakeRzpPaymentId, order_id: fakeRzpOrderId, status: 'captured' } } },
    });
    const capturedRes = await fetch(`${baseUrl}/api/webhooks/razorpay`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Razorpay-Signature': signHook(capturedBody),
        'X-Razorpay-Event-Id': 'evt_rzp_captured_001',
      },
      body: capturedBody,
    });
    const capturedJson = await capturedRes.json() as any;
    assert(capturedRes.status === 200 && capturedJson.duplicate === false, 'payment.captured webhook processed (200)');

    const paidOrderRow = getDb().prepare('SELECT payment_status, razorpay_payment_id FROM orders WHERE id = ?').get(rzpOrderId) as { payment_status: string; razorpay_payment_id: string };
    assert(paidOrderRow.payment_status === 'PAID' && paidOrderRow.razorpay_payment_id === fakeRzpPaymentId, 'payment.captured marks order PAID with razorpay_payment_id');

    // 3. Duplicate webhook idempotency
    const dupRes = await fetch(`${baseUrl}/api/webhooks/razorpay`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Razorpay-Signature': signHook(capturedBody),
        'X-Razorpay-Event-Id': 'evt_rzp_captured_001',
      },
      body: capturedBody,
    });
    const dupJson = await dupRes.json() as any;
    assert(dupRes.status === 200 && dupJson.duplicate === true, 'Duplicate webhook event is idempotently ignored (duplicate: true)');

    // 4. Conflicting payment.failed must NOT overwrite PAID order
    const conflictFailedBody = JSON.stringify({
      event: 'payment.failed',
      payload: { payment: { entity: { id: fakeRzpPaymentId, order_id: fakeRzpOrderId, error_description: 'Late failure' } } },
    });
    const conflictRes = await fetch(`${baseUrl}/api/webhooks/razorpay`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Razorpay-Signature': signHook(conflictFailedBody),
        'X-Razorpay-Event-Id': 'evt_rzp_conflict_001',
      },
      body: conflictFailedBody,
    });
    assert(conflictRes.status === 200, 'Conflicting payment.failed webhook handled safely (200)');
    const stillPaidRow = getDb().prepare('SELECT payment_status FROM orders WHERE id = ?').get(rzpOrderId) as { payment_status: string };
    assert(stillPaidRow.payment_status === 'PAID', 'Conflicting payment.failed does NOT overwrite PAID order');

    // 5. order.paid webhook on a second order
    const rzpOrd2Res = await apiCall(baseUrl, 'POST', '/api/orders', rzpJar, { items: [{ foodId: targetItem.id, quantity: 1 }] });
    const rzpOrderId2 = rzpOrd2Res.data.order.id;
    const fakeRzpOrderId2 = 'order_RzpTest002';
    getDb().prepare(`INSERT INTO payments (id, order_id, user_id, provider, razorpay_order_id, amount_paise, currency, status, created_at, updated_at) VALUES (?, ?, ?, 'RAZORPAY', ?, ?, 'INR', 'CREATED', ?, ?)`).run('pay_test_2', rzpOrderId2, rzpOrd2Res.data.order.userId, fakeRzpOrderId2, Math.round(rzpOrd2Res.data.order.totalAmount * 100), Date.now(), Date.now());
    getDb().prepare(`UPDATE orders SET razorpay_order_id = ?, payment_status = 'PENDING' WHERE id = ?`).run(fakeRzpOrderId2, rzpOrderId2);

    const orderPaidBody = JSON.stringify({
      event: 'order.paid',
      payload: {
        order: { entity: { id: fakeRzpOrderId2, status: 'paid' } },
        payment: { entity: { id: 'pay_RzpTest002', order_id: fakeRzpOrderId2 } },
      },
    });
    const orderPaidRes = await fetch(`${baseUrl}/api/webhooks/razorpay`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Razorpay-Signature': signHook(orderPaidBody) },
      body: orderPaidBody,
    });
    assert(orderPaidRes.status === 200, 'order.paid webhook processed (200)');
    const paidRow2 = getDb().prepare('SELECT payment_status FROM orders WHERE id = ?').get(rzpOrderId2) as { payment_status: string };
    assert(paidRow2.payment_status === 'PAID', 'order.paid marks second order PAID');

    // 6. payment.failed on an unpaid order marks FAILED
    const rzpOrd3Res = await apiCall(baseUrl, 'POST', '/api/orders', rzpJar, { items: [{ foodId: targetItem.id, quantity: 1 }] });
    const rzpOrderId3 = rzpOrd3Res.data.order.id;
    const fakeRzpOrderId3 = 'order_RzpTest003';
    getDb().prepare(`INSERT INTO payments (id, order_id, user_id, provider, razorpay_order_id, amount_paise, currency, status, created_at, updated_at) VALUES (?, ?, ?, 'RAZORPAY', ?, ?, 'INR', 'CREATED', ?, ?)`).run('pay_test_3', rzpOrderId3, rzpOrd3Res.data.order.userId, fakeRzpOrderId3, Math.round(rzpOrd3Res.data.order.totalAmount * 100), Date.now(), Date.now());
    getDb().prepare(`UPDATE orders SET razorpay_order_id = ?, payment_status = 'PENDING' WHERE id = ?`).run(fakeRzpOrderId3, rzpOrderId3);

    const failedBody = JSON.stringify({
      event: 'payment.failed',
      payload: { payment: { entity: { id: 'pay_RzpTest003', order_id: fakeRzpOrderId3, error_description: 'Insufficient funds' } } },
    });
    const failedRes = await fetch(`${baseUrl}/api/webhooks/razorpay`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Razorpay-Signature': signHook(failedBody) },
      body: failedBody,
    });
    assert(failedRes.status === 200, 'payment.failed webhook processed (200)');
    const failedRow3 = getDb().prepare('SELECT payment_status FROM orders WHERE id = ?').get(rzpOrderId3) as { payment_status: string };
    assert(failedRow3.payment_status === 'FAILED', 'payment.failed marks unpaid order FAILED');

    // 6b. Unpaid Razorpay order MUST NOT be arrival-verified or enter food preparation
    const arrToken3 = rzpOrd3Res.data.order.arrivalToken.token;
    const arr3Res = await apiCall(baseUrl, 'POST', '/api/orders/verify-arrival', staffJar, { token: arrToken3 });
    assert(arr3Res.status === 409, 'Unpaid Razorpay order (FAILED) is blocked from arrival verification (409)');
    const prepUnpaidRes = await apiCall(baseUrl, 'POST', `/api/orders/${rzpOrderId3}/prepare`, staffJar, {});
    assert(prepUnpaidRes.status === 409, 'Unpaid Razorpay order (FAILED) is blocked from entering food preparation (409)');

    // 6c. Paid Razorpay order CAN enter food preparation
    const arrToken2 = rzpOrd2Res.data.order.arrivalToken.token;
    await apiCall(baseUrl, 'POST', '/api/orders/verify-arrival', staffJar, { token: arrToken2 });
    const prepPaidRes = await apiCall(baseUrl, 'POST', `/api/orders/${rzpOrderId2}/prepare`, staffJar, {});
    assert(prepPaidRes.status === 200 && prepPaidRes.data.order.status === 'Preparing', 'PAID Razorpay order enters food preparation (200)');

    // 7. refund.processed webhook updates order to REFUNDED
    const webhookBody = JSON.stringify({
      event: 'refund.processed',
      payload: { refund: { entity: { id: 'rfnd_Test001', payment_id: fakeRzpPaymentId } } },
    });
    const goodWebhook = await fetch(`${baseUrl}/api/webhooks/razorpay`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Razorpay-Signature': signHook(webhookBody) },
      body: webhookBody,
    });
    assert(goodWebhook.status === 200, 'refund.processed webhook with valid HMAC signature processed (200)');

    const refundedRow = getDb().prepare('SELECT payment_status, refund_status, refund_id FROM orders WHERE id = ?').get(rzpOrderId) as { payment_status: string; refund_status: string; refund_id: string };
    assert(refundedRow.payment_status === 'REFUNDED' && refundedRow.refund_status === 'PROCESSED' && refundedRow.refund_id === 'rfnd_Test001', 'refund.processed updates order to REFUNDED with provider refund_id');

    console.log('\n🧪 Suite 7: Admin Token Visibility, Missing Token Recovery & CC-Reference Arrival Verification...');
    // Re-login student, staff, admin since earlier logout invalidated student session
    const s7Login = await apiCall(baseUrl, 'POST', '/api/auth/login', studentJar, {
      email: 'student@cravecanteen.edu',
      password: process.env.SEED_DEFAULT_PASSWORD || 'Crave@2026!',
    });
    assert(s7Login.status === 200, 'Student logged in for Suite 7');

    // Create a Counter order and test Admin visibility + missing token recovery
    const s7OrdRes = await apiCall(baseUrl, 'POST', '/api/orders', studentJar, {
      items: [{ foodId: targetItem.id, quantity: 1 }],
      paymentMethod: 'COUNTER',
      idempotencyKey: `s7-ord-${Date.now()}`,
    });
    assert(s7OrdRes.status === 201 && Boolean(s7OrdRes.data.order?.arrivalToken?.token), 'New Counter order receives ARR-... arrival token');
    const s7OrderId = s7OrdRes.data.order.id as string;
    const s7ShortCode = s7OrdRes.data.order.shortCode as string;

    // Admin can view arrival token; Kitchen Staff (non-admin) does not receive token in order details
    const adminOrdDetail = await apiCall(baseUrl, 'GET', `/api/orders/${s7OrderId}`, adminJar);
    assert(adminOrdDetail.status === 200 && Boolean(adminOrdDetail.data.order?.arrivalToken?.token), 'Authorized Admin sees student arrivalToken in order details');
    const staffOrdDetail = await apiCall(baseUrl, 'GET', `/api/orders/${s7OrderId}`, staffJar);
    assert(staffOrdDetail.status === 200 && !staffOrdDetail.data.order?.arrivalToken, 'Non-admin Kitchen Staff does not receive raw arrivalToken in order details');

    // Simulate missing arrival_tokens row and verify safe recovery without duplicate order or stock change
    const invBeforeRecovery = getDb().prepare('SELECT reserved_quantity FROM inventory WHERE food_item_id = ?').get(targetItem.id) as { reserved_quantity: number };
    getDb().prepare('DELETE FROM arrival_tokens WHERE order_id = ?').run(s7OrderId);
    const recoveredDetail = await apiCall(baseUrl, 'GET', `/api/orders/${s7OrderId}`, studentJar);
    const invAfterRecovery = getDb().prepare('SELECT reserved_quantity FROM inventory WHERE food_item_id = ?').get(targetItem.id) as { reserved_quantity: number };
    assert(recoveredDetail.status === 200 && /^ARR-[A-F0-9]+$/.test(recoveredDetail.data.order?.arrivalToken?.token || ''), 'Missing arrival token safely recovered on GET /api/orders/:id');
    assert(invBeforeRecovery.reserved_quantity === invAfterRecovery.reserved_quantity, 'Token recovery does not double-reserve or release stock');

    // Student cannot call verify-arrival
    const stuVerifyAttempt = await apiCall(baseUrl, 'POST', '/api/orders/verify-arrival', studentJar, { token: s7ShortCode });
    assert(stuVerifyAttempt.status === 403, 'Student cannot verify arrival via CC reference (403)');

    // Invalid CC reference rejected (404)
    const badCcRef = await apiCall(baseUrl, 'POST', '/api/orders/verify-arrival', staffJar, { token: 'CC-NOPE99' });
    assert(badCcRef.status === 404, 'Invalid CC reference rejected (404)');

    // Unpaid Razorpay order cannot be verified via CC reference (409)
    const unpaidOrdRes = await apiCall(baseUrl, 'POST', '/api/orders', studentJar, {
      items: [{ foodId: targetItem.id, quantity: 1 }],
      paymentMethod: 'RAZORPAY',
      idempotencyKey: `s7-unpaid-${Date.now()}`,
    });
    const unpaidCc = unpaidOrdRes.data.order.shortCode as string;
    const unpaidVerify = await apiCall(baseUrl, 'POST', '/api/orders/verify-arrival', staffJar, { token: unpaidCc });
    assert(unpaidVerify.status === 409, 'Unpaid Razorpay order rejected at CC arrival verification (409)');

    // Concurrent duplicate verification with lowercase CC reference -> exactly 1 succeeds (200), others 409
    const lowerCc = s7ShortCode.toLowerCase();
    const concurrentVerifies = await Promise.all([
      apiCall(baseUrl, 'POST', '/api/orders/verify-arrival', staffJar, { token: lowerCc }),
      apiCall(baseUrl, 'POST', '/api/orders/verify-arrival', staffJar, { token: lowerCc }),
      apiCall(baseUrl, 'POST', '/api/orders/verify-arrival', staffJar, { token: lowerCc }),
    ]);
    const ccOk = concurrentVerifies.filter((r) => r.status === 200).length;
    const ccConflict = concurrentVerifies.filter((r) => r.status === 409).length;
    assert(ccOk === 1 && ccConflict === 2, `Concurrent CC-reference verification: 1 succeeded, 2 rejected (${ccOk}/${ccConflict})`);

    // Already-arrived CC reference rejected (409)
    const repeatCc = await apiCall(baseUrl, 'POST', '/api/orders/verify-arrival', staffJar, { token: s7ShortCode });
    assert(repeatCc.status === 409, 'Already-arrived order via CC reference rejected (409)');

    // Audit log recorded for CC reference arrival verification
    const ccAudit = getDb()
      .prepare("SELECT details_json FROM audit_logs WHERE action = 'ORDER_REFERENCE' OR (action = 'ORDER_ARRIVAL_VERIFIED' AND entity_id = ?) ORDER BY created_at DESC LIMIT 1")
      .get(s7OrderId) as { details_json: string } | undefined;
    assert(Boolean(ccAudit && ccAudit.details_json.includes('ORDER_REFERENCE')), 'Audit log records ORDER_REFERENCE arrival verification');

    // Admin Users CRUD: Create -> Read -> Update -> Delete (+ Student RBAC 403)
    const crudEmail = `crud.staff.${Date.now()}@cravecanteen.edu`;
    const stuCreateTry = await apiCall(baseUrl, 'POST', '/api/users', studentJar, {
      name: 'Blocked User',
      email: crudEmail,
      password: 'Password123!',
      role: 'STAFF',
    });
    assert(stuCreateTry.status === 403, 'Student cannot create user via POST /api/users (403)');

    const adminCreateUser = await apiCall(baseUrl, 'POST', '/api/users', adminJar, {
      name: 'CRUD Test Staff',
      email: crudEmail,
      password: 'Password123!',
      role: 'STAFF',
      department: 'Kitchen',
    });
    assert(adminCreateUser.status === 201 && Boolean(adminCreateUser.data.user?.id), 'Admin creates user via POST /api/users (201)');
    const crudUserId = adminCreateUser.data.user.id as string;

    const adminEditUser = await apiCall(baseUrl, 'PATCH', `/api/users/${crudUserId}`, adminJar, {
      name: 'CRUD Updated Staff',
      role: 'KITCHEN_STAFF',
      department: 'Main Kitchen',
    });
    assert(
      adminEditUser.status === 200 &&
        adminEditUser.data.user?.name === 'CRUD Updated Staff' &&
        adminEditUser.data.user?.role === 'KITCHEN_STAFF',
      'Admin updates user via PATCH /api/users/:id (200)'
    );

    const adminDeleteUser = await apiCall(baseUrl, 'DELETE', `/api/users/${crudUserId}`, adminJar);
    assert(adminDeleteUser.status === 200 && adminDeleteUser.data.success === true, 'Admin deletes user without orders via DELETE /api/users/:id (200)');

    // Expired order reactivation (Admin only, atomic stock re-reserve, new ARR token)
    const s7ExpOrdRes = await apiCall(baseUrl, 'POST', '/api/orders', studentJar, {
      items: [{ foodId: targetItem.id, quantity: 1 }],
      paymentMethod: 'COUNTER',
      idempotencyKey: `s7-exp-${Date.now()}`,
    });
    const s7ExpOrderId = s7ExpOrdRes.data.order.id as string;
    getDb().prepare("UPDATE orders SET expires_at = ? WHERE id = ?").run(Date.now() - 1000, s7ExpOrderId);
    await apiCall(baseUrl, 'GET', `/api/orders/${s7ExpOrderId}`, studentJar);

    const staffReactivateTry = await apiCall(baseUrl, 'POST', `/api/orders/${s7ExpOrderId}/reactivate`, staffJar, {});
    assert(staffReactivateTry.status === 403, 'Non-admin Kitchen Staff cannot reactivate Expired order (403)');

    const adminReactivate = await apiCall(baseUrl, 'POST', `/api/orders/${s7ExpOrderId}/reactivate`, adminJar, {});
    assert(
      adminReactivate.status === 200 &&
        adminReactivate.data.order?.status === 'Booked' &&
        /^ARR-[A-F0-9]+$/.test(adminReactivate.data.order?.arrivalToken?.token || ''),
      'Admin reactivates Expired order to Booked with fresh ARR-... token (200)'
    );

    const repeatReactivate = await apiCall(baseUrl, 'POST', `/api/orders/${s7ExpOrderId}/reactivate`, adminJar, {});
    assert(repeatReactivate.status === 409, 'Reactivating a non-Expired (Booked) order is rejected (409)');

    // Admin POS Terminal: Kitchen Queue (Arrived + PAID) & Instant Handover (Collected + stock deducted)
    const stuPosTry = await apiCall(baseUrl, 'POST', '/api/orders/pos', studentJar, {
      items: [{ foodId: targetItem.id, quantity: 1 }],
    });
    assert(stuPosTry.status === 403, 'Student cannot create POS order via POST /api/orders/pos (403)');

    const posQueueRes = await apiCall(baseUrl, 'POST', '/api/orders/pos', adminJar, {
      items: [{ foodId: targetItem.id, quantity: 1 }],
      customerName: 'Walk-in Test',
      paymentMethod: 'COUNTER_CASH',
      fulfillmentMode: 'KITCHEN_QUEUE',
    });
    assert(
      posQueueRes.status === 201 &&
        posQueueRes.data.order?.status === 'Arrived' &&
        posQueueRes.data.order?.paymentStatus === 'PAID',
      'Admin POS Kitchen Queue creates PAID Arrived order (201)'
    );

    const posHandoverRes = await apiCall(baseUrl, 'POST', '/api/orders/pos', adminJar, {
      items: [{ foodId: targetItem.id, quantity: 1 }],
      paymentMethod: 'COUNTER_UPI',
      fulfillmentMode: 'INSTANT_HANDOVER',
    });
    assert(
      posHandoverRes.status === 201 &&
        posHandoverRes.data.order?.status === 'Collected' &&
        posHandoverRes.data.order?.paymentStatus === 'PAID',
      'Admin POS Instant Handover creates PAID Collected order (201)'
    );

    // Bill QR Lookup & Item-by-Item Fulfillment (Arrive -> Prepare -> Ready -> Deliver)
    const qrOrdRes = await apiCall(baseUrl, 'POST', '/api/orders', studentJar, {
      items: [{ foodId: targetItem.id, quantity: 1 }],
      paymentMethod: 'COUNTER',
      idempotencyKey: `s7-qr-${Date.now()}`,
    });
    const qrOrderId = qrOrdRes.data.order.id as string;
    const qrShortCode = qrOrdRes.data.order.shortCode as string;
    const qrPayload = `CRAVE:BILL:${qrOrderId}:${qrShortCode}`;

    const lookupRes = await apiCall(baseUrl, 'GET', `/api/orders/lookup?ref=${encodeURIComponent(qrPayload)}`, staffJar);
    assert(lookupRes.status === 200 && lookupRes.data.order?.id === qrOrderId, 'Staff resolves Bill QR payload via GET /api/orders/lookup (200)');

    for (const stage of ['Arrived', 'Preparing', 'Ready', 'Collected'] as const) {
      const fRes = await apiCall(baseUrl, 'POST', `/api/orders/${qrOrderId}/fulfill-items`, staffJar, {
        itemIds: [targetItem.id],
        targetStatus: stage,
      });
      assert(fRes.status === 200 && fRes.data.order?.status === stage, `QR item fulfillment advances order to ${stage} (200)`);
    }

    // Wallet Top-Up endpoints
    const wGet = await apiCall(baseUrl, 'GET', '/api/wallet', studentJar);
    assert(wGet.status === 200 && typeof wGet.data.balance === 'number', 'GET /api/wallet returns numeric server balance (200)');

    const wBadSig = await apiCall(baseUrl, 'POST', '/api/wallet/topup/verify', studentJar, {
      razorpayOrderId: 'order_WalletTest1',
      razorpayPaymentId: 'pay_WalletTest1',
      razorpaySignature: 'invalid_sig',
    });
    assert(wBadSig.status === 400, 'Wallet top-up verify rejects invalid Razorpay signature (400)');

    // Wallet payment in Cart: insufficient balance rejected (409), sufficient balance deducted & refunded on cancel
    const lowWalletOrd = await apiCall(baseUrl, 'POST', '/api/orders', studentJar, {
      items: [{ foodId: targetItem.id, quantity: 1 }],
      paymentMethod: 'WALLET',
      idempotencyKey: `s7-wlow-${Date.now()}`,
    });
    assert(lowWalletOrd.status === 409, 'WALLET order rejected when wallet balance is insufficient (409)');

    const stuRow = getDb().prepare("SELECT id FROM users WHERE email = 'student@cravecanteen.edu'").get() as { id: string };
    getDb().prepare('INSERT INTO wallet_accounts (user_id, balance, updated_at) VALUES (?, 500, ?) ON CONFLICT(user_id) DO UPDATE SET balance = 500, updated_at = excluded.updated_at').run(stuRow.id, Date.now());

    const paidWalletOrd = await apiCall(baseUrl, 'POST', '/api/orders', studentJar, {
      items: [{ foodId: targetItem.id, quantity: 1 }],
      paymentMethod: 'WALLET',
      idempotencyKey: `s7-wpaid-${Date.now()}`,
    });
    assert(
      paidWalletOrd.status === 201 &&
        paidWalletOrd.data.order?.paymentStatus === 'PAID' &&
        paidWalletOrd.data.order?.paymentMethod === 'WALLET',
      'WALLET order succeeds (201) and marks PAID'
    );
    const afterDeduct = await apiCall(baseUrl, 'GET', '/api/wallet', studentJar);
    const expectedBal = 500 - Number(paidWalletOrd.data.order.totalAmount);
    assert(Math.abs(afterDeduct.data.balance - expectedBal) < 0.01, `Wallet balance reduced after order (${afterDeduct.data.balance} === ${expectedBal})`);

    const cancelWalletOrd = await apiCall(baseUrl, 'POST', `/api/orders/${paidWalletOrd.data.order.id}/cancel`, studentJar, { reason: 'Test refund' });
    assert(cancelWalletOrd.status === 200 && cancelWalletOrd.data.order?.paymentStatus === 'REFUNDED', 'Cancelling WALLET Booked order refunds to wallet (REFUNDED)');
    const afterRefund = await apiCall(baseUrl, 'GET', '/api/wallet', studentJar);
    assert(Math.abs(afterRefund.data.balance - 500) < 0.01, 'Wallet balance restored after cancellation refund (500)');

    // Pending Cash Order -> POS Scan & Accept Cash
    const cashOrdRes = await apiCall(baseUrl, 'POST', '/api/orders', studentJar, {
      items: [{ foodId: targetItem.id, quantity: 1 }],
      paymentMethod: 'COUNTER',
      idempotencyKey: `s7-cash-${Date.now()}`,
    });
    assert(
      cashOrdRes.status === 201 && cashOrdRes.data.order?.paymentStatus !== 'PAID' && cashOrdRes.data.order?.status === 'Booked',
      'Student Counter Cash order starts unpaid and Booked'
    );
    const cashOrdId = cashOrdRes.data.order.id;
    const cashOrdShort = cashOrdRes.data.order.shortCode;

    const studentAcceptCash = await apiCall(baseUrl, 'POST', `/api/orders/${cashOrdId}/accept-cash`, studentJar, {});
    assert(studentAcceptCash.status === 403, 'Student cannot accept cash at POS (403)');

    const lookupCash = await apiCall(baseUrl, 'GET', `/api/orders/lookup?ref=${encodeURIComponent(cashOrdShort)}`, adminJar);
    assert(lookupCash.status === 200 && lookupCash.data.order?.id === cashOrdId, 'Admin looks up pending cash order by CC ref');

    const acceptCash = await apiCall(baseUrl, 'POST', `/api/orders/${cashOrdId}/accept-cash`, adminJar, {
      expectedVersion: lookupCash.data.order.version,
    });
    assert(
      acceptCash.status === 200 &&
        acceptCash.data.order?.paymentStatus === 'PAID' &&
        acceptCash.data.order?.paymentMethod === 'COUNTER_CASH' &&
        acceptCash.data.order?.status === 'Arrived',
      'Admin accepts cash at POS -> marks PAID (COUNTER_CASH) and confirms to Arrived (200)'
    );

    const doubleCash = await apiCall(baseUrl, 'POST', `/api/orders/${cashOrdId}/accept-cash`, adminJar, {});
    assert(doubleCash.status === 409, 'Double cash acceptance is rejected (409)');
  } finally {
    server.close();
    closeDatabase();
    fs.rmSync(tempDir, { recursive: true, force: true });
  }

  console.log(`\n========================================`);
  console.log(`Full E2E Suite Summary: ${passed}/${passed + failed} passed.`);
  if (failed > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Fatal test runner error:', err);
  process.exit(1);
});
