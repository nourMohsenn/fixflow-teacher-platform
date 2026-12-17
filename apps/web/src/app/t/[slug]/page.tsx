'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  BookOpen,
  CheckCircle2,
  FileCheck2,
  GraduationCap,
  Lock,
  MessageCircle,
  PlayCircle,
  ShieldCheck,
  Users,
} from 'lucide-react';
import type { CourseSummaryDTO, TenantDTO } from '@fixflow/shared';
import { apiFetch, formatEgp } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Navbar } from '@/components/Navbar';

interface PublicTenantResponse {
  tenant: TenantDTO;
  courses: CourseSummaryDTO[];
}

export default function TeacherPublicPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug ?? 'ahmed-samir';
  const router = useRouter();
  const { user, demoLogin, login } = useAuth();

  const [data, setData] = useState<PublicTenantResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showLogin, setShowLogin] = useState(false);
  const [phone, setPhone] = useState('01011111111');
  const [password, setPassword] = useState('Demo@1234');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiFetch<PublicTenantResponse>(`/api/public/tenants/${encodeURIComponent(slug)}`)
      .then((res) => {
        if (active) {
          setData(res);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'تعذر تحميل صفحة المدرس');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, user?.id]);

  async function handleStudentLogin(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setLoginError(null);
    try {
      const res = await login(phone, password, slug);
      if (res.user.role === 'teacher' || res.user.role === 'assistant') {
        router.push('/teacher');
      } else if (res.user.role === 'parent') {
        router.push('/parent');
      } else {
        router.push('/student');
      }
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'فشل تسجيل الدخول');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleQuickStudentDemo() {
    await demoLogin('student');
    router.push('/student');
  }

  return (
    <div className="min-h-screen">
      <Navbar subtitle={data ? `${data.tenant.name} — ${data.tenant.title}` : 'صفحة المدرس'} />

      <main className="mx-auto max-w-6xl px-4 pb-20 pt-8">
        {loading ? (
          <div className="glass-card rounded-3xl p-10 text-center text-slate-300">
            جاري تحميل منصة المدرس...
          </div>
        ) : error || !data ? (
          <div className="glass-card rounded-3xl p-10 text-center">
            <p className="text-lg font-bold text-rose-300">{error ?? 'المنصة غير موجودة'}</p>
            <Link
              href="/"
              className="mt-4 inline-block rounded-xl bg-cyan-400 px-5 py-2.5 text-sm font-bold text-slate-950"
            >
              العودة للصفحة الرئيسية
            </Link>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Teacher Hero Banner */}
            <section className="glass-card relative overflow-hidden rounded-3xl p-6 sm:p-10">
              <div className="pointer-events-none absolute -left-20 top-0 h-56 w-56 rounded-full bg-cyan-400/15 blur-3xl" />

              <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">
                <div className="flex items-start gap-4">
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400 to-blue-600 text-2xl font-extrabold text-slate-950 shadow-xl shadow-cyan-500/20">
                    {data.tenant.logoText}
                  </div>
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-cyan-400/15 px-3 py-0.5 text-xs font-bold text-cyan-300">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      منصة تعليمية معتمدة • FixFlow Tech
                    </span>
                    <h1 className="mt-2 text-2xl font-extrabold text-white sm:text-4xl">
                      {data.tenant.name}
                    </h1>
                    <p className="text-base font-semibold text-cyan-300">{data.tenant.title}</p>
                    <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
                      {data.tenant.bio}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-col gap-2.5 sm:min-w-[230px]">
                  <button
                    type="button"
                    onClick={() => void handleQuickStudentDemo()}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-cyan-400 to-blue-500 px-5 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:opacity-95"
                  >
                    <GraduationCap className="h-4 w-4" />
                    دخول سريع كطالب تجريبي
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowLogin((v) => !v)}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-navy-900 px-5 py-2.5 text-sm font-bold text-white transition hover:border-cyan-400"
                  >
                    تسجيل الدخول برقم الهاتف
                  </button>
                  <a
                    href={`https://wa.me/${data.tenant.whatsapp}?text=${encodeURIComponent(
                      `السلام عليكم ${data.tenant.name}، أرغب في الاستفسار عن الاشتراك في الكورسات.`,
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-5 py-2.5 text-sm font-bold text-emerald-300 transition hover:bg-emerald-500/25"
                  >
                    <MessageCircle className="h-4 w-4" />
                    تواصل عبر واتساب
                  </a>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3 border-t border-slate-800 pt-5 sm:grid-cols-4">
                <div className="rounded-xl bg-navy-950/70 p-3">
                  <p className="text-xs text-slate-400">طلاب المنصة</p>
                  <p className="mt-1 flex items-center gap-1.5 text-lg font-extrabold text-white">
                    <Users className="h-4 w-4 text-cyan-400" />+
                    {data.tenant.statsStudentsCount.toLocaleString('ar-EG')}
                  </p>
                </div>
                <div className="rounded-xl bg-navy-950/70 p-3">
                  <p className="text-xs text-slate-400">الكورسات المتاحة</p>
                  <p className="mt-1 flex items-center gap-1.5 text-lg font-extrabold text-white">
                    <BookOpen className="h-4 w-4 text-cyan-400" />
                    {data.courses.length} فصول كاملة
                  </p>
                </div>
                <div className="rounded-xl bg-navy-950/70 p-3">
                  <p className="text-xs text-slate-400">حماية المحتوى</p>
                  <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-emerald-300">
                    <ShieldCheck className="h-4 w-4" />
                    علامة مائية ذكية
                  </p>
                </div>
                <div className="rounded-xl bg-navy-950/70 p-3">
                  <p className="text-xs text-slate-400">طرق الاشتراك</p>
                  <p className="mt-1 text-sm font-bold text-cyan-200">أكواد • فودافون كاش • فوري</p>
                </div>
              </div>
            </section>

            {/* Optional Phone Login Form */}
            {showLogin ? (
              <section className="glass-card mx-auto max-w-md rounded-2xl p-6">
                <h2 className="text-lg font-bold text-white">تسجيل الدخول إلى منصة {data.tenant.name}</h2>
                <p className="mt-1 text-xs text-slate-400">
                  حساب الطالب التجريبي: <code className="text-cyan-300">01011111111</code> /{' '}
                  <code className="text-cyan-300">Demo@1234</code>
                </p>
                <form onSubmit={(e) => void handleStudentLogin(e)} className="mt-4 space-y-3">
                  <div>
                    <label className="mb-1 block text-xs text-slate-300">رقم الهاتف</label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-navy-950 px-3 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-300">كلمة المرور</label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-navy-950 px-3 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                  {loginError ? (
                    <p className="text-xs text-rose-300">{loginError}</p>
                  ) : null}
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded-xl bg-cyan-400 py-2.5 text-sm font-extrabold text-slate-950 hover:opacity-95 disabled:opacity-50"
                  >
                    {submitting ? 'جاري التحقق...' : 'دخول'}
                  </button>
                </form>
              </section>
            ) : null}

            {/* Courses Catalog */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-extrabold text-white">الكورسات المتاحة</h2>
                <span className="text-xs text-slate-400">الحصة الأولى مجانية للمعاينة في كل فصل</span>
              </div>

              <div className="grid gap-5 md:grid-cols-3">
                {data.courses.map((course, idx) => (
                  <div
                    key={course.id}
                    className="glass-card flex flex-col justify-between rounded-2xl p-5 transition hover:border-cyan-400/50"
                  >
                    <div>
                      <div className="mb-3 flex items-center justify-between">
                        <span className="rounded-lg bg-blue-500/15 px-2.5 py-1 text-xs font-bold text-blue-300">
                          {course.grade}
                        </span>
                        <span className="text-base font-extrabold text-cyan-300">
                          {formatEgp(course.priceEgp)}
                        </span>
                      </div>

                      <div className="mb-3 flex h-28 items-center justify-center rounded-xl bg-gradient-to-br from-navy-950 via-navy-800 to-blue-950/60 border border-slate-800">
                        <div className="text-center">
                          <PlayCircle className="mx-auto h-9 w-9 text-cyan-400" />
                          <p className="mt-1 text-xs font-semibold text-slate-300">
                            الفصل #{idx + 1} • {course.lessonsCount} حصص فيديو
                          </p>
                        </div>
                      </div>

                      <h3 className="text-base font-bold text-white">{course.title}</h3>
                      <p className="mt-2 text-xs leading-relaxed text-slate-300">
                        {course.description}
                      </p>
                    </div>

                    <div className="mt-5 space-y-3 border-t border-slate-800 pt-4">
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <BookOpen className="h-3.5 w-3.5 text-cyan-400" />
                          {course.lessonsCount} حصص
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <FileCheck2 className="h-3.5 w-3.5 text-blue-400" />
                          {course.examsCount} امتحانات
                        </span>
                      </div>

                      {course.enrolled ? (
                        <Link
                          href={`/student/courses/${course.id}`}
                          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-500/20 py-2.5 text-xs font-bold text-emerald-300 ring-1 ring-emerald-500/40 transition hover:bg-emerald-500/30"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          مفعّل — ابدأ المشاهدة
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void handleQuickStudentDemo()}
                          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-cyan-400 py-2.5 text-xs font-extrabold text-slate-950 transition hover:opacity-95"
                        >
                          <Lock className="h-3.5 w-3.5" />
                          اشترك الآن أو جرّب الحصة المجانية
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
