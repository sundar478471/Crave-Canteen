import React from 'react';
import { Order } from '../../types';
import { CheckCircle2, ArrowRight, Home, AlertTriangle, Eye } from 'lucide-react';
import { BillQrCode } from '../common/BillQrCode';

interface OrderSuccessModalProps {
  order: Order | null;
  onClose: () => void;
  onTrackOrder: (orderId: string) => void;
  onViewDetails?: (order: Order) => void;
  onGoHome: () => void;
}

export const OrderSuccessModal: React.FC<OrderSuccessModalProps> = ({
  order,
  onClose,
  onTrackOrder,
  onViewDetails,
  onGoHome
}) => {
  if (!order) return null;

  const isPaymentNotIntegrated = !order.paymentStatus || order.paymentStatus === 'NOT_INTEGRATED' || order.paymentStatus === 'PENDING';

  const formattedDate = new Date(order.createdAt).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short'
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md animate-fadeIn">
      <div className="bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 w-full max-w-lg shadow-2xl relative text-center space-y-5">
        
        <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-6 h-6" />
        </div>

        <div>
          <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100 tracking-tight">
            Order Booked &amp; Stock Reserved
          </h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
            Present your single-use Arrival Token at the canteen counter to start preparation.
          </p>
        </div>

        {order.arrivalToken?.token && (
          <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="space-y-1 text-center sm:text-left">
              <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 block">
                Single-use arrival verification token
              </span>
              <p className="text-2xl font-mono font-semibold tracking-widest tabular-nums text-orange-700 dark:text-orange-400">
                {order.arrivalToken.token}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                Valid until {new Date(order.arrivalToken.expiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
            <BillQrCode
              orderId={order.id}
              shortCode={order.shortCode}
              size={84}
              label={order.shortCode || order.id}
            />
          </div>
        )}

        {/* Order Details Receipt Box */}
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 text-left space-y-3">
          
          <div className="flex justify-between items-center pb-3 border-b border-slate-200/80 dark:border-slate-700">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Order ID</span>
              <span className="text-sm font-black text-orange-600 dark:text-orange-400">#{order.id}</span>
            </div>
            <div className="text-right">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Date & Time</span>
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{formattedDate}</span>
            </div>
          </div>

          {/* Items List */}
          <div className="space-y-1.5 py-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Ordered Items</span>
            {order.items.map((item, idx) => (
              <div key={idx} className="flex justify-between text-xs font-medium text-slate-800 dark:text-slate-200">
                <span>{item.quantity}x {item.name}</span>
                <span className="font-bold">₹{item.price * item.quantity}</span>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-slate-200/80 dark:border-slate-700 space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="font-bold text-slate-600 dark:text-slate-400">Payment Method</span>
              <span className="font-extrabold text-slate-900 dark:text-white uppercase">
                {order.paymentMethod || 'NOT_INTEGRATED'}
              </span>
            </div>
            
            <div className="flex justify-between items-center text-xs">
              <span className="font-bold text-slate-600 dark:text-slate-400">Payment Status</span>
              {order.paymentStatus === 'PAID' ? (
                <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[11px] font-black border border-emerald-500/30">
                  ✓ PAID ({order.razorpayPaymentId || order.paymentProviderRef || 'RAZORPAY'})
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 text-[11px] font-black border border-amber-500/30">
                  {order.paymentStatus || 'NOT_INTEGRATED'} (Pay at Counter)
                </span>
              )}
            </div>

            <div className="flex justify-between items-center text-xs pt-1 border-t border-slate-200/60 dark:border-slate-700/60">
              <span className="font-black text-slate-900 dark:text-white">Total Amount</span>
              <span className="text-base font-black text-orange-600 dark:text-orange-400">₹{order.totalAmount}</span>
            </div>
          </div>

        </div>

        {isPaymentNotIntegrated && (
          <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-300 text-xs font-bold text-left flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <span>
              <strong>Important Kitchen Rule:</strong> Present your Arrival Token at the counter for order <strong>{order.shortCode || order.id}</strong>. Preparation starts only after arrival verification.
            </span>
          </div>
        )}

        {/* Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              onGoHome();
            }}
            className="py-3 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>Back to Home</span>
          </button>

          {onViewDetails && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onViewDetails(order);
              }}
              className="py-3 px-3 rounded-xl border border-orange-200 dark:border-orange-800 bg-orange-50 dark:bg-orange-950/30 text-orange-800 dark:text-orange-300 hover:bg-orange-100 dark:hover:bg-orange-950/50 font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            >
              <Eye className="w-4 h-4" />
              <span>View Details &amp; QR</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              onClose();
              onTrackOrder(order.id);
            }}
            className="py-3 px-3 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-black text-xs shadow-lg shadow-orange-500/25 flex items-center justify-center gap-1.5 transition-all cursor-pointer"
          >
            <span>Track Order</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

      </div>
    </div>
  );
};

