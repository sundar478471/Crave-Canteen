import React, { useMemo, useState } from 'react';
import { FoodItem, Order } from '../../types';
import { serverApi, ServerOrder } from '../../services/api/serverApi';
import {
  Search, Plus, Minus, Trash2, Printer, CheckCircle2,
  Banknote, Smartphone, ChefHat, PackageCheck, Receipt, Loader2, X
} from 'lucide-react';
import { BillQrCode } from '../common/BillQrCode';

interface AdminPosTerminalProps {
  menuItems: FoodItem[];
  orders: Order[];
  cashierName: string;
  onOrderCreated: () => Promise<void> | void;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

export const AdminPosTerminal: React.FC<AdminPosTerminalProps> = ({
  menuItems,
  orders,
  cashierName,
  onOrderCreated,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [billItems, setBillItems] = useState<Array<{ food: FoodItem; quantity: number }>>([]);
  const [customerName, setCustomerName] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'COUNTER_CASH' | 'COUNTER_UPI'>('COUNTER_CASH');
  const [fulfillmentMode, setFulfillmentMode] = useState<'KITCHEN_QUEUE' | 'INSTANT_HANDOVER'>('KITCHEN_QUEUE');
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<ServerOrder | null>(null);

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    for (const item of menuItems) {
      if (item.category) set.add(item.category);
    }
    return Array.from(set);
  }, [menuItems]);

  const filteredMenu = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (!q) return true;
      return item.name.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
    });
  }, [menuItems, category, search]);

  const todayPosStats = useMemo(() => {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const ts = startOfDay.getTime();
    const posOrders = orders.filter(
      (o) =>
        o.createdAt >= ts &&
        (o.paymentMethod === 'COUNTER_CASH' || o.paymentMethod === 'COUNTER_UPI')
    );
    const cash = posOrders
      .filter((o) => o.paymentMethod === 'COUNTER_CASH')
      .reduce((acc, o) => acc + Number(o.totalAmount || 0), 0);
    const upi = posOrders
      .filter((o) => o.paymentMethod === 'COUNTER_UPI')
      .reduce((acc, o) => acc + Number(o.totalAmount || 0), 0);
    return { count: posOrders.length, cash, upi, total: cash + upi };
  }, [orders]);

  const addItemToBill = (food: FoodItem) => {
    const avail = Math.max(0, Number(food.stockQuantity ?? 0));
    if (!food.isAvailable || avail <= 0) return;

    setBillItems((prev) => {
      const idx = prev.findIndex((b) => b.food.id === food.id);
      if (idx >= 0) {
        const nextQty = prev[idx].quantity + 1;
        if (nextQty > avail) {
          onNotify('error', `Only ${avail} portions of ${food.name} available.`);
          return prev;
        }
        return prev.map((b, i) => (i === idx ? { ...b, quantity: nextQty } : b));
      }
      return [...prev, { food, quantity: 1 }];
    });
  };

  const updateQty = (foodId: string, delta: number) => {
    setBillItems((prev) =>
      prev
        .map((b) => {
          if (b.food.id !== foodId) return b;
          const avail = Math.max(0, Number(b.food.stockQuantity ?? 0));
          const next = b.quantity + delta;
          if (next > avail) {
            onNotify('error', `Only ${avail} portions of ${b.food.name} available.`);
            return b;
          }
          return { ...b, quantity: next };
        })
        .filter((b) => b.quantity > 0)
    );
  };

  const billSubtotal = useMemo(
    () =>
      billItems.reduce(
        (sum, b) => sum + Math.round(Number(b.food.price) * b.quantity * 100) / 100,
        0
      ),
    [billItems]
  );

  const handleCompleteSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (billItems.length === 0 || submitting) return;
    setSubmitting(true);
    try {
      const created = await serverApi.createPosOrder({
        items: billItems.map((b) => ({ foodId: b.food.id, quantity: b.quantity })),
        customerName: customerName.trim() || undefined,
        paymentMethod,
        fulfillmentMode,
        notes: notes.trim() || undefined,
      });
      setBillItems([]);
      setCustomerName('');
      setNotes('');
      setReceipt(created);
      onNotify(
        'success',
        `POS Sale completed: ${created.shortCode} (₹${created.totalAmount} • ${created.status})`
      );
      await onOrderCreated();
    } catch (err: any) {
      onNotify('error', err?.message || 'POS checkout failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Today's POS Counter Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-xl bg-white dark:bg-[#14161b] border border-zinc-200 dark:border-zinc-800">
          <span className="text-xs text-zinc-500 block">Today&apos;s POS Bills</span>
          <span className="text-xl font-bold tabular-nums">{todayPosStats.count}</span>
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-[#14161b] border border-zinc-200 dark:border-zinc-800">
          <span className="text-xs text-zinc-500 block">Cash Collected</span>
          <span className="text-xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
            ₹{todayPosStats.cash}
          </span>
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-[#14161b] border border-zinc-200 dark:border-zinc-800">
          <span className="text-xs text-zinc-500 block">Counter UPI Collected</span>
          <span className="text-xl font-bold tabular-nums text-orange-700 dark:text-orange-400">
            ₹{todayPosStats.upi}
          </span>
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-[#14161b] border border-zinc-200 dark:border-zinc-800">
          <span className="text-xs text-zinc-500 block">Total POS Revenue</span>
          <span className="text-xl font-bold tabular-nums">₹{todayPosStats.total}</span>
        </div>
      </div>

      {/* Main 2-Column POS Terminal */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Menu Item Picker */}
        <div className="lg:col-span-7 space-y-3">
          <div className="p-4 rounded-2xl bg-white dark:bg-[#14161b] border border-zinc-200 dark:border-zinc-800 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search menu items for POS billing..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-xs"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                    category === cat
                      ? 'bg-orange-700 text-white'
                      : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {filteredMenu.map((item) => {
              const avail = Math.max(0, Number(item.stockQuantity ?? 0));
              const disabled = !item.isAvailable || avail <= 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => addItemToBill(item)}
                  className="p-3.5 rounded-xl bg-white dark:bg-[#14161b] border border-zinc-200 dark:border-zinc-800 text-left space-y-1.5 hover:border-orange-600 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold line-clamp-2">{item.name}</span>
                    <span className="text-xs font-bold tabular-nums text-orange-700 dark:text-orange-400 shrink-0">
                      ₹{item.price}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-zinc-500">
                    <span>{item.category}</span>
                    <span className={avail <= 5 ? 'text-amber-600 font-medium' : ''}>
                      {disabled ? 'Out of stock' : `${avail} left`}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Active Bill & Checkout */}
        <form
          onSubmit={handleCompleteSale}
          className="lg:col-span-5 p-5 rounded-2xl bg-white dark:bg-[#14161b] border border-zinc-200 dark:border-zinc-800 space-y-4 sticky top-20"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold flex items-center gap-2">
              <Receipt className="w-4 h-4 text-orange-700 dark:text-orange-400" />
              <span>Counter POS Bill</span>
            </h3>
            {billItems.length > 0 && (
              <button
                type="button"
                onClick={() => setBillItems([])}
                className="text-xs text-rose-600 hover:underline cursor-pointer"
              >
                Clear Bill
              </button>
            )}
          </div>

          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {billItems.length === 0 ? (
              <p className="text-xs text-zinc-500 py-6 text-center border border-dashed border-zinc-200 dark:border-zinc-800 rounded-xl">
                Click items on the left to add them to the counter bill.
              </p>
            ) : (
              billItems.map(({ food, quantity }) => (
                <div
                  key={food.id}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold truncate">{food.name}</p>
                    <p className="text-[11px] text-zinc-500 tabular-nums">
                      ₹{food.price} × {quantity} = ₹{food.price * quantity}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => updateQty(food.id, -1)}
                      aria-label={`Decrease ${food.name}`}
                      className="p-1 rounded border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-6 text-center font-mono font-semibold">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQty(food.id, 1)}
                      aria-label={`Increase ${food.name}`}
                      className="p-1 rounded border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setBillItems((prev) => prev.filter((b) => b.food.id !== food.id))}
                      aria-label={`Remove ${food.name}`}
                      className="p-1 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Customer Name (optional)"
              className="px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-xs"
            />
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Order note (optional)"
              className="px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-transparent text-xs"
            />
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] font-medium text-zinc-500 block">Counter Payment Received</span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPaymentMethod('COUNTER_CASH')}
                className={`py-2 px-3 rounded-lg border text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer ${
                  paymentMethod === 'COUNTER_CASH'
                    ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
                    : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300'
                }`}
              >
                <Banknote className="w-4 h-4" />
                <span>Cash</span>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('COUNTER_UPI')}
                className={`py-2 px-3 rounded-lg border text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer ${
                  paymentMethod === 'COUNTER_UPI'
                    ? 'border-orange-700 bg-orange-50 dark:bg-orange-950/30 text-orange-800 dark:text-orange-300'
                    : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300'
                }`}
              >
                <Smartphone className="w-4 h-4" />
                <span>Counter UPI</span>
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] font-medium text-zinc-500 block">Fulfillment Mode</span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setFulfillmentMode('KITCHEN_QUEUE')}
                className={`py-2 px-2.5 rounded-lg border text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer ${
                  fulfillmentMode === 'KITCHEN_QUEUE'
                    ? 'border-orange-700 bg-orange-50 dark:bg-orange-950/30 text-orange-800 dark:text-orange-300'
                    : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300'
                }`}
              >
                <ChefHat className="w-4 h-4" />
                <span>Send to Kitchen</span>
              </button>
              <button
                type="button"
                onClick={() => setFulfillmentMode('INSTANT_HANDOVER')}
                className={`py-2 px-2.5 rounded-lg border text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer ${
                  fulfillmentMode === 'INSTANT_HANDOVER'
                    ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300'
                    : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300'
                }`}
              >
                <PackageCheck className="w-4 h-4" />
                <span>Instant Handover</span>
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
            <span className="text-xs text-zinc-500">Total Payable</span>
            <span className="text-2xl font-bold tabular-nums text-orange-700 dark:text-orange-400">
              ₹{billSubtotal}
            </span>
          </div>

          <button
            type="submit"
            disabled={billItems.length === 0 || submitting}
            className="w-full py-3 rounded-xl bg-orange-700 hover:bg-orange-800 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
            <span>{submitting ? 'Recording POS Sale...' : 'Complete POS Sale & Print Receipt'}</span>
          </button>
        </form>
      </div>

      {/* Printable POS Receipt Modal */}
      {receipt && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#14161b] border border-zinc-200 dark:border-zinc-800 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">POS Sale Receipt</h3>
              <button type="button" onClick={() => setReceipt(null)} aria-label="Close receipt">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-2 text-xs font-mono">
              <div className="text-center border-b border-dashed border-zinc-300 dark:border-zinc-700 pb-2">
                <p className="font-bold text-sm">CRAVE CANTEEN POS</p>
                <p className="text-[11px] text-zinc-500">Order Ref: {receipt.shortCode}</p>
                <p className="text-[10px] text-zinc-500">{new Date(receipt.createdAt).toLocaleString()}</p>
              </div>
              <div className="space-y-1 border-b border-dashed border-zinc-300 dark:border-zinc-700 pb-2">
                <p>Customer: {receipt.userName}</p>
                <p>Cashier: {cashierName}</p>
                <p>Payment: {receipt.paymentMethod} ({receipt.paymentStatus})</p>
                <p>Status: {receipt.status}</p>
              </div>
              <div className="space-y-1 border-b border-dashed border-zinc-300 dark:border-zinc-700 pb-2">
                {receipt.items.map((it, idx) => (
                  <div key={idx} className="flex justify-between">
                    <span>{it.quantity}x {it.name}</span>
                    <span>₹{it.price * it.quantity}</span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between font-bold text-sm pt-1">
                <span>TOTAL PAID</span>
                <span>₹{receipt.totalAmount}</span>
              </div>
              <div className="pt-2 flex justify-center">
                <BillQrCode orderId={receipt.id} shortCode={receipt.shortCode} size={120} label={receipt.shortCode} />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-lg bg-orange-700 hover:bg-orange-800 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Receipt</span>
              </button>
              <button
                type="button"
                onClick={() => setReceipt(null)}
                className="px-3.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
