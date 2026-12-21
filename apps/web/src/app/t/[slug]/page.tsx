'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  BookOpen,
  CheckCircle2,
  Eye,
  FileCheck2,
  GraduationCap,
  KeyRound,
  LayoutDashboard,
  Lock,
  MessageCircle,
  PlayCircle,
  Settings,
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

const GRADES = ['الصف الثالث الثانوي', 'الصف الثاني الثانوي', 'الصف الأول الثانوي'];

export default function TeacherPublicPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug ?? 'ahmed-samir';
  const router = useRouter();
  const { user, demoLogin, login } = useAuth();

  const [data, setData] = useState<PublicTenantResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedGrade, setSelectedGrade] = useState<string>('الكل');

  const [showLogin, setShowLogin] = useState(false);
  const [phone, setPhone] = useState('01011111111');
  const [password, setPassword] = useState('Demo@1234');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [demoBusy, setDemoBusy] = useState(false);
  const [demoError, setDemoError] = useState<string | null>(null);

  const isTeacherAdmin = user?.role === 'teacher' || user?.role === 'assistant';
  const isParent = user?.role === 'parent';
  const isStudent = user?.role === 'student';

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
          setError(err instanceof Error ? err.message : 'تعذر تحميل صفحة الأكاديمية');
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

  async function handleVisitorStudentAction(courseId?: string) {
    setDemoError(null);
    if (isStudent) {
      router.push(courseId ? `/student/courses/${courseId}` : '/student');
      return;
    }
    setDemoBusy(true);
    try {
      await demoLogin('student', slug);
      router.push(courseId ? `/student/courses/${courseId}` : '/student');
    } catch (err) {
      setDemoError(err instanceof Error ? err.message : 'تعذر الدخول إلى بوابة الطالب');
    } finally {
      setDemoBusy(false);
    }
  }

  const visibleCourses =
    data?.courses.filter((c) => selectedGrade === 'الكل' || c.grade === selectedGrade) ?? [];

  return (
    <div className="min-h-screen pb-12">
      <Navbar
        mode="tenant"
        tenantOverride={data?.tenant}
        subtitle={data ? data.tenant.title : 'الموقع العام للأكاديمية'}
      />

      {/* Admin Preview Bar when the Teacher/Admin views their own public storefront */}
      {isTeacherAdmin ? (
        <div className="border-b border-goldPrestige/35 bg-goldPrestige-soft">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-3 py-2.5 sm:flex-row sm:items-center sm:px-4">
            <div className="flex items-center gap-2 text-xs font-extrabold text-goldPrestige">
              <Eye className="h-4 w-4 shrink-0" />
              <span>
                وضع معاينة المدير — هذه هي الواجهة العامة التي يراها الطلاب الجدد للاشتراك في كورساتك
              </span>
            </div>
            <Link
              href="/teacher"
              className="btn-indigo inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs"
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              العودة للوحة الإدارة
            </Link>
          </div>
        </div>
      ) : null}

      <main className="mx-auto max-w-6xl px-3 pb-12 pt-5 sm:px-4 sm:pt-8">
        {loading ? (
          <div className="surface-card rounded-3xl p-8 text-center text-sm text-ink-secondary">
            جاري تحميل واجهة الأكاديمية...
          </div>
        ) : error || !data ? (
          <div className="surface-card rounded-3xl p-8 text-center">
            <p className="text-base font-extrabold text-dangerSoft">{error ?? 'المنصة غير موجودة'}</p>
            <Link
              href="/"
              className="btn-emerald mt-4 inline-block rounded-xl px-5 py-2.5 text-sm"
            >
              العودة للصفحة الرئيسية
            </Link>
          </div>
        ) : (
          <div className="space-y-6 sm:space-y-8">
            {demoError ? (
              <div className="rounded-2xl border border-dangerSoft/40 bg-dangerSoft-soft px-4 py-3 text-sm font-bold text-dangerSoft">
                {demoError}
              </div>
            ) : null}

            {/* Academy Hero */}
            <section className="surface-card overflow-hidden rounded-2xl p-5 sm:rounded-3xl sm:p-8 lg:p-10">
              <div className="grid items-center gap-6 lg:grid-cols-12 lg:gap-8">
                <div className="space-y-4 lg:col-span-7">
                  <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-goldPrestige/35 bg-goldPrestige-soft px-3 py-1 text-[11px] font-extrabold text-goldPrestige sm:text-xs">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">أكاديمية رسمية معتمدة • بث محمي DRM</span>
                  </span>

                  <div className="flex items-center gap-3.5 sm:gap-4">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-goldPrestige/45 bg-indigoBrand-solid text-lg font-black text-indigoBrand-fg shadow-md sm:h-20 sm:w-20 sm:text-2xl">
                      {data.tenant.logoText}
                    </div>
                    <div className="min-w-0">
                      <h1 className="text-xl font-extrabold text-ink-primary sm:text-3xl lg:text-4xl">
                        أكاديمية {data.tenant.name}
                      </h1>
                      <p className="text-xs font-bold text-indigoBrand sm:text-base">
                        {data.tenant.title}
                      </p>
                    </div>
                  </div>

                  <p className="max-w-2xl text-sm leading-relaxed text-ink-secondary">
                    {data.tenant.bio}
                  </p>

                  {/* Role-aware Hero Actions */}
                  <div className="flex flex-col gap-2.5 pt-1 sm:flex-row sm:flex-wrap">
                    {isTeacherAdmin ? (
                      <>
                        <Link
                          href="/teacher"
                          className="btn-emerald inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm shadow-sm"
                        >
                          <LayoutDashboard className="h-4 w-4" />
                          إدارة الأكاديمية والطلاب (Admin)
                        </Link>
                        <Link
                          href="/teacher?tab=codes"
                          className="surface-subtle inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-ink-primary transition hover:border-indigoBrand"
                        >
                          <KeyRound className="h-4 w-4 text-goldPrestige" />
                          توليد كروت الشحن
                        </Link>
                      </>
                    ) : isParent ? (
                      <Link
                        href="/parent"
                        className="btn-emerald inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm shadow-sm"
                      >
                        <Users className="h-4 w-4" />
                        العودة لبوابة ولي الأمر
                      </Link>
                    ) : (
                      <>
                        <button
                          type="button"
                          disabled={demoBusy}
                          onClick={() => void handleVisitorStudentAction()}
                          className="btn-emerald inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm shadow-sm disabled:opacity-60"
                        >
                          <GraduationCap className="h-4 w-4" />
                          {demoBusy
                            ? 'جاري الدخول...'
                            : isStudent
                              ? 'فتح قاعة مذاكرتي'
                              : 'جرّب الحصة المجانية كطالب'}
                        </button>
                        {!isStudent ? (
                          <button
                            type="button"
                            onClick={() => setShowLogin((v) => !v)}
                            className="surface-subtle inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-ink-primary transition hover:border-indigoBrand"
                          >
                            <KeyRound className="h-4 w-4 text-goldPrestige" />
                            تسجيل الدخول
                          </button>
                        ) : null}
                      </>
                    )}

                    <a
                      href={`https://wa.me/${data.tenant.whatsapp}?text=${encodeURIComponent(
                        `السلام عليكم ${data.tenant.name}، أرغب في الاستفسار عن الأكاديمية.`,
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-emeraldAction/35 bg-emeraldAction-soft px-4 py-3 text-sm font-bold text-emeraldAction transition hover:opacity-85"
                    >
                      <MessageCircle className="h-4 w-4" />
                      دعم واتساب
                    </a>
                  </div>

                  {/* Payment Trust Strip */}
                  <div className="flex flex-wrap items-center gap-2 border-t border-line-subtle pt-4 text-[11px] font-extrabold">
                    <span className="text-ink-secondary">طرق الاشتراك المعتمدة:</span>
                    <span className="rounded-lg bg-dangerSoft-soft px-2.5 py-1 text-dangerSoft">
                      ● فودافون كاش
                    </span>
                    <span className="rounded-lg bg-goldPrestige-soft px-2.5 py-1 text-goldPrestige">
                      🏪 فوري Fawry
                    </span>
                    <span className="rounded-lg bg-indigoBrand-soft px-2.5 py-1 text-indigoBrand">
                      💳 كروت السنتر
                    </span>
                  </div>
                </div>

                {/* Stats & Preview Stage */}
                <div className="lg:col-span-5">
                  <div className="surface-subtle rounded-2xl p-4">
                    <div className="flex h-36 flex-col items-center justify-center rounded-xl border border-indigoBrand/30 bg-surface-1 p-4 text-center sm:h-40">
                      <PlayCircle className="h-11 w-11 text-emeraldAction" />
                      <p className="mt-2 text-sm font-extrabold text-ink-primary">
                        نظام الشرح المحمي للثانوية العامة
                      </p>
                      <p className="mt-1 text-xs text-ink-secondary">
                        فيديوهات بعلامة مائية + ملازم PDF + امتحانات تابلت
                      </p>
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-xl bg-surface-1 p-2 sm:p-2.5">
                        <p
                          className="font-mono text-sm font-extrabold text-ink-primary sm:text-base"
                          dir="ltr"
                        >
                          +{data.tenant.statsStudentsCount.toLocaleString('en-US')}
                        </p>
                        <p className="text-[10px] text-ink-secondary sm:text-[11px]">طالب</p>
                      </div>
                      <div className="rounded-xl bg-surface-1 p-2 sm:p-2.5">
                        <p className="text-sm font-extrabold text-emeraldAction sm:text-base">
                          {data.courses.length} فصول
                        </p>
                        <p className="text-[10px] text-ink-secondary sm:text-[11px]">منهج كامل</p>
                      </div>
                      <div className="rounded-xl bg-surface-1 p-2 sm:p-2.5">
                        <p className="text-sm font-extrabold text-goldPrestige sm:text-base">DRM</p>
                        <p className="text-[10px] text-ink-secondary sm:text-[11px]">حماية ذكية</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Optional Phone Login Form (visitors only) */}
            {showLogin && !user ? (
              <section className="surface-card mx-auto max-w-md rounded-2xl p-5 sm:p-6">
                <h2 className="text-lg font-extrabold text-ink-primary">
                  تسجيل الدخول إلى أكاديمية {data.tenant.name}
                </h2>
                <p className="mt-1 text-xs text-ink-secondary">
                  طالب: <code className="font-mono font-bold text-indigoBrand" dir="ltr">01011111111</code>{' '}
                  • مدرس: <code className="font-mono font-bold text-goldPrestige" dir="ltr">01000000001</code>{' '}
                  • كلمة المرور:{' '}
                  <code className="font-mono font-bold text-indigoBrand" dir="ltr">Demo@1234</code>
                </p>
                <form onSubmit={(e) => void handleStudentLogin(e)} className="mt-4 space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-ink-secondary">رقم الهاتف</label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      dir="ltr"
                      className="input-field w-full rounded-xl px-3 py-2.5 text-right font-mono text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-ink-secondary">كلمة المرور</label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="input-field w-full rounded-xl px-3 py-2.5 text-sm"
                    />
                  </div>
                  {loginError ? (
                    <p className="rounded-lg bg-dangerSoft-soft px-3 py-2 text-xs font-bold text-dangerSoft">
                      {loginError}
                    </p>
                  ) : null}
                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-emerald w-full rounded-xl py-2.5 text-sm disabled:opacity-50"
                  >
                    {submitting ? 'جاري التحقق...' : 'دخول للمنصة'}
                  </button>
                </form>
              </section>
            ) : null}

            {/* Courses Catalog */}
            <section className="space-y-4">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-lg font-extrabold text-ink-primary sm:text-xl">
                    {isTeacherAdmin ? 'كورساتك المنشورة على الموقع العام' : 'الفصول والكورسات المتاحة'}
                  </h2>
                  <p className="text-xs text-ink-secondary">
                    {isTeacherAdmin
                      ? 'يمكنك توليد كروت التفعيل ومتابعة الاشتراكات لكل فصل من لوحة الإدارة'
                      : 'الحصة الأولى مفتوحة مجاناً للمعاينة في كل فصل'}
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {['الكل', ...GRADES].map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setSelectedGrade(g)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                        selectedGrade === g
                          ? 'bg-indigoBrand-solid text-indigoBrand-fg'
                          : 'surface-subtle text-ink-secondary hover:text-ink-primary'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>

              {visibleCourses.length === 0 ? (
                <div className="surface-card rounded-2xl p-8 text-center text-sm text-ink-secondary">
                  لا توجد كورسات منشورة لهذا الصف حالياً.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
                  {visibleCourses.map((course, idx) => (
                    <div
                      key={course.id}
                      className="surface-card flex flex-col justify-between rounded-2xl p-4 transition hover:border-indigoBrand/50 sm:p-5"
                    >
                      <div>
                        <div className="mb-3 rounded-xl border border-indigoBrand/25 bg-indigoBrand-soft p-3.5 sm:p-4">
                          <div className="flex items-center justify-between gap-2">
                            <span className="rounded-full bg-surface-1 px-2.5 py-0.5 text-[11px] font-bold text-indigoBrand">
                              {course.grade}
                            </span>
                            <span className="text-xs font-extrabold text-goldPrestige">
                              الفصل #{idx + 1}
                            </span>
                          </div>
                          <h3 className="mt-2 text-sm font-extrabold text-ink-primary sm:text-base">
                            {course.title}
                          </h3>
                        </div>

                        <p className="text-xs leading-relaxed text-ink-secondary">
                          {course.description}
                        </p>

                        <div className="mt-3.5 flex flex-wrap gap-2 text-[11px] font-bold">
                          <span className="surface-subtle inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-ink-primary">
                            <BookOpen className="h-3.5 w-3.5 text-indigoBrand" />
                            {course.lessonsCount} حصص
                          </span>
                          <span className="surface-subtle inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-ink-primary">
                            <FileCheck2 className="h-3.5 w-3.5 text-emeraldAction" />
                            {course.examsCount} امتحانات
                          </span>
                        </div>
                      </div>

                      <div className="mt-4 space-y-3 border-t border-line-subtle pt-3.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-ink-secondary">سعر الفصل</span>
                          <span className="text-base font-extrabold text-goldPrestige sm:text-lg">
                            {formatEgp(course.priceEgp)}
                          </span>
                        </div>

                        {/* Role-aware course CTA — Teacher NEVER sees "Buy your own course"! */}
                        {isTeacherAdmin ? (
                          <Link
                            href="/teacher?tab=codes"
                            className="btn-indigo flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs"
                          >
                            <Settings className="h-3.5 w-3.5" />
                            إدارة الكورس وتوليد كروت
                          </Link>
                        ) : isParent ? (
                          <Link
                            href="/parent"
                            className="surface-subtle flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold text-ink-primary"
                          >
                            متابعة اشتراك الطالب في بوابة ولي الأمر
                          </Link>
                        ) : course.enrolled ? (
                          <Link
                            href={`/student/courses/${course.id}`}
                            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-emeraldAction/40 bg-emeraldAction-soft py-2.5 text-xs font-extrabold text-emeraldAction transition hover:opacity-85"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                            مفعّل بحسابك — ابدأ المشاهدة
                          </Link>
                        ) : (
                          <button
                            type="button"
                            disabled={demoBusy}
                            onClick={() => void handleVisitorStudentAction(course.id)}
                            className="btn-emerald flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs disabled:opacity-60"
                          >
                            <Lock className="h-3.5 w-3.5" />
                            اشترك الآن أو شاهد الحصة المجانية
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
