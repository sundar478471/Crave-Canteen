import React, { useEffect, useState } from 'react';
import { User } from '../../types';
import { serverApi } from '../../services/api/serverApi';
import { openRazorpayCheckout, RazorpayCheckoutError } from '../../utils/razorpayLoader';
import { X, Wallet, AlertTriangle, CheckCircle2, Loader2, Smartphone } from 'lucide-react';

interface AddMoneyModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User | null;
  onSuccess: (newBalance: number) => void;
}

const QUICK_AMOUNTS = [100, 200, 500, 1000];

export const AddMoneyModal: React.FC<AddMoneyModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onSuccess,
}) => {
  const [amount, setAmount] = useState('200');
  const [gatewayStatus, setGatewayStatus] = useState<'ACTIVE' | 'DISABLED' | 'NOT_INTEGRATED'>('DISABLED');
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setSuccessMsg(null);
    setLoadingStatus(true);
    serverApi
      .getPaymentStatus()
      .then((res) => setGatewayStatus(res.status))
      .catch(() => setGatewayStatus('DISABLED'))
      .finally(() => setLoadingStatus(false));
  }, [isOpen]);

  if (!isOpen) return null;

  const handleTopup = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Math.round(Number(amount) * 100) / 100;
    if (!Number.isFinite(num) || num < 10 || num > 10000) {
      setError('Enter an amount between ₹10 and ₹10,000.');
      return;
    }

    setProcessing(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const session = await serverApi.createWalletTopupOrder(num);
      const rzpResult = await openRazorpayCheckout({
        keyId: session.keyId,
        razorpayOrderId: session.razorpayOrderId,
        amountPaise: session.amountPaise,
        currency: session.currency,
        shortCode: `WALLET-${session.transactionId.slice(-6).toUpperCase()}`,
        prefill: session.prefill,
      });

      const verified = await serverApi.verifyWalletTopup({
        razorpayOrderId: rzpResult.razorpay_order_id,
        razorpayPaymentId: rzpResult.razorpay_payment_id,
        razorpaySignature: rzpResult.razorpay_signature,
      });

      if (verified.status === 'COMPLETED' && typeof verified.balance === 'number') {
        setSuccessMsg(`₹${num} added to your wallet!`);
        onSuccess(verified.balance);
        setTimeout(() => onClose(), 1200);
      } else {
        setSuccessMsg('Payment submitted and awaiting server confirmation.');
      }
    } catch (err: any) {
      if (err instanceof RazorpayCheckoutError && err.code === 'CANCELLED') {
        setError('Wallet top-up cancelled before completion.');
      } else {
        setError(err?.message || 'Wallet top-up failed.');
      }
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
      <form
        onSubmit={handleTopup}
        className="bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 w-full max-w-md shadow-2xl relative space-y-5"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-orange-500/10 text-orange-700 dark:text-orange-400 flex items-center justify-center mx-auto">
            <Wallet className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-black text-slate-900 dark:text-white">
            Wallet Top-Up via UPI
          </h3>
          <span
            className={`inline-block px-2.5 py-0.5 rounded-full border text-[11px] font-black ${
              gatewayStatus === 'ACTIVE'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300'
            }`}
          >
            Razorpay UPI: {loadingStatus ? 'CHECKING...' : gatewayStatus}
          </span>
        </div>

        {currentUser && (
          <p className="text-xs text-center text-slate-500 dark:text-slate-400">
            Account: <strong className="text-slate-800 dark:text-slate-200">{currentUser.email}</strong>
          </p>
        )}

        <div className="space-y-2">
          <label htmlFor="wallet-topup-amount" className="block text-xs font-bold text-slate-700 dark:text-slate-300">
            Top-Up Amount (₹10 – ₹10,000)
          </label>
          <input
            id="wallet-topup-amount"
            type="number"
            min="10"
            max="10000"
            step="1"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-base font-bold tabular-nums"
          />
          <div className="grid grid-cols-4 gap-2">
            {QUICK_AMOUNTS.map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => setAmount(String(amt))}
                className={`py-1.5 rounded-lg border text-xs font-bold cursor-pointer ${
                  Number(amount) === amt
                    ? 'border-orange-700 bg-orange-50 dark:bg-orange-950/40 text-orange-800 dark:text-orange-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                +₹{amt}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={processing || gatewayStatus !== 'ACTIVE'}
            className="flex-[2] py-3 rounded-xl bg-orange-700 hover:bg-orange-800 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Smartphone className="w-4 h-4" />}
            <span>{processing ? 'Opening UPI...' : `Add ₹${amount || 0} via UPI`}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
