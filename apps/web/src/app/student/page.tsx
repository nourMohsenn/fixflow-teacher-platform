'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  CheckCircle2,
  CreditCard,
  FileCheck2,
  KeyRound,
  Lock,
  Play,
  QrCode,
  Sparkles,
} from 'lucide-react';
import type {
  AuthUserDTO,
  CourseSummaryDTO,
  ExamSummaryDTO,
  OnlinePaymentMethod,
  TenantDTO,
} from '@fixflow/shared';
import { apiFetch, formatDateAr, formatEgp } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Navbar } from '@/components/Navbar';
import { QrCodeBox } from '@/components/QrCodeBox';

interface StudentDashboardResponse {
  student: AuthUserDTO;
  tenant: TenantDTO;
  courses: CourseSummaryDTO[];
  exams: ExamSummaryDTO[];
  attendanceSummary: {
    present: number;
    late: number;
    absent: number;
    total: number;
    ratePct: number;
  };
  recentAttendance: Array<{
    id: string;
    sessionTitle: string;
    sessionDate: string;
    location: string;
    status: string;
    method: string;
    scannedAt: string;
  }>;
}

export default function StudentDashboardPage() {
  const { user, loading: authLoading, demoLogin } = useAuth();
  const [data, setData] = useState<StudentDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Activation code form
  const [codeInput, setCodeInput] = useState('');
  const [codeBusy, setCodeBusy] = useState(false);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Mock Payment Modal
  const [payingCourse, setPayingCourse] = useState<CourseSummaryDTO | null>(null);
  const [payMethod, setPayMethod] = useState<OnlinePaymentMethod>('vodafone_cash');
  const [walletPhone, setWalletPhone] = useState('01011111111');
  const [payBusy, setPayBusy] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<StudentDashboardResponse>('/api/student/dashboard');
      setData(res);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل لوحة الطالب');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user || user.role !== 'student') {
      void demoLogin('student').then(() => loadDashboard());
      return;
    }
    void loadDashboard();
  }, [authLoading, user, demoLogin, loadDashboard]);

  async function handleRedeemCode(e: React.FormEvent) {
    e.preventDefault();
    if (!codeInput.trim()) return;
    setCodeBusy(true);
    setBanner(null);
    try {
      const res = await apiFetch<{ message: string }>('/api/student/redeem-code', {
        method: 'POST',
        body: JSON.stringify({ code: codeInput.trim() }),
      });
      setBanner({ type: 'ok', text: res.message });
      setCodeInput('');
      await loadDashboard();
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'فشل تفعيل الكود',
      });
    } finally {
      setCodeBusy(false);
    }
  }

  async function handleMockPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!payingCourse) return;
    setPayBusy(true);
    setBanner(null);
    try {
      const res = await apiFetch<{ message: string; payment: { reference: string } }>(
        '/api/student/payments/mock',
        {
          method: 'POST',
          body: JSON.stringify({
            courseId: payingCourse.id,
            method: payMethod,
            walletPhone,
          }),
        },
      );
      setBanner({
        type: 'ok',
        text: `${res.message} (مرجع الدفع: ${res.payment.reference})`,
      });
      setPayingCourse(null);
      await loadDashboard();
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'فشل الدفع الإلكتروني',
      });
    } finally {
      setPayBusy(false);
    }
  }

  return (
    <div className="min-h-screen">
      <Navbar subtitle="بوابة الطالب — الكورسات والامتحانات والحضور" />

      <main className="mx-auto max-w-7xl px-4 pb-20 pt-8">
        {loading && !data ? (
          <div className="glass-card rounded-3xl p-10 text-center text-slate-300">
            جاري تجهيز بوابة الطالب...
          </div>
        ) : error || !data ? (
          <div className="glass-card rounded-3xl p-10 text-center text-rose-300">
            {error ?? 'حدث خطأ'}
          </div>
        ) : (
          <div className="space-y-8">
            {banner ? (
              <div
                className={`rounded-2xl border px-4 py-3 text-sm font-semibold ${
                  banner.type === 'ok'
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                    : 'border-rose-500/40 bg-rose-500/15 text-rose-200'
                }`}
              >
                {banner.text}
              </div>
            ) : null}

            {/* Top Welcome + QR Card + Activation Code */}
            <section className="grid gap-6 lg:grid-cols-12">
              <div className="glass-card flex flex-col justify-between rounded-3xl p-6 lg:col-span-8">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-400/15 px-3 py-1 text-xs font-bold text-cyan-300">
                    <Sparkles className="h-3.5 w-3.5" />
                    منصة {data.tenant.name} — {data.tenant.title}
                  </span>
                  <h1 className="mt-3 text-2xl font-extrabold text-white sm:text-3xl">
                    أهلاً يا {data.student.name} 👋
                  </h1>
                  <p className="mt-1 text-sm text-slate-300">
                    {data.student.grade} • كود الطالب:{' '}
                    <span className="font-mono font-bold text-cyan-300">
                      {data.student.studentCode}
                    </span>
                  </p>
                </div>

                {/* Activation Code Box */}
                <div className="mt-6 rounded-2xl border border-cyan-500/30 bg-navy-950/80 p-4">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-white">
                      <KeyRound className="h-4 w-4 text-cyan-400" />
                      تفعيل كورس باستخدام كود السنتر / المكتبة
                    </span>
                    <button
                      type="button"
                      onClick={() => setCodeInput('PHY-2026-A101')}
                      className="rounded-lg bg-cyan-400/15 px-2.5 py-1 font-mono text-xs text-cyan-300 transition hover:bg-cyan-400/25"
                    >
                      جرّب كود تجريبي: PHY-2026-A101
                    </button>
                  </div>
                  <form onSubmit={(e) => void handleRedeemCode(e)} className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={codeInput}
                      onChange={(e) => setCodeInput(e.target.value)}
                      placeholder="اكتب كود التفعيل هنا مثل PHY-2026-A101"
                      className="flex-1 rounded-xl border border-slate-700 bg-navy-900 px-3.5 py-2.5 font-mono text-sm text-white placeholder:font-sans placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={codeBusy}
                      className="rounded-xl bg-gradient-to-l from-cyan-400 to-blue-500 px-5 py-2.5 text-sm font-extrabold text-slate-950 transition hover:opacity-95 disabled:opacity-50"
                    >
                      {codeBusy ? 'جاري التفعيل...' : 'تفعيل الكود'}
                    </button>
                  </form>
                </div>
              </div>

              {/* Student Personal QR Card */}
              <div className="glass-card flex flex-col items-center justify-center rounded-3xl p-6 lg:col-span-4">
                <div className="mb-3 flex items-center gap-1.5 text-sm font-bold text-cyan-300">
                  <QrCode className="h-4 w-4" />
                  كارت الحضور الشخصي (QR)
                </div>
                <QrCodeBox
                  value={data.student.studentCode ?? 'STU-1001'}
                  label={`${data.student.name} • نسبة الحضور ${data.attendanceSummary.ratePct}%`}
                />
              </div>
            </section>

            {/* Courses Section */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-extrabold text-white">كورساتي والمنهج المتاح</h2>
                <span className="text-xs text-slate-400">
                  اضغط على أي كورس لمشاهدة الفيديوهات المحمية أو فتحه
                </span>
              </div>

              <div className="grid gap-5 md:grid-cols-3">
                {data.courses.map((course) => (
                  <div
                    key={course.id}
                    className={`glass-card flex flex-col justify-between rounded-2xl p-5 ${
                      course.enrolled ? 'border-emerald-500/35' : 'border-slate-800'
                    }`}
                  >
                    <div>
                      <div className="mb-3 flex items-center justify-between gap-2">
                        {course.enrolled ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-300">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            مفعّل ومفتوح
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-300">
                            <Lock className="h-3.5 w-3.5" />
                            مغلق — الحصة 1 مجانية
                          </span>
                        )}
                        <span className="text-sm font-extrabold text-cyan-300">
                          {formatEgp(course.priceEgp)}
                        </span>
                      </div>

                      <h3 className="text-base font-bold text-white">{course.title}</h3>
                      <p className="mt-2 text-xs leading-relaxed text-slate-300">
                        {course.description}
                      </p>

                      <div className="mt-4 flex items-center gap-4 text-xs text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <BookOpen className="h-3.5 w-3.5 text-cyan-400" />
                          {course.lessonsCount} حصص
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <FileCheck2 className="h-3.5 w-3.5 text-blue-400" />
                          {course.examsCount} امتحانات
                        </span>
                      </div>
                    </div>

                    <div className="mt-5 flex flex-col gap-2">
                      <Link
                        href={`/student/courses/${course.id}`}
                        className={`flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold transition ${
                          course.enrolled
                            ? 'bg-gradient-to-l from-cyan-400 to-blue-500 text-slate-950 hover:opacity-95'
                            : 'border border-slate-700 bg-navy-900 text-slate-200 hover:border-cyan-400'
                        }`}
                      >
                        <Play className="h-3.5 w-3.5" />
                        {course.enrolled ? 'دخول الكورس والمشاهدة' : 'معاينة الحصة المجانية'}
                      </Link>

                      {!course.enrolled ? (
                        <button
                          type="button"
                          onClick={() => setPayingCourse(course)}
                          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 py-2.5 text-xs font-bold text-emerald-300 transition hover:bg-emerald-500/25"
                        >
                          <CreditCard className="h-3.5 w-3.5" />
                          دفع أونلاين فوري (فودافون كاش / فوري)
                        </button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Exams & Attendance Row */}
            <section className="grid gap-6 lg:grid-cols-2">
              {/* Exams */}
              <div className="glass-card rounded-2xl p-5">
                <h2 className="text-lg font-bold text-white">الامتحانات الإلكترونية</h2>
                <div className="mt-4 space-y-3">
                  {data.exams.length === 0 ? (
                    <p className="text-xs text-slate-400">لا توجد امتحانات متاحة حالياً.</p>
                  ) : (
                    data.exams.map((exam) => (
                      <div
                        key={exam.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-navy-950/70 p-4"
                      >
                        <div>
                          <p className="text-sm font-bold text-white">{exam.title}</p>
                          <p className="mt-0.5 text-xs text-slate-400">
                            {exam.questionsCount} أسئلة • {exam.durationMinutes} دقيقة
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {exam.latestAttempt ? (
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-bold ${
                                exam.latestAttempt.passed
                                  ? 'bg-emerald-500/15 text-emerald-300'
                                  : 'bg-rose-500/15 text-rose-300'
                              }`}
                            >
                              {exam.latestAttempt.score}/{exam.latestAttempt.maxScore} (
                              {exam.latestAttempt.percentage}%)
                            </span>
                          ) : (
                            <span className="rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-300">
                              جديد
                            </span>
                          )}
                          <Link
                            href={`/student/courses/${exam.courseId}?exam=${exam.id}`}
                            className="rounded-lg bg-cyan-400 px-3 py-1.5 text-xs font-extrabold text-slate-950 hover:opacity-90"
                          >
                            {exam.latestAttempt ? 'إعادة التجربة' : 'ابدأ الامتحان'}
                          </Link>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Recent Attendance */}
              <div className="glass-card rounded-2xl p-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-white">سجل حضوري في القاعة</h2>
                  <span className="rounded-full bg-cyan-400/15 px-3 py-1 text-xs font-bold text-cyan-300">
                    نسبة الحضور: {data.attendanceSummary.ratePct}%
                  </span>
                </div>
                <div className="mt-4 space-y-2.5">
                  {data.recentAttendance.map((att) => (
                    <div
                      key={att.id}
                      className="flex items-center justify-between rounded-xl border border-slate-800 bg-navy-950/70 px-4 py-3 text-xs"
                    >
                      <div>
                        <p className="font-bold text-white">{att.sessionTitle}</p>
                        <p className="mt-0.5 text-slate-400">
                          {att.location} • {att.sessionDate || formatDateAr(att.scannedAt)}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-1 font-bold ${
                          att.status === 'present'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : att.status === 'late'
                              ? 'bg-amber-500/15 text-amber-300'
                              : 'bg-rose-500/15 text-rose-300'
                        }`}
                      >
                        {att.status === 'present'
                          ? 'حاضر'
                          : att.status === 'late'
                            ? 'متأخر'
                            : 'غائب'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Mock Online Payment Modal */}
      {payingCourse ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <div className="glass-card w-full max-w-md rounded-3xl p-6 shadow-2xl">
            <h3 className="text-lg font-extrabold text-white">الدفع الإلكتروني وتفعيل الكورس</h3>
            <p className="mt-1 text-xs text-slate-300">{payingCourse.title}</p>
            <div className="mt-3 rounded-xl bg-cyan-400/10 p-3 text-center">
              <p className="text-xs text-slate-300">المبلغ المطلوب</p>
              <p className="text-2xl font-extrabold text-cyan-300">
                {formatEgp(payingCourse.priceEgp)}
              </p>
            </div>

            <form onSubmit={(e) => void handleMockPayment(e)} className="mt-4 space-y-4">
              <div className="grid grid-cols-3 gap-2 text-xs">
                {[
                  { id: 'vodafone_cash', label: 'فودافون كاش' },
                  { id: 'fawry', label: 'فوري' },
                  { id: 'card', label: 'فيزا / ميزة' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPayMethod(m.id as OnlinePaymentMethod)}
                    className={`rounded-xl border py-2.5 font-bold transition ${
                      payMethod === m.id
                        ? 'border-cyan-400 bg-cyan-400/20 text-cyan-200'
                        : 'border-slate-700 bg-navy-950 text-slate-300'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div>
                <label className="mb-1 block text-xs text-slate-300">
                  {payMethod === 'card'
                    ? 'آخر 4 أرقام للبطاقة (محاكاة Paymob)'
                    : 'رقم المحفظة / الهاتف'}
                </label>
                <input
                  type="text"
                  value={walletPhone}
                  onChange={(e) => setWalletPhone(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-navy-950 px-3 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <p className="rounded-lg bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
                بوابة دفع تجريبية (Mock Paymob) — سيتم تفعيل الكورس فوراً بمجرد التأكيد.
              </p>

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={payBusy}
                  className="flex-1 rounded-xl bg-gradient-to-l from-cyan-400 to-blue-500 py-2.5 text-sm font-extrabold text-slate-950 hover:opacity-95 disabled:opacity-50"
                >
                  {payBusy ? 'جاري التأكيد...' : 'تأكيد الدفع وفتح الكورس'}
                </button>
                <button
                  type="button"
                  onClick={() => setPayingCourse(null)}
                  className="rounded-xl border border-slate-700 px-4 py-2.5 text-sm text-slate-300 hover:bg-navy-800"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
