import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface BillQrCodeProps {
  orderId: string;
  shortCode?: string;
  size?: number;
  label?: string;
}

export function buildBillQrPayload(orderId: string, shortCode?: string): string {
  return `CRAVE:BILL:${orderId}:${shortCode || ''}`;
}

export const BillQrCode: React.FC<BillQrCodeProps> = ({
  orderId,
  shortCode,
  size = 128,
  label = 'Scan bill QR at Kitchen',
}) => {
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const payload = buildBillQrPayload(orderId, shortCode);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(payload, {
      width: size,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#18181b', light: '#ffffff' },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl(null);
      });
    return () => {
      active = false;
    };
  }, [payload, size]);

  if (!dataUrl) return null;

  return (
    <div className="inline-flex flex-col items-center gap-1 p-2 rounded-lg bg-white border border-zinc-200">
      <img
        src={dataUrl}
        alt={`Bill QR for ${shortCode || orderId}`}
        width={size}
        height={size}
        className="block rounded"
      />
      {label && <span className="text-[10px] font-mono text-zinc-600">{label}</span>}
    </div>
  );
};
