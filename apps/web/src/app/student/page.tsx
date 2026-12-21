'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  CheckCircle2,
  CreditCard,
  FileCheck2,
  Flame,
  Home,
  KeyRound,
  Lock,
  Play,
  QrCode,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  AuthUserDTO,
  CourseSummaryDTO,
  ExamSummaryDTO,
  OnlinePaymentMethod,
  TenantDTO,
} from '@fixflow/shared';
import { EGYPT_PHONE_REGEX } from '@fixflow/shared';
import { apiFetch, formatDateAr, formatEgp } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Navbar } from '@/components/Navbar';
import { QrCodeBox } from '@/components/QrCodeBox';
import { MobileBottomNav } from '@/components/MobileBottomNav';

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

type StudentSection = 'home' | 'courses' | 'exams' | 'qr';

export default function StudentDashboardPage() {
  const { user, loading: authLoading, demoLogin } = useAuth();
  const [data, setData] = useState<StudentDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<StudentSection>('home');
  const autoLoginAttemptedRef = useRef(false);

  // Activation code form
  const [codeInput, setCodeInput] = useState('');
  const [codeBusy, setCodeBusy] = useState(false);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Payment Modal
  const [payingCourse, setPayingCourse] = useState<CourseSummaryDTO | null>(null);
  const [payMethod, setPayMethod] = useState<OnlinePaymentMethod>('vodafone_cash');
  const [walletPhone, setWalletPhone] = useState('01011111111');
  const [cardLast4, setCardLast4] = useState('4242');
  const [modalError, setModalError] = useState<string | null>(null);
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
      if (autoLoginAttemptedRef.current) return;
      autoLoginAttemptedRef.current = true;
      void demoLogin('student').catch((err) => {
        setError(err instanceof Error ? err.message : 'تعذر تسجيل الدخول كطالب');
        setLoading(false);
      });
      return;
    }
    autoLoginAttemptedRef.current = false;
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

  function openPaymentModal(course: CourseSummaryDTO) {
    setPayingCourse(course);
    setPayMethod('vodafone_cash');
    setWalletPhone(data?.student.phone ?? '01011111111');
    setCardLast4('4242');
    setModalError(null);
  }

  async function handleMockPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!payingCourse) return;
    setModalError(null);

    if (payMethod === 'card') {
      const cleanCard = cardLast4.replace(/\D/g, '');
      if (cleanCard.length !== 4) {
        setModalError('أدخل آخر 4 أرقام صحيحة للبطاقة البنكية (مثال: 4242)');
        return;
      }
    } else {
      const cleanPhone = walletPhone.replace(/\s+/g, '');
      if (!EGYPT_PHONE_REGEX.test(cleanPhone)) {
        setModalError('أدخل رقم موبايل مصري صحيح مكون من 11 رقم (مثال: 01011111111)');
        return;
      }
    }

    setPayBusy(true);
    setBanner(null);
    try {
      const payload =
        payMethod === 'card'
          ? { courseId: payingCourse.id, method: payMethod, cardLast4: cardLast4.replace(/\D/g, '') }
          : {
              courseId: payingCourse.id,
              method: payMethod,
              walletPhone: walletPhone.replace(/\s+/g, ''),
            };

      const res = await apiFetch<{ message: string; payment: { reference: string } }>(
        '/api/student/payments/mock',
        {
          method: 'POST',
          body: JSON.stringify(payload),
        },
      );
      setBanner({
        type: 'ok',
        text: `${res.message} (مرجع الدفع: ${res.payment.reference})`,
      });
      setPayingCourse(null);
      await loadDashboard();
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'فشل الدفع الإلكتروني');
    } finally {
      setPayBusy(false);
    }
  }

  function jumpToSection(sec: StudentSection, elementId?: string) {
    setActiveSection(sec);
    if (!elementId) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = document.getElementById(elementId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  const firstEnrolledCourse = data?.courses.find((c) => c.enrolled) ?? null;
  const hasLockedCourses = data?.courses.some((c) => !c.enrolled) ?? false;
  const completedExamsCount = data?.exams.filter((e) => e.latestAttempt?.passed).length ?? 0;

  return (
    <div className="min-h-screen pb-24 lg:pb-12">
      <Navbar
        mode="tenant"
        tenantOverride={data?.tenant}
        subtitle="تطبيق الطالب — الكورسات والامتحانات والحضور"
      />

      <main className="mx-auto max-w-7xl px-3 pt-5 sm:px-4 sm:pt-8">
        {loading && !data ? (
          <div className="surface-card rounded-3xl p-8 text-center text-sm text-ink-secondary">
            جاري تجهيز قاعة المذاكرة...
          </div>
        ) : error || !data ? (
          <div className="surface-card rounded-3xl p-8 text-center">
            <p className="text-base font-bold text-dangerSoft">{error ?? 'حدث خطأ'}</p>
            <button
              type="button"
              onClick={() => void loadDashboard()}
              className="btn-emerald mt-4 rounded-xl px-5 py-2 text-sm"
            >
              إعادة المحاولة
            </button>
          </div>
        ) : (
          <div className="space-y-6 sm:space-y-8">
            {banner ? (
              <div
                className={`rounded-2xl border px-4 py-3 text-xs font-bold sm:text-sm ${
                  banner.type === 'ok'
                    ? 'border-emeraldAction/40 bg-emeraldAction-soft text-emeraldAction'
                    : 'border-dangerSoft/40 bg-dangerSoft-soft text-dangerSoft'
                }`}
              >
                {banner.text}
              </div>
            ) : null}

            {/* Top Bento: Resume Study + Wallet Digital Center QR Pass */}
            <section className="grid gap-5 lg:grid-cols-12 lg:gap-6">
              <div className="surface-card flex flex-col justify-between rounded-2xl border-indigoBrand/30 p-4 sm:rounded-3xl sm:p-6 lg:col-span-8">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-goldPrestige-soft px-3 py-1 text-xs font-extrabold text-goldPrestige">
                      <Flame className="h-3.5 w-3.5 shrink-0" />
                      أهلاً يا {data.student.name}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emeraldAction-soft px-3 py-1 text-xs font-bold text-emeraldAction">
                      <Sparkles className="h-3.5 w-3.5 shrink-0" />
                      اجتزت {completedExamsCount} من {data.exams.length} امتحانات
                    </span>
                  </div>

                  {firstEnrolledCourse ? (
                    <div className="surface-subtle mt-4 rounded-2xl p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-indigoBrand">
                          ▶ استكمل مذاكرتك من حيث توقفت
                        </span>
                        <span className="font-mono text-xs font-bold text-emeraldAction" dir="ltr">
                          {data.courses.filter((c) => c.enrolled).length}/{data.courses.length} مفعّل
                        </span>
                      </div>
                      <h1 className="mt-1.5 text-base font-extrabold text-ink-primary sm:text-xl">
                        {firstEnrolledCourse.title}
                      </h1>
                      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex flex-wrap gap-2 text-[11px] font-bold">
                          <span className="rounded-lg bg-surface-1 px-2.5 py-1 text-ink-secondary">
                            🎬 {firstEnrolledCourse.lessonsCount} محاضرات
                          </span>
                          <span className="rounded-lg bg-surface-1 px-2.5 py-1 text-ink-secondary">
                            📝 {firstEnrolledCourse.examsCount} امتحانات
                          </span>
                        </div>
                        <Link
                          href={`/student/courses/${firstEnrolledCourse.id}`}
                          className="btn-emerald inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs"
                        >
                          <Play className="h-3.5 w-3.5" />
                          استكمال المشاهدة
                        </Link>
                      </div>
                    </div>
                  ) : null}
                </div>

                {/* Activation Code Recharge Box */}
                <div className="mt-5 rounded-2xl border border-dashed border-goldPrestige/50 bg-surface-2/60 p-4">
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-ink-primary sm:text-sm">
                      <KeyRound className="h-4 w-4 text-goldPrestige" />
                      شحن كود السنتر / المكتبة
                    </span>
                    {hasLockedCourses ? (
                      <button
                        type="button"
                        onClick={() => setCodeInput('PHY-2026-A101')}
                        className="rounded-lg bg-goldPrestige-soft px-2.5 py-1 font-mono text-[11px] font-bold text-goldPrestige transition hover:opacity-85"
                        dir="ltr"
                      >
                        كود تجريبي: PHY-2026-A101
                      </button>
                    ) : null}
                  </div>
                  <form
                    onSubmit={(e) => void handleRedeemCode(e)}
                    className="flex flex-col gap-2 sm:flex-row"
                  >
                    <input
                      type="text"
                      value={codeInput}
                      onChange={(e) => setCodeInput(e.target.value)}
                      placeholder="اكتب كود التفعيل مثل PHY-2026-A101"
                      dir="ltr"
                      className="input-field min-h-[44px] min-w-0 flex-1 rounded-xl px-3.5 py-2.5 text-right font-mono text-sm"
                    />
                    <button
                      type="submit"
                      disabled={codeBusy}
                      className="btn-indigo min-h-[44px] rounded-xl px-5 py-2.5 text-sm disabled:opacity-50"
                    >
                      {codeBusy ? 'جاري التفعيل...' : 'تفعيل الكود'}
                    </button>
                  </form>
                </div>
              </div>

              {/* Wallet Digital QR Hall Pass */}
              <div
                id="student-qr"
                className="surface-card flex flex-col items-center justify-center rounded-2xl border-emeraldAction/30 p-5 sm:rounded-3xl sm:p-6 lg:col-span-4"
              >
                <div className="mb-3 flex items-center gap-1.5 text-sm font-extrabold text-emeraldAction">
                  <QrCode className="h-4 w-4" />
                  بطاقة دخول القاعة (QR)
                </div>
                <QrCodeBox
                  value={data.student.studentCode ?? 'STU-1001'}
                  label={data.student.name}
                  sublabel={`نسبة الحضور ${data.attendanceSummary.ratePct}% (${data.attendanceSummary.present + data.attendanceSummary.late}/${data.attendanceSummary.total} حصص)`}
                />
              </div>
            </section>

            {/* Courses Grid */}
            <section id="student-courses" className="scroll-mt-20 space-y-4">
              <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-center">
                <h2 className="text-lg font-extrabold text-ink-primary sm:text-xl">
                  كورساتي والمنهج المتاح
                </h2>
                <span className="text-xs text-ink-secondary">
                  اضغط على أي فصل لمشاهدة الحصص أو فتحه
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
                {data.courses.map((course) => (
                  <div
                    key={course.id}
                    className={`surface-card flex flex-col justify-between rounded-2xl p-4 transition sm:p-5 ${
                      course.enrolled
                        ? 'border-emeraldAction/40'
                        : 'hover:border-indigoBrand/50'
                    }`}
                  >
                    <div>
                      <div className="mb-3 flex items-center justify-between gap-2">
                        {course.enrolled ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emeraldAction-soft px-2.5 py-1 text-xs font-bold text-emeraldAction">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            مفعّل ومفتوح
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-goldPrestige-soft px-2.5 py-1 text-xs font-bold text-goldPrestige">
                            <Lock className="h-3.5 w-3.5" />
                            الحصة ١ مجانية
                          </span>
                        )}
                        <span className="text-base font-extrabold text-goldPrestige">
                          {formatEgp(course.priceEgp)}
                        </span>
                      </div>

                      <h3 className="text-sm font-extrabold text-ink-primary sm:text-base">
                        {course.title}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                        {course.description}
                      </p>

                      <div className="mt-4 flex items-center gap-2.5 text-xs font-bold text-ink-secondary">
                        <span className="surface-subtle inline-flex items-center gap-1 rounded-lg px-2.5 py-1">
                          <BookOpen className="h-3.5 w-3.5 text-indigoBrand" />
                          {course.lessonsCount} حصص
                        </span>
                        <span className="surface-subtle inline-flex items-center gap-1 rounded-lg px-2.5 py-1">
                          <FileCheck2 className="h-3.5 w-3.5 text-emeraldAction" />
                          {course.examsCount} امتحانات
                        </span>
                      </div>
                    </div>

                    <div className="mt-5 flex flex-col gap-2">
                      <Link
                        href={`/student/courses/${course.id}`}
                        className={`flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold transition ${
                          course.enrolled
                            ? 'btn-indigo'
                            : 'surface-subtle text-ink-primary hover:border-indigoBrand'
                        }`}
                      >
                        <Play className="h-3.5 w-3.5" />
                        {course.enrolled ? 'دخول الكورس والمشاهدة' : 'معاينة الحصة المجانية'}
                      </Link>

                      {!course.enrolled ? (
                        <button
                          type="button"
                          onClick={() => openPaymentModal(course)}
                          className="btn-emerald flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs"
                        >
                          <CreditCard className="h-3.5 w-3.5" />
                          دفع أونلاين (فودافون كاش / فوري)
                        </button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Exams & Attendance Row */}
            <section id="student-exams" className="scroll-mt-20 grid gap-5 lg:grid-cols-2 lg:gap-6">
              <div className="surface-card rounded-2xl p-4 sm:p-5">
                <h2 className="text-base font-extrabold text-ink-primary sm:text-lg">
                  امتحانات التابلت الإلكترونية
                </h2>
                <div className="mt-4 space-y-3">
                  {data.exams.length === 0 ? (
                    <p className="surface-subtle rounded-xl p-4 text-center text-xs text-ink-secondary">
                      لا توجد امتحانات متاحة حالياً — فعّل أول كورس لفتح الامتحانات.
                    </p>
                  ) : (
                    data.exams.map((exam) => (
                      <div
                        key={exam.id}
                        className="surface-subtle flex flex-col justify-between gap-3 rounded-xl p-4 sm:flex-row sm:items-center"
                      >
                        <div>
                          <p className="text-sm font-extrabold text-ink-primary">{exam.title}</p>
                          <p className="mt-0.5 text-xs text-ink-secondary">
                            {exam.questionsCount} أسئلة • {exam.durationMinutes} دقيقة
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {exam.latestAttempt ? (
                            <span
                              className={`rounded-full px-3 py-1 text-xs font-extrabold ${
                                exam.latestAttempt.passed
                                  ? 'bg-emeraldAction-soft text-emeraldAction'
                                  : 'bg-dangerSoft-soft text-dangerSoft'
                              }`}
                            >
                              {exam.latestAttempt.score}/{exam.latestAttempt.maxScore} (
                              {exam.latestAttempt.percentage}%)
                            </span>
                          ) : (
                            <span className="rounded-full bg-goldPrestige-soft px-3 py-1 text-xs font-extrabold text-goldPrestige">
                              جديد
                            </span>
                          )}
                          <Link
                            href={`/student/courses/${exam.courseId}?exam=${exam.id}`}
                            className="btn-indigo rounded-xl px-3.5 py-2 text-xs"
                          >
                            {exam.latestAttempt ? 'إعادة التجربة' : 'ابدأ الامتحان'}
                          </Link>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="surface-card rounded-2xl p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-extrabold text-ink-primary sm:text-lg">
                    سجل حضوري في القاعة
                  </h2>
                  <span className="rounded-full bg-emeraldAction-soft px-3 py-1 text-xs font-extrabold text-emeraldAction">
                    الحضور: {data.attendanceSummary.ratePct}%
                  </span>
                </div>
                <div className="mt-4 space-y-2.5">
                  {data.recentAttendance.length === 0 ? (
                    <p className="surface-subtle rounded-xl p-4 text-center text-xs text-ink-secondary">
                      لم يتم تسجيل حصص حضور حتى الآن — اعرض كارت الـ QR للمساعد عند دخول القاعة.
                    </p>
                  ) : (
                    data.recentAttendance.map((att) => (
                      <div
                        key={att.id}
                        className="surface-subtle flex items-center justify-between gap-2 rounded-xl px-3.5 py-3 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-bold text-ink-primary">{att.sessionTitle}</p>
                          <p className="mt-0.5 truncate text-ink-secondary">
                            {att.location} • {att.sessionDate || formatDateAr(att.scannedAt)}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-1 font-extrabold ${
                            att.status === 'present'
                              ? 'bg-emeraldAction-soft text-emeraldAction'
                              : att.status === 'late'
                                ? 'bg-goldPrestige-soft text-goldPrestige'
                                : 'bg-dangerSoft-soft text-dangerSoft'
                          }`}
                        >
                          {att.status === 'present'
                            ? 'حاضر ✓'
                            : att.status === 'late'
                              ? 'متأخر'
                              : 'غائب'}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Real Native-App Mobile Bottom Navigation Bar */}
      <MobileBottomNav
        items={[
          {
            id: 'home',
            label: 'الرئيسية',
            icon: Home,
            active: activeSection === 'home',
            onClick: () => jumpToSection('home'),
          },
          {
            id: 'courses',
            label: 'كورساتي',
            icon: BookOpen,
            active: activeSection === 'courses',
            onClick: () => jumpToSection('courses', 'student-courses'),
          },
          {
            id: 'exams',
            label: 'الامتحانات',
            icon: FileCheck2,
            active: activeSection === 'exams',
            onClick: () => jumpToSection('exams', 'student-exams'),
          },
          {
            id: 'qr',
            label: 'بطاقة QR',
            icon: QrCode,
            active: activeSection === 'qr',
            onClick: () => jumpToSection('qr', 'student-qr'),
          },
        ]}
      />

      {/* Mobile-Safe Payment Modal */}
      {payingCourse ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-4">
          <div className="surface-card max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl p-5 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-base font-extrabold text-ink-primary sm:text-lg">
                  الدفع الإلكتروني وتفعيل الكورس
                </h3>
                <p className="mt-0.5 text-xs text-ink-secondary">{payingCourse.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setPayingCourse(null)}
                className="rounded-lg p-1 text-ink-secondary hover:bg-surface-2"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 rounded-2xl border border-goldPrestige/35 bg-goldPrestige-soft p-3.5 text-center">
              <p className="text-xs font-bold text-ink-secondary">المبلغ المطلوب</p>
              <p className="text-2xl font-extrabold text-goldPrestige">
                {formatEgp(payingCourse.priceEgp)}
              </p>
            </div>

            <form onSubmit={(e) => void handleMockPayment(e)} className="mt-4 space-y-4">
              <div className="grid grid-cols-3 gap-2 text-xs">
                {[
                  { id: 'vodafone_cash', label: 'فودافون كاش' },
                  { id: 'fawry', label: 'كود فوري' },
                  { id: 'card', label: 'فيزا / ميزة' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setPayMethod(m.id as OnlinePaymentMethod);
                      setModalError(null);
                    }}
                    className={`min-h-[42px] rounded-xl border py-2 font-extrabold transition ${
                      payMethod === m.id
                        ? 'border-indigoBrand bg-indigoBrand-soft text-indigoBrand'
                        : 'border-line-subtle bg-surface-2 text-ink-secondary'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {payMethod === 'card' ? (
                <div>
                  <label className="mb-1 block text-xs font-bold text-ink-secondary">
                    آخر 4 أرقام للبطاقة البنكية (محاكاة Paymob)
                  </label>
                  <input
                    type="text"
                    maxLength={4}
                    value={cardLast4}
                    onChange={(e) => setCardLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="4242"
                    dir="ltr"
                    className="input-field w-full rounded-xl px-3 py-2.5 text-right font-mono text-sm"
                  />
                </div>
              ) : (
                <div>
                  <label className="mb-1 block text-xs font-bold text-ink-secondary">
                    رقم المحفظة / الموبايل المصري (11 رقم)
                  </label>
                  <input
                    type="text"
                    maxLength={11}
                    value={walletPhone}
                    onChange={(e) => setWalletPhone(e.target.value.replace(/\D/g, '').slice(0, 11))}
                    placeholder="01011111111"
                    dir="ltr"
                    className="input-field w-full rounded-xl px-3 py-2.5 text-right font-mono text-sm"
                  />
                </div>
              )}

              {modalError ? (
                <div className="rounded-xl border border-dangerSoft/40 bg-dangerSoft-soft px-3 py-2 text-xs font-bold text-dangerSoft">
                  {modalError}
                </div>
              ) : null}

              <p className="rounded-xl bg-indigoBrand-soft px-3 py-2 text-[11px] font-semibold text-indigoBrand">
                بوابة دفع تجريبية (Mock Paymob) — سيتم تفعيل الكورس فوراً بعد التأكيد.
              </p>

              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="submit"
                  disabled={payBusy}
                  className="btn-emerald min-h-[44px] flex-1 rounded-xl py-2.5 text-sm disabled:opacity-50"
                >
                  {payBusy ? 'جاري التأكيد...' : 'تأكيد الدفع وفتح الكورس'}
                </button>
                <button
                  type="button"
                  onClick={() => setPayingCourse(null)}
                  className="surface-subtle min-h-[44px] rounded-xl px-4 py-2.5 text-sm font-bold text-ink-secondary"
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
