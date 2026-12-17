'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  CalendarCheck2,
  CheckCircle2,
  FileCheck2,
  MessageCircle,
  UserCheck,
} from 'lucide-react';
import type { ParentDashboardDTO } from '@fixflow/shared';
import { apiFetch, formatDateAr } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Navbar } from '@/components/Navbar';

export default function ParentPortalPage() {
  const { user, loading: authLoading, demoLogin } = useAuth();
  const [data, setData] = useState<ParentDashboardDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadParent = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<ParentDashboardDTO>('/api/parent/dashboard');
      setData(res);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل بوابة ولي الأمر');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user || user.role !== 'parent') {
      void demoLogin('parent').then(() => loadParent());
      return;
    }
    void loadParent();
  }, [authLoading, user, demoLogin, loadParent]);

  return (
    <div className="min-h-screen">
      <Navbar subtitle="بوابة ولي الأمر — متابعة مستوى الطالب لحظة بلحظة" />

      <main className="mx-auto max-w-6xl px-4 pb-20 pt-8">
        {loading && !data ? (
          <div className="glass-card rounded-3xl p-10 text-center text-slate-300">
            جاري تحميل تقرير الطالب...
          </div>
        ) : error || !data ? (
          <div className="glass-card rounded-3xl p-10 text-center text-rose-300">
            {error ?? 'حدث خطأ'}
          </div>
        ) : (
          <div className="space-y-6">
            {/* Header & WhatsApp CTA */}
            <section className="glass-card flex flex-col justify-between gap-5 rounded-3xl p-6 md:flex-row md:items-center">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-400/15 px-3 py-1 text-xs font-bold text-cyan-300">
                  <UserCheck className="h-3.5 w-3.5" />
                  منصة {data.tenant.name} — {data.tenant.title}
                </span>
                <h1 className="mt-3 text-2xl font-extrabold text-white">
                  أهلاً {data.parent.name} 👋
                </h1>
                <p className="mt-1 text-sm text-slate-300">
                  تقرير متابعة الطالب:{' '}
                  <strong className="text-white">{data.student.name}</strong> (
                  <span className="font-mono text-cyan-300">{data.student.studentCode}</span> •{' '}
                  {data.student.grade})
                </p>
              </div>

              <a
                href={data.whatsappReportUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-6 py-3.5 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400"
              >
                <MessageCircle className="h-5 w-5" />
                إرسال التقرير على واتساب
              </a>
            </section>

            {/* KPIs */}
            <section className="grid gap-4 sm:grid-cols-3">
              <div className="glass-card rounded-2xl p-5">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>الكورسات المفعّلة</span>
                  <BookOpen className="h-4 w-4 text-cyan-400" />
                </div>
                <p className="mt-2 text-3xl font-extrabold text-white">
                  {data.kpis.activeCoursesCount}
                </p>
              </div>

              <div className="glass-card rounded-2xl p-5">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>متوسط الامتحانات</span>
                  <FileCheck2 className="h-4 w-4 text-blue-400" />
                </div>
                <p className="mt-2 text-3xl font-extrabold text-cyan-300">
                  {data.kpis.avgExamPct}%
                </p>
              </div>

              <div className="glass-card rounded-2xl p-5">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>نسبة الحضور في السنتر</span>
                  <CalendarCheck2 className="h-4 w-4 text-emerald-400" />
                </div>
                <p className="mt-2 text-3xl font-extrabold text-emerald-300">
                  {data.kpis.attendanceRatePct}%
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  حضر {data.kpis.presentSessions} من {data.kpis.totalSessions} حصص
                </p>
              </div>
            </section>

            {/* Details */}
            <section className="grid gap-6 lg:grid-cols-12">
              <div className="space-y-6 lg:col-span-7">
                {/* Exam Results */}
                <div className="glass-card rounded-2xl p-5">
                  <h2 className="mb-4 text-base font-bold text-white">درجات الامتحانات</h2>
                  {data.examAttempts.length === 0 ? (
                    <p className="text-xs text-slate-400">لم يؤدِّ الطالب امتحانات بعد.</p>
                  ) : (
                    <div className="space-y-3">
                      {data.examAttempts.map((a) => (
                        <div
                          key={a.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-navy-950/70 p-3.5 text-xs"
                        >
                          <div>
                            <p className="font-bold text-white">{a.examTitle}</p>
                            <p className="mt-0.5 text-slate-400">
                              {a.courseTitle} • {formatDateAr(a.submittedAt)}
                            </p>
                          </div>
                          <span
                            className={`rounded-full px-3 py-1 font-bold ${
                              a.passed
                                ? 'bg-emerald-500/15 text-emerald-300'
                                : 'bg-rose-500/15 text-rose-300'
                            }`}
                          >
                            {a.score}/{a.maxScore} ({a.percentage}%)
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Attendance History */}
                <div className="glass-card rounded-2xl p-5">
                  <h2 className="mb-4 text-base font-bold text-white">سجل الحضور بالسنتر</h2>
                  <div className="space-y-2.5">
                    {data.attendanceHistory.map((h) => (
                      <div
                        key={h.id}
                        className="flex items-center justify-between rounded-xl border border-slate-800 bg-navy-950/70 px-4 py-3 text-xs"
                      >
                        <div>
                          <p className="font-bold text-white">{h.sessionTitle}</p>
                          <p className="mt-0.5 text-slate-400">
                            {h.location} • {h.sessionDate}
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-1 font-bold ${
                            h.status === 'present'
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : h.status === 'late'
                                ? 'bg-amber-500/15 text-amber-300'
                                : 'bg-rose-500/15 text-rose-300'
                          }`}
                        >
                          {h.status === 'present'
                            ? 'حاضر'
                            : h.status === 'late'
                              ? 'متأخر'
                              : 'غائب'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Column: Active Courses + WhatsApp Preview */}
              <div className="space-y-6 lg:col-span-5">
                <div className="glass-card rounded-2xl p-5">
                  <h2 className="mb-3 text-base font-bold text-white">الكورسات المشترك بها</h2>
                  <div className="space-y-2.5">
                    {data.activeCourses.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-start gap-2.5 rounded-xl border border-slate-800 bg-navy-950/70 p-3 text-xs"
                      >
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                        <div>
                          <p className="font-bold text-white">{c.title}</p>
                          <p className="mt-0.5 text-slate-400">
                            تاريخ التفعيل: {formatDateAr(c.enrolledAt)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="glass-card rounded-2xl p-5">
                  <h2 className="mb-2 flex items-center gap-1.5 text-base font-bold text-emerald-300">
                    <MessageCircle className="h-4 w-4" />
                    معاينة رسالة واتساب التلقائية
                  </h2>
                  <p className="mb-3 text-[11px] text-slate-400">
                    تُرسل تلقائياً عبر WhatsApp Cloud API أو بضغطة زر في النسخة التجريبية:
                  </p>
                  <pre className="whitespace-pre-wrap rounded-xl border border-emerald-500/30 bg-navy-950 p-4 font-sans text-xs leading-relaxed text-slate-200">
                    {data.whatsappReportText}
                  </pre>
                </div>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
