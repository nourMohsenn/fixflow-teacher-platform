'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Download,
  FileCheck2,
  KeyRound,
  Plus,
  Printer,
  QrCode,
  Search,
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

export default function TeacherDashboardPage() {
  const { user, loading: authLoading, demoLogin } = useAuth();
  const [tab, setTab] = useState<TabId>('overview');
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [studentSearch, setStudentSearch] = useState('');
  const [codes, setCodes] = useState<CodeRow[]>([]);
  const [examsData, setExamsData] = useState<ExamsResponse | null>(null);
  const [attendance, setAttendance] = useState<AttendanceResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Batch Code Generator Form
  const [batchCourseId, setBatchCourseId] = useState('');
  const [batchCount, setBatchCount] = useState(5);
  const [batchLabel, setBatchLabel] = useState('دفعة سنتر المعادي الجديدة');
  const [batchPrefix, setBatchPrefix] = useState('PHY');
  const [codeBusy, setCodeBusy] = useState(false);

  // Create Exam Form
  const [examCourseId, setExamCourseId] = useState('');
  const [examTitle, setExamTitle] = useState('');
  const [examDuration, setExamDuration] = useState(15);
  const [qText, setQText] = useState('');
  const [qOpts, setQOpts] = useState(['', '', '', '']);
  const [qCorrect, setQCorrect] = useState(0);
  const [examBusy, setExamBusy] = useState(false);

  // Attendance state
  const [selectedSessionId, setSelectedSessionId] = useState('');
  const [newSessionTitle, setNewSessionTitle] = useState('');
  const [newSessionLocation, setNewSessionLocation] = useState('سنتر المعادي — القاعة الرئيسية');
  const [checkInBusy, setCheckInBusy] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [ov, st, cd, ex, att] = await Promise.all([
        apiFetch<OverviewResponse>('/api/teacher/overview'),
        apiFetch<{ students: StudentRow[] }>('/api/teacher/students'),
        apiFetch<{ codes: CodeRow[] }>('/api/teacher/codes'),
        apiFetch<ExamsResponse>('/api/teacher/exams'),
        apiFetch<AttendanceResponse>('/api/teacher/attendance'),
      ]);
      setOverview(ov);
      setStudents(st.students);
      setCodes(cd.codes);
      setExamsData(ex);
      setAttendance(att);

      if (ov.courses[0]) {
        setBatchCourseId((prev) => prev || ov.courses[0].id);
        setExamCourseId((prev) => prev || ov.courses[0].id);
      }
      if (att.sessions[0]) {
        setSelectedSessionId((prev) => prev || att.sessions[0].id);
      }
    } catch (err) {
      setToast({
        type: 'err',
        text: err instanceof Error ? err.message : 'تعذر تحميل لوحة المدرس',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user || (user.role !== 'teacher' && user.role !== 'assistant')) {
      void demoLogin('teacher').then(() => loadAll());
      return;
    }
    void loadAll();
  }, [authLoading, user, demoLogin, loadAll]);

  async function handleSearchStudents(q: string) {
    setStudentSearch(q);
    try {
      const res = await apiFetch<{ students: StudentRow[] }>(
        `/api/teacher/students?search=${encodeURIComponent(q)}`,
      );
      setStudents(res.students);
    } catch {
      // ignore transient search error
    }
  }

  async function handleGenerateCodes(e: React.FormEvent) {
    e.preventDefault();
    if (!batchCourseId) return;
    setCodeBusy(true);
    setToast(null);
    try {
      const res = await apiFetch<{ codes: CodeRow[] }>('/api/teacher/codes/batch', {
        method: 'POST',
        body: JSON.stringify({
          courseId: batchCourseId,
          count: Number(batchCount),
          batchLabel,
          prefix: batchPrefix,
        }),
      });
      setCodes((prev) => [...res.codes, ...prev]);
      setToast({ type: 'ok', text: `تم توليد ${res.codes.length} كود تفعيل جديد بنجاح!` });
      void loadAll();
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
      .map(
        (c) =>
          `"${c.code}","${c.courseTitle.replace(/"/g, '""')}","${c.batchLabel.replace(/"/g, '""')}","${c.status}","${(c.redeemedByName ?? '').replace(/"/g, '""')}"`,
      )
      .join('\n');
    const blob = new Blob(['\uFEFF' + header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fixflow-activation-codes-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleCreateExam(e: React.FormEvent) {
    e.preventDefault();
    const cleanedOpts = qOpts.map((o) => o.trim()).filter(Boolean);
    if (!examCourseId || !examTitle.trim() || !qText.trim() || cleanedOpts.length < 2) {
      setToast({ type: 'err', text: 'أكمل عنوان الامتحان والسؤال وخيارين على الأقل' });
      return;
    }
    setExamBusy(true);
    setToast(null);
    try {
      await apiFetch('/api/teacher/exams', {
        method: 'POST',
        body: JSON.stringify({
          courseId: examCourseId,
          title: examTitle.trim(),
          durationMinutes: Number(examDuration),
          passingScore: 60,
          questions: [
            {
              questionText: qText.trim(),
              options: cleanedOpts,
              correctOptionIndex: Math.min(qCorrect, cleanedOpts.length - 1),
              points: 2,
            },
          ],
        }),
      });
      setExamTitle('');
      setQText('');
      setQOpts(['', '', '', '']);
      setToast({ type: 'ok', text: 'تم إنشاء الامتحان وإضافته للطلاب بنجاح!' });
      await loadAll();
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
    if (!newSessionTitle.trim()) return;
    setToast(null);
    try {
      const res = await apiFetch<{ session: { id: string } }>('/api/teacher/attendance/sessions', {
        method: 'POST',
        body: JSON.stringify({
          title: newSessionTitle.trim(),
          grade: 'الصف الثالث الثانوي',
          sessionDate: new Date().toISOString().slice(0, 10),
          location: newSessionLocation.trim() || 'سنتر المعادي',
        }),
      });
      setNewSessionTitle('');
      setSelectedSessionId(res.session.id);
      setToast({ type: 'ok', text: 'تم فتح حصة حضور جديدة!' });
      await loadAll();
    } catch (err) {
      setToast({
        type: 'err',
        text: err instanceof Error ? err.message : 'تعذر إنشاء حصة الحضور',
      });
    }
  }

  async function handleCheckIn(studentCode: string, method: 'qr' | 'manual') {
    if (!selectedSessionId) {
      setToast({ type: 'err', text: 'اختر حصة حضور أولاً' });
      return;
    }
    setCheckInBusy(true);
    setToast(null);
    try {
      const res = await apiFetch<{ message: string }>('/api/teacher/attendance/check-in', {
        method: 'POST',
        body: JSON.stringify({
          sessionId: selectedSessionId,
          studentCode,
          method,
          status: 'present',
        }),
      });
      setToast({ type: 'ok', text: res.message });
      await loadAll();
    } catch (err) {
      setToast({
        type: 'err',
        text: err instanceof Error ? err.message : 'فشل تسجيل الحضور',
      });
    } finally {
      setCheckInBusy(false);
    }
  }

  const tabs: Array<{ id: TabId; label: string; icon: typeof BarChart3 }> = [
    { id: 'overview', label: 'نظرة عامة', icon: BarChart3 },
    { id: 'students', label: 'الطلاب', icon: Users },
    { id: 'codes', label: 'أكواد التفعيل', icon: KeyRound },
    { id: 'exams', label: 'الامتحانات', icon: FileCheck2 },
    { id: 'attendance', label: 'حضور QR', icon: QrCode },
  ];

  const sessionRecords =
    attendance?.records.filter((r) => r.sessionId === selectedSessionId) ?? [];

  return (
    <div className="min-h-screen">
      <Navbar subtitle={overview ? `لوحة تحكم ${overview.tenant.name}` : 'لوحة تحكم المدرس'} />

      <main className="mx-auto max-w-7xl px-4 pb-20 pt-8">
        {toast ? (
          <div
            className={`no-print mb-5 rounded-2xl border px-4 py-3 text-sm font-semibold ${
              toast.type === 'ok'
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                : 'border-rose-500/40 bg-rose-500/15 text-rose-200'
            }`}
          >
            {toast.text}
          </div>
        ) : null}

        {/* Header + Tabs */}
        <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-white">
              لوحة تحكم {overview?.tenant.name ?? 'المدرس'}
            </h1>
            <p className="text-xs text-slate-400">
              {overview?.tenant.title ?? 'إدارة المنصة التعليمية والاشتراكات'}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {tabs.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition sm:text-sm ${
                    active
                      ? 'bg-gradient-to-l from-cyan-400 to-blue-500 text-slate-950 shadow-lg shadow-cyan-500/20'
                      : 'border border-slate-700/80 bg-navy-900 text-slate-200 hover:border-cyan-400/50'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {loading && !overview ? (
          <div className="glass-card rounded-3xl p-10 text-center text-slate-300">
            جاري تحميل بيانات المنصة...
          </div>
        ) : !overview ? null : (
          <>
            {/* OVERVIEW TAB */}
            {tab === 'overview' ? (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="glass-card rounded-2xl p-5">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span>إجمالي الطلاب</span>
                      <Users className="h-4 w-4 text-cyan-400" />
                    </div>
                    <p className="mt-2 text-3xl font-extrabold text-white">
                      {overview.kpis.totalStudents}
                    </p>
                    <p className="mt-1 text-xs text-emerald-300">طلاب نشطون على المنصة</p>
                  </div>

                  <div className="glass-card rounded-2xl p-5">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span>الاشتراكات الفعّالة</span>
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    </div>
                    <p className="mt-2 text-3xl font-extrabold text-white">
                      {overview.kpis.activeEnrollments}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      عبر {overview.courses.length} كورسات
                    </p>
                  </div>

                  <div className="glass-card rounded-2xl p-5">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span>إجمالي الإيرادات</span>
                      <Wallet className="h-4 w-4 text-cyan-400" />
                    </div>
                    <p className="mt-2 text-3xl font-extrabold text-cyan-300">
                      {formatEgp(overview.kpis.totalRevenueEgp)}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      أكواد متاحة: {overview.kpis.unusedCodesCount} كود
                    </p>
                  </div>

                  <div className="glass-card rounded-2xl p-5">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span>نسبة الحضور بالسنتر</span>
                      <QrCode className="h-4 w-4 text-blue-400" />
                    </div>
                    <p className="mt-2 text-3xl font-extrabold text-white">
                      {overview.kpis.attendanceRatePct}%
                    </p>
                    <p className="mt-1 text-xs text-slate-400">مسجلة عبر كروت QR</p>
                  </div>
                </div>

                <RevenueChart data={overview.revenueSeries} />

                <div className="grid gap-6 lg:grid-cols-12">
                  {/* Recent Payments */}
                  <div className="glass-card rounded-2xl p-5 lg:col-span-8">
                    <h2 className="mb-4 text-base font-bold text-white">أحدث عمليات الدفع والتفعيل</h2>
                    <div className="overflow-x-auto">
                      <table className="w-full text-right text-xs">
                        <thead className="border-b border-slate-800 text-slate-400">
                          <tr>
                            <th className="pb-2.5">الطالب</th>
                            <th className="pb-2.5">الكورس</th>
                            <th className="pb-2.5">الطريقة</th>
                            <th className="pb-2.5">المبلغ</th>
                            <th className="pb-2.5">التاريخ</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/70">
                          {overview.recentPayments.map((p) => (
                            <tr key={p.id}>
                              <td className="py-2.5 font-semibold text-white">
                                {p.studentName}{' '}
                                <span className="font-mono text-[10px] text-slate-400">
                                  {p.studentCode}
                                </span>
                              </td>
                              <td className="py-2.5 text-slate-300">{p.courseTitle}</td>
                              <td className="py-2.5">
                                <span className="rounded-lg bg-slate-800 px-2 py-0.5 text-[11px] text-cyan-300">
                                  {paymentMethodLabel(p.method)}
                                </span>
                              </td>
                              <td className="py-2.5 font-bold text-emerald-300">
                                {formatEgp(p.amountEgp)}
                              </td>
                              <td className="py-2.5 text-slate-400">{formatDateAr(p.paidAt)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Courses Breakdown */}
                  <div className="glass-card rounded-2xl p-5 lg:col-span-4">
                    <h2 className="mb-4 text-base font-bold text-white">أداء الكورسات</h2>
                    <div className="space-y-3">
                      {overview.courses.map((c) => (
                        <div
                          key={c.id}
                          className="rounded-xl border border-slate-800 bg-navy-950/70 p-3.5"
                        >
                          <p className="text-xs font-bold text-white">{c.title}</p>
                          <div className="mt-2 flex items-center justify-between text-xs">
                            <span className="text-cyan-300">{formatEgp(c.priceEgp)}</span>
                            <span className="font-semibold text-emerald-300">
                              {c.enrollmentsCount} طالب مشترك
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ) : null}

            {/* STUDENTS TAB */}
            {tab === 'students' ? (
              <div className="glass-card rounded-2xl p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-lg font-bold text-white">
                    سجل الطلاب ({students.length})
                  </h2>
                  <div className="relative w-full max-w-xs">
                    <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={studentSearch}
                      onChange={(e) => void handleSearchStudents(e.target.value)}
                      placeholder="ابحث بالاسم أو الهاتف أو الكود..."
                      className="w-full rounded-xl border border-slate-700 bg-navy-950 py-2 pl-3 pr-9 text-xs text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-right text-xs">
                    <thead className="border-b border-slate-800 text-slate-400">
                      <tr>
                        <th className="pb-2.5">الكود</th>
                        <th className="pb-2.5">الاسم</th>
                        <th className="pb-2.5">الهاتف</th>
                        <th className="pb-2.5">الكورسات</th>
                        <th className="pb-2.5">متوسط الامتحانات</th>
                        <th className="pb-2.5">نسبة الحضور</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {students.map((s) => (
                        <tr key={s.id}>
                          <td className="py-3 font-mono font-bold text-cyan-300">
                            {s.studentCode}
                          </td>
                          <td className="py-3 font-semibold text-white">{s.name}</td>
                          <td className="py-3 font-mono text-slate-300">{s.phone}</td>
                          <td className="py-3 text-slate-200">{s.enrollmentsCount}</td>
                          <td className="py-3">
                            {s.avgExamPct !== null ? (
                              <span className="rounded-full bg-blue-500/15 px-2.5 py-0.5 font-bold text-blue-300">
                                {s.avgExamPct}%
                              </span>
                            ) : (
                              <span className="text-slate-500">—</span>
                            )}
                          </td>
                          <td className="py-3">
                            {s.attendanceRatePct !== null ? (
                              <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-bold text-emerald-300">
                                {s.attendanceRatePct}%
                              </span>
                            ) : (
                              <span className="text-slate-500">—</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : null}

            {/* ACTIVATION CODES TAB */}
            {tab === 'codes' ? (
              <div className="space-y-6">
                <div className="no-print glass-card rounded-2xl p-5">
                  <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-white">
                    <Plus className="h-4 w-4 text-cyan-400" />
                    توليد دفعة أكواد تفعيل جديدة
                  </h2>
                  <form
                    onSubmit={(e) => void handleGenerateCodes(e)}
                    className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
                  >
                    <select
                      value={batchCourseId}
                      onChange={(e) => setBatchCourseId(e.target.value)}
                      className="rounded-xl border border-slate-700 bg-navy-950 px-3 py-2.5 text-xs text-white focus:border-cyan-400 focus:outline-none lg:col-span-2"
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
                      onChange={(e) => setBatchCount(Number(e.target.value))}
                      placeholder="العدد"
                      className="rounded-xl border border-slate-700 bg-navy-950 px-3 py-2.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={batchLabel}
                      onChange={(e) => setBatchLabel(e.target.value)}
                      placeholder="اسم الدفعة / السنتر"
                      className="rounded-xl border border-slate-700 bg-navy-950 px-3 py-2.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
                    />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={batchPrefix}
                        onChange={(e) => setBatchPrefix(e.target.value)}
                        placeholder="بادئة"
                        className="w-20 rounded-xl border border-slate-700 bg-navy-950 px-2.5 py-2.5 font-mono text-xs text-white"
                      />
                      <button
                        type="submit"
                        disabled={codeBusy}
                        className="flex-1 rounded-xl bg-gradient-to-l from-cyan-400 to-blue-500 px-4 py-2.5 text-xs font-extrabold text-slate-950 disabled:opacity-50"
                      >
                        {codeBusy ? 'جاري...' : 'توليد'}
                      </button>
                    </div>
                  </form>
                </div>

                <div className="glass-card rounded-2xl p-5">
                  <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-base font-bold text-white">
                      أكواد التفعيل ({codes.length})
                    </h2>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={exportCodesCsv}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-400/10 px-3 py-1.5 text-xs font-bold text-cyan-300 hover:bg-cyan-400/20"
                      >
                        <Download className="h-3.5 w-3.5" />
                        تصدير CSV
                      </button>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-navy-900 px-3 py-1.5 text-xs font-bold text-slate-200 hover:border-cyan-400"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        طباعة الأكواد
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-right text-xs">
                      <thead className="border-b border-slate-800 text-slate-400">
                        <tr>
                          <th className="pb-2.5">الكود</th>
                          <th className="pb-2.5">الكورس</th>
                          <th className="pb-2.5">الدفعة</th>
                          <th className="pb-2.5">الحالة</th>
                          <th className="pb-2.5">المستخدم</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {codes.map((c) => (
                          <tr key={c.id}>
                            <td className="py-2.5 font-mono font-bold text-cyan-300">{c.code}</td>
                            <td className="py-2.5 text-slate-200">{c.courseTitle}</td>
                            <td className="py-2.5 text-slate-400">{c.batchLabel}</td>
                            <td className="py-2.5">
                              <span
                                className={`rounded-full px-2.5 py-0.5 font-bold ${
                                  c.status === 'unused'
                                    ? 'bg-emerald-500/15 text-emerald-300'
                                    : 'bg-slate-700 text-slate-300'
                                }`}
                              >
                                {c.status === 'unused' ? 'متاح' : 'مستخدم'}
                              </span>
                            </td>
                            <td className="py-2.5 text-slate-300">{c.redeemedByName ?? '—'}</td>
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
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="space-y-5 lg:col-span-7">
                  <div className="glass-card rounded-2xl p-5">
                    <h2 className="mb-4 text-base font-bold text-white">
                      الامتحانات الحالية ({examsData.exams.length})
                    </h2>
                    <div className="space-y-3">
                      {examsData.exams.map((ex) => (
                        <div
                          key={ex.id}
                          className="rounded-xl border border-slate-800 bg-navy-950/70 p-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-sm font-bold text-white">{ex.title}</p>
                            <span className="rounded-full bg-cyan-400/15 px-2.5 py-0.5 text-xs font-bold text-cyan-300">
                              متوسط الدرجات: {ex.avgPercentage}%
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-400">
                            {ex.courseTitle} • {ex.questionsCount} أسئلة • {ex.attemptsCount} محاولة
                            • نسبة النجاح {ex.passRatePct}%
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="glass-card rounded-2xl p-5">
                    <h2 className="mb-4 text-base font-bold text-white">أحدث نتائج الطلاب</h2>
                    <div className="overflow-x-auto">
                      <table className="w-full text-right text-xs">
                        <thead className="border-b border-slate-800 text-slate-400">
                          <tr>
                            <th className="pb-2">الطالب</th>
                            <th className="pb-2">الامتحان</th>
                            <th className="pb-2">الدرجة</th>
                            <th className="pb-2">الحالة</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/70">
                          {examsData.recentAttempts.map((a) => (
                            <tr key={a.id}>
                              <td className="py-2.5 font-semibold text-white">{a.studentName}</td>
                              <td className="py-2.5 text-slate-300">{a.examTitle}</td>
                              <td className="py-2.5 font-bold text-cyan-300">
                                {a.score}/{a.maxScore} ({a.percentage}%)
                              </td>
                              <td className="py-2.5">
                                <span
                                  className={`rounded-full px-2 py-0.5 font-bold ${
                                    a.passed
                                      ? 'bg-emerald-500/15 text-emerald-300'
                                      : 'bg-rose-500/15 text-rose-300'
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

                {/* Quick Create Exam Form */}
                <div className="glass-card h-fit rounded-2xl p-5 lg:col-span-5">
                  <h2 className="mb-4 flex items-center gap-1.5 text-base font-bold text-white">
                    <Plus className="h-4 w-4 text-cyan-400" />
                    إنشاء امتحان اختيار من متعدد جديد
                  </h2>
                  <form onSubmit={(e) => void handleCreateExam(e)} className="space-y-3 text-xs">
                    <div>
                      <label className="mb-1 block text-slate-300">الكورس</label>
                      <select
                        value={examCourseId}
                        onChange={(e) => setExamCourseId(e.target.value)}
                        className="w-full rounded-xl border border-slate-700 bg-navy-950 px-3 py-2 text-white"
                      >
                        {overview.courses.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.title}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div className="col-span-2">
                        <label className="mb-1 block text-slate-300">عنوان الامتحان</label>
                        <input
                          type="text"
                          value={examTitle}
                          onChange={(e) => setExamTitle(e.target.value)}
                          placeholder="مثال: اختبار سريع على الفيض المغناطيسي"
                          className="w-full rounded-xl border border-slate-700 bg-navy-950 px-3 py-2 text-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-slate-300">المدة (دقيقة)</label>
                        <input
                          type="number"
                          min={2}
                          max={180}
                          value={examDuration}
                          onChange={(e) => setExamDuration(Number(e.target.value))}
                          className="w-full rounded-xl border border-slate-700 bg-navy-950 px-3 py-2 text-white"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block text-slate-300">نص السؤال الأول</label>
                      <textarea
                        rows={2}
                        value={qText}
                        onChange={(e) => setQText(e.target.value)}
                        placeholder="اكتب السؤال هنا..."
                        className="w-full rounded-xl border border-slate-700 bg-navy-950 px-3 py-2 text-white"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="block text-slate-300">الاختيارات (حدّد الإجابة الصحيحة)</label>
                      {qOpts.map((opt, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <input
                            type="radio"
                            name="correctOpt"
                            checked={qCorrect === idx}
                            onChange={() => setQCorrect(idx)}
                          />
                          <input
                            type="text"
                            value={opt}
                            onChange={(e) =>
                              setQOpts((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                            }
                            placeholder={`الاختيار ${idx + 1}`}
                            className="flex-1 rounded-lg border border-slate-700 bg-navy-950 px-3 py-1.5 text-white"
                          />
                        </div>
                      ))}
                    </div>
                    <button
                      type="submit"
                      disabled={examBusy}
                      className="w-full rounded-xl bg-gradient-to-l from-cyan-400 to-blue-500 py-2.5 text-xs font-extrabold text-slate-950 disabled:opacity-50"
                    >
                      {examBusy ? 'جاري الحفظ...' : 'نشر الامتحان'}
                    </button>
                  </form>
                </div>
              </div>
            ) : null}

            {/* ATTENDANCE TAB */}
            {tab === 'attendance' && attendance ? (
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="space-y-5 lg:col-span-5">
                  <div className="glass-card rounded-2xl p-5">
                    <h2 className="mb-3 text-base font-bold text-white">اختر حصة الحضور</h2>
                    <select
                      value={selectedSessionId}
                      onChange={(e) => setSelectedSessionId(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-navy-950 px-3 py-2.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
                    >
                      {attendance.sessions.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.sessionDate} — {s.title} ({s.presentCount + s.lateCount}/{s.totalStudents})
                        </option>
                      ))}
                    </select>

                    <div className="mt-5 border-t border-slate-800 pt-4">
                      <QrScanner onScanCode={handleCheckIn} disabled={checkInBusy} />
                    </div>
                  </div>

                  <div className="glass-card rounded-2xl p-5">
                    <h3 className="mb-3 text-sm font-bold text-white">فتح حصة حضور جديدة اليوم</h3>
                    <form onSubmit={(e) => void handleCreateSession(e)} className="space-y-2.5 text-xs">
                      <input
                        type="text"
                        value={newSessionTitle}
                        onChange={(e) => setNewSessionTitle(e.target.value)}
                        placeholder="عنوان الحصة (مثال: مراجعة الفصل الثاني)"
                        className="w-full rounded-xl border border-slate-700 bg-navy-950 px-3 py-2 text-white"
                      />
                      <input
                        type="text"
                        value={newSessionLocation}
                        onChange={(e) => setNewSessionLocation(e.target.value)}
                        placeholder="مكان السنتر / القاعة"
                        className="w-full rounded-xl border border-slate-700 bg-navy-950 px-3 py-2 text-white"
                      />
                      <button
                        type="submit"
                        className="w-full rounded-xl border border-cyan-400/40 bg-cyan-400/15 py-2 font-bold text-cyan-200 hover:bg-cyan-400/25"
                      >
                        إنشاء الحصة
                      </button>
                    </form>
                  </div>
                </div>

                <div className="glass-card rounded-2xl p-5 lg:col-span-7">
                  <h2 className="mb-4 text-base font-bold text-white">
                    كشف حضور الحصة المختارة ({sessionRecords.length} سجل)
                  </h2>
                  <div className="overflow-x-auto">
                    <table className="w-full text-right text-xs">
                      <thead className="border-b border-slate-800 text-slate-400">
                        <tr>
                          <th className="pb-2">الكود</th>
                          <th className="pb-2">الطالب</th>
                          <th className="pb-2">الطريقة</th>
                          <th className="pb-2">الحالة</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {sessionRecords.map((r) => (
                          <tr key={r.id}>
                            <td className="py-2.5 font-mono font-bold text-cyan-300">
                              {r.studentCode}
                            </td>
                            <td className="py-2.5 font-semibold text-white">{r.studentName}</td>
                            <td className="py-2.5 text-slate-400">
                              {r.method === 'qr' ? 'مسح QR' : 'يدوي'}
                            </td>
                            <td className="py-2.5">
                              <span
                                className={`rounded-full px-2.5 py-0.5 font-bold ${
                                  r.status === 'present'
                                    ? 'bg-emerald-500/15 text-emerald-300'
                                    : r.status === 'late'
                                      ? 'bg-amber-500/15 text-amber-300'
                                      : 'bg-rose-500/15 text-rose-300'
                                }`}
                              >
                                {r.status === 'present'
                                  ? 'حاضر'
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
                </div>
              </div>
            ) : null}
          </>
        )}
      </main>
    </div>
  );
}
