import React, { useState, useEffect } from 'react';
import { Order, OrderStatus } from '../../types';
import { serverApi } from '../../services/api/serverApi';
import { BillQrCode } from '../common/BillQrCode';
import {
  X, CheckCircle2, Clock, ChefHat, PackageCheck, AlertCircle,
  RotateCcw, KeyRound, Loader2, User as UserIcon, CreditCard, MapPin, Copy, Check
} from 'lucide-react';

interface OrderDetailsModalProps {
  order: Order | null;
  onClose: () => void;
  onReorder?: (order: Order) => void;
  onOrderUpdated?: () => void;
  canCancelOrder?: boolean;
}

export const OrderDetailsModal: React.FC<OrderDetailsModalProps> = ({
  order: initialOrder,
  onClose,
  onReorder,
  onOrderUpdated,
  canCancelOrder = true,
}) => {
  const [order, setOrder] = useState<Order | null>(initialOrder);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [copiedToken, setCopiedToken] = useState<'ARRIVAL' | 'COLLECTION' | null>(null);

  const handleCopyToken = async (value: string, kind: 'ARRIVAL' | 'COLLECTION') => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
      }
      setCopiedToken(kind);
      setTimeout(() => setCopiedToken((prev) => (prev === kind ? null : prev)), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  useEffect(() => {
    setOrder(initialOrder);
    setLoadError(null);
    setCancelError(null);
    if (!initialOrder?.id) return;

    let mounted = true;
    setIsLoading(true);
    serverApi
      .getOrder(initialOrder.id)
      .then((fresh) => {
        if (!mounted) return;
        setOrder(fresh as unknown as Order);
      })
      .catch((err: any) => {
        if (!mounted) return;
        setLoadError(err?.message || 'Could not refresh latest order details from server.');
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [initialOrder?.id]);

  if (!initialOrder) return null;

  const displayOrder = order || initialOrder;

  const steps = [
    { title: 'Booked', desc: 'Stock reserved & arrival token issued', icon: CheckCircle2 },
    { title: 'Arrived', desc: 'Arrival verified at counter', icon: KeyRound },
    { title: 'Preparing', desc: 'Kitchen is preparing your meal', icon: ChefHat },
    { title: 'Ready', desc: 'Collection token issued', icon: PackageCheck },
    { title: 'Collected', desc: 'Order handed over', icon: CheckCircle2 },
  ];

  const getActiveStepIndex = (status: OrderStatus | string) => {
    switch (status) {
      case OrderStatus.BOOKED:
        return 0;
      case OrderStatus.ARRIVED:
        return 1;
      case OrderStatus.PREPARING:
        return 2;
      case OrderStatus.READY:
        return 3;
      case OrderStatus.COLLECTED:
      case OrderStatus.COMPLETED:
        return 4;
      default:
        return 0;
    }
  };

  const activeIndex = getActiveStepIndex(displayOrder.status);
  const isCancelled = displayOrder.status === OrderStatus.CANCELLED || displayOrder.status === OrderStatus.EXPIRED;
  const canCancel = canCancelOrder && displayOrder.status === OrderStatus.BOOKED;

  const handleCancelOrder = async () => {
    setIsCancelling(true);
    setCancelError(null);
    try {
      await serverApi.cancelOrder(displayOrder.id, 'Cancelled by customer', displayOrder.version);
      if (onOrderUpdated) onOrderUpdated();
      onClose();
    } catch (err: any) {
      setCancelError(err?.message || 'Failed to cancel order');
    } finally {
      setIsCancelling(false);
    }
  };

  const subtotal = displayOrder.items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/60">
      <div className="bg-white dark:bg-[#14161b] border border-zinc-200 dark:border-zinc-800 rounded-xl w-full max-w-xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between shrink-0">
          <div>
            <span className="text-xs text-zinc-500 dark:text-zinc-400 block">Order Details</span>
            <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2 tabular-nums">
              <span>{displayOrder.shortCode || displayOrder.id}</span>
              <span
                className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                  displayOrder.status === OrderStatus.COLLECTED
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : displayOrder.status === OrderStatus.READY
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : displayOrder.status === OrderStatus.PREPARING
                    ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                    : displayOrder.status === OrderStatus.CANCELLED || displayOrder.status === OrderStatus.EXPIRED
                    ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                    : 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
                }`}
              >
                {displayOrder.status}
              </span>
              {isLoading && <Loader2 className="w-3.5 h-3.5 animate-spin text-zinc-400" />}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close order details"
            className="p-2 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 overflow-y-auto space-y-5">
          {loadError && (
            <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300">
              {loadError}
            </div>
          )}

          {/* Purpose-Specific Verification Tokens */}
          {displayOrder.status === OrderStatus.BOOKED && displayOrder.arrivalToken?.token && (
            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-center space-y-2">
              <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 block">
                Arrival verification token (give to counter staff)
              </span>
              <div className="flex items-center justify-center gap-2 flex-wrap">
                <p className="text-2xl font-mono font-semibold tracking-widest tabular-nums text-orange-700 dark:text-orange-400">
                  {displayOrder.arrivalToken.token}
                </p>
                <button
                  type="button"
                  onClick={() => handleCopyToken(displayOrder.arrivalToken!.token, 'ARRIVAL')}
                  aria-label="Copy arrival token"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-700 cursor-pointer"
                >
                  {copiedToken === 'ARRIVAL' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedToken === 'ARRIVAL' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                Expires at{' '}
                {new Date(displayOrder.arrivalToken.expiresAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </div>
          )}

          {displayOrder.status === OrderStatus.READY && displayOrder.collectionToken?.token && (
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-center space-y-2">
              <span className="text-xs font-medium text-emerald-700 dark:text-emerald-300 block">
                Collection verification token (give at pickup)
              </span>
              <div className="flex items-center justify-center gap-2 flex-wrap">
                <p className="text-2xl font-mono font-semibold tracking-widest tabular-nums text-emerald-800 dark:text-emerald-200">
                  {displayOrder.collectionToken.token}
                </p>
                <button
                  type="button"
                  onClick={() => handleCopyToken(displayOrder.collectionToken!.token, 'COLLECTION')}
                  aria-label="Copy collection token"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-emerald-950 text-xs font-medium text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-900 cursor-pointer"
                >
                  {copiedToken === 'COLLECTION' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedToken === 'COLLECTION' ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                Single-use • Expires at{' '}
                {new Date(displayOrder.collectionToken.expiresAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </div>
          )}

          {/* Customer, Timing & Payment Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-1">
              <div className="flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400 font-medium">
                <UserIcon className="w-3.5 h-3.5" />
                <span>Customer Details</span>
              </div>
              <p className="font-medium text-zinc-900 dark:text-zinc-100">{displayOrder.userName || 'Not provided'}</p>
              <p className="text-zinc-500 dark:text-zinc-400 break-all">{displayOrder.userEmail || 'Not provided'}</p>
            </div>

            <div className="p-3.5 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-1">
              <div className="flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400 font-medium">
                <CreditCard className="w-3.5 h-3.5" />
                <span>Payment &amp; Reference</span>
              </div>
              <p className="font-medium text-zinc-900 dark:text-zinc-100">
                {displayOrder.paymentMethod || 'NOT_INTEGRATED'} •{' '}
                <span
                  className={
                    displayOrder.paymentStatus === 'PAID'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : displayOrder.paymentStatus === 'FAILED'
                      ? 'text-rose-700 dark:text-rose-400'
                      : 'text-amber-700 dark:text-amber-400'
                  }
                >
                  {displayOrder.paymentStatus || 'NOT_INTEGRATED'}
                </span>
              </p>
              <p className="text-zinc-500 dark:text-zinc-400 font-mono text-[11px] truncate">
                {displayOrder.razorpayPaymentId || displayOrder.paymentProviderRef || 'No gateway reference'}
              </p>
            </div>

            <div className="p-3.5 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-1">
              <div className="flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400 font-medium">
                <Clock className="w-3.5 h-3.5" />
                <span>Order Timestamp &amp; ID</span>
              </div>
              <p className="font-medium text-zinc-900 dark:text-zinc-100 tabular-nums">
                {new Date(displayOrder.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
              </p>
              <p className="text-zinc-500 dark:text-zinc-400 font-mono text-[11px] truncate">{displayOrder.id}</p>
            </div>

            <div className="p-3.5 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-1">
              <div className="flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400 font-medium">
                <MapPin className="w-3.5 h-3.5" />
                <span>Pickup &amp; Remarks</span>
              </div>
              <p className="font-medium text-zinc-900 dark:text-zinc-100">
                {displayOrder.pickupLocation || 'Main Canteen Counter'}
              </p>
              <p className="text-zinc-500 dark:text-zinc-400">
                {displayOrder.cancellationReason || 'No special remarks'}
              </p>
            </div>
          </div>

          {cancelError && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs font-medium text-rose-700 dark:text-rose-300">
              {cancelError}
            </div>
          )}

          {canCancel && (
            <button
              type="button"
              onClick={handleCancelOrder}
              disabled={isCancelling}
              className="w-full py-2.5 px-4 rounded-lg border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-xs font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {isCancelling ? <Loader2 className="w-4 h-4 animate-spin" /> : <AlertCircle className="w-4 h-4" />}
              <span>{isCancelling ? 'Cancelling...' : 'Cancel Order & Release Stock'}</span>
            </button>
          )}

          {/* Timeline & Bill QR */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <h4 className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Order Status Progression
                </h4>
                <p className="text-[11px] text-zinc-500 mt-0.5">
                  Bill QR for Kitchen scan &amp; item fulfillment
                </p>
              </div>
              <BillQrCode
                orderId={displayOrder.id}
                shortCode={displayOrder.shortCode}
                size={84}
                label={displayOrder.shortCode || displayOrder.id}
              />
            </div>

            {isCancelled ? (
              <div className="p-3.5 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>
                  This order is {displayOrder.status}. {displayOrder.cancellationReason || ''}
                </span>
              </div>
            ) : (
              <div className="relative pl-6 border-l-2 border-zinc-200 dark:border-zinc-800 space-y-4">
                {steps.map((step, idx) => {
                  const isDone = idx <= activeIndex;
                  const isCurrent = idx === activeIndex;
                  return (
                    <div key={idx} className="relative">
                      <div
                        className={`absolute -left-[31px] top-0.5 w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-medium tabular-nums ${
                          isDone
                            ? 'bg-orange-700 dark:bg-orange-600 text-white'
                            : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-500'
                        }`}
                      >
                        {idx + 1}
                      </div>
                      <div>
                        <h5
                          className={`text-xs font-medium ${
                            isCurrent
                              ? 'text-orange-700 dark:text-orange-400'
                              : isDone
                              ? 'text-zinc-900 dark:text-zinc-100'
                              : 'text-zinc-400'
                          }`}
                        >
                          {step.title}
                        </h5>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">{step.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Status History Events */}
          {displayOrder.events && displayOrder.events.length > 0 && (
            <div className="p-3.5 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-2 text-xs">
              <h4 className="font-medium text-zinc-600 dark:text-zinc-400">Status History</h4>
              <div className="space-y-1.5">
                {displayOrder.events.map((evt) => (
                  <div key={evt.id} className="flex justify-between gap-2 text-zinc-700 dark:text-zinc-300">
                    <span>
                      {evt.fromStatus ? `${evt.fromStatus} → ` : ''}
                      <strong>{evt.toStatus}</strong>
                      {evt.note ? ` — ${evt.note}` : ''}
                    </span>
                    <span className="text-zinc-500 tabular-nums shrink-0">
                      {new Date(evt.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Items Summary Table */}
          <div className="p-4 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-2 text-xs">
            <h4 className="font-medium text-zinc-500 dark:text-zinc-400 mb-2">Ordered Items</h4>
            {displayOrder.items.map((item, i) => (
              <div key={i} className="flex justify-between text-zinc-800 dark:text-zinc-200 tabular-nums">
                <span>
                  {item.quantity}x {item.name} (₹{item.price} each)
                </span>
                <span className="font-medium">₹{item.price * item.quantity}</span>
              </div>
            ))}
            <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 flex justify-between text-zinc-600 dark:text-zinc-400 tabular-nums">
              <span>Subtotal</span>
              <span>₹{subtotal}</span>
            </div>
            <div className="pt-1 flex justify-between font-semibold text-sm text-zinc-900 dark:text-zinc-100 tabular-nums">
              <span>
                Total ({displayOrder.paymentStatus || 'NOT_INTEGRATED'})
              </span>
              <span className="text-orange-700 dark:text-orange-400">₹{displayOrder.totalAmount}</span>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        {onReorder && (
          <div className="px-5 py-3.5 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 shrink-0">
            <button
              type="button"
              onClick={() => {
                onClose();
                onReorder(displayOrder);
              }}
              className="w-full py-2.5 px-4 rounded-lg bg-orange-700 hover:bg-orange-800 dark:bg-orange-600 dark:hover:bg-orange-700 text-white font-medium text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reorder Items</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
