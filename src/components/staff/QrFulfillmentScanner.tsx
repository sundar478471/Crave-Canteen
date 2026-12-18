import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { serverApi, ServerOrder } from '../../services/api/serverApi';
import { OrderStatus } from '../../types';
import {
  QrCode, Camera, CameraOff, Search, CheckSquare, Square,
  KeyRound, Flame, PackageCheck, CheckCircle2, Loader2, Upload
} from 'lucide-react';

interface QrFulfillmentScannerProps {
  onOrderUpdated: (orderId: string, nextStatus: OrderStatus) => Promise<void> | void;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

export const QrFulfillmentScanner: React.FC<QrFulfillmentScannerProps> = ({
  onOrderUpdated,
  onNotify,
}) => {
  const [scanInput, setScanInput] = useState('');
  const [lookingUp, setLookingUp] = useState(false);
  const [scannedOrder, setScannedOrder] = useState<ServerOrder | null>(null);
  const [selectedFoodIds, setSelectedFoodIds] = useState<string[]>([]);
  const [updatingStage, setUpdatingStage] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const readerDivId = 'crave-qr-reader';

  const stopCamera = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        scannerRef.current.clear();
      } catch {
        // ignore stop errors
      }
      scannerRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const handleLookup = async (rawValue: string) => {
    const ref = rawValue.trim();
    if (!ref) return;
    setLookingUp(true);
    try {
      const ord = await serverApi.lookupOrderByRef(ref);
      setScannedOrder(ord);
      setSelectedFoodIds(ord.items.map((i) => i.foodId));
      onNotify('success', `Scanned Bill ${ord.shortCode} (${ord.items.length} items)`);
    } catch (err: any) {
      onNotify('error', err?.message || 'Could not find order for scanned QR');
    } finally {
      setLookingUp(false);
    }
  };

  const startCamera = async () => {
    if (cameraActive) {
      await stopCamera();
      return;
    }
    try {
      const qr = new Html5Qrcode(readerDivId);
      scannerRef.current = qr;
      setCameraActive(true);
      await qr.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        async (decodedText) => {
          setScanInput(decodedText);
          await stopCamera();
          await handleLookup(decodedText);
        },
        () => {}
      );
    } catch (err: any) {
      setCameraActive(false);
      scannerRef.current = null;
      onNotify('error', err?.message || 'Camera access unavailable; use USB scanner, upload QR image, or enter reference.');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const qr = new Html5Qrcode('crave-qr-file-tmp');
      const decoded = await qr.scanFile(file, true);
      qr.clear();
      setScanInput(decoded);
      await handleLookup(decoded);
    } catch {
      onNotify('error', 'Could not decode a QR code from the selected image.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const toggleItem = (foodId: string) => {
    setSelectedFoodIds((prev) =>
      prev.includes(foodId) ? prev.filter((id) => id !== foodId) : [...prev, foodId]
    );
  };

  const toggleAll = () => {
    if (!scannedOrder) return;
    if (selectedFoodIds.length === scannedOrder.items.length) {
      setSelectedFoodIds([]);
    } else {
      setSelectedFoodIds(scannedOrder.items.map((i) => i.foodId));
    }
  };

  const handleFulfill = async (
    targetStatus: 'Arrived' | 'Preparing' | 'Ready' | 'Collected',
    useAll = false
  ) => {
    if (!scannedOrder) return;
    const ids = useAll ? scannedOrder.items.map((i) => i.foodId) : selectedFoodIds;
    if (ids.length === 0) {
      onNotify('error', 'Select at least one item first.');
      return;
    }
    setUpdatingStage(targetStatus);
    try {
      const updated = await serverApi.fulfillOrderItems(scannedOrder.id, ids, targetStatus);
      setScannedOrder(updated);
      onNotify(
        'success',
        `Updated ${ids.length} item(s) to ${targetStatus} (Order ${updated.shortCode}: ${updated.status}).`
      );
      await onOrderUpdated(updated.id, updated.status as OrderStatus);
    } catch (err: any) {
      onNotify('error', err?.message || `Failed to update items to ${targetStatus}`);
    } finally {
      setUpdatingStage(null);
    }
  };

  const statusRank = (s?: string): number => {
    const val = String(s || '').toLowerCase();
    if (val === 'arrived') return 1;
    if (val === 'preparing') return 2;
    if (val === 'ready') return 3;
    if (val === 'collected' || val === 'completed') return 4;
    return 0; // Booked / Pending
  };

  const isTerminalClosed = (s?: string): boolean => {
    const val = String(s || '').toLowerCase();
    return val === 'cancelled' || val === 'expired';
  };

  const isOrderCollected = Boolean(scannedOrder && statusRank(scannedOrder.status) >= 4);
  const isOrderClosed = Boolean(scannedOrder && isTerminalClosed(scannedOrder.status));

  const effectiveSelectedRank = (() => {
    if (!scannedOrder) return 0;
    const selectedItems = scannedOrder.items.filter((i: any) => selectedFoodIds.includes(i.foodId));
    const targetItems = selectedItems.length > 0 ? selectedItems : scannedOrder.items;
    if (targetItems.length === 0) return statusRank(scannedOrder.status);
    return Math.min(
      ...targetItems.map((item: any) =>
        statusRank(item.itemStatus || scannedOrder.itemStatuses?.[item.foodId] || scannedOrder.status)
      )
    );
  })();

  const stages: Array<{
    key: 'Arrived' | 'Preparing' | 'Ready' | 'Collected';
    label: string;
    rank: number;
    icon: any;
    activeClass: string;
  }> = [
    { key: 'Arrived', label: 'Arrive', rank: 1, icon: KeyRound, activeClass: 'bg-zinc-800 hover:bg-zinc-900 text-white' },
    { key: 'Preparing', label: 'Prepare', rank: 2, icon: Flame, activeClass: 'bg-amber-600 hover:bg-amber-700 text-white' },
    { key: 'Ready', label: 'Ready', rank: 3, icon: PackageCheck, activeClass: 'bg-emerald-600 hover:bg-emerald-700 text-white' },
    { key: 'Collected', label: 'Deliver (Collect)', rank: 4, icon: CheckCircle2, activeClass: 'bg-orange-700 hover:bg-orange-800 text-white' },
  ];

  const nextStage = stages.find((st) => st.rank === effectiveSelectedRank + 1) || null;

  return (
    <div className="space-y-5">
      <div className="p-5 rounded-2xl bg-white dark:bg-[#14161b] border border-zinc-200 dark:border-zinc-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold flex items-center gap-2">
              <QrCode className="w-4 h-4 text-orange-700 dark:text-orange-400" />
              <span>Bill QR Scanner &amp; Item Fulfillment</span>
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              Scan a bill QR with camera/USB scanner or enter <code className="font-mono">CC-...</code> / <code className="font-mono">ORD-...</code> / <code className="font-mono">ARR-...</code>.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={startCamera}
              className="px-3.5 py-2 rounded-lg bg-orange-700 hover:bg-orange-800 text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              {cameraActive ? <CameraOff className="w-3.5 h-3.5" /> : <Camera className="w-3.5 h-3.5" />}
              <span>{cameraActive ? 'Stop Camera' : 'Scan with Camera'}</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3.5 py-2 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium inline-flex items-center gap-1.5 hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload QR Image</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
            />
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleLookup(scanInput);
          }}
          className="flex flex-col sm:flex-row gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={scanInput}
              onChange={(e) => setScanInput(e.target.value)}
              placeholder="Scan QR payload (CRAVE:BILL:...) or enter CC-XXXXXX / ARR-..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-transparent font-mono text-xs"
            />
          </div>
          <button
            type="submit"
            disabled={lookingUp || !scanInput.trim()}
            className="px-5 py-2 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-semibold disabled:opacity-50 inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {lookingUp && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Load Bill Items</span>
          </button>
        </form>

        <div id={readerDivId} className={cameraActive ? 'w-full max-w-sm mx-auto rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-800' : 'hidden'} />
        <div id="crave-qr-file-tmp" className="hidden" />
      </div>

      {scannedOrder && (
        <div className="p-5 rounded-2xl bg-white dark:bg-[#14161b] border border-zinc-200 dark:border-zinc-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-zinc-200 dark:border-zinc-800">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold font-mono text-orange-700 dark:text-orange-400">
                  {scannedOrder.shortCode}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-xs font-semibold">
                  Order: {scannedOrder.status}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
                  {scannedOrder.paymentStatus}
                </span>
              </div>
              <p className="text-xs text-zinc-500 mt-1">
                {scannedOrder.userName} • ₹{scannedOrder.totalAmount} • {scannedOrder.id}
              </p>
            </div>
            {!isOrderCollected && !isOrderClosed && (
              <button
                type="button"
                onClick={toggleAll}
                className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium inline-flex items-center gap-1.5 hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
              >
                {selectedFoodIds.length === scannedOrder.items.length ? (
                  <CheckSquare className="w-3.5 h-3.5 text-orange-700" />
                ) : (
                  <Square className="w-3.5 h-3.5" />
                )}
                <span>
                  {selectedFoodIds.length === scannedOrder.items.length ? 'Deselect All' : 'Select All Items'}
                </span>
              </button>
            )}
          </div>

          <div className="space-y-2">
            {scannedOrder.items.map((item: any) => {
              const checked = selectedFoodIds.includes(item.foodId);
              const itemStatus = item.itemStatus || scannedOrder.itemStatuses?.[item.foodId] || scannedOrder.status;
              const locked = isOrderCollected || isOrderClosed;
              return (
                <label
                  key={item.foodId}
                  className={`flex items-center justify-between gap-3 p-3 rounded-xl border text-xs transition-colors ${
                    locked
                      ? 'border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/40 cursor-default'
                      : checked
                      ? 'border-orange-600 bg-orange-50/60 dark:bg-orange-950/20 cursor-pointer'
                      : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900 cursor-pointer'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {!locked && (
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleItem(item.foodId)}
                        className="w-4 h-4 accent-orange-700"
                      />
                    )}
                    <div>
                      <p className="font-semibold text-sm">{item.quantity}x {item.name}</p>
                      <p className="text-[11px] text-zinc-500 tabular-nums">₹{item.price} each • Line: ₹{item.lineTotal}</p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 font-semibold text-[11px]">
                    {itemStatus}
                  </span>
                </label>
              );
            })}
          </div>

          {isOrderCollected ? (
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-emerald-900 dark:text-emerald-200">Collected</p>
                  <p className="text-xs text-emerald-700 dark:text-emerald-400">
                    All items in this order have been collected and delivered.
                  </p>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full bg-emerald-700 text-white text-xs font-semibold">
                Collected
              </span>
            </div>
          ) : isOrderClosed ? (
            <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 text-xs font-semibold text-rose-700 dark:text-rose-300">
              Order is {scannedOrder.status} — no fulfillment actions available.
            </div>
          ) : (
            <div className="pt-2 space-y-2.5">
              <p className="text-[11px] font-medium text-zinc-500">
                Selected ({selectedFoodIds.length}/{scannedOrder.items.length}) • Completed steps are disabled; next step:{' '}
                <strong className="text-zinc-900 dark:text-zinc-100">{nextStage ? nextStage.label : 'None'}</strong>
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {stages.map((st) => {
                  const Icon = st.icon;
                  const isCompleted = st.rank <= effectiveSelectedRank;
                  const isNext = nextStage?.key === st.key;
                  const isDisabled = Boolean(updatingStage) || !isNext || selectedFoodIds.length === 0;
                  return (
                    <button
                      key={st.key}
                      type="button"
                      disabled={isDisabled}
                      onClick={() => handleFulfill(st.key)}
                      className={`py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                        isCompleted
                          ? 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900 opacity-60 cursor-not-allowed'
                          : isNext
                          ? `${st.activeClass} ring-2 ring-orange-500/40 cursor-pointer disabled:opacity-50`
                          : 'bg-zinc-100 dark:bg-zinc-800/70 text-zinc-400 dark:text-zinc-500 border border-zinc-200 dark:border-zinc-800 cursor-not-allowed'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{isCompleted ? `${st.label} ✓` : st.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
