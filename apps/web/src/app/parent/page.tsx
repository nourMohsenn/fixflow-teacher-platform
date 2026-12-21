'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CalendarCheck2,
  Check,
  CheckCircle2,
  Copy,
  FileCheck2,
  Home,
  MessageCircle,
  PhoneCall,
} from 'lucide-react';
import type { ParentDashboardDTO } from '@fixflow/shared';
import { apiFetch, formatDateAr } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Navbar } from '@/components/Navbar';
import { MobileBottomNav } from '@/components/MobileBottomNav';

type ParentSection = 'summary' | 'exams' | 'attendance' | 'whatsapp';

export default function ParentPortalPage() {
  const { user, loading: authLoading, demoLogin } = useAuth();
  const [data, setData] = useState<ParentDashboardDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [activeSection, setActiveSection] = useState<ParentSection>('summary');
  const autoLoginAttemptedRef = useRef(false);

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
      if (autoLoginAttemptedRef.current) return;
      autoLoginAttemptedRef.current = true;
      void demoLogin('parent').catch((err) => {
        setError(err instanceof Error ? err.message : 'تعذر تسجيل الدخول كولي أمر');
        setLoading(false);
      });
      return;
    }
    autoLoginAttemptedRef.current = false;
    void loadParent();
  }, [authLoading, user, demoLogin, loadParent]);

  async function copyReport() {
    if (!data) return;
    try {
      await navigator.clipboard.writeText(data.whatsappReportText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  }

  function jumpTo(sec: ParentSection, id?: string) {
    setActiveSection(sec);
    if (!id) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  const isReassuring =
    data !== null &&
    (data.kpis.totalSessions === 0 || data.kpis.attendanceRatePct >= 75) &&
    (data.examAttempts.length === 0 || data.kpis.avgExamPct >= 60);

  return (
    <div className="min-h-screen pb-24 lg:pb-12">
      <Navbar
        mode="tenant"
        tenantOverride={data?.tenant}
        subtitle="بوابة ولي الأمر — متابعة مستوى الطالب"
      />

      <main className="mx-auto max-w-6xl px-3 pt-5 sm:px-4 sm:pt-8">
        {loading && !data ? (
          <div className="surface-card rounded-3xl p-8 text-center text-sm text-ink-secondary">
            جاري تحميل تقرير الطالب...
          </div>
        ) : error || !data ? (
          <div className="surface-card rounded-3xl p-8 text-center">
            <p className="text-base font-bold text-dangerSoft">{error ?? 'حدث خطأ غير متوقع'}</p>
            <button
              type="button"
              onClick={() => void loadParent()}
              className="btn-emerald mt-4 rounded-xl px-5 py-2 text-sm"
            >
              إعادة المحاولة
            </button>
          </div>
        ) : (
          <div className="space-y-5 sm:space-y-6">
            {/* Traffic-Light Reassurance Banner */}
            <section
              className={`surface-card rounded-2xl border-2 p-5 sm:rounded-3xl sm:p-6 ${
                isReassuring ? 'border-emeraldAction/50' : 'border-goldPrestige/60'
              }`}
            >
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                <div className="space-y-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold ${
                      isReassuring
                        ? 'bg-emeraldAction-soft text-emeraldAction'
                        : 'bg-goldPrestige-soft text-goldPrestige'
                    }`}
                  >
                    {isReassuring ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                        حالة مطمئنة — التزام ممتاز
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                        يحتاج متابعة في الحضور أو الدرجات
                      </>
                    )}
                  </span>

                  <h1 className="text-xl font-extrabold text-ink-primary sm:text-3xl">
                    أهلاً {data.parent.name} 👋
                  </h1>
                  <p className="text-sm text-ink-secondary sm:text-base">
                    الطالب: <strong className="text-ink-primary">{data.student.name}</strong> (
                    <span className="font-mono font-bold text-indigoBrand" dir="ltr">
                      {data.student.studentCode}
                    </span>{' '}
                    • {data.student.grade})
                  </p>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(data.whatsappReportText)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-emerald inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl px-5 py-2.5 text-sm shadow-sm"
                  >
                    <MessageCircle className="h-4 w-4 shrink-0" />
                    مشاركة التقرير على واتساب
                  </a>
                  <a
                    href={`https://wa.me/${data.tenant.whatsapp}?text=${encodeURIComponent(
                      `السلام عليكم ${data.tenant.name}، أنا ولي أمر الطالب ${data.student.name} (${data.student.studentCode})، أرغب في الاستفسار عن مستواه.`,
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="surface-subtle inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-bold text-ink-primary transition hover:border-indigoBrand"
                  >
                    <PhoneCall className="h-4 w-4 shrink-0 text-indigoBrand" />
                    مراسلة المدرس
                  </a>
                </div>
              </div>
            </section>

            {/* Clear High-Contrast KPIs */}
            <section className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
              <div className="surface-card rounded-2xl p-4 sm:p-5">
                <div className="flex items-center justify-between text-xs font-bold text-ink-secondary">
                  <span>الكورسات المفعّلة</span>
                  <BookOpen className="h-4 w-4 text-indigoBrand" />
                </div>
                <p className="mt-2 text-2xl font-extrabold text-ink-primary sm:text-3xl">
                  {data.kpis.activeCoursesCount}
                </p>
                <p className="mt-1 text-xs font-semibold text-emeraldAction">
                  اشتراك نشط على منصة {data.tenant.name}
                </p>
              </div>

              <div className="surface-card rounded-2xl p-4 sm:p-5">
                <div className="flex items-center justify-between text-xs font-bold text-ink-secondary">
                  <span>متوسط الامتحانات</span>
                  <FileCheck2 className="h-4 w-4 text-indigoBrand" />
                </div>
                <p
                  className="mt-2 font-mono text-2xl font-extrabold text-indigoBrand sm:text-3xl"
                  dir="ltr"
                >
                  {data.kpis.avgExamPct}%
                </p>
                <p className="mt-1 text-xs text-ink-secondary">
                  بناءً على {data.examAttempts.length} محاولة امتحان
                </p>
              </div>

              <div className="surface-card rounded-2xl p-4 sm:p-5">
                <div className="flex items-center justify-between text-xs font-bold text-ink-secondary">
                  <span>حضور السنتر</span>
                  <CalendarCheck2 className="h-4 w-4 text-emeraldAction" />
                </div>
                <p
                  className="mt-2 font-mono text-2xl font-extrabold text-emeraldAction sm:text-3xl"
                  dir="ltr"
                >
                  {data.kpis.attendanceRatePct}%
                </p>
                <p className="mt-1 text-xs text-ink-secondary">
                  حضر {data.kpis.presentSessions} من {data.kpis.totalSessions} حصص
                </p>
              </div>
            </section>

            {/* Details Grid */}
            <section className="grid gap-5 lg:grid-cols-12 lg:gap-6">
              <div className="space-y-5 lg:col-span-7">
                {/* Exam Results */}
                <div id="parent-exams" className="surface-card scroll-mt-20 rounded-2xl p-4 sm:p-5">
                  <h2 className="mb-4 text-base font-extrabold text-ink-primary">درجات الامتحانات</h2>
                  {data.examAttempts.length === 0 ? (
                    <p className="surface-subtle rounded-xl p-4 text-center text-xs text-ink-secondary">
                      لم يؤدِّ الطالب امتحانات إلكترونية بعد.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {data.examAttempts.map((a) => (
                        <div key={a.id} className="surface-subtle rounded-xl p-3.5 text-sm sm:p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="font-extrabold text-ink-primary">{a.examTitle}</p>
                              <p className="mt-0.5 text-xs text-ink-secondary">
                                {a.courseTitle} • {formatDateAr(a.submittedAt)}
                              </p>
                            </div>
                            <span
                              className={`shrink-0 rounded-full px-3 py-1 text-xs font-extrabold ${
                                a.passed
                                  ? 'bg-emeraldAction-soft text-emeraldAction'
                                  : 'bg-dangerSoft-soft text-dangerSoft'
                              }`}
                            >
                              {a.score}/{a.maxScore} ({a.percentage}%)
                            </span>
                          </div>
                          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-surface-1">
                            <div
                              style={{ width: `${Math.min(100, a.percentage)}%` }}
                              className={`h-full rounded-full ${
                                a.passed ? 'bg-emeraldAction-solid' : 'bg-dangerSoft'
                              }`}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Attendance History */}
                <div
                  id="parent-attendance"
                  className="surface-card scroll-mt-20 rounded-2xl p-4 sm:p-5"
                >
                  <h2 className="mb-4 text-base font-extrabold text-ink-primary">
                    سجل الحضور بالقاعة (QR)
                  </h2>
                  {data.attendanceHistory.length === 0 ? (
                    <p className="surface-subtle rounded-xl p-4 text-center text-xs text-ink-secondary">
                      لا توجد حصص حضور مسجلة للطالب حتى الآن.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {data.attendanceHistory.map((h) => (
                        <div
                          key={h.id}
                          className="surface-subtle flex items-center justify-between gap-2 rounded-xl px-3.5 py-3 text-xs sm:text-sm"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-bold text-ink-primary">{h.sessionTitle}</p>
                            <p className="mt-0.5 truncate text-xs text-ink-secondary">
                              {h.location} • {h.sessionDate}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-extrabold ${
                              h.status === 'present'
                                ? 'bg-emeraldAction-soft text-emeraldAction'
                                : h.status === 'late'
                                  ? 'bg-goldPrestige-soft text-goldPrestige'
                                  : 'bg-dangerSoft-soft text-dangerSoft'
                            }`}
                          >
                            {h.status === 'present'
                              ? 'حاضر ✓'
                              : h.status === 'late'
                                ? 'متأخر'
                                : 'غائب'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Active Courses + Authentic WhatsApp Bubble */}
              <div className="space-y-5 lg:col-span-5">
                <div className="surface-card rounded-2xl p-4 sm:p-5">
                  <h2 className="mb-3 text-base font-extrabold text-ink-primary">
                    الكورسات المشترك بها
                  </h2>
                  {data.activeCourses.length === 0 ? (
                    <p className="surface-subtle rounded-xl p-4 text-center text-xs text-ink-secondary">
                      لا توجد كورسات مفعّلة للطالب حالياً.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {data.activeCourses.map((c) => (
                        <div
                          key={c.id}
                          className="surface-subtle flex items-start gap-2.5 rounded-xl p-3.5 text-xs"
                        >
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emeraldAction" />
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-ink-primary">{c.title}</p>
                            <p className="mt-0.5 text-ink-secondary">
                              تاريخ التفعيل: {formatDateAr(c.enrolledAt)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div id="parent-whatsapp" className="surface-card scroll-mt-20 overflow-hidden rounded-2xl">
                  <div className="flex items-center justify-between bg-[#075E54] px-4 py-3 text-white">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#10B981] text-xs font-black">
                        {data.tenant.logoText}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-extrabold">
                          أكاديمية {data.tenant.name} ✓
                        </p>
                        <p className="text-[10px] text-emerald-100">تقرير ولي الأمر التلقائي</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void copyReport()}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-white/25"
                    >
                      {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                      {copied ? 'تم النسخ' : 'نسخ'}
                    </button>
                  </div>

                  <div className="bg-surface-2 p-4">
                    <div className="break-words whitespace-pre-wrap rounded-2xl rounded-tr-sm border border-emeraldAction/35 bg-emeraldAction-soft p-3.5 text-xs leading-7 text-ink-primary sm:p-4">
                      {data.whatsappReportText}
                      <div className="mt-2 flex items-center justify-between text-[10px] text-ink-secondary">
                        <span>تقرير أسبوعي تلقائي</span>
                        <span className="font-mono font-bold text-indigoBrand" dir="ltr">
                          04:30 PM ✓✓
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}
      </main>

      <MobileBottomNav
        items={[
          {
            id: 'summary',
            label: 'الملخص',
            icon: Home,
            active: activeSection === 'summary',
            onClick: () => jumpTo('summary'),
          },
          {
            id: 'exams',
            label: 'الدرجات',
            icon: FileCheck2,
            active: activeSection === 'exams',
            onClick: () => jumpTo('exams', 'parent-exams'),
          },
          {
            id: 'attendance',
            label: 'الحضور',
            icon: CalendarCheck2,
            active: activeSection === 'attendance',
            onClick: () => jumpTo('attendance', 'parent-attendance'),
          },
          {
            id: 'whatsapp',
            label: 'واتساب',
            icon: MessageCircle,
            active: activeSection === 'whatsapp',
            onClick: () => jumpTo('whatsapp', 'parent-whatsapp'),
          },
        ]}
      />
    </div>
  );
}
