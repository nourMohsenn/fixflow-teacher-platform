'use client';

import { useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, Keyboard, QrCode } from 'lucide-react';

interface QrScannerProps {
  onScanCode: (code: string, method: 'qr' | 'manual') => Promise<void>;
  disabled?: boolean;
}

interface BarcodeDetectorLike {
  detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>>;
}

export function QrScanner({ onScanCode, disabled }: QrScannerProps) {
  const [manualCode, setManualCode] = useState('STU-1001');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraMsg, setCameraMsg] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const loopRef = useRef<number | null>(null);
  const lastScannedRef = useRef<string>('');

  function stopCamera() {
    if (loopRef.current) {
      window.clearInterval(loopRef.current);
      loopRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }

  useEffect(() => {
    return () => stopCamera();
  }, []);

  async function startCamera() {
    setCameraMsg(null);
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraMsg('الكاميرا غير متاحة في هذا المتصفح — استخدم الإدخال اليدوي بالأسفل.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraActive(true);

      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      }, 60);

      const DetectorCtor = (
        window as unknown as {
          BarcodeDetector?: new (opts: { formats: string[] }) => BarcodeDetectorLike;
        }
      ).BarcodeDetector;

      if (!DetectorCtor) {
        setCameraMsg(
          'الكاميرا تعمل — لكن المتصفح لا يدعم قراءة QR تلقائياً. اكتب الكود يدوياً أو جرّب Chrome.',
        );
        return;
      }

      const detector = new DetectorCtor({ formats: ['qr_code'] });
      loopRef.current = window.setInterval(async () => {
        if (!videoRef.current || videoRef.current.readyState < 2) return;
        try {
          const hits = await detector.detect(videoRef.current);
          const code = hits[0]?.rawValue?.trim().toUpperCase();
          if (code && code !== lastScannedRef.current) {
            lastScannedRef.current = code;
            await onScanCode(code, 'qr');
            setTimeout(() => {
              lastScannedRef.current = '';
            }, 2500);
          }
        } catch {
          // ignore transient frame errors
        }
      }, 500);
    } catch {
      setCameraMsg('لم يتم السماح بتشغيل الكاميرا أو لا توجد كاميرا متصلة — استخدم الإدخال اليدوي.');
      stopCamera();
    }
  }

  async function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = manualCode.trim().toUpperCase();
    if (!cleaned) return;
    await onScanCode(cleaned, 'manual');
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <QrCode className="h-4 w-4 text-cyan-400" />
          مسح كارت QR للطالب أو تسجيل يدوي
        </div>
        <button
          type="button"
          onClick={() => (cameraActive ? stopCamera() : void startCamera())}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
            cameraActive
              ? 'border border-rose-500/40 bg-rose-500/15 text-rose-300'
              : 'border border-cyan-400/40 bg-cyan-400/10 text-cyan-300 hover:bg-cyan-400/20'
          }`}
        >
          {cameraActive ? (
            <>
              <CameraOff className="h-3.5 w-3.5" />
              إيقاف الكاميرا
            </>
          ) : (
            <>
              <Camera className="h-3.5 w-3.5" />
              فتح الكاميرا للمسح
            </>
          )}
        </button>
      </div>

      {cameraActive ? (
        <div className="overflow-hidden rounded-xl border border-cyan-500/40 bg-black">
          <video ref={videoRef} muted playsInline className="h-56 w-full object-cover" />
        </div>
      ) : null}

      {cameraMsg ? (
        <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          {cameraMsg}
        </p>
      ) : null}

      <form onSubmit={(e) => void handleManualSubmit(e)} className="flex flex-wrap gap-2">
        <div className="relative flex-1">
          <Keyboard className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            placeholder="أدخل كود الطالب مثل STU-1001"
            className="w-full rounded-xl border border-slate-700 bg-navy-950 py-2.5 pl-3 pr-10 font-mono text-sm text-white placeholder:font-sans placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={disabled}
          className="rounded-xl bg-gradient-to-l from-cyan-400 to-blue-500 px-5 py-2.5 text-sm font-extrabold text-slate-950 transition hover:opacity-95 disabled:opacity-50"
        >
          تسجيل حضور
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
        <span>تجربة سريعة:</span>
        {['STU-1001', 'STU-1002', 'STU-1003', 'STU-1004'].map((code) => (
          <button
            key={code}
            type="button"
            onClick={() => setManualCode(code)}
            className="rounded-lg border border-slate-700 bg-navy-900 px-2.5 py-1 font-mono text-cyan-300 transition hover:border-cyan-400"
          >
            {code}
          </button>
        ))}
      </div>
    </div>
  );
}
