'use client';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  CreditCard,
  FileCheck2,
  Flag,
  KeyRound,
  Lock,
  PlayCircle,
  XCircle,
} from 'lucide-react';
import type {
  CourseSummaryDTO,
  ExamQuestionClientDTO,
  ExamSubmissionResultDTO,
  ExamSummaryDTO,
  LessonDTO,
} from '@fixflow/shared';
import { apiFetch, formatEgp, formatPointsAr } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Navbar } from '@/components/Navbar';
import { WatermarkedVideo } from '@/components/WatermarkedVideo';

interface CourseDetailResponse {
  course: CourseSummaryDTO;
  lessons: LessonDTO[];
  exams: ExamSummaryDTO[];
}

interface ActiveExamPayload {
  exam: {
    id: string;
    courseId: string;
    title: string;
    description: string;
    durationMinutes: number;
    passingScore: number;
  };
  questions: ExamQuestionClientDTO[];
}

const OPTION_LETTERS = ['أ', 'ب', 'ج', 'د', 'هـ', 'و'];

function StudentCourseContent() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const courseId = params?.id ?? '';
  const initialExamId = searchParams?.get('exam');

  const { user, tenant, loading: authLoading, demoLogin } = useAuth();
  const [data, setData] = useState<CourseDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const autoLoginAttemptedRef = useRef(false);
  const consumedExamParamRef = useRef<string | null>(null);

  // Unlock helpers
  const [codeInput, setCodeInput] = useState('');
  const [actionMsg, setActionMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [unlockBusy, setUnlockBusy] = useState(false);

  // Ministry Tablet Exam Cockpit state
  const [activeExam, setActiveExam] = useState<ActiveExamPayload | null>(null);
  const [currentQIdx, setCurrentQIdx] = useState(0);
  const [flaggedIds, setFlaggedIds] = useState<Record<string, boolean>>({});
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [examResult, setExamResult] = useState<ExamSubmissionResultDTO | null>(null);
  const [examSubmitting, setExamSubmitting] = useState(false);
  const autoSubmittedRef = useRef(false);

  const loadCourse = useCallback(async () => {
    if (!courseId) return;
    setLoading(true);
    try {
      const res = await apiFetch<CourseDetailResponse>(
        `/api/student/courses/${encodeURIComponent(courseId)}`,
      );
      setData(res);
      setSelectedLessonId((prev) => prev ?? res.lessons[0]?.id ?? null);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحميل الكورس');
    } finally {
      setLoading(false);
    }
  }, [courseId]);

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
    void loadCourse();
  }, [authLoading, user, demoLogin, loadCourse]);

  const startExam = useCallback(async (examId: string) => {
    setActionMsg(null);
    setExamResult(null);
    autoSubmittedRef.current = false;
    try {
      const payload = await apiFetch<ActiveExamPayload>(
        `/api/student/exams/${encodeURIComponent(examId)}`,
      );
      setActiveExam(payload);
      setCurrentQIdx(0);
      setFlaggedIds({});
      setAnswers({});
      setSecondsLeft(payload.exam.durationMinutes * 60);
    } catch (err) {
      setActionMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'تعذر فتح الامتحان',
      });
    }
  }, []);

  // BUG-H01 fixed: consume ?exam= once and clear URL query param so exit never re-traps
  useEffect(() => {
    if (
      initialExamId &&
      data?.course.enrolled &&
      !activeExam &&
      consumedExamParamRef.current !== initialExamId
    ) {
      consumedExamParamRef.current = initialExamId;
      void startExam(initialExamId);
      router.replace(`/student/courses/${encodeURIComponent(courseId)}`, { scroll: false });
    }
  }, [initialExamId, data?.course.enrolled, activeExam, startExam, router, courseId]);

  const submitExam = useCallback(
    async (isAutoTimeout = false) => {
      if (!activeExam || examSubmitting) return;
      const unanswered = activeExam.questions.filter((q) => typeof answers[q.id] !== 'number').length;
      if (!isAutoTimeout && unanswered > 0) {
        const proceed = window.confirm(
          `تبقى ${unanswered} سؤال بدون إجابة. هل تريد تسليم الامتحان الآن؟`,
        );
        if (!proceed) return;
      }

      setExamSubmitting(true);
      try {
        const result = await apiFetch<ExamSubmissionResultDTO>(
          `/api/student/exams/${encodeURIComponent(activeExam.exam.id)}/submit`,
          {
            method: 'POST',
            body: JSON.stringify({ answers }),
          },
        );
        setExamResult(result);
        if (isAutoTimeout) {
          setActionMsg({
            type: 'ok',
            text: 'انتهى وقت الامتحان — تم تسليم إجاباتك تلقائياً وظهور النتيجة!',
          });
        }
        await loadCourse();
      } catch (err) {
        setActionMsg({
          type: 'err',
          text: err instanceof Error ? err.message : 'فشل تسليم الامتحان',
        });
      } finally {
        setExamSubmitting(false);
      }
    },
    [activeExam, answers, examSubmitting, loadCourse],
  );

  // BUG-H02 fixed: stable 1-second interval that never recreates on every tick
  const examIdActive = activeExam?.exam.id ?? null;
  const hasResult = Boolean(examResult);
  useEffect(() => {
    if (!examIdActive || hasResult) return;
    const t = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(t);
  }, [examIdActive, hasResult]);

  // Auto-submit when timer hits 00:00
  useEffect(() => {
    if (activeExam && !examResult && secondsLeft === 0 && !autoSubmittedRef.current) {
      autoSubmittedRef.current = true;
      void submitExam(true);
    }
  }, [activeExam, examResult, secondsLeft, submitExam]);

  function exitExamSafely(nextLessonId?: string) {
    if (activeExam && !examResult && Object.keys(answers).length > 0) {
      const ok = window.confirm('هل تريد الخروج من الامتحان قبل التسليم؟ ستفقد إجاباتك الحالية.');
      if (!ok) return;
    }
    setActiveExam(null);
    setExamResult(null);
    if (nextLessonId) {
      setSelectedLessonId(nextLessonId);
    }
  }

  async function handleQuickUnlockCode(e: React.FormEvent) {
    e.preventDefault();
    if (!codeInput.trim()) return;
    setUnlockBusy(true);
    setActionMsg(null);
    try {
      const res = await apiFetch<{ message: string }>('/api/student/redeem-code', {
        method: 'POST',
        body: JSON.stringify({ code: codeInput.trim() }),
      });
      setActionMsg({ type: 'ok', text: res.message });
      setCodeInput('');
      await loadCourse();
    } catch (err) {
      setActionMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'كود غير صحيح',
      });
    } finally {
      setUnlockBusy(false);
    }
  }

  async function handleQuickMockPay() {
    if (!data) return;
    setUnlockBusy(true);
    setActionMsg(null);
    try {
      const res = await apiFetch<{ message: string }>('/api/student/payments/mock', {
        method: 'POST',
        body: JSON.stringify({
          courseId: data.course.id,
          method: 'vodafone_cash',
          walletPhone: user?.phone ?? '01011111111',
        }),
      });
      setActionMsg({ type: 'ok', text: res.message });
      await loadCourse();
    } catch (err) {
      setActionMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'فشل الدفع',
      });
    } finally {
      setUnlockBusy(false);
    }
  }

  const activeLesson =
    data?.lessons.find((l) => l.id === selectedLessonId) ?? data?.lessons[0] ?? null;

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const currentQuestion = activeExam?.questions[currentQIdx] ?? null;
  const answeredCount = activeExam
    ? activeExam.questions.filter((q) => typeof answers[q.id] === 'number').length
    : 0;

  return (
    <div className="min-h-screen pb-14">
      <Navbar
        mode="tenant"
        tenantOverride={tenant}
        subtitle={data ? data.course.title : 'مشاهدة الكورس'}
      />

      <main className="mx-auto max-w-7xl px-3 pb-12 pt-5 sm:px-4 sm:pt-6">
        <div className="mb-4">
          <Link
            href="/student"
            className="inline-flex items-center gap-1.5 text-xs font-extrabold text-indigoBrand hover:underline"
          >
            <ArrowRight className="h-4 w-4" />
            العودة إلى قاعة المذاكرة
          </Link>
        </div>

        {actionMsg ? (
          <div
            className={`mb-4 rounded-2xl border px-4 py-3 text-sm font-bold ${
              actionMsg.type === 'ok'
                ? 'border-emeraldAction/40 bg-emeraldAction-soft text-emeraldAction'
                : 'border-dangerSoft/40 bg-dangerSoft-soft text-dangerSoft'
            }`}
          >
            {actionMsg.text}
          </div>
        ) : null}

        {loading && !data ? (
          <div className="surface-card rounded-3xl p-10 text-center text-ink-secondary">
            جاري تحميل محتوى الكورس...
          </div>
        ) : error || !data ? (
          <div className="surface-card rounded-3xl p-10 text-center text-dangerSoft">
            {error ?? 'الكورس غير موجود'}
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Main Column: Video OR Ministry Tablet Exam Cockpit */}
            <div className="space-y-6 lg:col-span-8">
              {activeExam ? (
                <div className="surface-card rounded-3xl p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line-subtle pb-4">
                    <div>
                      <h2 className="text-lg font-extrabold text-ink-primary">
                        {activeExam.exam.title}
                      </h2>
                      <p className="text-xs text-ink-secondary">
                        درجة النجاح: {activeExam.exam.passingScore}% • أجبت على {answeredCount} من{' '}
                        {activeExam.questions.length}
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5">
                      {!examResult ? (
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-mono text-sm font-extrabold ${
                            secondsLeft <= 60
                              ? 'bg-dangerSoft-soft text-dangerSoft'
                              : 'bg-goldPrestige-soft text-goldPrestige'
                          }`}
                          dir="ltr"
                        >
                          <Clock className="h-4 w-4" />
                          {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
                        </span>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => exitExamSafely()}
                        className="surface-subtle rounded-xl px-3 py-1.5 text-xs font-bold text-ink-secondary hover:text-ink-primary"
                      >
                        العودة للفيديو
                      </button>
                    </div>
                  </div>

                  {examResult ? (
                    <div className="mt-5 space-y-5">
                      <div
                        className={`rounded-2xl border p-5 text-center ${
                          examResult.passed
                            ? 'border-emeraldAction/40 bg-emeraldAction-soft'
                            : 'border-dangerSoft/40 bg-dangerSoft-soft'
                        }`}
                      >
                        <p className="text-sm font-extrabold text-ink-primary">
                          {examResult.passed
                            ? '🎉 ممتاز! لقد اجتزت الامتحان بنجاح'
                            : 'حاول مرة أخرى بعد مراجعة الحصة'}
                        </p>
                        <p className="mt-2 font-mono text-4xl font-black text-ink-primary" dir="ltr">
                          {examResult.score} / {examResult.maxScore}{' '}
                          <span className="text-2xl text-indigoBrand">
                            ({examResult.percentage}%)
                          </span>
                        </p>
                      </div>

                      <div className="space-y-3">
                        {examResult.breakdown.map((b, idx) => {
                          const q = activeExam.questions.find((qq) => qq.id === b.questionId);
                          return (
                            <div
                              key={b.questionId}
                              className="surface-subtle rounded-2xl p-4 text-sm"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <p className="font-bold text-ink-primary">
                                  {idx + 1}. {b.questionText}
                                </p>
                                {b.isCorrect ? (
                                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emeraldAction" />
                                ) : (
                                  <XCircle className="h-5 w-5 shrink-0 text-dangerSoft" />
                                )}
                              </div>
                              {q ? (
                                <div className="mt-2 space-y-1 text-xs font-bold">
                                  <p className="text-emeraldAction">
                                    الإجابة الصحيحة: {q.options[b.correctOptionIndex]}
                                  </p>
                                  {!b.isCorrect ? (
                                    <p className="text-dangerSoft">
                                      إجابتك:{' '}
                                      {b.selectedOptionIndex !== null
                                        ? q.options[b.selectedOptionIndex]
                                        : 'لم تجب'}
                                    </p>
                                  ) : null}
                                </div>
                              ) : null}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : currentQuestion ? (
                    <div className="mt-5 space-y-5">
                      {/* Ministry Tablet Question Navigator Pills */}
                      <div className="flex flex-wrap items-center gap-2">
                        {activeExam.questions.map((q, idx) => {
                          const isCurrent = idx === currentQIdx;
                          const isAnswered = typeof answers[q.id] === 'number';
                          const isFlagged = Boolean(flaggedIds[q.id]);
                          return (
                            <button
                              key={q.id}
                              type="button"
                              onClick={() => setCurrentQIdx(idx)}
                              className={`flex h-9 w-9 items-center justify-center rounded-xl border font-mono text-xs font-extrabold transition ${
                                isCurrent
                                  ? 'border-indigoBrand bg-indigoBrand-solid text-indigoBrand-fg shadow-md'
                                  : isFlagged
                                    ? 'border-goldPrestige bg-goldPrestige-soft text-goldPrestige'
                                    : isAnswered
                                      ? 'border-emeraldAction/50 bg-emeraldAction-soft text-emeraldAction'
                                      : 'border-line-subtle bg-surface-2 text-ink-secondary'
                              }`}
                            >
                              {idx + 1}
                              {isFlagged ? '⚑' : isAnswered && !isCurrent ? '✓' : ''}
                            </button>
                          );
                        })}
                      </div>

                      {/* Focused Single Question Card */}
                      <div className="surface-subtle rounded-2xl p-5">
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-extrabold text-indigoBrand">
                            السؤال {currentQIdx + 1} من {activeExam.questions.length} •{' '}
                            {formatPointsAr(currentQuestion.points)}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setFlaggedIds((prev) => ({
                                ...prev,
                                [currentQuestion.id]: !prev[currentQuestion.id],
                              }))
                            }
                            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-bold transition ${
                              flaggedIds[currentQuestion.id]
                                ? 'bg-goldPrestige-soft text-goldPrestige'
                                : 'bg-surface-1 text-ink-secondary hover:text-ink-primary'
                            }`}
                          >
                            <Flag className="h-3.5 w-3.5" />
                            {flaggedIds[currentQuestion.id] ? 'مُعلّم للمراجعة' : 'تعليم للمراجعة'}
                          </button>
                        </div>

                        <p className="text-base font-extrabold leading-relaxed text-ink-primary">
                          {currentQuestion.questionText}
                        </p>

                        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                          {currentQuestion.options.map((opt, oIdx) => {
                            const picked = answers[currentQuestion.id] === oIdx;
                            return (
                              <button
                                key={oIdx}
                                type="button"
                                onClick={() =>
                                  setAnswers((prev) => ({ ...prev, [currentQuestion.id]: oIdx }))
                                }
                                className={`flex items-center justify-between gap-2 rounded-xl border px-4 py-3 text-right text-sm font-bold transition ${
                                  picked
                                    ? 'border-indigoBrand bg-indigoBrand-soft text-ink-primary'
                                    : 'border-line-subtle bg-surface-1 text-ink-secondary hover:border-line-strong hover:text-ink-primary'
                                }`}
                              >
                                <span>
                                  {OPTION_LETTERS[oIdx] ?? oIdx + 1}) {opt}
                                </span>
                                {picked ? (
                                  <CheckCircle2 className="h-4 w-4 shrink-0 text-indigoBrand" />
                                ) : null}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Navigation & Submit Bar */}
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="grid grid-cols-2 gap-2 sm:flex">
                          <button
                            type="button"
                            disabled={currentQIdx === 0}
                            onClick={() => setCurrentQIdx((i) => Math.max(0, i - 1))}
                            className="surface-subtle inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl px-4 py-2.5 text-xs font-bold text-ink-primary disabled:opacity-40"
                          >
                            <ArrowRight className="h-4 w-4" />
                            السابق
                          </button>
                          <button
                            type="button"
                            disabled={currentQIdx >= activeExam.questions.length - 1}
                            onClick={() =>
                              setCurrentQIdx((i) =>
                                Math.min(activeExam.questions.length - 1, i + 1),
                              )
                            }
                            className="btn-indigo inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl px-4 py-2.5 text-xs disabled:opacity-40"
                          >
                            التالي
                            <ArrowLeft className="h-4 w-4" />
                          </button>
                        </div>

                        <button
                          type="button"
                          disabled={examSubmitting}
                          onClick={() => void submitExam(false)}
                          className="btn-emerald min-h-[44px] w-full rounded-xl px-6 py-2.5 text-sm disabled:opacity-50 sm:w-auto"
                        >
                          {examSubmitting
                            ? 'جاري التصحيح التلقائي...'
                            : 'تسليم الامتحان وإظهار الدرجة'}
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : activeLesson ? (
                activeLesson.locked || !activeLesson.videoUrl || !activeLesson.watermark ? (
                  <div className="surface-card rounded-3xl p-8 text-center">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-goldPrestige-soft text-goldPrestige">
                      <Lock className="h-8 w-8" />
                    </div>
                    <h2 className="mt-4 text-xl font-extrabold text-ink-primary">
                      {activeLesson.title}
                    </h2>
                    <p className="mt-2 text-sm text-ink-secondary">
                      هذه الحصة مغلقة — فعّل الكورس الآن بكود السنتر أو دفع أونلاين فوري (
                      {formatEgp(data.course.priceEgp)}) لفتح كل المحاضرات والامتحانات.
                    </p>

                    <div className="mx-auto mt-6 max-w-md space-y-3">
                      <form
                        onSubmit={(e) => void handleQuickUnlockCode(e)}
                        className="flex flex-col gap-2 sm:flex-row"
                      >
                        <input
                          type="text"
                          value={codeInput}
                          onChange={(e) => setCodeInput(e.target.value)}
                          placeholder="أدخل كود التفعيل مثل PHY-2026-A101"
                          dir="ltr"
                          className="input-field min-h-[44px] flex-1 rounded-xl px-3 py-2.5 text-right font-mono text-sm"
                        />
                        <button
                          type="submit"
                          disabled={unlockBusy}
                          className="btn-indigo inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl px-4 py-2.5 text-xs"
                        >
                          <KeyRound className="h-4 w-4" />
                          تفعيل
                        </button>
                      </form>
                      <button
                        type="button"
                        disabled={unlockBusy}
                        onClick={() => void handleQuickMockPay()}
                        className="btn-emerald flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs disabled:opacity-50"
                      >
                        <CreditCard className="h-4 w-4" />
                        دفع فوري بـ Vodafone Cash (تجريبي) — {formatEgp(data.course.priceEgp)}
                      </button>
                    </div>
                  </div>
                ) : (
                  <WatermarkedVideo
                    lessonId={activeLesson.id}
                    videoUrl={activeLesson.videoUrl}
                    title={activeLesson.title}
                    watermark={activeLesson.watermark}
                  />
                )
              ) : null}

              {/* Course Info */}
              <div className="surface-card rounded-2xl p-5">
                <h1 className="text-xl font-extrabold text-ink-primary">{data.course.title}</h1>
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                  {data.course.description}
                </p>
              </div>
            </div>

            {/* Sidebar: Lessons + Exams */}
            <aside className="space-y-5 lg:col-span-4">
              <div className="surface-card rounded-2xl p-4">
                <h2 className="mb-3 text-base font-extrabold text-ink-primary">
                  محاضرات الفصل ({data.lessons.length})
                </h2>
                <div className="space-y-2">
                  {data.lessons.map((lesson) => {
                    const isSelected = activeLesson?.id === lesson.id && !activeExam;
                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => exitExamSafely(lesson.id)}
                        className={`flex w-full items-start justify-between gap-2 rounded-xl border p-3 text-right transition ${
                          isSelected
                            ? 'border-indigoBrand bg-indigoBrand-soft'
                            : 'border-line-subtle bg-surface-2 hover:border-line-strong'
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          {lesson.locked ? (
                            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-goldPrestige" />
                          ) : (
                            <PlayCircle className="mt-0.5 h-4 w-4 shrink-0 text-emeraldAction" />
                          )}
                          <div>
                            <p className="text-xs font-bold text-ink-primary">{lesson.title}</p>
                            <p className="mt-0.5 text-[11px] text-ink-secondary">
                              {lesson.durationMinutes} دقيقة
                              {lesson.isFreePreview ? ' • معاينة مجانية' : ''}
                            </p>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="surface-card rounded-2xl p-4">
                <h2 className="mb-3 flex items-center gap-1.5 text-base font-extrabold text-ink-primary">
                  <FileCheck2 className="h-4 w-4 text-indigoBrand" />
                  امتحانات الفصل ({data.exams.length})
                </h2>
                {data.exams.length === 0 ? (
                  <p className="text-xs text-ink-secondary">لا توجد امتحانات مضافة لهذا الفصل بعد.</p>
                ) : (
                  <div className="space-y-2.5">
                    {data.exams.map((ex) => (
                      <div key={ex.id} className="surface-subtle rounded-xl p-3">
                        <p className="text-xs font-extrabold text-ink-primary">{ex.title}</p>
                        <p className="mt-1 text-[11px] text-ink-secondary">
                          {ex.questionsCount} أسئلة • {ex.durationMinutes} دقيقة
                        </p>
                        <div className="mt-2.5 flex items-center justify-between gap-2">
                          {ex.latestAttempt ? (
                            <span
                              className={`text-xs font-extrabold ${
                                ex.latestAttempt.passed ? 'text-emeraldAction' : 'text-dangerSoft'
                              }`}
                            >
                              آخر نتيجة: {ex.latestAttempt.percentage}%
                            </span>
                          ) : (
                            <span className="text-xs font-bold text-goldPrestige">
                              لم يتم الحل بعد
                            </span>
                          )}
                          <button
                            type="button"
                            disabled={!data.course.enrolled}
                            onClick={() => void startExam(ex.id)}
                            className="btn-indigo rounded-lg px-3 py-1 text-xs disabled:opacity-40"
                          >
                            {data.course.enrolled ? 'بدء الامتحان' : 'مغلق'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}

export default function StudentCoursePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen p-10 text-center text-ink-secondary">جاري تحميل الكورس...</div>
      }
    >
      <StudentCourseContent />
    </Suspense>
  );
}
