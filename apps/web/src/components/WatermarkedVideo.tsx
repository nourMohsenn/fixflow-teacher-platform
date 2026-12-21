'use client';

import { useEffect, useRef, useState } from 'react';
import { Lock, Maximize2, ShieldAlert, Sparkles } from 'lucide-react';
import type { WatermarkConfigDTO } from '@fixflow/shared';

interface WatermarkedVideoProps {
  lessonId: string;
  videoUrl: string;
  title: string;
  watermark: WatermarkConfigDTO;
}

// Clamped coordinates so watermark never clips off-screen on 360px phones
const POSITIONS = [
  { top: '14%', left: '10%' },
  { top: '20%', left: '44%' },
  { top: '48%', left: '24%' },
  { top: '64%', left: '42%' },
  { top: '62%', left: '10%' },
  { top: '34%', left: '46%' },
];

export function WatermarkedVideo({ lessonId, videoUrl, title, watermark }: WatermarkedVideoProps) {
  const [posIndex, setPosIndex] = useState(0);
  const [quality, setQuality] = useState<'720p' | '1080p'>('720p');
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setPosIndex((prev) => (prev + 1) % POSITIONS.length);
    }, 3500);
    return () => window.clearInterval(timer);
  }, []);

  async function toggleSafeFullscreen() {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (el.requestFullscreen) {
        await el.requestFullscreen();
      }
    } catch {
      // ignore fullscreen permission errors
    }
  }

  const pos = POSITIONS[posIndex];

  return (
    <div className="space-y-2.5">
      <div
        ref={containerRef}
        className="relative overflow-hidden rounded-2xl border border-indigoBrand/35 bg-[#090B10] shadow-xl"
        onContextMenu={(e) => e.preventDefault()}
      >
        <video
          key={`${lessonId}-${videoUrl}`}
          src={videoUrl}
          controls
          controlsList="nodownload noremoteplayback nofullscreen"
          disablePictureInPicture
          playsInline
          className="aspect-video w-full bg-[#090B10] object-contain"
        >
          متصفحك لا يدعم تشغيل الفيديو.
        </video>

        {/* Moving Anti-Piracy Dynamic Watermark (stays visible in container fullscreen) */}
        <div
          aria-hidden="true"
          style={{ top: pos.top, left: pos.left }}
          className="pointer-events-none absolute z-20 max-w-[48%] select-none rounded-lg border border-indigoBrand/35 bg-[#12141C]/70 px-2.5 py-1.5 text-center backdrop-blur-[2px] transition-all duration-1000 ease-in-out"
        >
          <p className="truncate text-[11px] font-bold tracking-wide text-[#EAE7E1]/90 sm:text-xs">
            {watermark.text}
          </p>
          <p className="truncate font-mono text-[10px] font-medium text-[#A3A8B8]" dir="ltr">
            {watermark.subtext}
          </p>
        </div>

        <div className="pointer-events-none absolute right-3 top-3 z-20 inline-flex items-center gap-1.5 rounded-full bg-[#12141C]/80 px-3 py-1 text-[11px] font-bold text-[#34D399] ring-1 ring-[#34D399]/35">
          <Lock className="h-3 w-3" />
          بث محمي بعلامة مائية
        </div>

        <button
          type="button"
          onClick={() => void toggleSafeFullscreen()}
          title="ملء الشاشة المحمي"
          className="absolute left-3 top-3 z-20 inline-flex items-center gap-1 rounded-lg bg-[#12141C]/80 px-2.5 py-1 text-[11px] font-bold text-[#EAE7E1] ring-1 ring-white/15 transition hover:bg-[#1A1D27]"
        >
          <Maximize2 className="h-3 w-3" />
          <span className="hidden sm:inline">ملء الشاشة</span>
        </button>
      </div>

      <div className="surface-subtle flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-bold text-ink-primary">{title}</span>
          <button
            type="button"
            onClick={() => setQuality((q) => (q === '720p' ? '1080p' : '720p'))}
            className="inline-flex items-center gap-1 rounded-full bg-indigoBrand-soft px-2.5 py-0.5 text-[11px] font-bold text-indigoBrand"
          >
            <Sparkles className="h-3 w-3" />
            {quality === '720p' ? 'توفير الباقة 720p' : 'جودة فائقة 1080p'}
          </button>
        </div>
        <span className="inline-flex items-center gap-1.5 font-semibold text-goldPrestige">
          <ShieldAlert className="h-3.5 w-3.5" />
          مطبوع باسمك ورقمك لمنع التسريب (<span className="font-mono" dir="ltr">{watermark.studentCode}</span>)
        </span>
      </div>
    </div>
  );
}
