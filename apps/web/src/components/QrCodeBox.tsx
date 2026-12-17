'use client';

import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

export function QrCodeBox({ value, label }: { value: string; label?: string }) {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value, {
      width: 220,
      margin: 2,
      color: { dark: '#0B1220', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        // ignore QR error
      });
    return () => {
      active = false;
    };
  }, [value]);

  return (
    <div className="flex flex-col items-center rounded-2xl border border-cyan-500/30 bg-white p-4 text-slate-950 shadow-lg">
      {dataUrl ? (
        <img src={dataUrl} alt={`QR ${value}`} className="h-44 w-44 rounded-lg" />
      ) : (
        <div className="flex h-44 w-44 items-center justify-center rounded-lg bg-slate-100 text-xs text-slate-500">
          جاري إنشاء QR...
        </div>
      )}
      <p className="mt-2 font-mono text-sm font-extrabold tracking-wider text-slate-900">{value}</p>
      {label ? <p className="text-xs text-slate-600">{label}</p> : null}
    </div>
  );
}
