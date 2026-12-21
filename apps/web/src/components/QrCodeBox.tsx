'use client';

import { useEffect, useState } from 'react';
import { Maximize2, X } from 'lucide-react';
import QRCode from 'qrcode';

export function QrCodeBox({
  value,
  label,
  sublabel,
}: {
  value: string;
  label?: string;
  sublabel?: string;
}) {
  const [dataUrl, setDataUrl] = useState<string>('');
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value, {
      width: 240,
      margin: 2,
      color: { dark: '#12141C', light: '#FFFFFF' },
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
    <>
      <div className="flex flex-col items-center rounded-2xl border border-line-subtle bg-[#FFFFFF] p-3.5 text-[#181B25] shadow-md">
        {dataUrl ? (
          <img src={dataUrl} alt={`QR ${value}`} className="h-36 w-36 rounded-lg sm:h-40 sm:w-40" />
        ) : (
          <div className="flex h-36 w-36 items-center justify-center rounded-lg bg-[#F5F4EF] text-xs text-[#575D6E] sm:h-40 sm:w-40">
            جاري إنشاء QR...
          </div>
        )}
        <p className="mt-2 font-mono text-sm font-extrabold tracking-wider text-[#181B25]" dir="ltr">
          {value}
        </p>
        {label ? <p className="text-center text-xs font-bold text-[#374151]">{label}</p> : null}
        {sublabel ? <p className="text-center text-[11px] text-[#575D6E]">{sublabel}</p> : null}
        <button
          type="button"
          onClick={() => setZoomed(true)}
          className="mt-2 inline-flex items-center gap-1 rounded-lg bg-[#EEF2FF] px-2.5 py-1 text-[11px] font-bold text-[#4338CA] transition hover:opacity-85"
        >
          <Maximize2 className="h-3 w-3" />
          تكبير لبوابة السنتر
        </button>
      </div>

      {zoomed ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setZoomed(false)}
        >
          <div
            className="w-full max-w-xs rounded-3xl bg-[#FFFFFF] p-6 text-center text-[#181B25] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-extrabold">بطاقة دخول القاعة (QR)</span>
              <button
                type="button"
                onClick={() => setZoomed(false)}
                className="rounded-lg p-1 text-[#575D6E] hover:bg-[#F5F4EF]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {dataUrl ? (
              <img src={dataUrl} alt={`QR ${value}`} className="mx-auto h-60 w-60 rounded-xl" />
            ) : null}
            <p className="mt-3 font-mono text-xl font-black tracking-widest" dir="ltr">
              {value}
            </p>
            {label ? <p className="mt-1 text-sm font-bold text-[#374151]">{label}</p> : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
