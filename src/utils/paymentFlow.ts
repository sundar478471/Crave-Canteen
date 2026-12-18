import { serverApi, ServerOrder } from '../services/api/serverApi';
import { openRazorpayCheckout, RazorpayCheckoutError } from './razorpayLoader';

export type PaymentFlowState = 'IDLE' | 'PENDING' | 'PROCESSING' | 'PAID' | 'FAILED' | 'CANCELLED';

const PENDING_ORDER_KEY = 'cravecanteen_pending_payment_order';

export function savePendingPaymentOrder(orderId: string | null): void {
  if (typeof sessionStorage === 'undefined') return;
  try {
    if (orderId) sessionStorage.setItem(PENDING_ORDER_KEY, orderId);
    else sessionStorage.removeItem(PENDING_ORDER_KEY);
  } catch {
    // ignore storage error
  }
}

export function getPendingPaymentOrder(): string | null {
  if (typeof sessionStorage === 'undefined') return null;
  try {
    return sessionStorage.getItem(PENDING_ORDER_KEY);
  } catch {
    return null;
  }
}

export async function pollOrderUntilConfirmed(
  orderId: string,
  options: { maxAttempts?: number; intervalMs?: number } = {}
): Promise<{ state: 'PAID' | 'FAILED' | 'PENDING'; order: ServerOrder }> {
  const maxAttempts = options.maxAttempts ?? 15;
  const intervalMs = options.intervalMs ?? 2000;

  let latestOrder = await serverApi.getOrder(orderId);
  for (let i = 0; i < maxAttempts; i++) {
    if (latestOrder.paymentStatus === 'PAID') {
      return { state: 'PAID', order: latestOrder };
    }
    if (latestOrder.paymentStatus === 'FAILED') {
      return { state: 'FAILED', order: latestOrder };
    }
    await new Promise((r) => setTimeout(r, intervalMs));
    latestOrder = await serverApi.getOrder(orderId);
  }

  if (latestOrder.paymentStatus === 'PAID') return { state: 'PAID', order: latestOrder };
  if (latestOrder.paymentStatus === 'FAILED') return { state: 'FAILED', order: latestOrder };
  return { state: 'PENDING', order: latestOrder };
}

export async function executeRazorpayPaymentForOrder(
  orderId: string,
  onStateChange: (state: PaymentFlowState, message?: string) => void
): Promise<{ state: PaymentFlowState; order?: ServerOrder; message?: string }> {
  try {
    onStateChange('PENDING', 'Creating Razorpay payment session...');
    savePendingPaymentOrder(orderId);

    const rzpSession = await serverApi.createRazorpayOrder(orderId);
    const checkoutResult = await openRazorpayCheckout({
      keyId: rzpSession.keyId,
      razorpayOrderId: rzpSession.razorpayOrderId,
      amountPaise: rzpSession.amountPaise,
      currency: rzpSession.currency,
      shortCode: rzpSession.shortCode,
      prefill: rzpSession.prefill,
    });

    onStateChange('PROCESSING', 'Verifying payment signature and awaiting server webhook confirmation...');
    await serverApi.verifyRazorpayPayment({
      orderId,
      razorpayOrderId: checkoutResult.razorpay_order_id,
      razorpayPaymentId: checkoutResult.razorpay_payment_id,
      razorpaySignature: checkoutResult.razorpay_signature,
    });

    const polled = await pollOrderUntilConfirmed(orderId);
    if (polled.state === 'PAID') {
      savePendingPaymentOrder(null);
      onStateChange('PAID', 'Payment confirmed by server!');
      return { state: 'PAID', order: polled.order };
    }

    if (polled.state === 'FAILED') {
      onStateChange('FAILED', 'Payment failed. You can retry payment for this order.');
      return { state: 'FAILED', order: polled.order, message: 'Payment failed. Please retry.' };
    }

    onStateChange(
      'PROCESSING',
      'Payment is still awaiting server webhook confirmation. Your order is saved as PENDING; do not pay again unless it fails.'
    );
    return {
      state: 'PROCESSING',
      order: polled.order,
      message: 'Awaiting server webhook confirmation. Check My Orders or click Check Status.',
    };
  } catch (err: any) {
    if (err instanceof RazorpayCheckoutError && err.code === 'CANCELLED') {
      onStateChange('CANCELLED', err.message);
      return { state: 'CANCELLED', message: err.message };
    }
    const msg = err?.message || 'Payment failed. Please try again.';
    onStateChange('FAILED', msg);
    return { state: 'FAILED', message: msg };
  }
}
