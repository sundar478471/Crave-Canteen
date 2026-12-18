import { getDb, runTransaction } from '../../db/database';
import { config } from '../../config/env';
import { generateRandomHex, sha256 } from '../../utils/crypto';
import { AuditService } from '../audit/audit.service';
import { SafeUser } from '../auth/session.service';
import { PaymentAdapter } from './payment.adapter';

export class RazorpayService {
  static async createCheckoutOrder(orderId: string, user: SafeUser, ipAddress?: string) {
    if (!PaymentAdapter.isConfigured()) {
      throw Object.assign(
        new Error('Razorpay payment gateway is DISABLED (credentials not configured).'),
        { statusCode: 503 }
      );
    }

    const db = getDb();
    const orderRow = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as Record<string, unknown> | undefined;
    if (!orderRow) {
      throw Object.assign(new Error('Order not found'), { statusCode: 404 });
    }
    if (String(orderRow.user_id) !== user.id) {
      throw Object.assign(new Error('Forbidden: cannot initiate payment for another user order'), { statusCode: 403 });
    }
    if (orderRow.status !== 'Booked') {
      throw Object.assign(new Error(`Payment cannot be initiated for order in status '${String(orderRow.status)}'`), { statusCode: 409 });
    }
    if (orderRow.payment_status === 'PAID') {
      throw Object.assign(new Error('Order is already paid'), { statusCode: 409 });
    }

    const totalAmount = Number(orderRow.total_amount);
    const amountPaise = Math.round(totalAmount * 100);
    if (amountPaise <= 0) {
      throw Object.assign(new Error('Order total must be greater than ₹0'), { statusCode: 400 });
    }

    // Reuse an existing CREATED Razorpay order for the same order & amount
    const existingPay = db.prepare(`
      SELECT * FROM payments WHERE order_id = ? AND status = 'CREATED' AND amount_paise = ? ORDER BY created_at DESC LIMIT 1
    `).get(orderId, amountPaise) as Record<string, unknown> | undefined;

    if (existingPay && existingPay.razorpay_order_id) {
      return {
        keyId: config.razorpay.keyId,
        razorpayOrderId: String(existingPay.razorpay_order_id),
        amountPaise,
        currency: String(existingPay.currency),
        orderId,
        shortCode: String(orderRow.short_code),
        prefill: {
          name: user.name,
          email: user.email,
          contact: user.phoneNumber || '',
        },
      };
    }

    const rzpOrder = await PaymentAdapter.createRazorpayOrder({
      receipt: String(orderRow.short_code || orderId),
      amountInRupees: totalAmount,
      notes: {
        orderId,
        userId: user.id,
      },
    });

    const now = Date.now();
    runTransaction((tx) => {
      tx.prepare(`
        INSERT INTO payments (
          id, order_id, user_id, provider, razorpay_order_id, amount_paise, currency, status, created_at, updated_at
        ) VALUES (?, ?, ?, 'RAZORPAY', ?, ?, ?, 'CREATED', ?, ?)
      `).run(
        `pay_${generateRandomHex(8)}`,
        orderId,
        user.id,
        rzpOrder.id,
        amountPaise,
        rzpOrder.currency || config.razorpay.currency,
        now,
        now
      );

      tx.prepare(`
        UPDATE orders
        SET payment_method = 'RAZORPAY', payment_status = 'PENDING', razorpay_order_id = ?, updated_at = ?
        WHERE id = ?
      `).run(rzpOrder.id, now, orderId);
    });

    AuditService.log({
      actorId: user.id,
      actorRole: user.role,
      action: 'RAZORPAY_ORDER_CREATED',
      entityType: 'payments',
      entityId: orderId,
      details: { razorpayOrderId: rzpOrder.id, amountPaise },
      ipAddress,
    });

    return {
      keyId: config.razorpay.keyId,
      razorpayOrderId: rzpOrder.id,
      amountPaise,
      currency: rzpOrder.currency || config.razorpay.currency,
      orderId,
      shortCode: String(orderRow.short_code),
      prefill: {
        name: user.name,
        email: user.email,
        contact: user.phoneNumber || '',
      },
    };
  }

  static verifyCheckoutPayment(
    input: {
      orderId: string;
      razorpayOrderId: string;
      razorpayPaymentId: string;
      razorpaySignature: string;
    },
    user: SafeUser,
    ipAddress?: string
  ) {
    const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = input;
    if (!orderId || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      throw Object.assign(new Error('Missing Razorpay payment verification fields'), { statusCode: 400 });
    }

    const db = getDb();
    const orderRow = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as Record<string, unknown> | undefined;
    if (!orderRow) {
      throw Object.assign(new Error('Order not found'), { statusCode: 404 });
    }
    if (String(orderRow.user_id) !== user.id) {
      throw Object.assign(new Error('Forbidden: order does not belong to user'), { statusCode: 403 });
    }

    const paymentRow = db.prepare(`
      SELECT * FROM payments WHERE order_id = ? AND razorpay_order_id = ?
    `).get(orderId, razorpayOrderId) as Record<string, unknown> | undefined;
    if (!paymentRow) {
      throw Object.assign(new Error('Razorpay order record not found for this order'), { statusCode: 404 });
    }

    if (paymentRow.status === 'CAPTURED' && paymentRow.razorpay_payment_id === razorpayPaymentId) {
      return { success: true, orderId, paymentStatus: 'PAID', razorpayPaymentId };
    }

    const isSignatureValid = PaymentAdapter.verifyCheckoutSignature({
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    });

    if (!isSignatureValid) {
      AuditService.log({
        actorId: user.id,
        actorRole: user.role,
        action: 'RAZORPAY_SIGNATURE_INVALID',
        entityType: 'payments',
        entityId: orderId,
        details: { razorpayOrderId, razorpayPaymentId },
        ipAddress,
      });
      throw Object.assign(new Error('Invalid Razorpay payment signature'), { statusCode: 400 });
    }

    const now = Date.now();
    const currentOrderStatus = orderRow.payment_status === 'PAID' ? 'PAID' : 'PENDING';
    runTransaction((tx) => {
      tx.prepare(`
        UPDATE payments
        SET razorpay_payment_id = ?, razorpay_signature = ?, verified_at = ?, updated_at = ?
        WHERE id = ?
      `).run(razorpayPaymentId, razorpaySignature, now, now, String(paymentRow.id));

      tx.prepare(`
        UPDATE orders
        SET payment_status = CASE WHEN payment_status = 'PAID' THEN 'PAID' ELSE 'PENDING' END,
            payment_method = 'RAZORPAY',
            payment_provider_ref = ?,
            razorpay_payment_id = ?,
            updated_at = ?
        WHERE id = ?
      `).run(razorpayPaymentId, razorpayPaymentId, now, orderId);

      tx.prepare(`
        INSERT INTO order_events (id, order_id, from_status, to_status, actor_id, actor_role, note, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        `evt_${generateRandomHex(8)}`,
        orderId,
        String(orderRow.status),
        String(orderRow.status),
        user.id,
        user.role,
        `Razorpay checkout signature verified (${razorpayPaymentId}); awaiting webhook capture`,
        now
      );
    });

    AuditService.log({
      actorId: user.id,
      actorRole: user.role,
      action: 'RAZORPAY_CHECKOUT_SIGNATURE_VERIFIED',
      entityType: 'payments',
      entityId: orderId,
      details: { razorpayOrderId, razorpayPaymentId, paymentStatus: currentOrderStatus },
      ipAddress,
    });

    return { success: true, orderId, paymentStatus: currentOrderStatus, razorpayPaymentId };
  }

  static handleWebhook(rawBody: Buffer, signatureHeader: string, eventIdHeader?: string) {
    if (!PaymentAdapter.verifyWebhookSignature(rawBody, signatureHeader)) {
      throw Object.assign(new Error('Invalid Razorpay webhook signature'), { statusCode: 401 });
    }

    const rawText = rawBody.toString('utf8');
    let payload: any;
    try {
      payload = JSON.parse(rawText);
    } catch {
      throw Object.assign(new Error('Invalid JSON payload'), { statusCode: 400 });
    }

    const event = String(payload?.event || '');
    const paymentEntity = payload?.payload?.payment?.entity;
    const orderEntity = payload?.payload?.order?.entity;
    const refundEntity = payload?.payload?.refund?.entity;

    const rzpOrderId = String(paymentEntity?.order_id || orderEntity?.id || '');
    const rzpPaymentId = String(paymentEntity?.id || refundEntity?.payment_id || '');
    const payloadHash = sha256(rawText);
    const eventKey = (eventIdHeader || '').trim() || sha256(`${event}:${rzpOrderId}:${rzpPaymentId}:${payloadHash}`);
    const now = Date.now();

    const db = getDb();
    const existingEvent = db.prepare('SELECT id FROM webhook_events WHERE event_key = ?').get(eventKey);
    if (existingEvent) {
      return { received: true, duplicate: true, event };
    }

    runTransaction((tx) => {
      if (event === 'payment.captured' && paymentEntity) {
        tx.prepare(`
          UPDATE payments SET status = 'CAPTURED', razorpay_payment_id = ?, verified_at = COALESCE(verified_at, ?), updated_at = ?
          WHERE razorpay_order_id = ? AND status != 'REFUNDED'
        `).run(rzpPaymentId, now, now, rzpOrderId);
        tx.prepare(`
          UPDATE orders SET payment_status = 'PAID', payment_method = 'RAZORPAY', payment_provider_ref = ?, razorpay_payment_id = ?, version = version + 1, updated_at = ?
          WHERE razorpay_order_id = ? AND payment_status != 'REFUNDED'
        `).run(rzpPaymentId, rzpPaymentId, now, rzpOrderId);
      } else if (event === 'order.paid' && (orderEntity || paymentEntity)) {
        tx.prepare(`
          UPDATE payments SET status = 'CAPTURED', razorpay_payment_id = COALESCE(NULLIF(?, ''), razorpay_payment_id), verified_at = COALESCE(verified_at, ?), updated_at = ?
          WHERE razorpay_order_id = ? AND status != 'REFUNDED'
        `).run(rzpPaymentId, now, now, rzpOrderId);
        tx.prepare(`
          UPDATE orders SET payment_status = 'PAID', payment_method = 'RAZORPAY', payment_provider_ref = COALESCE(NULLIF(?, ''), payment_provider_ref), razorpay_payment_id = COALESCE(NULLIF(?, ''), razorpay_payment_id), version = version + 1, updated_at = ?
          WHERE razorpay_order_id = ? AND payment_status != 'REFUNDED'
        `).run(rzpPaymentId, rzpPaymentId, now, rzpOrderId);
      } else if (event === 'payment.failed' && paymentEntity) {
        const reason = String(paymentEntity.error_description || paymentEntity.error_reason || 'Payment failed');
        tx.prepare(`
          UPDATE payments SET status = 'FAILED', failure_reason = ?, updated_at = ?
          WHERE razorpay_order_id = ? AND status NOT IN ('CAPTURED', 'REFUNDED')
        `).run(reason, now, rzpOrderId);
        tx.prepare(`
          UPDATE orders SET payment_status = 'FAILED', updated_at = ?
          WHERE razorpay_order_id = ? AND payment_status NOT IN ('PAID', 'REFUNDED')
        `).run(now, rzpOrderId);
      } else if (event === 'refund.processed' && refundEntity) {
        const refundId = String(refundEntity.id || '');
        tx.prepare(`UPDATE payments SET status = 'REFUNDED', refund_id = ?, updated_at = ? WHERE razorpay_payment_id = ?`).run(refundId, now, rzpPaymentId);
        tx.prepare(`UPDATE orders SET payment_status = 'REFUNDED', refund_status = 'PROCESSED', refund_id = ?, updated_at = ? WHERE razorpay_payment_id = ?`).run(refundId, now, rzpPaymentId);
      }

      tx.prepare(`
        INSERT INTO webhook_events (id, event_key, event_type, razorpay_order_id, razorpay_payment_id, payload_hash, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, 'PROCESSED', ?)
      `).run(`wh_${generateRandomHex(8)}`, eventKey, event, rzpOrderId || null, rzpPaymentId || null, payloadHash, now);
    });

    AuditService.log({
      actorId: 'RAZORPAY_WEBHOOK',
      actorRole: 'SYSTEM',
      action: `RAZORPAY_WEBHOOK_${event.toUpperCase()}`,
      entityType: 'payments',
      entityId: rzpOrderId || rzpPaymentId || null,
      details: { event, eventKey, rzpOrderId, rzpPaymentId },
    });

    return { received: true, duplicate: false, event };
  }
}
