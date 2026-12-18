import React, { useState, useEffect } from 'react';
import { FoodItem, Order, OrderStatus, User } from '../../types';
import { 
  ShoppingBag, Trash2, Plus, Minus, CreditCard, Wallet, 
  CheckCircle2, AlertCircle, Loader2, ArrowRight, Tag, Utensils, ShieldCheck, ArrowLeft, Clock
} from 'lucide-react';
import { serverApi } from '../../services/api/serverApi';
import {
  executeRazorpayPaymentForOrder,
  getPendingPaymentOrder,
  PaymentFlowState,
  pollOrderUntilConfirmed,
  savePendingPaymentOrder,
} from '../../utils/paymentFlow';

interface CartViewProps {
  cart: { food: FoodItem; quantity: number }[];
  onUpdateQuantity: (foodId: string, delta: number) => void;
  onRemoveItem: (foodId: string) => void;
  onClearCart: () => void;
  currentUser: User | null;
  onOrderSuccess: (order: Order) => void;
  onWalletUpdated: () => void;
  onNavigateToMenu: () => void;
}

export const CartView: React.FC<CartViewProps> = ({
  cart,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  currentUser,
  onOrderSuccess,
  onWalletUpdated,
  onNavigateToMenu
}) => {
  const [promoCode, setPromoCode] = useState('');
  const [appliedDiscount, setAppliedDiscount] = useState(0);
  const [promoMessage, setPromoMessage] = useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [paymentState, setPaymentState] = useState<PaymentFlowState>('IDLE');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const [paymentMode, setPaymentMode] = useState<'RAZORPAY' | 'WALLET' | 'COUNTER'>('COUNTER');
  const [walletBalance, setWalletBalance] = useState<number>(currentUser?.walletBalance ?? 0);
  const [gatewayStatus, setGatewayStatus] = useState<{ status: string; message: string }>({
    status: 'DISABLED',
    message: 'Checking payment gateway status...',
  });
  const [idempotencyKey] = useState(() =>
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  );

  useEffect(() => {
    serverApi
      .getWallet()
      .then((w) => setWalletBalance(Number(w.balance || 0)))
      .catch(() => {});
    serverApi
      .getPaymentStatus()
      .then((res) => {
        setGatewayStatus({ status: res.status, message: res.message });
        if (res.status === 'ACTIVE') setPaymentMode('RAZORPAY');
      })
      .catch(() => {
        setGatewayStatus({ status: 'DISABLED', message: 'Unable to reach payment gateway status.' });
      });

    const pendingId = getPendingPaymentOrder();
    if (pendingId) {
      setActiveOrderId(pendingId);
      setPaymentState('PROCESSING');
      setStatusMessage('Resuming payment confirmation check...');
      pollOrderUntilConfirmed(pendingId, { maxAttempts: 5, intervalMs: 2000 })
        .then((res) => {
          if (res.state === 'PAID') {
            savePendingPaymentOrder(null);
            setPaymentState('PAID');
            onClearCart();
            onWalletUpdated();
            onOrderSuccess(res.order as unknown as Order);
          } else if (res.state === 'FAILED') {
            setPaymentState('FAILED');
            setErrorMessage('Previous payment attempt failed. You can retry payment for this order.');
          } else {
            setPaymentState('PROCESSING');
            setStatusMessage('Awaiting server webhook confirmation for your pending order.');
          }
        })
        .catch(() => {
          savePendingPaymentOrder(null);
          setPaymentState('IDLE');
        });
    }
  }, []);

  const itemTotal = cart.reduce((sum, item) => sum + item.food.price * item.quantity, 0);
  const convenienceFee = 0;
  const totalAmount = Math.max(0, itemTotal - appliedDiscount + convenienceFee);

  const isWalletInsufficient = paymentMode === 'WALLET' && walletBalance < totalAmount;
  const isFaculty = currentUser?.role === 'FACULTY';

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const code = promoCode.trim().toUpperCase();
    if (!code) return;

    if (code === 'WELCOME10' || code === 'CRAVE10') {
      const disc = Math.round(itemTotal * 0.1);
      setAppliedDiscount(disc);
      setPromoMessage(`Promo code ${code} applied! Saved ₹${disc}`);
    } else if (code === 'CAMPUS20') {
      const disc = Math.round(itemTotal * 0.2);
      setAppliedDiscount(disc);
      setPromoMessage(`Campus special applied! Saved ₹${disc}`);
    } else {
      setAppliedDiscount(0);
      setPromoMessage('Invalid promo code. Try CAMPUS20 or WELCOME10.');
    }
  };

  const validateCartBeforePayment = (): boolean => {
    setErrorMessage(null);

    if (!currentUser) {
      setErrorMessage("Authentication required to place order.");
      return false;
    }

    if (cart.length === 0) {
      setErrorMessage("Your cart is empty.");
      return false;
    }

    // Check stock for all items
    for (const item of cart) {
      const availStock = item.food.availableQuantity !== undefined
        ? item.food.availableQuantity
        : Math.max(0, (item.food.stockQuantity ?? item.food.stock ?? 0) - (item.food.reservedQuantity || 0));

      if (!item.food.isAvailable || availStock <= 0) {
        setErrorMessage(`Cannot place order: "${item.food.name}" is currently out of stock. Please remove it from your cart.`);
        return false;
      }
      if (item.quantity > availStock) {
        setErrorMessage(`Cannot place order: "${item.food.name}" has only ${availStock} available in stock, but ${item.quantity} requested. Please reduce quantity.`);
        return false;
      }
    }

    return true;
  };

  const handleCheckout = async () => {
    if (isSubmitting) return;
    if (!activeOrderId && !validateCartBeforePayment()) return;
    if (!currentUser) return;

    setIsSubmitting(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      let targetOrderId = activeOrderId;
      let createdOrderObj: Order | null = null;

      if (!targetOrderId) {
        const items = cart.map((i) => ({ foodId: i.food.id, quantity: i.quantity }));
        const { order } = await serverApi.createOrder(
          items,
          idempotencyKey,
          undefined,
          paymentMode === 'WALLET'
            ? 'WALLET'
            : paymentMode === 'RAZORPAY' && gatewayStatus.status === 'ACTIVE'
            ? 'RAZORPAY'
            : 'COUNTER'
        );
        targetOrderId = order.id;
        setActiveOrderId(order.id);
        createdOrderObj = order as unknown as Order;
      }

      if (paymentMode === 'RAZORPAY' && gatewayStatus.status === 'ACTIVE') {
        const outcome = await executeRazorpayPaymentForOrder(targetOrderId, (st, msg) => {
          setPaymentState(st);
          if (msg) setStatusMessage(msg);
        });

        if (outcome.state === 'PAID' && outcome.order) {
          onClearCart();
          onWalletUpdated();
          setActiveOrderId(null);
          onOrderSuccess(outcome.order as unknown as Order);
        } else if (outcome.state === 'FAILED' || outcome.state === 'CANCELLED') {
          setErrorMessage(outcome.message || 'Payment not completed. You can retry payment without duplicating your order.');
        } else if (outcome.state === 'PROCESSING') {
          setStatusMessage(outcome.message || 'Awaiting server webhook confirmation.');
        }
        return;
      }

      if (createdOrderObj) {
        onClearCart();
        onWalletUpdated();
        setActiveOrderId(null);
        onOrderSuccess(createdOrderObj);
      }
    } catch (err: any) {
      console.error('Order / Payment error:', err);
      setPaymentState('FAILED');
      setErrorMessage(err?.message || 'Failed to complete order. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCheckPendingStatus = async () => {
    if (!activeOrderId || isSubmitting) return;
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const polled = await pollOrderUntilConfirmed(activeOrderId, { maxAttempts: 3, intervalMs: 1500 });
      if (polled.state === 'PAID') {
        savePendingPaymentOrder(null);
        setPaymentState('PAID');
        onClearCart();
        onWalletUpdated();
        setActiveOrderId(null);
        onOrderSuccess(polled.order as unknown as Order);
      } else if (polled.state === 'FAILED') {
        setPaymentState('FAILED');
        setErrorMessage('Payment failed on server. You can retry payment for this order.');
      } else {
        setStatusMessage('Payment is still PENDING webhook confirmation from Razorpay.');
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Could not check payment status.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const totalItemCount = cart.reduce((a, b) => a + b.quantity, 0);

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-800 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-600 flex items-center justify-center text-white shadow-lg shadow-orange-500/20 shrink-0">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                My Shopping Cart
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-orange-100 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400 text-xs font-black border border-orange-500/30">
                {totalItemCount} {totalItemCount === 1 ? 'item' : 'items'}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Review your food items, select payment method & submit order directly to the kitchen counter.
            </p>
          </div>
        </div>

        {cart.length > 0 && (
          <button
            onClick={onClearCart}
            className="self-start sm:self-auto px-4 py-2 rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-bold transition-all border border-rose-500/20 flex items-center gap-1.5"
          >
            <Trash2 className="w-4 h-4" />
            <span>Clear Cart</span>
          </button>
        )}
      </div>

      {statusMessage && paymentState === 'PROCESSING' && (
        <div className="p-4 rounded-xl bg-orange-500/10 border border-orange-500/30 text-orange-800 dark:text-orange-300 text-xs font-medium flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            <span>{statusMessage}</span>
          </div>
          {activeOrderId && (
            <button
              type="button"
              onClick={handleCheckPendingStatus}
              disabled={isSubmitting}
              className="px-3 py-1.5 rounded-lg bg-orange-700 hover:bg-orange-800 text-white text-xs font-medium shrink-0"
            >
              Check Payment Status
            </button>
          )}
        </div>
      )}

      {errorMessage && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-rose-500 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {cart.length === 0 ? (
        /* Empty Cart State */
        <div className="p-12 text-center rounded-3xl bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-800 space-y-4 max-w-lg mx-auto shadow-sm">
          <div className="w-20 h-20 rounded-3xl bg-orange-500/10 dark:bg-orange-500/20 text-orange-600 dark:text-orange-400 flex items-center justify-center mx-auto border border-orange-500/30 shadow-inner">
            <Utensils className="w-10 h-10" />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-black text-slate-900 dark:text-white">
              Your Cart is Currently Empty
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
              Looks like you haven't added any items to your cart yet. Explore today's fresh canteen menu!
            </p>
          </div>
          <button
            onClick={onNavigateToMenu}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white font-black text-xs shadow-lg shadow-orange-500/20 transition-all cursor-pointer active:scale-95"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Explore Menu & Add Items</span>
          </button>
        </div>
      ) : (
        /* Active Cart Main Layout */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Left Column: Cart Items List (8 cols) */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-4">
            <div className="p-5 rounded-3xl bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <span>Selected Food Items</span>
                  <span className="text-slate-400 text-xs font-normal">({cart.length} unique)</span>
                </h3>
                <button
                  onClick={onNavigateToMenu}
                  className="text-xs font-extrabold text-orange-600 dark:text-orange-400 hover:underline flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add More Items</span>
                </button>
              </div>

              <div className="space-y-3">
                {cart.map((item) => (
                  <div
                    key={item.food.id}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all hover:border-slate-300 dark:hover:border-slate-600"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <img
                        src={item.food.image}
                        alt={item.food.name}
                        className="w-16 h-16 rounded-2xl object-cover shrink-0 border border-slate-200/50 dark:border-slate-700/50 shadow-xs"
                        loading="eager"
                        decoding="async"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600';
                        }}
                      />
                      <div className="min-w-0">
                        <span className="text-[10px] font-extrabold uppercase tracking-widest text-orange-600 dark:text-orange-400 block">
                          {item.food.category}
                        </span>
                        <h4 className="text-sm font-black text-slate-900 dark:text-white truncate">
                          {item.food.name}
                        </h4>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs font-black text-slate-900 dark:text-slate-100">
                            ₹{item.food.price}
                          </span>
                          <span className="text-[11px] text-slate-400">each</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 border-t sm:border-t-0 border-slate-200/50 dark:border-slate-700/50 pt-3 sm:pt-0">
                      {/* Quantity Selector */}
                      <div className="flex items-center bg-white dark:bg-slate-700 rounded-xl p-1 border border-slate-200 dark:border-slate-600 shadow-xs">
                        <button
                          onClick={() => onUpdateQuantity(item.food.id, -1)}
                          className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-600 rounded-lg text-slate-600 dark:text-slate-200 active:scale-95 transition-all"
                          title="Decrease quantity"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="font-black text-xs text-slate-900 dark:text-white px-3 min-w-[24px] text-center">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => onUpdateQuantity(item.food.id, 1)}
                          className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-600 rounded-lg text-slate-600 dark:text-slate-200 active:scale-95 transition-all"
                          title="Increase quantity"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Line Item Total */}
                      <div className="text-right min-w-[70px]">
                        <span className="text-sm font-black text-orange-600 dark:text-orange-400 block">
                          ₹{item.food.price * item.quantity}
                        </span>
                      </div>

                      {/* Remove item */}
                      <button
                        onClick={() => onRemoveItem(item.food.id)}
                        className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition-all"
                        title="Remove item from cart"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Kitchen Pickup Notice */}
            <div className="p-4 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-700 dark:text-blue-300 text-xs font-semibold flex items-center gap-3">
              <ShieldCheck className="w-5 h-5 text-blue-500 shrink-0" />
              <div>
                <span className="font-extrabold block">Real-time Kitchen Dispatch</span>
                <span>Orders are sent live to Kitchen KDS. Pickup location: <strong className="text-slate-900 dark:text-white">{isFaculty ? 'Faculty Lounge Express Counter' : 'Main Campus Kitchen Counter 1'}</strong></span>
              </div>
            </div>
          </div>

          {/* Right Column: Checkout & Payment Summary (4 cols) */}
          <div className="lg:col-span-5 xl:col-span-4 space-y-4">
            
            {/* Promo Code Card */}
            <div className="p-5 rounded-3xl bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3">
              <label className="block text-xs font-extrabold text-slate-900 dark:text-white">
                Apply Promo / Discount Code
              </label>
              <form onSubmit={handleApplyPromo} className="space-y-2">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                    <input
                      type="text"
                      value={promoCode}
                      onChange={(e) => setPromoCode(e.target.value)}
                      placeholder="e.g. CAMPUS20"
                      className="w-full pl-9 pr-3 py-2.5 text-xs font-bold rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white uppercase placeholder-slate-400 focus:outline-none focus:border-orange-500"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs shadow-md shadow-orange-500/20 transition-all cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
                {promoMessage && (
                  <p className={`text-[11px] font-bold ${appliedDiscount > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}`}>
                    {promoMessage}
                  </p>
                )}
              </form>
            </div>

            {/* Payment Gateway Status & Selection */}
            <div className="p-5 rounded-3xl bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-slate-900 dark:text-white uppercase tracking-wider">
                  Payment Method
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-black ${
                    gatewayStatus.status === 'ACTIVE'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-amber-500/20 text-amber-800 dark:text-amber-300'
                  }`}
                >
                  Razorpay: {gatewayStatus.status}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={gatewayStatus.status !== 'ACTIVE'}
                  onClick={() => setPaymentMode('RAZORPAY')}
                  className={`p-3 rounded-2xl border text-left transition-all disabled:opacity-50 cursor-pointer ${
                    paymentMode === 'RAZORPAY' && gatewayStatus.status === 'ACTIVE'
                      ? 'border-orange-700 bg-orange-50 dark:bg-orange-950/30 text-orange-800 dark:text-orange-300'
                      : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-extrabold text-xs">
                    <CreditCard className="w-4 h-4" />
                    <span>Razorpay</span>
                  </div>
                  <span className="text-[10px] block mt-0.5 opacity-80">UPI QR / ID · Card</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMode('WALLET')}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                    paymentMode === 'WALLET'
                      ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300'
                      : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-extrabold text-xs">
                    <Wallet className="w-4 h-4" />
                    <span>Wallet</span>
                  </div>
                  <span className={`text-[10px] block mt-0.5 ${walletBalance < totalAmount ? 'text-rose-600 font-semibold' : 'opacity-80'}`}>
                    Bal: ₹{walletBalance.toFixed(2)}{walletBalance < totalAmount ? ' (Low)' : ''}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMode('COUNTER')}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                    paymentMode === 'COUNTER' || (paymentMode === 'RAZORPAY' && gatewayStatus.status !== 'ACTIVE')
                      ? 'border-orange-500 bg-orange-50/80 dark:bg-orange-950/30 text-orange-700 dark:text-orange-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-extrabold text-xs">
                    <Clock className="w-4 h-4" />
                    <span>Pay at Counter</span>
                  </div>
                  <span className="text-[10px] block mt-0.5 opacity-80">Reserve stock now</span>
                </button>
              </div>

              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {gatewayStatus.message}
              </p>
            </div>

            {/* Price Summary Card */}
            <div className="p-5 rounded-3xl bg-white dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3">
              <h3 className="text-xs font-extrabold text-slate-900 dark:text-white uppercase tracking-wider">
                Order Bill Summary
              </h3>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>Items Total ({totalItemCount} items)</span>
                  <span className="font-bold text-slate-900 dark:text-white">₹{itemTotal}</span>
                </div>
                {appliedDiscount > 0 && (
                  <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                    <span>Discount Coupon</span>
                    <span className="font-bold">-₹{appliedDiscount}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>Kitchen Packaging & Convenience</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">₹0 (FREE)</span>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center">
                  <div>
                    <span className="text-sm font-black text-slate-900 dark:text-white block">
                      Total Payable Amount
                    </span>
                    <span className="text-[10px] text-slate-400">Inclusive of all taxes</span>
                  </div>
                  <span className="text-xl font-black text-orange-600 dark:text-orange-400">
                    ₹{totalAmount}
                  </span>
                </div>
              </div>

              {/* Submit Order Button */}
              <button
                onClick={handleCheckout}
                disabled={isSubmitting || isWalletInsufficient}
                className="w-full mt-3 py-3 px-5 rounded-lg bg-orange-700 hover:bg-orange-800 dark:bg-orange-600 dark:hover:bg-orange-700 text-white font-medium text-sm flex items-center justify-between transition-colors disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting ? (
                  <div className="flex items-center justify-center gap-2 mx-auto">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Processing Order...</span>
                  </div>
                ) : (
                  <>
                    <span>
                      {activeOrderId && (paymentState === 'FAILED' || paymentState === 'CANCELLED')
                        ? 'Retry Razorpay Payment'
                        : paymentMode === 'WALLET'
                        ? isWalletInsufficient
                          ? `Insufficient Wallet (₹${walletBalance.toFixed(0)})`
                          : 'Pay via Wallet & Reserve Stock'
                        : paymentMode === 'RAZORPAY' && gatewayStatus.status === 'ACTIVE'
                        ? 'Pay with Razorpay & Reserve Stock'
                        : 'Place Order & Reserve Stock'}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span>₹{totalAmount}</span>
                      <ArrowRight className="w-4 h-4" />
                    </div>
                  </>
                )}
              </button>
            </div>

          </div>

        </div>
      )}

    </div>
  );
};
