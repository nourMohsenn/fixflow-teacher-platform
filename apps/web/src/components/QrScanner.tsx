'use client';

import { useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, CheckCircle2, Keyboard, QrCode } from 'lucide-react';

interface QrScannerProps {
  onScanCode: (code: string, method: 'qr' | 'manual') => Promise<void>;
  disabled?: boolean;
  lastCheckedIn?: { studentName: string; studentCode: string | null; updated?: boolean } | null;
}

interface BarcodeDetectorLike {
  detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>>;
}

export function QrScanner({ onScanCode, disabled, lastCheckedIn }: QrScannerProps) {
  const [manualCode, setManualCode] = useState('STU-1001');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraMsg, setCameraMsg] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const loopRef = useRef<number | null>(null);
  const lastScannedRef = useRef<string>('');
  const mountedRef = useRef(true);
  const onScanCodeRef = useRef(onScanCode);

  useEffect(() => {
    onScanCodeRef.current = onScanCode;
  }, [onScanCode]);

  function stopCamera() {
    if (loopRef.current) {
      window.clearInterval(loopRef.current);
      loopRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (mountedRef.current) {
      setCameraActive(false);
    }
  }

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      stopCamera();
    };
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

      // Guard against component unmount while getUserMedia prompt was pending
      if (!mountedRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      streamRef.current = stream;
      setCameraActive(true);

      window.setTimeout(() => {
        if (mountedRef.current && videoRef.current) {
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
        if (!mountedRef.current || !videoRef.current || videoRef.current.readyState < 2) return;
        try {
          const hits = await detector.detect(videoRef.current);
          const code = hits[0]?.rawValue?.trim().toUpperCase();
          if (code && code !== lastScannedRef.current) {
            lastScannedRef.current = code;
            await onScanCodeRef.current(code, 'qr');
            window.setTimeout(() => {
              lastScannedRef.current = '';
            }, 2500);
          }
        } catch {
          // ignore transient frame errors
        }
      }, 500);
    } catch {
      if (mountedRef.current) {
        setCameraMsg('لم يتم السماح بتشغيل الكاميرا أو لا توجد كاميرا متصلة — استخدم الإدخال اليدوي.');
      }
      stopCamera();
    }
  }

  async function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = manualCode.trim().toUpperCase();
    if (!cleaned) return;
    await onScanCodeRef.current(cleaned, 'manual');
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-bold text-ink-primary">
          <QrCode className="h-4 w-4 text-indigoBrand" />
          بوابة مسح QR السريعة (وضع المساعد)
        </div>
        <button
          type="button"
          onClick={() => (cameraActive ? stopCamera() : void startCamera())}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
            cameraActive
              ? 'border-dangerSoft/40 bg-dangerSoft-soft text-dangerSoft'
              : 'border-indigoBrand/40 bg-indigoBrand-soft text-indigoBrand hover:opacity-85'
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

      {lastCheckedIn ? (
        <div className="rounded-2xl border border-emeraldAction/50 bg-emeraldAction-soft p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emeraldAction">
              <CheckCircle2 className="h-4 w-4" />
              {lastCheckedIn.updated ? 'تم تحديث الحضور — مسجّل مسبقاً' : 'مسموح بدخول القاعة ✓'}
            </span>
            <span className="font-mono text-xs font-bold text-ink-primary" dir="ltr">
              {lastCheckedIn.studentCode}
            </span>
          </div>
          <p className="mt-1 text-sm font-extrabold text-ink-primary">
            {lastCheckedIn.studentName}
          </p>
        </div>
      ) : null}

      {cameraActive ? (
        <div className="overflow-hidden rounded-xl border border-indigoBrand/40 bg-black">
          <video ref={videoRef} muted playsInline className="h-52 w-full object-cover" />
        </div>
      ) : null}

      {cameraMsg ? (
        <p className="rounded-xl border border-goldPrestige/35 bg-goldPrestige-soft px-3 py-2 text-xs font-semibold text-goldPrestige">
          {cameraMsg}
        </p>
      ) : null}

      <form onSubmit={(e) => void handleManualSubmit(e)} className="flex flex-col gap-2 sm:flex-row">
        <div className="relative min-w-0 flex-1">
          <Keyboard className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input
            type="text"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            placeholder="أدخل كود الطالب مثل STU-1001"
            dir="ltr"
            className="input-field min-h-[44px] w-full rounded-xl py-2.5 pl-3 pr-10 text-right font-mono text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={disabled}
          className="btn-emerald min-h-[44px] rounded-xl px-5 py-2.5 text-sm disabled:opacity-50"
        >
          تسجيل حضور
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-2 text-xs text-ink-secondary">
        <span>تجربة سريعة:</span>
        {['STU-1001', 'STU-1002', 'STU-1003', 'STU-1004'].map((code) => (
          <button
            key={code}
            type="button"
            onClick={() => setManualCode(code)}
            dir="ltr"
            className="surface-subtle rounded-lg px-2.5 py-1 font-mono text-xs font-bold text-indigoBrand transition hover:border-indigoBrand"
          >
            {code}
          </button>
        ))}
      </div>
    </div>
  );
}
