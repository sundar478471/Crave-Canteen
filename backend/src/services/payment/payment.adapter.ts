import crypto from 'crypto';
import { config } from '../../config/env';
import { safeEqual } from '../../utils/crypto';

export type PaymentIntegrationStatus = 'NOT_INTEGRATED' | 'DISABLED' | 'ACTIVE';

export interface PaymentIntentResult {
  integrationStatus: PaymentIntegrationStatus;
  paymentStatus: 'NOT_INTEGRATED' | 'PENDING' | 'PAID' | 'FAILED';
  providerReference: string | null;
  message: string;
}

export interface RefundResult {
  integrationStatus: PaymentIntegrationStatus;
  refundStatus: 'NOT_INTEGRATED' | 'PENDING' | 'PROCESSED' | 'FAILED';
  providerReference: string | null;
  message: string;
}

export interface RazorpayOrderResponse {
  id: string;
  entity: string;
  amount: number;
  amount_paid: number;
  amount_due: number;
  currency: string;
  receipt: string;
  status: string;
}

/**
 * Razorpay Payment Gateway Adapter.
 * Uses Razorpay REST API v1 and HMAC-SHA256 signature verification.
 * Never simulates payment success or refunds when credentials are missing.
 */
export class PaymentAdapter {
  static isConfigured(): boolean {
    return Boolean(config.razorpay.keyId && config.razorpay.keySecret);
  }

  static getStatus(): {
    status: PaymentIntegrationStatus;
    provider: 'RAZORPAY';
    keyId: string | null;
    currency: string;
    message: string;
  } {
    if (!this.isConfigured()) {
      return {
        status: 'DISABLED',
        provider: 'RAZORPAY',
        keyId: null,
        currency: config.razorpay.currency,
        message: 'Razorpay is DISABLED because RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET are not configured.',
      };
    }

    return {
      status: 'ACTIVE',
      provider: 'RAZORPAY',
      keyId: config.razorpay.keyId,
      currency: config.razorpay.currency,
      message: 'Razorpay checkout is ACTIVE.',
    };
  }

  static initiatePayment(_orderId: string, _amount: number): PaymentIntentResult {
    if (!this.isConfigured()) {
      return {
        integrationStatus: 'DISABLED',
        paymentStatus: 'NOT_INTEGRATED',
        providerReference: null,
        message: 'Razorpay credentials not configured. Pay-at-counter reservation only.',
      };
    }
    return {
      integrationStatus: 'ACTIVE',
      paymentStatus: 'PENDING',
      providerReference: null,
      message: 'Order reserved. Complete Razorpay checkout to confirm payment.',
    };
  }

  static async createRazorpayOrder(input: {
    receipt: string;
    amountInRupees: number;
    notes?: Record<string, string>;
  }): Promise<RazorpayOrderResponse> {
    if (!this.isConfigured()) {
      throw Object.assign(
        new Error('Razorpay is DISABLED: RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET must be configured on the server.'),
        { statusCode: 503 }
      );
    }

    const amountPaise = Math.round(input.amountInRupees * 100);
    if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
      throw Object.assign(new Error('Order amount must be greater than zero for Razorpay'), { statusCode: 400 });
    }

    const authHeader = Buffer.from(`${config.razorpay.keyId}:${config.razorpay.keySecret}`).toString('base64');
    const response = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authHeader}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: config.razorpay.currency,
        receipt: input.receipt.slice(0, 40),
        notes: input.notes || {},
      }),
    });

    const data = (await response.json().catch(() => ({}))) as any;
    if (!response.ok || !data?.id) {
      const msg = data?.error?.description || 'Failed to create Razorpay order';
      throw Object.assign(new Error(msg), { statusCode: 502 });
    }

    return data as RazorpayOrderResponse;
  }

  static verifyCheckoutSignature(input: {
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
  }): boolean {
    if (!config.razorpay.keySecret) return false;
    if (!input.razorpayOrderId || !input.razorpayPaymentId || !input.razorpaySignature) return false;

    const expected = crypto
      .createHmac('sha256', config.razorpay.keySecret)
      .update(`${input.razorpayOrderId}|${input.razorpayPaymentId}`)
      .digest('hex');

    return safeEqual(expected, input.razorpaySignature.trim());
  }

  static verifyWebhookSignature(rawBody: Buffer | string, signatureHeader: string): boolean {
    if (!config.razorpay.webhookSecret || !signatureHeader) return false;

    const expected = crypto
      .createHmac('sha256', config.razorpay.webhookSecret)
      .update(rawBody)
      .digest('hex');

    return safeEqual(expected, signatureHeader.trim());
  }

  static async requestRefund(razorpayPaymentId: string | null, amountInRupees?: number): Promise<RefundResult> {
    if (!this.isConfigured() || !razorpayPaymentId) {
      return {
        integrationStatus: this.isConfigured() ? 'ACTIVE' : 'DISABLED',
        refundStatus: 'NOT_INTEGRATED',
        providerReference: null,
        message: 'No Razorpay payment reference or credentials to process online refund.',
      };
    }

    const authHeader = Buffer.from(`${config.razorpay.keyId}:${config.razorpay.keySecret}`).toString('base64');
    const body: Record<string, unknown> = {};
    if (amountInRupees !== undefined && amountInRupees > 0) {
      body.amount = Math.round(amountInRupees * 100);
    }

    try {
      const response = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(razorpayPaymentId)}/refund`, {
        method: 'POST',
        headers: {
          Authorization: `Basic ${authHeader}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      const data = (await response.json().catch(() => ({}))) as any;
      if (!response.ok || !data?.id) {
        return {
          integrationStatus: 'ACTIVE',
          refundStatus: 'FAILED',
          providerReference: null,
          message: data?.error?.description || 'Razorpay refund request failed.',
        };
      }

      return {
        integrationStatus: 'ACTIVE',
        refundStatus: data.status === 'processed' ? 'PROCESSED' : 'PENDING',
        providerReference: String(data.id),
        message: `Razorpay refund ${String(data.status || 'initiated')} (${String(data.id)}).`,
      };
    } catch (err: any) {
      return {
        integrationStatus: 'ACTIVE',
        refundStatus: 'FAILED',
        providerReference: null,
        message: err?.message || 'Razorpay refund network error.',
      };
    }
  }
}
