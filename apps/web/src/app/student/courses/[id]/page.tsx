'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  CreditCard,
  FileCheck2,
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
import { apiFetch, formatEgp } from '@/lib/api';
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

function StudentCourseContent() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const courseId = params?.id ?? '';
  const initialExamId = searchParams?.get('exam');

  const { user, loading: authLoading, demoLogin } = useAuth();
  const [data, setData] = useState<CourseDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);

  // Unlock helpers
  const [codeInput, setCodeInput] = useState('');
  const [actionMsg, setActionMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [unlockBusy, setUnlockBusy] = useState(false);

  // Exam state
  const [activeExam, setActiveExam] = useState<ActiveExamPayload | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [examResult, setExamResult] = useState<ExamSubmissionResultDTO | null>(null);
  const [examSubmitting, setExamSubmitting] = useState(false);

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
      void demoLogin('student').then(() => loadCourse());
      return;
    }
    void loadCourse();
  }, [authLoading, user, demoLogin, loadCourse]);

  const startExam = useCallback(async (examId: string) => {
    setActionMsg(null);
    setExamResult(null);
    try {
      const payload = await apiFetch<ActiveExamPayload>(
        `/api/student/exams/${encodeURIComponent(examId)}`,
      );
      setActiveExam(payload);
      setAnswers({});
      setSecondsLeft(payload.exam.durationMinutes * 60);
    } catch (err) {
      setActionMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'تعذر فتح الامتحان',
      });
    }
  }, []);

  useEffect(() => {
    if (initialExamId && data?.course.enrolled && !activeExam) {
      void startExam(initialExamId);
    }
  }, [initialExamId, data?.course.enrolled, activeExam, startExam]);

  // Countdown timer while taking exam
  useEffect(() => {
    if (!activeExam || examResult) return;
    if (secondsLeft <= 0) return;
    const t = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(t);
  }, [activeExam, examResult, secondsLeft]);

  async function submitExam() {
    if (!activeExam) return;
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
      await loadCourse();
    } catch (err) {
      setActionMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'فشل تسليم الامتحان',
      });
    } finally {
      setExamSubmitting(false);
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
        body: JSON.stringify({ courseId: data.course.id, method: 'vodafone_cash' }),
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

  return (
    <div className="min-h-screen">
      <Navbar subtitle={data ? data.course.title : 'مشاهدة الكورس'} />

      <main className="mx-auto max-w-7xl px-4 pb-20 pt-6">
        <div className="mb-4">
          <Link
            href="/student"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-300 hover:underline"
          >
            <ArrowRight className="h-4 w-4" />
            العودة إلى لوحة الطالب
          </Link>
        </div>

        {actionMsg ? (
          <div
            className={`mb-4 rounded-2xl border px-4 py-3 text-sm font-semibold ${
              actionMsg.type === 'ok'
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                : 'border-rose-500/40 bg-rose-500/15 text-rose-200'
            }`}
          >
            {actionMsg.text}
          </div>
        ) : null}

        {loading && !data ? (
          <div className="glass-card rounded-3xl p-10 text-center text-slate-300">
            جاري تحميل محتوى الكورس...
          </div>
        ) : error || !data ? (
          <div className="glass-card rounded-3xl p-10 text-center text-rose-300">
            {error ?? 'الكورس غير موجود'}
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Main Column: Video OR Active Exam */}
            <div className="space-y-6 lg:col-span-8">
              {activeExam ? (
                <div className="glass-card rounded-3xl p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
                    <div>
                      <h2 className="text-lg font-extrabold text-white">{activeExam.exam.title}</h2>
                      <p className="text-xs text-slate-400">
                        درجة النجاح: {activeExam.exam.passingScore}%
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      {!examResult ? (
                        <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/15 px-3 py-1.5 font-mono text-sm font-bold text-amber-300">
                          <Clock className="h-4 w-4" />
                          {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
                        </span>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => {
                          setActiveExam(null);
                          setExamResult(null);
                        }}
                        className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:bg-navy-800"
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
                            ? 'border-emerald-500/40 bg-emerald-500/10'
                            : 'border-rose-500/40 bg-rose-500/10'
                        }`}
                      >
                        <p className="text-sm font-bold text-slate-200">
                          {examResult.passed ? '🎉 ممتاز! لقد اجتزت الامتحان بنجاح' : 'حاول مرة أخرى'}
                        </p>
                        <p className="mt-2 text-4xl font-extrabold text-white">
                          {examResult.score} / {examResult.maxScore}{' '}
                          <span className="text-2xl text-cyan-300">({examResult.percentage}%)</span>
                        </p>
                      </div>

                      <div className="space-y-3">
                        {examResult.breakdown.map((b, idx) => {
                          const q = activeExam.questions.find((qq) => qq.id === b.questionId);
                          return (
                            <div
                              key={b.questionId}
                              className="rounded-2xl border border-slate-800 bg-navy-950/70 p-4 text-sm"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <p className="font-bold text-white">
                                  {idx + 1}. {b.questionText}
                                </p>
                                {b.isCorrect ? (
                                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                                ) : (
                                  <XCircle className="h-5 w-5 shrink-0 text-rose-400" />
                                )}
                              </div>
                              {q ? (
                                <div className="mt-2 space-y-1 text-xs">
                                  <p className="text-emerald-300">
                                    الإجابة الصحيحة: {q.options[b.correctOptionIndex]}
                                  </p>
                                  {!b.isCorrect ? (
                                    <p className="text-rose-300">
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
                  ) : (
                    <div className="mt-5 space-y-5">
                      {activeExam.questions.map((q, idx) => (
                        <div
                          key={q.id}
                          className="rounded-2xl border border-slate-800 bg-navy-950/70 p-4"
                        >
                          <p className="text-sm font-bold text-white">
                            {idx + 1}. {q.questionText}{' '}
                            <span className="text-xs font-normal text-cyan-300">
                              ({q.points} درجات)
                            </span>
                          </p>
                          <div className="mt-3 grid gap-2 sm:grid-cols-2">
                            {q.options.map((opt, oIdx) => {
                              const picked = answers[q.id] === oIdx;
                              return (
                                <button
                                  key={oIdx}
                                  type="button"
                                  onClick={() =>
                                    setAnswers((prev) => ({ ...prev, [q.id]: oIdx }))
                                  }
                                  className={`rounded-xl border px-3.5 py-2.5 text-right text-xs font-semibold transition ${
                                    picked
                                      ? 'border-cyan-400 bg-cyan-400/20 text-white'
                                      : 'border-slate-700 bg-navy-900 text-slate-300 hover:border-slate-500'
                                  }`}
                                >
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}

                      <button
                        type="button"
                        disabled={examSubmitting}
                        onClick={() => void submitExam()}
                        className="w-full rounded-xl bg-gradient-to-l from-cyan-400 to-blue-500 py-3 text-sm font-extrabold text-slate-950 transition hover:opacity-95 disabled:opacity-50"
                      >
                        {examSubmitting ? 'جاري التصحيح التلقائي...' : 'تسليم الامتحان وإظهار الدرجة'}
                      </button>
                    </div>
                  )}
                </div>
              ) : activeLesson ? (
                activeLesson.locked || !activeLesson.videoUrl || !activeLesson.watermark ? (
                  <div className="glass-card rounded-3xl p-8 text-center">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-300">
                      <Lock className="h-8 w-8" />
                    </div>
                    <h2 className="mt-4 text-xl font-extrabold text-white">{activeLesson.title}</h2>
                    <p className="mt-2 text-sm text-slate-300">
                      هذه الحصة مغلقة — فعّل الكورس الآن بكود تفعيل أو دفع أونلاين فوري (
                      {formatEgp(data.course.priceEgp)}) لفتح كل الحصص والامتحانات.
                    </p>

                    <div className="mx-auto mt-6 max-w-md space-y-3">
                      <form
                        onSubmit={(e) => void handleQuickUnlockCode(e)}
                        className="flex gap-2"
                      >
                        <input
                          type="text"
                          value={codeInput}
                          onChange={(e) => setCodeInput(e.target.value)}
                          placeholder="أدخل كود التفعيل مثل PHY-2026-A101"
                          className="flex-1 rounded-xl border border-slate-700 bg-navy-950 px-3 py-2.5 font-mono text-sm text-white focus:border-cyan-400 focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={unlockBusy}
                          className="inline-flex items-center gap-1 rounded-xl bg-cyan-400 px-4 py-2.5 text-xs font-extrabold text-slate-950"
                        >
                          <KeyRound className="h-4 w-4" />
                          تفعيل
                        </button>
                      </form>
                      <button
                        type="button"
                        disabled={unlockBusy}
                        onClick={() => void handleQuickMockPay()}
                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 py-2.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25"
                      >
                        <CreditCard className="h-4 w-4" />
                        دفع فوري بـ Vodafone Cash (تجريبي) — {formatEgp(data.course.priceEgp)}
                      </button>
                    </div>
                  </div>
                ) : (
                  <WatermarkedVideo
                    videoUrl={activeLesson.videoUrl}
                    title={activeLesson.title}
                    watermark={activeLesson.watermark}
                  />
                )
              ) : null}

              {/* Course Info */}
              <div className="glass-card rounded-2xl p-5">
                <h1 className="text-xl font-extrabold text-white">{data.course.title}</h1>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  {data.course.description}
                </p>
              </div>
            </div>

            {/* Sidebar: Lessons + Exams */}
            <aside className="space-y-5 lg:col-span-4">
              <div className="glass-card rounded-2xl p-4">
                <h2 className="mb-3 text-base font-bold text-white">
                  حصص الكورس ({data.lessons.length})
                </h2>
                <div className="space-y-2">
                  {data.lessons.map((lesson) => {
                    const isSelected = activeLesson?.id === lesson.id && !activeExam;
                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => {
                          setActiveExam(null);
                          setExamResult(null);
                          setSelectedLessonId(lesson.id);
                        }}
                        className={`flex w-full items-start justify-between gap-2 rounded-xl border p-3 text-right transition ${
                          isSelected
                            ? 'border-cyan-400 bg-cyan-400/15'
                            : 'border-slate-800 bg-navy-950/70 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          {lesson.locked ? (
                            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                          ) : (
                            <PlayCircle className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                          )}
                          <div>
                            <p className="text-xs font-bold text-white">{lesson.title}</p>
                            <p className="mt-0.5 text-[11px] text-slate-400">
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

              <div className="glass-card rounded-2xl p-4">
                <h2 className="mb-3 flex items-center gap-1.5 text-base font-bold text-white">
                  <FileCheck2 className="h-4 w-4 text-cyan-400" />
                  امتحانات الكورس ({data.exams.length})
                </h2>
                {data.exams.length === 0 ? (
                  <p className="text-xs text-slate-400">لا توجد امتحانات مضافة لهذا الفصل بعد.</p>
                ) : (
                  <div className="space-y-2.5">
                    {data.exams.map((ex) => (
                      <div
                        key={ex.id}
                        className="rounded-xl border border-slate-800 bg-navy-950/70 p-3"
                      >
                        <p className="text-xs font-bold text-white">{ex.title}</p>
                        <p className="mt-1 text-[11px] text-slate-400">
                          {ex.questionsCount} أسئلة • {ex.durationMinutes} دقيقة
                        </p>
                        <div className="mt-2.5 flex items-center justify-between gap-2">
                          {ex.latestAttempt ? (
                            <span className="text-xs font-bold text-emerald-300">
                              آخر نتيجة: {ex.latestAttempt.percentage}%
                            </span>
                          ) : (
                            <span className="text-xs text-amber-300">لم يتم الحل بعد</span>
                          )}
                          <button
                            type="button"
                            disabled={!data.course.enrolled}
                            onClick={() => void startExam(ex.id)}
                            className="rounded-lg bg-cyan-400 px-3 py-1 text-xs font-extrabold text-slate-950 disabled:opacity-40"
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
        <div className="min-h-screen p-10 text-center text-slate-300">جاري تحميل الكورس...</div>
      }
    >
      <StudentCourseContent />
    </Suspense>
  );
}
