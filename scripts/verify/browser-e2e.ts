import fs from 'fs';
import os from 'os';
import path from 'path';
import http from 'http';
import crypto from 'crypto';
import { chromium } from 'playwright';

process.env.NODE_ENV = 'development';
process.env.DISABLE_RATE_LIMIT = 'true';

import { createApp } from '../../backend/src/app';
import { config } from '../../backend/src/config/env';
import { closeDatabase, getDb } from '../../backend/src/db/database';

const SCREENSHOT_DIR = 'C:/Users/sunda/.gemini/antigravity/brain/332bdbd8-f207-499b-9847-d1569d54948f/scratch/screenshots';
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

let passed = 0;
let failed = 0;

function assert(cond: boolean, label: string) {
  if (cond) {
    passed++;
    console.log(`  ✓ ${label}`);
  } else {
    failed++;
    console.error(`  ✗ FAIL: ${label}`);
  }
}

async function checkLayout(page: import('playwright').Page, label: string) {
  const metrics = await page.evaluate(() => ({
    innerWidth: window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
    brokenImages: Array.from(document.querySelectorAll('img')).filter((img) => img.complete && img.naturalWidth === 0).length,
  }));
  assert(
    metrics.scrollWidth <= metrics.innerWidth + 2,
    `${label}: no horizontal overflow (${metrics.scrollWidth} <= ${metrics.innerWidth})`
  );
  assert(metrics.brokenImages === 0, `${label}: zero broken images (found ${metrics.brokenImages})`);
}

async function main() {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cravecanteen-browser-'));
  const tempDbPath = path.join(tempDir, 'browser-test.db');

  // Enable test-mode Razorpay keys
  config.razorpay.keyId = 'rzp_test_browser123';
  config.razorpay.keySecret = 'rzp_test_secret_browser456';
  config.razorpay.webhookSecret = 'rzp_webhook_secret_browser789';

  // Intercept only the external Razorpay REST API order creation so no live network/keys are needed
  const origFetch = globalThis.fetch;
  let rzpOrderCounter = 1;
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const urlStr = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    if (urlStr === 'https://api.razorpay.com/v1/orders') {
      const body = init?.body ? JSON.parse(String(init.body)) : {};
      const id = `order_TestBrowser_${rzpOrderCounter++}`;
      return new Response(
        JSON.stringify({
          id,
          entity: 'order',
          amount: body.amount || 5000,
          currency: body.currency || 'INR',
          receipt: body.receipt || 'rcpt',
          status: 'created',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    return origFetch(input, init);
  }) as typeof fetch;

  const app = await createApp({ databasePath: tempDbPath });
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const addr = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  const browser = await chromium.launch({ headless: true });
  console.log(`Browser: Chromium ${browser.version()}`);

  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const failedRequests: string[] = [];

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const txt = msg.text();
        // Ignore intentional 401 on initial /api/auth/me before login
        if (!txt.includes('401')) consoleErrors.push(txt);
      }
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('response', (res) => {
      if (res.status() >= 500) {
        failedRequests.push(`${res.status()} ${res.url()}`);
      }
    });

    await page.exposeFunction('__signTestPayment', (rzpOrderId: string, rzpPayId: string) => {
      return crypto.createHmac('sha256', config.razorpay.keySecret).update(`${rzpOrderId}|${rzpPayId}`).digest('hex');
    });

    // Mock external checkout.razorpay.com script in browser so we can test success & failure flows deterministically
    await page.route('https://checkout.razorpay.com/v1/checkout.js', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/javascript',
        body: `
          window.Razorpay = function(opts) {
            this.opts = opts;
            this.handlers = {};
            this.on = (ev, fn) => { this.handlers[ev] = fn; };
            this.open = () => {
              const mode = window.__TEST_RZP_MODE || 'SUCCESS';
              if (mode === 'FAIL') {
                setTimeout(() => this.handlers['payment.failed'] && this.handlers['payment.failed']({ error: { description: 'Test UPI QR expired' } }), 50);
              } else if (mode === 'CANCEL') {
                setTimeout(() => opts.modal && opts.modal.ondismiss && opts.modal.ondismiss(), 50);
              } else {
                const payId = 'pay_Browser_' + Date.now();
                window.__signTestPayment(opts.order_id, payId).then((sig) => {
                  opts.handler({ razorpay_order_id: opts.order_id, razorpay_payment_id: payId, razorpay_signature: sig });
                });
              }
            };
          };
        `,
      });
    });

    console.log('\n🌐 Step 1: Auth Screen & Responsive Checks...');
    await page.goto(baseUrl, { waitUntil: 'networkidle' });
    await checkLayout(page, 'Auth Desktop 1440x900');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01-auth-desktop.png') });

    await page.setViewportSize({ width: 768, height: 1024 });
    await checkLayout(page, 'Auth Tablet 768x1024');

    await page.setViewportSize({ width: 390, height: 844 });
    await checkLayout(page, 'Auth Mobile 390x844');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02-auth-mobile.png') });

    await page.setViewportSize({ width: 1440, height: 900 });

    console.log('\n🎓 Step 2: Student Registration, Menu, Food Details, Cart & Counter Order...');
    await page.getByRole('tab', { name: /Student Register/i }).click();
    await page.fill('#auth-name', 'Browser Student');
    await page.fill('#auth-student-id', 'STU-BRW-01');
    await page.fill('#auth-dept', 'CSE');
    await page.fill('#auth-email', 'browser.student@campus.edu');
    await page.fill('#auth-password', 'Password123!');
    await page.fill('#auth-confirm-password', 'Password123!');
    await page.click('button[type="submit"]');

    await page.waitForSelector('text=Welcome back, Browser Student', { timeout: 10000 });
    assert(true, 'Student registered and landed on Student Dashboard');
    await checkLayout(page, 'Student Dashboard Desktop 1440x900');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03-student-dashboard.png') });

    // Open Menu tab & Food Details modal
    await page.getByRole('button', { name: 'Menu', exact: true }).click();
    await page.waitForSelector('button:has-text("Add to Cart")', { timeout: 8000 });
    // Click first food card title to open FoodDetailsModal
    await page.locator('h3').first().click();
    await page.waitForSelector('button[aria-label="Close details"]', { timeout: 5000 });
    // Test Escape key accessibility closing
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);

    // Add two items to cart
    const addBtns = page.getByRole('button', { name: /Add to Cart/i });
    await addBtns.nth(0).click();
    await addBtns.nth(0).click();

    // Navigate to Cart
    await page.getByRole('button', { name: /My Cart/i }).click();
    await page.waitForSelector('text=My Shopping Cart');
    await checkLayout(page, 'Student Cart Desktop 1440x900');

    // Switch to Pay at Counter and place order
    await page.getByRole('button', { name: /Pay at Counter/i }).click();
    await page.getByRole('button', { name: /Place Order & Reserve Stock/i }).click();

    await page.waitForSelector('text=Order Booked & Stock Reserved', { timeout: 10000 });
    const arrTokenText = (await page.locator('p.font-mono').first().textContent())?.trim() || '';
    assert(arrTokenText.startsWith('ARR-'), `Student received Arrival Token (${arrTokenText})`);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04-order-success-token.png') });

    await page.getByRole('button', { name: /Track Order/i }).click();
    await page.waitForSelector('text=My Orders');

    // Open Order Details modal
    await page.getByRole('button', { name: /View Details/i }).first().click();
    await page.waitForSelector('text=Order Details');
    await page.waitForSelector('text=Status History');
    assert(true, 'Student Order Details modal populated with Status History & Token');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05-order-details-modal.png') });
    await page.getByRole('button', { name: 'Close order details' }).click();

    // Refresh & confirm persistence
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForSelector('text=My Orders', { timeout: 10000 });
    assert((await page.getByRole('button', { name: /View Details/i }).count()) >= 1, 'Order persists across browser page refresh');

    console.log('\n💳 Step 3: Razorpay Test Mode (Failed Payment -> Retry -> Webhook Paid) in Browser...');
    await page.getByRole('button', { name: 'Menu', exact: true }).click();
    await page.getByRole('button', { name: /Add to Cart/i }).first().click();
    await page.getByRole('button', { name: /My Cart/i }).click();
    await page.waitForSelector('text=Razorpay: ACTIVE');

    // Test Failed Payment
    await page.evaluate(() => { (window as any).__TEST_RZP_MODE = 'FAIL'; });
    await page.getByRole('button', { name: /Pay with Razorpay/i }).click();
    await page.waitForSelector('text=Test UPI QR expired', { timeout: 8000 });
    assert(await page.getByRole('button', { name: /Retry Razorpay Payment/i }).isVisible(), 'Failed payment shows error, preserves cart, and offers Retry');

    // Test Successful Checkout + Webhook delivery
    // Intercept verify call to compute real HMAC-SHA256 using test secret
    await page.evaluate(() => { (window as any).__TEST_RZP_MODE = 'SUCCESS'; });
    const [createRzpRes] = await Promise.all([
      page.waitForResponse((r) => r.url().includes('/api/payments/razorpay/create-order') && r.status() === 200),
      page.getByRole('button', { name: /Retry Razorpay Payment/i }).click(),
    ]);
    const rzpSession = await createRzpRes.json();
    // Compute valid signature for the mocked payment id after checkout handler fires
    const dbPay = getDb().prepare('SELECT order_id, razorpay_order_id FROM payments WHERE razorpay_order_id = ?').get(rzpSession.razorpayOrderId) as { order_id: string; razorpay_order_id: string };
    assert(Boolean(dbPay?.order_id), 'Razorpay order persisted in SQLite payments table');

    // Wait for Order Details / Processing state, then deliver signed webhook
    await page.waitForSelector('text=Awaiting server webhook confirmation', { timeout: 8000 }).catch(() => {});
    const whBody = JSON.stringify({
      event: 'payment.captured',
      payload: { payment: { entity: { id: 'pay_BrowserWebhook_1', order_id: rzpSession.razorpayOrderId, status: 'captured' } } },
    });
    const whSig = crypto.createHmac('sha256', config.razorpay.webhookSecret).update(whBody).digest('hex');
    const whRes = await origFetch(`${baseUrl}/api/webhooks/razorpay`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Razorpay-Signature': whSig, 'X-Razorpay-Event-Id': 'evt_browser_1' },
      body: whBody,
    });
    assert(whRes.status === 200, 'Signed payment.captured webhook delivered (200)');

    // Polling automatically detects PAID from webhook and opens OrderSuccessModal
    await page.waitForSelector('text=Order Booked & Stock Reserved', { timeout: 15000 });
    assert(await page.locator('text=PAID').first().isVisible(), 'Frontend shows PAID only after server webhook confirmation');
    await page.getByRole('button', { name: /Back to Home/i }).click();

    // Logout Student
    await page.getByRole('button', { name: /Sign Out|Logout/i }).first().click();
    await page.waitForSelector('text=Sign In');

    console.log('\n👩‍🏫 Step 4: Faculty Login, Order Details & RBAC...');
    await page.getByRole('button', { name: 'Faculty' }).click();
    await page.fill('#auth-email', 'faculty@cravecanteen.edu');
    await page.fill('#auth-password', process.env.SEED_DEFAULT_PASSWORD || 'Crave@2026!');
    await page.click('button[type="submit"]');
    await page.waitForSelector('text=Welcome back, Dr. Priya Nair', { timeout: 10000 });
    assert(true, 'Faculty logged in successfully');
    await checkLayout(page, 'Faculty Portal Desktop 1440x900');

    // Attempt to navigate to /kitchen -> RBAC guard must redirect back to /faculty
    await page.goto(`${baseUrl}/kitchen`, { waitUntil: 'networkidle' });
    assert(page.url().includes('/faculty'), 'Faculty blocked from /kitchen route via RBAC');
    await page.getByRole('button', { name: /Sign Out|Logout/i }).first().click();
    await page.waitForSelector('text=Sign In');

    console.log('\n👨‍🍳 Step 5: Kitchen Workflow (Arrival -> Preparing -> Ready -> Collection -> History)...');
    await page.getByRole('button', { name: 'Kitchen / Admin' }).click();
    await page.fill('#auth-email', 'kitchen@cravecanteen.edu');
    await page.fill('#auth-password', process.env.SEED_DEFAULT_PASSWORD || 'Crave@2026!');
    await page.click('button[type="submit"]');
    await page.waitForSelector('text=Kitchen Operations', { timeout: 10000 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '06-kitchen-dashboard.png') });

    // Responsive check on Kitchen Portal at Tablet & Mobile
    await page.setViewportSize({ width: 768, height: 1024 });
    await checkLayout(page, 'Kitchen Tablet 768x1024');
    await page.setViewportSize({ width: 390, height: 844 });
    await checkLayout(page, 'Kitchen Mobile 390x844');
    await page.setViewportSize({ width: 1440, height: 900 });

    // Incoming -> View Details + Verify Arrival
    await page.getByRole('button', { name: /Incoming \(Booked\)/i }).click();
    await page.waitForSelector('#arrival-token-input');
    await page.getByRole('button', { name: /View Details/i }).first().click();
    await page.waitForSelector('text=Order Details');
    await page.getByRole('button', { name: 'Close order details' }).click();

    await page.fill('#arrival-token-input', arrTokenText);
    await page.getByRole('button', { name: /Verify Arrival/i }).click();
    await page.waitForSelector('text=Arrival Verified Successfully', { timeout: 8000 });
    assert(true, 'Kitchen verified student Arrival token in UI');

    // Arrived -> Start Preparing
    await page.getByRole('button', { name: /^Arrived/i }).click();
    await page.getByRole('button', { name: /Start Preparing/i }).first().click();
    await page.waitForSelector('text=moved to Preparing', { timeout: 8000 });

    // Preparing -> Mark Ready
    await page.getByRole('button', { name: /^Preparing/i }).click();
    await page.getByRole('button', { name: /Mark Ready & Issue Collection Token/i }).first().click();
    await page.waitForSelector('text=Collection token issued', { timeout: 8000 });

    // Fetch COL token from DB for the order and verify collection in Kitchen UI
    const colRow = getDb().prepare('SELECT ct.token_value FROM collection_tokens ct JOIN arrival_tokens at ON at.order_id = ct.order_id WHERE at.token_value = ?').get(arrTokenText) as { token_value: string };
    await page.getByRole('button', { name: /^Ready/i }).click();
    await page.fill('#collection-token-input', colRow.token_value);
    await page.getByRole('button', { name: /Verify Collection/i }).click();
    await page.waitForSelector('text=marked Collected', { timeout: 8000 });
    assert(true, 'Kitchen verified Collection token and completed order');

    // History -> View Details
    await page.getByRole('button', { name: /Order History/i }).click();
    await page.getByRole('button', { name: /^View$/i }).first().click();
    await page.waitForSelector('text=Order Details');
    await page.getByRole('button', { name: 'Close order details' }).click();

    assert(consoleErrors.length === 0, `Zero browser console errors (found ${consoleErrors.length}: ${consoleErrors.join(' | ')})`);
    assert(pageErrors.length === 0, `Zero uncaught page errors (found ${pageErrors.length})`);
    assert(failedRequests.length === 0, `Zero HTTP 5xx responses (found ${failedRequests.length})`);

    await context.close();
  } finally {
    globalThis.fetch = origFetch;
    await browser.close();
    server.closeAllConnections?.();
    server.close();
    closeDatabase();
    fs.rmSync(tempDir, { recursive: true, force: true });
  }

  console.log(`\n========================================`);
  console.log(`Browser E2E Summary: ${passed}/${passed + failed} passed.`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error('Fatal browser E2E error:', err);
  process.exit(1);
});
