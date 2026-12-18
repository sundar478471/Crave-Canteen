declare global {
  interface Window {
    Razorpay?: new (options: Record<string, any>) => {
      open: () => void;
      on: (event: string, handler: (resp: any) => void) => void;
    };
  }
}

let scriptPromise: Promise<boolean> | null = null;

export function loadRazorpayCheckoutScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => {
      scriptPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });

  return scriptPromise;
}

export function isMobileDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
}

export interface RazorpayCheckoutResult {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export class RazorpayCheckoutError extends Error {
  code: 'CANCELLED' | 'FAILED' | 'SCRIPT_ERROR';
  constructor(message: string, code: 'CANCELLED' | 'FAILED' | 'SCRIPT_ERROR') {
    super(message);
    this.code = code;
  }
}

export async function openRazorpayCheckout(params: {
  keyId: string;
  razorpayOrderId: string;
  amountPaise: number;
  currency: string;
  shortCode: string;
  prefill: { name: string; email: string; contact?: string };
}): Promise<RazorpayCheckoutResult> {
  const loaded = await loadRazorpayCheckoutScript();
  if (!loaded || !window.Razorpay) {
    throw new RazorpayCheckoutError(
      'Could not load Razorpay Checkout script. Check your internet connection.',
      'SCRIPT_ERROR'
    );
  }

  const cleanPrefill: Record<string, string> = {
    name: params.prefill.name,
    email: params.prefill.email,
  };
  if (params.prefill.contact && params.prefill.contact.trim()) {
    cleanPrefill.contact = params.prefill.contact.trim();
  }

  return new Promise((resolve, reject) => {
    let settled = false;

    const rzp = new window.Razorpay!({
      key: params.keyId,
      amount: params.amountPaise,
      currency: params.currency,
      name: 'Crave Canteen',
      description: `Campus Canteen Order ${params.shortCode}`,
      order_id: params.razorpayOrderId,
      prefill: cleanPrefill,
      retry: { enabled: true },
      theme: { color: '#c2410c' },
      handler: (response: RazorpayCheckoutResult) => {
        if (settled) return;
        settled = true;
        resolve(response);
      },
      modal: {
        ondismiss: () => {
          if (settled) return;
          settled = true;
          reject(new RazorpayCheckoutError('Payment was cancelled before completion.', 'CANCELLED'));
        },
      },
    });

    rzp.on('payment.failed', (resp: any) => {
      if (settled) return;
      settled = true;
      const reason = resp?.error?.description || resp?.error?.reason || 'Razorpay payment failed or expired.';
      reject(new RazorpayCheckoutError(reason, 'FAILED'));
    });

    rzp.open();
  });
}
