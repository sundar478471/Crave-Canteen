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
          </div>

          <div className="space-y-2">
            {scannedOrder.items.map((item: any) => {
              const checked = selectedFoodIds.includes(item.foodId);
              const itemStatus = item.itemStatus || scannedOrder.itemStatuses?.[item.foodId] || scannedOrder.status;
              return (
                <label
                  key={item.foodId}
                  className={`flex items-center justify-between gap-3 p-3 rounded-xl border text-xs cursor-pointer transition-colors ${
                    checked
                      ? 'border-orange-600 bg-orange-50/60 dark:bg-orange-950/20'
                      : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleItem(item.foodId)}
                      className="w-4 h-4 accent-orange-700"
                    />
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

          <div className="pt-2 space-y-2">
            <p className="text-[11px] font-medium text-zinc-500">
              Update selected ({selectedFoodIds.length}/{scannedOrder.items.length}) or all items:
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                disabled={Boolean(updatingStage)}
                onClick={() => handleFulfill('Arrived')}
                className="py-2.5 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-900 text-white text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Arrive</span>
              </button>
              <button
                type="button"
                disabled={Boolean(updatingStage)}
                onClick={() => handleFulfill('Preparing')}
                className="py-2.5 px-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                <Flame className="w-3.5 h-3.5" />
                <span>Prepare</span>
              </button>
              <button
                type="button"
                disabled={Boolean(updatingStage)}
                onClick={() => handleFulfill('Ready')}
                className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                <PackageCheck className="w-3.5 h-3.5" />
                <span>Ready</span>
              </button>
              <button
                type="button"
                disabled={Boolean(updatingStage)}
                onClick={() => handleFulfill('Collected')}
                className="py-2.5 px-3 rounded-xl bg-orange-700 hover:bg-orange-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Deliver</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
