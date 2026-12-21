'use client';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  BarChart3,
  CheckCircle2,
  Download,
  ExternalLink,
  FileCheck2,
  KeyRound,
  Plus,
  Printer,
  QrCode,
  Search,
  Trash2,
  Users,
  Wallet,
} from 'lucide-react';
import type {
  PaymentRecordDTO,
  RevenueSeriesPointDTO,
  TeacherKpisDTO,
  TenantDTO,
} from '@fixflow/shared';
import { apiFetch, formatDateAr, formatEgp, paymentMethodLabel } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Navbar } from '@/components/Navbar';
import { RevenueChart } from '@/components/RevenueChart';
import { QrScanner } from '@/components/QrScanner';
import { MobileBottomNav } from '@/components/MobileBottomNav';

type TabId = 'overview' | 'students' | 'codes' | 'exams' | 'attendance';

interface OverviewResponse {
  tenant: TenantDTO;
  kpis: TeacherKpisDTO;
  revenueSeries: RevenueSeriesPointDTO[];
  recentPayments: PaymentRecordDTO[];
  courses: Array<{
    id: string;
    title: string;
    grade: string;
    priceEgp: number;
    enrollmentsCount: number;
  }>;
}

interface StudentRow {
  id: string;
  name: string;
  phone: string;
  studentCode: string | null;
  grade: string | null;
  enrollmentsCount: number;
  avgExamPct: number | null;
  attendanceRatePct: number | null;
  createdAt: string;
}

interface CodeRow {
  id: string;
  code: string;
  courseId: string;
  courseTitle: string;
  batchLabel: string;
  status: string;
  redeemedByName: string | null;
  redeemedAt: string | null;
  createdAt: string;
}

interface ExamsResponse {
  exams: Array<{
    id: string;
    courseId: string;
    courseTitle: string;
    title: string;
    description: string;
    durationMinutes: number;
    passingScore: number;
    questionsCount: number;
    attemptsCount: number;
    avgPercentage: number;
    passRatePct: number;
  }>;
  recentAttempts: Array<{
    id: string;
    examTitle: string;
    studentName: string;
    studentCode: string | null;
    score: number;
    maxScore: number;
    percentage: number;
    passed: boolean;
    submittedAt: string;
  }>;
}

interface AttendanceResponse {
  sessions: Array<{
    id: string;
    title: string;
    grade: string;
    sessionDate: string;
    location: string;
    presentCount: number;
    lateCount: number;
    absentCount: number;
    totalStudents: number;
  }>;
  records: Array<{
    id: string;
    sessionId: string;
    studentId: string;
    studentName: string;
    studentCode: string | null;
    status: string;
    method: string;
    scannedAt: string;
  }>;
}

interface DraftQuestion {
  questionText: string;
  options: [string, string, string, string];
  correctIdx: number;
  points: number;
}

function emptyDraftQuestion(): DraftQuestion {
  return {
    questionText: '',
    options: ['', '', '', ''],
    correctIdx: 0,
    points: 2,
  };
}

function localTodayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function sanitizeCsvCell(raw: string): string {
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

function isValidTab(v: string | null): v is TabId {
  return v === 'overview' || v === 'students' || v === 'codes' || v === 'exams' || v === 'attendance';
}

function TeacherDashboardContent() {
  const searchParams = useSearchParams();
  const initialTab = searchParams?.get('tab');

  const { user, loading: authLoading, demoLogin } = useAuth();
  const [tab, setTab] = useState<TabId>(isValidTab(initialTab) ? initialTab : 'overview');
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [studentSearch, setStudentSearch] = useState('');
  const [codes, setCodes] = useState<CodeRow[]>([]);
  const [examsData, setExamsData] = useState<ExamsResponse | null>(null);
  const [attendance, setAttendance] = useState<AttendanceResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const autoLoginAttemptedRef = useRef(false);
  const searchAbortRef = useRef<AbortController | null>(null);

  // Batch Code Generator Form
  const [batchCourseId, setBatchCourseId] = useState('');
  const [batchCount, setBatchCount] = useState<string>('5');
  const [batchLabel, setBatchLabel] = useState('دفعة سنتر المعادي الجديدة');
  const [batchPrefix, setBatchPrefix] = useState('PHY');
  const [codeBusy, setCodeBusy] = useState(false);

  // Multi-Question Create Exam Form
  const [examCourseId, setExamCourseId] = useState('');
  const [examTitle, setExamTitle] = useState('');
  const [examDuration, setExamDuration] = useState<string>('15');
  const [draftQuestions, setDraftQuestions] = useState<DraftQuestion[]>([emptyDraftQuestion()]);
  const [examBusy, setExamBusy] = useState(false);

  // Attendance state
  const [selectedSessionId, setSelectedSessionId] = useState('');
  const [newSessionTitle, setNewSessionTitle] = useState('');
  const [newSessionLocation, setNewSessionLocation] = useState('سنتر المعادي — القاعة الرئيسية');
  const [sessionBusy, setSessionBusy] = useState(false);
  const [checkInBusy, setCheckInBusy] = useState(false);
  const [lastCheckedIn, setLastCheckedIn] = useState<{
    studentName: string;
    studentCode: string | null;
    updated?: boolean;
  } | null>(null);

  useEffect(() => {
    if (isValidTab(initialTab)) {
      setTab(initialTab);
    }
  }, [initialTab]);

  const loadAll = useCallback(async (searchQuery = '') => {
    setLoading(true);
    try {
      const studentPath = searchQuery.trim()
        ? `/api/teacher/students?search=${encodeURIComponent(searchQuery.trim())}`
        : '/api/teacher/students';
      const [ov, st, cd, ex, att] = await Promise.all([
        apiFetch<OverviewResponse>('/api/teacher/overview'),
        apiFetch<{ students: StudentRow[] }>(studentPath),
        apiFetch<{ codes: CodeRow[] }>('/api/teacher/codes'),
        apiFetch<ExamsResponse>('/api/teacher/exams'),
        apiFetch<AttendanceResponse>('/api/teacher/attendance'),
      ]);
      setOverview(ov);
      setStudents(st.students);
      setCodes(cd.codes);
      setExamsData(ex);
      setAttendance(att);
      setError(null);

      if (ov.courses[0]) {
        setBatchCourseId((prev) => prev || ov.courses[0].id);
        setExamCourseId((prev) => prev || ov.courses[0].id);
      }
      if (att.sessions[0]) {
        setSelectedSessionId((prev) => prev || att.sessions[0].id);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذر تحميل لوحة المدرس';
      setError(msg);
      setToast({ type: 'err', text: msg });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user || (user.role !== 'teacher' && user.role !== 'assistant')) {
      if (autoLoginAttemptedRef.current) return;
      autoLoginAttemptedRef.current = true;
      void demoLogin('teacher').catch((err) => {
        setError(err instanceof Error ? err.message : 'تعذر تسجيل الدخول كمدرس');
        setLoading(false);
      });
      return;
    }
    autoLoginAttemptedRef.current = false;
    void loadAll();
  }, [authLoading, user, demoLogin, loadAll]);

  // 300ms debounced student search with AbortController
  useEffect(() => {
    if (!overview) return;
    const timer = window.setTimeout(() => {
      searchAbortRef.current?.abort();
      const ctrl = new AbortController();
      searchAbortRef.current = ctrl;
      apiFetch<{ students: StudentRow[] }>(
        `/api/teacher/students?search=${encodeURIComponent(studentSearch.trim())}`,
        { signal: ctrl.signal },
      )
        .then((res) => setStudents(res.students))
        .catch(() => {
          // ignore aborted requests
        });
    }, 300);

    return () => {
      window.clearTimeout(timer);
    };
  }, [studentSearch, overview]);

  async function handleGenerateCodes(e: React.FormEvent) {
    e.preventDefault();
    if (!batchCourseId) return;
    const parsedCount = Math.max(1, Math.min(100, Number(batchCount) || 1));
    setCodeBusy(true);
    setToast(null);
    try {
      const res = await apiFetch<{ codes: CodeRow[] }>('/api/teacher/codes/batch', {
        method: 'POST',
        body: JSON.stringify({
          courseId: batchCourseId,
          count: parsedCount,
          batchLabel: batchLabel.trim() || undefined,
          prefix: batchPrefix.trim() || 'PHY',
        }),
      });
      setCodes((prev) => [...res.codes, ...prev]);
      setToast({ type: 'ok', text: `تم توليد ${res.codes.length} كارت تفعيل جديد وجاهز للطباعة!` });
      await loadAll(studentSearch);
    } catch (err) {
      setToast({
        type: 'err',
        text: err instanceof Error ? err.message : 'فشل توليد الأكواد',
      });
    } finally {
      setCodeBusy(false);
    }
  }

  function exportCodesCsv() {
    const header = 'code,course,batch,status,redeemed_by\n';
    const rows = codes
      .map((c) =>
        [
          sanitizeCsvCell(c.code),
          sanitizeCsvCell(c.courseTitle),
          sanitizeCsvCell(c.batchLabel),
          sanitizeCsvCell(c.status),
          sanitizeCsvCell(c.redeemedByName ?? ''),
        ].join(','),
      )
      .join('\n');
    const blob = new Blob(['\uFEFF' + header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fixflow-activation-codes-${localTodayIso()}.csv`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function handleCreateExam(e: React.FormEvent) {
    e.preventDefault();
    if (!examCourseId || !examTitle.trim()) {
      setToast({ type: 'err', text: 'أكمل اختيار الكورس وعنوان الامتحان' });
      return;
    }

    const builtQuestions: Array<{
      questionText: string;
      options: string[];
      correctOptionIndex: number;
      points: number;
    }> = [];

    for (let qi = 0; qi < draftQuestions.length; qi++) {
      const dq = draftQuestions[qi];
      if (!dq.questionText.trim()) {
        setToast({ type: 'err', text: `أكمل نص السؤال رقم ${qi + 1}` });
        return;
      }
      const nonEmptyWithOrigIdx = dq.options
        .map((text, origIdx) => ({ text: text.trim(), origIdx }))
        .filter((o) => o.text.length > 0);

      if (nonEmptyWithOrigIdx.length < 2) {
        setToast({ type: 'err', text: `أضف اختيارين على الأقل للسؤال رقم ${qi + 1}` });
        return;
      }

      const mappedCorrectIdx = nonEmptyWithOrigIdx.findIndex((o) => o.origIdx === dq.correctIdx);
      if (mappedCorrectIdx === -1) {
        setToast({
          type: 'err',
          text: `الاختيار المحدد كإجابة صحيحة في السؤال ${qi + 1} فارغ — اختر إجابة غير فارغة`,
        });
        return;
      }

      builtQuestions.push({
        questionText: dq.questionText.trim(),
        options: nonEmptyWithOrigIdx.map((o) => o.text),
        correctOptionIndex: mappedCorrectIdx,
        points: dq.points,
      });
    }

    setExamBusy(true);
    setToast(null);
    try {
      await apiFetch('/api/teacher/exams', {
        method: 'POST',
        body: JSON.stringify({
          courseId: examCourseId,
          title: examTitle.trim(),
          durationMinutes: Math.max(2, Math.min(180, Number(examDuration) || 15)),
          passingScore: 60,
          questions: builtQuestions,
        }),
      });
      setExamTitle('');
      setDraftQuestions([emptyDraftQuestion()]);
      setToast({
        type: 'ok',
        text: `تم إنشاء الامتحان (${builtQuestions.length} سؤال) وإضافته للطلاب بنجاح!`,
      });
      await loadAll(studentSearch);
    } catch (err) {
      setToast({
        type: 'err',
        text: err instanceof Error ? err.message : 'فشل إنشاء الامتحان',
      });
    } finally {
      setExamBusy(false);
    }
  }

  async function handleCreateSession(e: React.FormEvent) {
    e.preventDefault();
    if (!newSessionTitle.trim() || sessionBusy) return;
    setSessionBusy(true);
    setToast(null);
    try {
      const res = await apiFetch<{ session: { id: string } }>('/api/teacher/attendance/sessions', {
        method: 'POST',
        body: JSON.stringify({
          title: newSessionTitle.trim(),
          grade: 'الصف الثالث الثانوي',
          sessionDate: localTodayIso(),
          location: newSessionLocation.trim() || 'سنتر المعادي',
        }),
      });
      setNewSessionTitle('');
      setSelectedSessionId(res.session.id);
      setToast({ type: 'ok', text: 'تم فتح حصة حضور جديدة بنجاح!' });
      await loadAll(studentSearch);
    } catch (err) {
      setToast({
        type: 'err',
        text: err instanceof Error ? err.message : 'تعذر إنشاء حصة الحضور',
      });
    } finally {
      setSessionBusy(false);
    }
  }

  const handleCheckIn = useCallback(
    async (studentCode: string, method: 'qr' | 'manual') => {
      if (!selectedSessionId) {
        setToast({ type: 'err', text: 'اختر حصة حضور أولاً' });
        return;
      }
      setCheckInBusy(true);
      setToast(null);
      try {
        const res = await apiFetch<{
          message: string;
          updated?: boolean;
          record?: { studentName: string; studentCode: string | null };
        }>('/api/teacher/attendance/check-in', {
          method: 'POST',
          body: JSON.stringify({
            sessionId: selectedSessionId,
            studentCode,
            method,
            status: 'present',
          }),
        });
        setToast({ type: 'ok', text: res.message });
        if (res.record) {
          setLastCheckedIn({
            studentName: res.record.studentName,
            studentCode: res.record.studentCode,
            updated: res.updated,
          });
        }
        await loadAll(studentSearch);
      } catch (err) {
        setToast({
          type: 'err',
          text: err instanceof Error ? err.message : 'فشل تسجيل الحضور',
        });
      } finally {
        setCheckInBusy(false);
      }
    },
    [selectedSessionId, loadAll, studentSearch],
  );

  const tabs: Array<{ id: TabId; label: string; shortLabel: string; icon: typeof BarChart3 }> = [
    { id: 'overview', label: 'نظرة عامة', shortLabel: 'الرئيسية', icon: BarChart3 },
    { id: 'students', label: 'الطلاب', shortLabel: 'الطلاب', icon: Users },
    { id: 'codes', label: 'كروت الشحن', shortLabel: 'الكروت', icon: KeyRound },
    { id: 'exams', label: 'الامتحانات', shortLabel: 'الامتحانات', icon: FileCheck2 },
    { id: 'attendance', label: 'بوابة QR', shortLabel: 'حضور QR', icon: QrCode },
  ];

  const sessionRecords =
    attendance?.records.filter((r) => r.sessionId === selectedSessionId) ?? [];
  const unusedCodesForPrint = codes.filter((c) => c.status === 'unused');

  return (
    <div className="min-h-screen pb-24 lg:pb-12">
      <Navbar
        mode="tenant"
        tenantOverride={overview?.tenant}
        subtitle="لوحة إدارة المدرس والسناتر (Admin)"
      />

      {/* A4 Cut-Ready Scratch Voucher Print Sheet */}
      <div className="print-only p-6">
        <div className="mb-4 border-b-2 border-black pb-2 text-center">
          <h1 className="text-xl font-black">
            كروت شحن وتفعيل — أكاديمية {overview?.tenant.name ?? 'المدرس'}
          </h1>
          <p className="text-xs">
            إجمالي الكروت المتاحة للطباعة: {unusedCodesForPrint.length} كارت • كل كود صالح لطالب واحد فقط
          </p>
        </div>
        <div className="voucher-print-grid">
          {unusedCodesForPrint.map((c) => (
            <div key={c.id} className="voucher-card">
              <div className="flex items-center justify-between text-xs font-bold">
                <span>أكاديمية {overview?.tenant.name}</span>
                <span>{c.batchLabel}</span>
              </div>
              <p className="mt-1 text-sm font-black">{c.courseTitle}</p>
              <p
                className="mt-2 rounded border border-black bg-gray-100 py-1.5 text-center font-mono text-base font-black tracking-widest"
                dir="ltr"
              >
                {c.code}
              </p>
              <p className="mt-1.5 text-[10px]">
                اشحن الكود من حساب الطالب على المنصة • كود صالح للاستخدام مرة واحدة
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Main Screen Workspace */}
      <div className="no-print mx-auto max-w-7xl px-3 pt-5 sm:px-4 sm:pt-6">
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Desktop Right-Anchored RTL Admin Sidebar */}
          <aside className="hidden lg:col-span-3 lg:block">
            <div className="surface-card sticky top-20 space-y-2 rounded-3xl p-4">
              <div className="mb-3 border-b border-line-subtle pb-3">
                <p className="text-sm font-extrabold text-ink-primary">
                  {overview?.tenant.name ?? 'لوحة الإدارة'}
                </p>
                <p className="text-[11px] text-ink-secondary">لوحة تحكم المدرس (Admin)</p>
              </div>

              {tabs.map((t) => {
                const Icon = t.icon;
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-right text-sm font-extrabold transition ${
                      active
                        ? 'border border-indigoBrand/40 bg-indigoBrand-soft text-indigoBrand'
                        : 'text-ink-secondary hover:bg-surface-2 hover:text-ink-primary'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{t.label}</span>
                  </button>
                );
              })}

              {overview ? (
                <div className="space-y-2 border-t border-line-subtle pt-3">
                  <Link
                    href={`/t/${overview.tenant.slug}`}
                    className="surface-subtle flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-bold text-ink-primary transition hover:border-goldPrestige"
                  >
                    <span>معاينة موقع الطلاب</span>
                    <ExternalLink className="h-3.5 w-3.5 text-goldPrestige" />
                  </Link>
                  <div className="surface-subtle rounded-2xl p-3 text-xs">
                    <p className="font-extrabold text-emeraldAction">● المنصة نشطة</p>
                    <p className="mt-1 text-ink-secondary">
                      {overview.kpis.unusedCodesCount} كارت شحن جاهز للطباعة
                    </p>
                  </div>
                </div>
              ) : null}
            </div>
          </aside>

          {/* Main Workspace Area */}
          <main className="min-w-0 space-y-5 lg:col-span-9">
            {toast ? (
              <div
                className={`rounded-2xl border px-4 py-3 text-xs font-bold sm:text-sm ${
                  toast.type === 'ok'
                    ? 'border-emeraldAction/40 bg-emeraldAction-soft text-emeraldAction'
                    : 'border-dangerSoft/40 bg-dangerSoft-soft text-dangerSoft'
                }`}
              >
                {toast.text}
              </div>
            ) : null}

            {loading && !overview ? (
              <div className="surface-card rounded-3xl p-8 text-center text-sm text-ink-secondary">
                جاري تحميل بيانات المنصة...
              </div>
            ) : error && !overview ? (
              <div className="surface-card rounded-3xl p-8 text-center">
                <p className="text-sm font-bold text-dangerSoft">{error}</p>
                <button
                  type="button"
                  onClick={() => void loadAll()}
                  className="btn-emerald mt-4 rounded-xl px-5 py-2 text-sm"
                >
                  إعادة المحاولة
                </button>
              </div>
            ) : !overview ? null : (
              <>
                {/* OVERVIEW TAB */}
                {tab === 'overview' ? (
                  <div className="space-y-5 sm:space-y-6">
                    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
                      <div className="surface-card rounded-2xl p-4 sm:p-5">
                        <div className="flex items-center justify-between text-[11px] font-bold text-ink-secondary sm:text-xs">
                          <span>إجمالي الإيرادات</span>
                          <Wallet className="h-4 w-4 shrink-0 text-goldPrestige" />
                        </div>
                        <p className="mt-2 text-lg font-extrabold text-goldPrestige sm:text-2xl">
                          {formatEgp(overview.kpis.totalRevenueEgp)}
                        </p>
                        <p className="mt-1 text-[11px] text-ink-secondary">
                          {overview.kpis.unusedCodesCount} كارت متاح
                        </p>
                      </div>

                      <div className="surface-card rounded-2xl p-4 sm:p-5">
                        <div className="flex items-center justify-between text-[11px] font-bold text-ink-secondary sm:text-xs">
                          <span>إجمالي الطلاب</span>
                          <Users className="h-4 w-4 shrink-0 text-indigoBrand" />
                        </div>
                        <p className="mt-2 text-lg font-extrabold text-ink-primary sm:text-2xl">
                          {overview.kpis.totalStudents}
                        </p>
                        <p className="mt-1 text-[11px] font-bold text-emeraldAction">
                          طلاب نشطون
                        </p>
                      </div>

                      <div className="surface-card rounded-2xl p-4 sm:p-5">
                        <div className="flex items-center justify-between text-[11px] font-bold text-ink-secondary sm:text-xs">
                          <span>الاشتراكات</span>
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emeraldAction" />
                        </div>
                        <p className="mt-2 text-lg font-extrabold text-ink-primary sm:text-2xl">
                          {overview.kpis.activeEnrollments}
                        </p>
                        <p className="mt-1 text-[11px] text-ink-secondary">
                          عبر {overview.courses.length} فصول
                        </p>
                      </div>

                      <div className="surface-card rounded-2xl p-4 sm:p-5">
                        <div className="flex items-center justify-between text-[11px] font-bold text-ink-secondary sm:text-xs">
                          <span>حضور السنتر</span>
                          <QrCode className="h-4 w-4 shrink-0 text-emeraldAction" />
                        </div>
                        <p
                          className="mt-2 font-mono text-lg font-extrabold text-emeraldAction sm:text-2xl"
                          dir="ltr"
                        >
                          {overview.kpis.attendanceRatePct}%
                        </p>
                        <p className="mt-1 text-[11px] text-ink-secondary">مسجلة عبر QR</p>
                      </div>
                    </div>

                    <RevenueChart data={overview.revenueSeries} />

                    <div className="grid gap-5 xl:grid-cols-12">
                      {/* Recent Payments: Desktop Table + Mobile Cards */}
                      <div className="surface-card rounded-2xl p-4 sm:p-5 xl:col-span-8">
                        <h2 className="mb-4 text-sm font-extrabold text-ink-primary sm:text-base">
                          أحدث عمليات الدفع والتفعيل
                        </h2>

                        <div className="space-y-2.5 md:hidden">
                          {overview.recentPayments.map((p) => (
                            <div key={p.id} className="surface-subtle rounded-xl p-3 text-xs">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-extrabold text-ink-primary">
                                  {p.studentName}
                                </span>
                                <span className="font-extrabold text-emeraldAction">
                                  {formatEgp(p.amountEgp)}
                                </span>
                              </div>
                              <p className="mt-1 truncate text-ink-secondary">{p.courseTitle}</p>
                              <div className="mt-2 flex items-center justify-between text-[11px]">
                                <span className="rounded-lg bg-indigoBrand-soft px-2 py-0.5 font-bold text-indigoBrand">
                                  {paymentMethodLabel(p.method)}
                                </span>
                                <span className="text-ink-muted">{formatDateAr(p.paidAt)}</span>
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="hidden overflow-x-auto md:block">
                          <table className="w-full text-right text-xs">
                            <thead className="border-b border-line-subtle text-ink-secondary">
                              <tr>
                                <th className="pb-2.5">الطالب</th>
                                <th className="pb-2.5">الكورس</th>
                                <th className="pb-2.5">الطريقة</th>
                                <th className="pb-2.5">المبلغ</th>
                                <th className="pb-2.5">التاريخ</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-line-subtle">
                              {overview.recentPayments.map((p) => (
                                <tr key={p.id}>
                                  <td className="py-2.5 font-bold text-ink-primary">
                                    {p.studentName}{' '}
                                    <span className="font-mono text-[10px] text-ink-muted" dir="ltr">
                                      {p.studentCode}
                                    </span>
                                  </td>
                                  <td className="py-2.5 text-ink-secondary">{p.courseTitle}</td>
                                  <td className="py-2.5">
                                    <span className="rounded-lg bg-indigoBrand-soft px-2 py-0.5 text-[11px] font-bold text-indigoBrand">
                                      {paymentMethodLabel(p.method)}
                                    </span>
                                  </td>
                                  <td className="py-2.5 font-extrabold text-emeraldAction">
                                    {formatEgp(p.amountEgp)}
                                  </td>
                                  <td className="py-2.5 text-ink-muted">{formatDateAr(p.paidAt)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* Courses Management Summary */}
                      <div className="surface-card rounded-2xl p-4 sm:p-5 xl:col-span-4">
                        <h2 className="mb-4 text-sm font-extrabold text-ink-primary sm:text-base">
                          كورساتك والاشتراكات
                        </h2>
                        <div className="space-y-3">
                          {overview.courses.map((c) => (
                            <div key={c.id} className="surface-subtle rounded-xl p-3.5">
                              <p className="text-xs font-extrabold text-ink-primary">{c.title}</p>
                              <div className="mt-2 flex items-center justify-between text-xs">
                                <span className="font-bold text-goldPrestige">
                                  {formatEgp(c.priceEgp)}
                                </span>
                                <span className="font-bold text-emeraldAction">
                                  {c.enrollmentsCount} مشترك
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setBatchCourseId(c.id);
                                  setTab('codes');
                                }}
                                className="mt-2.5 w-full rounded-lg bg-indigoBrand-soft py-1.5 text-[11px] font-extrabold text-indigoBrand transition hover:opacity-85"
                              >
                                توليد كروت شحن لهذا الفصل
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : null}

                {/* STUDENTS TAB */}
                {tab === 'students' ? (
                  <div className="surface-card rounded-2xl p-4 sm:p-5">
                    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <h2 className="text-base font-extrabold text-ink-primary sm:text-lg">
                        سجل الطلاب ({students.length})
                      </h2>
                      <div className="relative w-full sm:max-w-xs">
                        <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                        <input
                          type="text"
                          value={studentSearch}
                          onChange={(e) => setStudentSearch(e.target.value)}
                          placeholder="ابحث بالاسم أو الهاتف أو الكود..."
                          className="input-field w-full rounded-xl py-2.5 pl-3 pr-9 text-xs"
                        />
                      </div>
                    </div>

                    {students.length === 0 ? (
                      <p className="surface-subtle rounded-xl p-6 text-center text-xs text-ink-secondary">
                        لا يوجد طلاب مطابقون للبحث.
                      </p>
                    ) : (
                      <>
                        {/* Mobile Cards */}
                        <div className="space-y-2.5 md:hidden">
                          {students.map((s) => (
                            <div key={s.id} className="surface-subtle rounded-xl p-3.5 text-xs">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-extrabold text-ink-primary">{s.name}</span>
                                <span className="font-mono font-extrabold text-indigoBrand" dir="ltr">
                                  {s.studentCode}
                                </span>
                              </div>
                              <p className="mt-1 font-mono text-[11px] text-ink-secondary" dir="ltr">
                                {s.phone}
                              </p>
                              <div className="mt-2.5 flex flex-wrap gap-2 text-[11px] font-bold">
                                <span className="rounded-full bg-surface-1 px-2.5 py-0.5 text-ink-primary">
                                  {s.enrollmentsCount} كورسات
                                </span>
                                {s.avgExamPct !== null ? (
                                  <span className="rounded-full bg-indigoBrand-soft px-2.5 py-0.5 text-indigoBrand">
                                    امتحانات: {s.avgExamPct}%
                                  </span>
                                ) : null}
                                {s.attendanceRatePct !== null ? (
                                  <span className="rounded-full bg-emeraldAction-soft px-2.5 py-0.5 text-emeraldAction">
                                    حضور: {s.attendanceRatePct}%
                                  </span>
                                ) : null}
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Desktop Table */}
                        <div className="hidden overflow-x-auto md:block">
                          <table className="w-full text-right text-xs">
                            <thead className="border-b border-line-subtle text-ink-secondary">
                              <tr>
                                <th className="pb-2.5">الكود</th>
                                <th className="pb-2.5">الاسم</th>
                                <th className="pb-2.5">الهاتف</th>
                                <th className="pb-2.5">الكورسات</th>
                                <th className="pb-2.5">متوسط الامتحانات</th>
                                <th className="pb-2.5">نسبة الحضور</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-line-subtle">
                              {students.map((s) => (
                                <tr key={s.id}>
                                  <td className="py-3 font-mono font-extrabold text-indigoBrand" dir="ltr">
                                    {s.studentCode}
                                  </td>
                                  <td className="py-3 font-bold text-ink-primary">{s.name}</td>
                                  <td className="py-3 font-mono text-ink-secondary" dir="ltr">
                                    {s.phone}
                                  </td>
                                  <td className="py-3 font-bold text-ink-primary">
                                    {s.enrollmentsCount}
                                  </td>
                                  <td className="py-3">
                                    {s.avgExamPct !== null ? (
                                      <span className="rounded-full bg-indigoBrand-soft px-2.5 py-0.5 font-extrabold text-indigoBrand">
                                        {s.avgExamPct}%
                                      </span>
                                    ) : (
                                      <span className="text-ink-muted">—</span>
                                    )}
                                  </td>
                                  <td className="py-3">
                                    {s.attendanceRatePct !== null ? (
                                      <span className="rounded-full bg-emeraldAction-soft px-2.5 py-0.5 font-extrabold text-emeraldAction">
                                        {s.attendanceRatePct}%
                                      </span>
                                    ) : (
                                      <span className="text-ink-muted">—</span>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </>
                    )}
                  </div>
                ) : null}

                {/* ACTIVATION CODES TAB */}
                {tab === 'codes' ? (
                  <div className="space-y-5">
                    <div className="surface-card rounded-2xl p-4 sm:p-5">
                      <h2 className="mb-4 flex items-center gap-2 text-sm font-extrabold text-ink-primary sm:text-base">
                        <Plus className="h-4 w-4 text-emeraldAction" />
                        توليد دفعة كروت شحن للسناتر والمكتبات
                      </h2>
                      <form
                        onSubmit={(e) => void handleGenerateCodes(e)}
                        className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5"
                      >
                        <select
                          value={batchCourseId}
                          onChange={(e) => setBatchCourseId(e.target.value)}
                          className="input-field rounded-xl px-3 py-2.5 text-xs sm:col-span-2"
                        >
                          {overview.courses.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.title}
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          min={1}
                          max={100}
                          value={batchCount}
                          onChange={(e) => setBatchCount(e.target.value)}
                          placeholder="العدد (1-100)"
                          className="input-field rounded-xl px-3 py-2.5 text-xs"
                        />
                        <input
                          type="text"
                          value={batchLabel}
                          onChange={(e) => setBatchLabel(e.target.value)}
                          placeholder="اسم الدفعة / السنتر"
                          className="input-field rounded-xl px-3 py-2.5 text-xs"
                        />
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={batchPrefix}
                            onChange={(e) => setBatchPrefix(e.target.value)}
                            placeholder="بادئة"
                            dir="ltr"
                            className="input-field w-20 shrink-0 rounded-xl px-2.5 py-2.5 text-center font-mono text-xs"
                          />
                          <button
                            type="submit"
                            disabled={codeBusy}
                            className="btn-emerald flex-1 rounded-xl px-4 py-2.5 text-xs disabled:opacity-50"
                          >
                            {codeBusy ? 'جاري...' : 'توليد'}
                          </button>
                        </div>
                      </form>
                    </div>

                    <div className="surface-card rounded-2xl p-4 sm:p-5">
                      <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                        <div>
                          <h2 className="text-sm font-extrabold text-ink-primary sm:text-base">
                            كروت وأكواد التفعيل ({codes.length})
                          </h2>
                          <p className="text-[11px] text-ink-secondary">
                            طباعة A4 تنتج كروت مقصوصة وجاهزة للتوزيع في السناتر
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={exportCodesCsv}
                            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-indigoBrand/40 bg-indigoBrand-soft px-3 py-2 text-xs font-bold text-indigoBrand sm:flex-none"
                          >
                            <Download className="h-3.5 w-3.5" />
                            تصدير CSV
                          </button>
                          <button
                            type="button"
                            onClick={() => window.print()}
                            className="btn-emerald inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:flex-none"
                          >
                            <Printer className="h-3.5 w-3.5" />
                            طباعة كروت A4 ({unusedCodesForPrint.length})
                          </button>
                        </div>
                      </div>

                      {/* Mobile Cards */}
                      <div className="space-y-2.5 md:hidden">
                        {codes.map((c) => (
                          <div key={c.id} className="surface-subtle rounded-xl p-3.5 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono font-extrabold text-goldPrestige" dir="ltr">
                                {c.code}
                              </span>
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                                  c.status === 'unused'
                                    ? 'bg-emeraldAction-soft text-emeraldAction'
                                    : 'bg-surface-1 text-ink-muted'
                                }`}
                              >
                                {c.status === 'unused' ? 'متاح' : 'مستخدم'}
                              </span>
                            </div>
                            <p className="mt-1 font-bold text-ink-primary">{c.courseTitle}</p>
                            <div className="mt-1.5 flex items-center justify-between text-[11px] text-ink-secondary">
                              <span>{c.batchLabel}</span>
                              <span>{c.redeemedByName ?? 'لم يُستخدم بعد'}</span>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Desktop Table */}
                      <div className="hidden overflow-x-auto md:block">
                        <table className="w-full text-right text-xs">
                          <thead className="border-b border-line-subtle text-ink-secondary">
                            <tr>
                              <th className="pb-2.5">الكود</th>
                              <th className="pb-2.5">الكورس</th>
                              <th className="pb-2.5">الدفعة</th>
                              <th className="pb-2.5">الحالة</th>
                              <th className="pb-2.5">المستخدم</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-line-subtle">
                            {codes.map((c) => (
                              <tr key={c.id}>
                                <td className="py-2.5 font-mono font-extrabold text-goldPrestige" dir="ltr">
                                  {c.code}
                                </td>
                                <td className="py-2.5 text-ink-primary">{c.courseTitle}</td>
                                <td className="py-2.5 text-ink-secondary">{c.batchLabel}</td>
                                <td className="py-2.5">
                                  <span
                                    className={`rounded-full px-2.5 py-0.5 font-extrabold ${
                                      c.status === 'unused'
                                        ? 'bg-emeraldAction-soft text-emeraldAction'
                                        : 'bg-surface-2 text-ink-muted'
                                    }`}
                                  >
                                    {c.status === 'unused' ? 'متاح' : 'مستخدم'}
                                  </span>
                                </td>
                                <td className="py-2.5 text-ink-secondary">
                                  {c.redeemedByName ?? '—'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                ) : null}

                {/* EXAMS TAB */}
                {tab === 'exams' && examsData ? (
                  <div className="grid gap-5 xl:grid-cols-12">
                    <div className="space-y-5 xl:col-span-7">
                      <div className="surface-card rounded-2xl p-4 sm:p-5">
                        <h2 className="mb-4 text-sm font-extrabold text-ink-primary sm:text-base">
                          الامتحانات الحالية ({examsData.exams.length})
                        </h2>
                        <div className="space-y-3">
                          {examsData.exams.map((ex) => (
                            <div key={ex.id} className="surface-subtle rounded-xl p-4">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="text-sm font-extrabold text-ink-primary">{ex.title}</p>
                                <span className="rounded-full bg-indigoBrand-soft px-2.5 py-0.5 text-xs font-extrabold text-indigoBrand">
                                  متوسط: {ex.avgPercentage}%
                                </span>
                              </div>
                              <p className="mt-1 text-xs text-ink-secondary">
                                {ex.courseTitle} • {ex.questionsCount} أسئلة • {ex.attemptsCount}{' '}
                                محاولة • نجاح {ex.passRatePct}%
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="surface-card rounded-2xl p-4 sm:p-5">
                        <h2 className="mb-4 text-sm font-extrabold text-ink-primary sm:text-base">
                          أحدث نتائج الطلاب
                        </h2>
                        <div className="space-y-2.5 md:hidden">
                          {examsData.recentAttempts.map((a) => (
                            <div key={a.id} className="surface-subtle rounded-xl p-3 text-xs">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-extrabold text-ink-primary">{a.studentName}</span>
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                                    a.passed
                                      ? 'bg-emeraldAction-soft text-emeraldAction'
                                      : 'bg-dangerSoft-soft text-dangerSoft'
                                  }`}
                                >
                                  {a.score}/{a.maxScore} ({a.percentage}%)
                                </span>
                              </div>
                              <p className="mt-1 text-ink-secondary">{a.examTitle}</p>
                            </div>
                          ))}
                        </div>

                        <div className="hidden overflow-x-auto md:block">
                          <table className="w-full text-right text-xs">
                            <thead className="border-b border-line-subtle text-ink-secondary">
                              <tr>
                                <th className="pb-2">الطالب</th>
                                <th className="pb-2">الامتحان</th>
                                <th className="pb-2">الدرجة</th>
                                <th className="pb-2">الحالة</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-line-subtle">
                              {examsData.recentAttempts.map((a) => (
                                <tr key={a.id}>
                                  <td className="py-2.5 font-bold text-ink-primary">
                                    {a.studentName}
                                  </td>
                                  <td className="py-2.5 text-ink-secondary">{a.examTitle}</td>
                                  <td className="py-2.5 font-mono font-bold text-indigoBrand" dir="ltr">
                                    {a.score}/{a.maxScore} ({a.percentage}%)
                                  </td>
                                  <td className="py-2.5">
                                    <span
                                      className={`rounded-full px-2 py-0.5 font-extrabold ${
                                        a.passed
                                          ? 'bg-emeraldAction-soft text-emeraldAction'
                                          : 'bg-dangerSoft-soft text-dangerSoft'
                                      }`}
                                    >
                                      {a.passed ? 'ناجح' : 'راسب'}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>

                    {/* Multi-Question Exam Builder */}
                    <div className="surface-card h-fit rounded-2xl p-4 sm:p-5 xl:col-span-5">
                      <h2 className="mb-4 flex items-center gap-1.5 text-sm font-extrabold text-ink-primary sm:text-base">
                        <Plus className="h-4 w-4 text-emeraldAction" />
                        إنشاء امتحان اختيار من متعدد
                      </h2>
                      <form onSubmit={(e) => void handleCreateExam(e)} className="space-y-3 text-xs">
                        <div>
                          <label className="mb-1 block font-bold text-ink-secondary">الكورس</label>
                          <select
                            value={examCourseId}
                            onChange={(e) => setExamCourseId(e.target.value)}
                            className="input-field w-full rounded-xl px-3 py-2.5"
                          >
                            {overview.courses.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.title}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                          <div className="sm:col-span-2">
                            <label className="mb-1 block font-bold text-ink-secondary">
                              عنوان الامتحان
                            </label>
                            <input
                              type="text"
                              value={examTitle}
                              onChange={(e) => setExamTitle(e.target.value)}
                              placeholder="مثال: اختبار على الفيض المغناطيسي"
                              className="input-field w-full rounded-xl px-3 py-2.5"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block font-bold text-ink-secondary">
                              المدة (دقيقة)
                            </label>
                            <input
                              type="number"
                              min={2}
                              max={180}
                              value={examDuration}
                              onChange={(e) => setExamDuration(e.target.value)}
                              className="input-field w-full rounded-xl px-3 py-2.5"
                            />
                          </div>
                        </div>

                        <div className="space-y-3">
                          {draftQuestions.map((dq, qIndex) => (
                            <div key={qIndex} className="surface-subtle space-y-2 rounded-xl p-3">
                              <div className="flex items-center justify-between">
                                <span className="font-extrabold text-indigoBrand">
                                  السؤال {qIndex + 1}
                                </span>
                                {draftQuestions.length > 1 ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setDraftQuestions((prev) =>
                                        prev.filter((_, i) => i !== qIndex),
                                      )
                                    }
                                    className="inline-flex items-center gap-1 text-[11px] font-bold text-dangerSoft"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                    حذف
                                  </button>
                                ) : null}
                              </div>
                              <textarea
                                rows={2}
                                value={dq.questionText}
                                onChange={(e) =>
                                  setDraftQuestions((prev) =>
                                    prev.map((item, i) =>
                                      i === qIndex
                                        ? { ...item, questionText: e.target.value }
                                        : item,
                                    ),
                                  )
                                }
                                placeholder="اكتب نص السؤال هنا..."
                                className="input-field w-full rounded-xl px-3 py-2"
                              />
                              <div className="space-y-1.5">
                                <span className="block text-[11px] text-ink-secondary">
                                  الاختيارات (حدّد الإجابة الصحيحة):
                                </span>
                                {dq.options.map((opt, oIdx) => (
                                  <div key={oIdx} className="flex items-center gap-2">
                                    <input
                                      type="radio"
                                      name={`correctOpt-${qIndex}`}
                                      checked={dq.correctIdx === oIdx}
                                      onChange={() =>
                                        setDraftQuestions((prev) =>
                                          prev.map((item, i) =>
                                            i === qIndex ? { ...item, correctIdx: oIdx } : item,
                                          ),
                                        )
                                      }
                                    />
                                    <input
                                      type="text"
                                      value={opt}
                                      onChange={(e) =>
                                        setDraftQuestions((prev) =>
                                          prev.map((item, i) => {
                                            if (i !== qIndex) return item;
                                            const nextOpts = [...item.options] as [
                                              string,
                                              string,
                                              string,
                                              string,
                                            ];
                                            nextOpts[oIdx] = e.target.value;
                                            return { ...item, options: nextOpts };
                                          }),
                                        )
                                      }
                                      placeholder={`الاختيار ${oIdx + 1}`}
                                      className="input-field flex-1 rounded-lg px-2.5 py-2"
                                    />
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setDraftQuestions((prev) => [...prev, emptyDraftQuestion()])
                          }
                          className="surface-subtle flex w-full items-center justify-center gap-1 rounded-xl py-2.5 font-bold text-indigoBrand"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          إضافة سؤال آخر
                        </button>

                        <button
                          type="submit"
                          disabled={examBusy}
                          className="btn-emerald w-full rounded-xl py-2.5 text-xs disabled:opacity-50"
                        >
                          {examBusy
                            ? 'جاري الحفظ...'
                            : `نشر الامتحان (${draftQuestions.length} سؤال)`}
                        </button>
                      </form>
                    </div>
                  </div>
                ) : null}

                {/* ATTENDANCE TAB */}
                {tab === 'attendance' && attendance ? (
                  <div className="grid gap-5 xl:grid-cols-12">
                    <div className="space-y-5 xl:col-span-5">
                      <div className="surface-card rounded-2xl p-4 sm:p-5">
                        <h2 className="mb-3 text-sm font-extrabold text-ink-primary sm:text-base">
                          اختر حصة الحضور
                        </h2>
                        <select
                          value={selectedSessionId}
                          onChange={(e) => {
                            setSelectedSessionId(e.target.value);
                            setLastCheckedIn(null);
                          }}
                          className="input-field w-full rounded-xl px-3 py-2.5 text-xs"
                        >
                          {attendance.sessions.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.sessionDate} — {s.title} ({s.presentCount + s.lateCount}/
                              {s.totalStudents})
                            </option>
                          ))}
                        </select>

                        <div className="mt-5 border-t border-line-subtle pt-4">
                          <QrScanner
                            onScanCode={handleCheckIn}
                            disabled={checkInBusy}
                            lastCheckedIn={lastCheckedIn}
                          />
                        </div>
                      </div>

                      <div className="surface-card rounded-2xl p-4 sm:p-5">
                        <h3 className="mb-3 text-sm font-extrabold text-ink-primary">
                          فتح حصة حضور جديدة اليوم
                        </h3>
                        <form
                          onSubmit={(e) => void handleCreateSession(e)}
                          className="space-y-2.5 text-xs"
                        >
                          <input
                            type="text"
                            value={newSessionTitle}
                            onChange={(e) => setNewSessionTitle(e.target.value)}
                            placeholder="عنوان الحصة (مثال: مراجعة الفصل الثاني)"
                            className="input-field w-full rounded-xl px-3 py-2.5"
                          />
                          <input
                            type="text"
                            value={newSessionLocation}
                            onChange={(e) => setNewSessionLocation(e.target.value)}
                            placeholder="مكان السنتر / القاعة"
                            className="input-field w-full rounded-xl px-3 py-2.5"
                          />
                          <button
                            type="submit"
                            disabled={sessionBusy || !newSessionTitle.trim()}
                            className="btn-indigo w-full rounded-xl py-2.5 disabled:opacity-50"
                          >
                            {sessionBusy ? 'جاري الإنشاء...' : 'إنشاء الحصة'}
                          </button>
                        </form>
                      </div>
                    </div>

                    <div className="surface-card rounded-2xl p-4 sm:p-5 xl:col-span-7">
                      <h2 className="mb-4 text-sm font-extrabold text-ink-primary sm:text-base">
                        كشف حضور الحصة المختارة ({sessionRecords.length} سجل)
                      </h2>

                      {sessionRecords.length === 0 ? (
                        <p className="surface-subtle rounded-xl p-6 text-center text-xs text-ink-secondary">
                          لم يُسجّل أي طالب في هذه الحصة بعد — امسح كارت QR لبدء التسجيل.
                        </p>
                      ) : (
                        <>
                          <div className="space-y-2 md:hidden">
                            {sessionRecords.map((r) => (
                              <div
                                key={r.id}
                                className="surface-subtle flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-xs"
                              >
                                <div className="min-w-0">
                                  <p className="truncate font-bold text-ink-primary">
                                    {r.studentName}
                                  </p>
                                  <p className="font-mono text-[11px] text-ink-secondary" dir="ltr">
                                    {r.studentCode} • {r.method === 'qr' ? 'QR' : 'يدوي'}
                                  </p>
                                </div>
                                <span
                                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                                    r.status === 'present'
                                      ? 'bg-emeraldAction-soft text-emeraldAction'
                                      : r.status === 'late'
                                        ? 'bg-goldPrestige-soft text-goldPrestige'
                                        : 'bg-dangerSoft-soft text-dangerSoft'
                                  }`}
                                >
                                  {r.status === 'present'
                                    ? 'حاضر ✓'
                                    : r.status === 'late'
                                      ? 'متأخر'
                                      : 'غائب'}
                                </span>
                              </div>
                            ))}
                          </div>

                          <div className="hidden overflow-x-auto md:block">
                            <table className="w-full text-right text-xs">
                              <thead className="border-b border-line-subtle text-ink-secondary">
                                <tr>
                                  <th className="pb-2">الكود</th>
                                  <th className="pb-2">الطالب</th>
                                  <th className="pb-2">الطريقة</th>
                                  <th className="pb-2">الحالة</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-line-subtle">
                                {sessionRecords.map((r) => (
                                  <tr key={r.id}>
                                    <td
                                      className="py-2.5 font-mono font-extrabold text-indigoBrand"
                                      dir="ltr"
                                    >
                                      {r.studentCode}
                                    </td>
                                    <td className="py-2.5 font-bold text-ink-primary">
                                      {r.studentName}
                                    </td>
                                    <td className="py-2.5 text-ink-secondary">
                                      {r.method === 'qr' ? 'مسح QR' : 'يدوي'}
                                    </td>
                                    <td className="py-2.5">
                                      <span
                                        className={`rounded-full px-2.5 py-0.5 font-extrabold ${
                                          r.status === 'present'
                                            ? 'bg-emeraldAction-soft text-emeraldAction'
                                            : r.status === 'late'
                                              ? 'bg-goldPrestige-soft text-goldPrestige'
                                              : 'bg-dangerSoft-soft text-dangerSoft'
                                        }`}
                                      >
                                        {r.status === 'present'
                                          ? 'حاضر ✓'
                                          : r.status === 'late'
                                            ? 'متأخر'
                                            : 'غائب'}
                                      </span>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                ) : null}
              </>
            )}
          </main>
        </div>
      </div>

      {/* Real Native-App Mobile Bottom Navigation Bar */}
      <MobileBottomNav
        items={tabs.map((t) => ({
          id: t.id,
          label: t.shortLabel,
          icon: t.icon,
          active: tab === t.id,
          onClick: () => {
            setTab(t.id);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          },
        }))}
      />
    </div>
  );
}

export default function TeacherDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen p-10 text-center text-sm text-ink-secondary">
          جاري تحميل لوحة الإدارة...
        </div>
      }
    >
      <TeacherDashboardContent />
    </Suspense>
  );
}
