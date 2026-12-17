'use client';

import { useEffect, useState } from 'react';
import { Lock, ShieldAlert } from 'lucide-react';
import type { WatermarkConfigDTO } from '@fixflow/shared';

interface WatermarkedVideoProps {
  videoUrl: string;
  title: string;
  watermark: WatermarkConfigDTO;
}

const POSITIONS = [
  { top: '12%', left: '10%' },
  { top: '18%', left: '58%' },
  { top: '48%', left: '28%' },
  { top: '68%', left: '55%' },
  { top: '65%', left: '12%' },
  { top: '34%', left: '62%' },
];

export function WatermarkedVideo({ videoUrl, title, watermark }: WatermarkedVideoProps) {
  const [posIndex, setPosIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setPosIndex((prev) => (prev + 1) % POSITIONS.length);
    }, 3500);
    return () => window.clearInterval(timer);
  }, []);

  const pos = POSITIONS[posIndex];

  return (
    <div className="space-y-2">
      <div
        className="relative overflow-hidden rounded-2xl border border-cyan-500/30 bg-black shadow-2xl shadow-cyan-950/50"
        onContextMenu={(e) => e.preventDefault()}
      >
        <video
          key={videoUrl}
          src={videoUrl}
          controls
          controlsList="nodownload noremoteplayback"
          disablePictureInPicture
          playsInline
          className="aspect-video w-full bg-black object-contain"
        >
          متصفحك لا يدعم تشغيل الفيديو.
        </video>

        {/* Moving Anti-Piracy Dynamic Watermark */}
        <div
          aria-hidden="true"
          style={{ top: pos.top, left: pos.left }}
          className="pointer-events-none absolute z-20 select-none rounded-lg border border-cyan-300/25 bg-slate-950/55 px-3 py-1.5 text-center backdrop-blur-[2px] transition-all duration-1000 ease-in-out"
        >
          <p className="text-xs font-bold tracking-wide text-cyan-200/85 sm:text-sm">
            {watermark.text}
          </p>
          <p className="text-[10px] font-medium text-slate-300/75">{watermark.subtext}</p>
        </div>

        <div className="pointer-events-none absolute right-3 top-3 z-20 inline-flex items-center gap-1.5 rounded-full bg-slate-950/75 px-3 py-1 text-[11px] font-semibold text-emerald-300 ring-1 ring-emerald-400/30">
          <Lock className="h-3 w-3" />
          فيديو محمي بعلامة مائية متحركة
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-navy-900/80 px-4 py-2.5 text-xs text-slate-300">
        <span className="font-semibold text-white">{title}</span>
        <span className="inline-flex items-center gap-1.5 text-amber-300">
          <ShieldAlert className="h-3.5 w-3.5" />
          مطبوع باسمك ورقم هاتفك لمنع التسريب أو إعادة النشر ({watermark.studentCode})
        </span>
      </div>
    </div>
  );
}
