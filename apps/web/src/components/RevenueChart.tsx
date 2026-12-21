'use client';

import type { RevenueSeriesPointDTO } from '@fixflow/shared';
import { formatEgp } from '@/lib/api';

export function RevenueChart({ data }: { data: RevenueSeriesPointDTO[] }) {
  const mobileData = data.slice(-7);
  const maxVal = Math.max(...data.map((d) => d.revenueEgp), 500);
  const peakVal = Math.max(...data.map((d) => d.revenueEgp), 0);
  const total = data.reduce((s, d) => s + d.revenueEgp, 0);

  function renderBars(points: RevenueSeriesPointDTO[]) {
    return (
      <div
        className="flex h-44 items-end justify-between gap-1.5 border-b border-line-subtle px-1 pt-5 sm:h-52 sm:gap-2 sm:px-2"
        dir="ltr"
      >
        {points.map((pt) => {
          const pct = Math.max(6, Math.round((pt.revenueEgp / maxVal) * 100));
          const isPeak = peakVal > 0 && pt.revenueEgp === peakVal;
          return (
            <div key={pt.date} className="group flex min-w-0 flex-1 flex-col items-center gap-1.5">
              <span className="truncate font-mono text-[9px] font-bold text-ink-secondary opacity-0 transition group-hover:opacity-100 sm:text-[10px]">
                {pt.revenueEgp > 0 ? `${pt.revenueEgp}` : '0'}
              </span>
              <div className="relative flex h-28 w-full items-end justify-center sm:h-36">
                <div
                  style={{ height: `${pct}%` }}
                  title={`${pt.date}: ${pt.revenueEgp} ج.م (${pt.enrollments} اشتراك)`}
                  className={`w-full max-w-[26px] rounded-t-md transition-all sm:rounded-t-lg ${
                    isPeak
                      ? 'bg-goldPrestige shadow-md'
                      : pt.revenueEgp > 0
                        ? 'bg-indigoBrand-solid/85 group-hover:bg-indigoBrand'
                        : 'bg-surface-2'
                  }`}
                />
              </div>
              <span
                className={`truncate font-mono text-[9px] sm:text-[10px] ${
                  isPeak ? 'font-extrabold text-goldPrestige' : 'text-ink-muted'
                }`}
              >
                {pt.label}
              </span>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="surface-card rounded-2xl p-4 sm:p-5">
      <div className="mb-3 flex flex-col justify-between gap-2 sm:mb-4 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-sm font-extrabold text-ink-primary sm:text-base">
            إيرادات الاشتراكات اليومية
          </h3>
          <p className="text-[11px] text-ink-secondary sm:text-xs">
            فودافون كاش • فوري • بطاقات • كروت السنتر
          </p>
        </div>
        <div className="w-fit rounded-xl border border-goldPrestige/35 bg-goldPrestige-soft px-3 py-1 text-xs font-extrabold text-goldPrestige sm:px-3.5 sm:py-1.5 sm:text-sm">
          إجمالي ١٤ يوم: {formatEgp(total)}
        </div>
      </div>

      {/* Mobile: clean 7-day bars with ZERO horizontal scroll */}
      <div className="sm:hidden">{renderBars(mobileData)}</div>
      {/* Desktop/Tablet: full 14-day bars */}
      <div className="hidden sm:block">{renderBars(data)}</div>
    </div>
  );
}
