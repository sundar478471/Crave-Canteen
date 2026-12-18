import { Router, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { getDb, runTransaction } from '../db/database';
import { authMiddleware, AuthenticatedRequest } from '../middleware/auth.middleware';
import { csrfAndOriginMiddleware } from '../middleware/csrf.middleware';
import { PaymentAdapter } from '../services/payment/payment.adapter';
import { generateRandomHex, safeEqual } from '../utils/crypto';
import { AuditService } from '../services/audit/audit.service';

const router = Router();
router.use(authMiddleware);
router.use(csrfAndOriginMiddleware);

function getRazorpayCreds() {
  const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  const currency = (process.env.RAZORPAY_CURRENCY || 'INR').trim().toUpperCase();
  return { keyId, keySecret, currency, isActive: Boolean(keyId && keySecret) };
}

router.get('/', (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const db = getDb();
    const acc = db.prepare('SELECT balance, updated_at FROM wallet_accounts WHERE user_id = ?').get(req.user!.id) as
      | { balance: number; updated_at: number }
      | undefined;
    const txs = db
      .prepare('SELECT id, type, amount, status, payment_method as paymentMethod, razorpay_order_id as razorpayOrderId, razorpay_payment_id as razorpayPaymentId, description, created_at as createdAt FROM wallet_transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 50')
      .all(req.user!.id);
    res.json({
      balance: Number(acc?.balance || 0),
      transactions: txs || [],
      gatewayStatus: PaymentAdapter.getStatus(),
    });
  } catch (e) {
    next(e);
  }
});

router.post('/topup/create-order', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const creds = getRazorpayCreds();
    if (!creds.isActive) {
      res.status(503).json({ error: 'Razorpay payment gateway is DISABLED (credentials not configured).' });
      return;
    }

    const amount = Math.round(Number(req.body?.amount) * 100) / 100;
    if (!Number.isFinite(amount) || amount < 10 || amount > 10000) {
      res.status(400).json({ error: 'Top-up amount must be between ₹10 and ₹10,000.' });
      return;
    }

    const amountPaise = Math.round(amount * 100);
    const txId = `wtx_${generateRandomHex(8)}`;
    const authHeader = Buffer.from(`${creds.keyId}:${creds.keySecret}`).toString('base64');
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: { Authorization: `Basic ${authHeader}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount: amountPaise,
        currency: creds.currency,
        receipt: txId.slice(0, 40),
        notes: { purpose: 'WALLET_TOPUP', userId: req.user!.id },
      }),
    });
    const rzpData = (await rzpRes.json().catch(() => ({}))) as any;
    if (!rzpRes.ok || !rzpData?.id) {
      res.status(502).json({ error: rzpData?.error?.description || 'Failed to create Razorpay wallet order' });
      return;
    }

    const now = Date.now();
    getDb()
      .prepare(
        `INSERT INTO wallet_transactions (id, user_id, type, amount, status, payment_method, razorpay_order_id, description, created_at, updated_at)
         VALUES (?, ?, 'TOPUP', ?, 'PENDING', 'RAZORPAY_UPI', ?, ?, ?, ?)`
      )
      .run(txId, req.user!.id, amount, String(rzpData.id), `Wallet top-up via Razorpay`, now, now);

    res.json({
      keyId: creds.keyId,
      razorpayOrderId: String(rzpData.id),
      amountPaise,
      currency: creds.currency,
      transactionId: txId,
      prefill: { name: req.user!.name, email: req.user!.email, contact: req.user!.phoneNumber || '' },
    });
  } catch (e) {
    next(e);
  }
});

router.post('/topup/verify', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const creds = getRazorpayCreds();
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body || {};
    if (!creds.isActive || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      res.status(400).json({ error: 'Missing wallet payment verification fields' });
      return;
    }

    const expected = crypto
      .createHmac('sha256', creds.keySecret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');
    if (!safeEqual(expected, String(razorpaySignature))) {
      res.status(400).json({ error: 'Invalid Razorpay signature' });
      return;
    }

    const db = getDb();
    const tx = db
      .prepare('SELECT * FROM wallet_transactions WHERE razorpay_order_id = ? AND user_id = ?')
      .get(String(razorpayOrderId), req.user!.id) as Record<string, unknown> | undefined;
    if (!tx) {
      res.status(404).json({ error: 'Wallet transaction not found' });
      return;
    }

    if (tx.status === 'COMPLETED') {
      const acc = db.prepare('SELECT balance FROM wallet_accounts WHERE user_id = ?').get(req.user!.id) as { balance: number } | undefined;
      res.json({ success: true, status: 'COMPLETED', balance: Number(acc?.balance || 0) });
      return;
    }

    // Server-to-server capture check with Razorpay Payments API
    const authHeader = Buffer.from(`${creds.keyId}:${creds.keySecret}`).toString('base64');
    const rzpPayRes = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(String(razorpayPaymentId))}`, {
      headers: { Authorization: `Basic ${authHeader}` },
    }).catch(() => null);
    const rzpPay = rzpPayRes && rzpPayRes.ok ? ((await rzpPayRes.json().catch(() => ({}))) as any) : null;
    const expectedPaise = Math.round(Number(tx.amount) * 100);
    const serverCaptured = Boolean(
      rzpPay &&
        rzpPay.id === razorpayPaymentId &&
        rzpPay.order_id === razorpayOrderId &&
        Number(rzpPay.amount) === expectedPaise &&
        rzpPay.status === 'captured'
    );

    if (!serverCaptured) {
      res.json({ success: true, status: 'PENDING', message: 'Awaiting Razorpay capture confirmation' });
      return;
    }

    const now = Date.now();
    const newBalance = runTransaction((tdb) => {
      const upd = tdb
        .prepare("UPDATE wallet_transactions SET status = 'COMPLETED', razorpay_payment_id = ?, razorpay_signature = ?, updated_at = ? WHERE id = ? AND status = 'PENDING'")
        .run(String(razorpayPaymentId), String(razorpaySignature), now, String(tx.id));
      if (upd.changes > 0) {
        tdb
          .prepare(
            `INSERT INTO wallet_accounts (user_id, balance, updated_at) VALUES (?, ?, ?)
             ON CONFLICT(user_id) DO UPDATE SET balance = balance + excluded.balance, updated_at = excluded.updated_at`
          )
          .run(req.user!.id, Number(tx.amount), now);
      }
      const acc = tdb.prepare('SELECT balance FROM wallet_accounts WHERE user_id = ?').get(req.user!.id) as { balance: number };
      return Number(acc?.balance || 0);
    });

    AuditService.log({
      actorId: req.user!.id,
      actorRole: req.user!.role,
      action: 'WALLET_TOPUP_COMPLETED',
      entityType: 'wallet_transactions',
      entityId: String(tx.id),
      details: { amount: Number(tx.amount), razorpayPaymentId },
      ipAddress: req.ip,
    });

    res.json({ success: true, status: 'COMPLETED', balance: newBalance });
  } catch (e) {
    next(e);
  }
});

export default router;
