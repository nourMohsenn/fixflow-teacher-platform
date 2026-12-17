'use client';

import type { RevenueSeriesPointDTO } from '@fixflow/shared';
import { formatEgp } from '@/lib/api';

export function RevenueChart({ data }: { data: RevenueSeriesPointDTO[] }) {
  const maxVal = Math.max(...data.map((d) => d.revenueEgp), 500);
  const total = data.reduce((s, d) => s + d.revenueEgp, 0);

  return (
    <div className="glass-card rounded-2xl p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-white">إيرادات آخر 14 يوم</h3>
          <p className="text-xs text-slate-400">
            توزيع الاشتراكات اليومية (فودافون كاش • فوري • بطاقات • أكواد)
          </p>
        </div>
        <div className="rounded-xl bg-cyan-400/10 px-3 py-1.5 text-sm font-bold text-cyan-300">
          إجمالي الفترة: {formatEgp(total)}
        </div>
      </div>

      <div className="overflow-x-auto pb-2" dir="ltr">
        <div className="flex h-52 min-w-[520px] items-end justify-between gap-2 border-b border-slate-800 px-2 pt-6">
          {data.map((pt) => {
            const pct = Math.max(4, Math.round((pt.revenueEgp / maxVal) * 100));
            return (
              <div key={pt.date} className="group flex flex-1 flex-col items-center gap-1.5">
                <span className="text-[10px] font-semibold text-cyan-300 opacity-0 transition group-hover:opacity-100">
                  {pt.revenueEgp > 0 ? `${pt.revenueEgp}` : '0'}
                </span>
                <div className="relative flex h-36 w-full items-end justify-center">
                  <div
                    style={{ height: `${pct}%` }}
                    title={`${pt.date}: ${pt.revenueEgp} ج.م (${pt.enrollments} اشتراك)`}
                    className={`w-full max-w-[26px] rounded-t-lg transition-all ${
                      pt.revenueEgp > 0
                        ? 'bg-gradient-to-t from-blue-600 to-cyan-400 shadow-lg shadow-cyan-500/20 group-hover:from-cyan-400 group-hover:to-cyan-200'
                        : 'bg-slate-800/70'
                    }`}
                  />
                </div>
                <span className="text-[10px] text-slate-400">{pt.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
