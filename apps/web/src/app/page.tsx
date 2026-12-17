'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  FileCheck2,
  GraduationCap,
  KeyRound,
  MessageCircle,
  QrCode,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import type { UserRole } from '@fixflow/shared';
import { useAuth } from '@/lib/auth';
import { DemoBadge, Navbar } from '@/components/Navbar';

const FEATURES = [
  {
    icon: ShieldCheck,
    title: 'حماية الفيديوهات ضد التسريب',
    desc: 'علامة مائية متحركة باسم ورقم الطالب، منع التحميل، جاهز للربط مع Bunny Stream / VdoCipher.',
  },
  {
    icon: KeyRound,
    title: 'أكواد تفعيل للسناتر والمكتبات',
    desc: 'توليد دفعات أكواد صالحة لمرة واحدة بضغطة زر مع طباعة وتصدير CSV وتتبع كل كود.',
  },
  {
    icon: CreditCard,
    title: 'دفع إلكتروني فوري',
    desc: 'فودافون كاش، فوري، والبطاقات البنكية مع تفعيل تلقائي للكورس فور الدفع (جاهز لـ Paymob).',
  },
  {
    icon: FileCheck2,
    title: 'امتحانات بوقت وتصحيح تلقائي',
    desc: 'أسئلة اختيار من متعدد بمؤقت، تصحيح فوري، وتقرير تفصيلي بالإجابات الصحيحة.',
  },
  {
    icon: QrCode,
    title: 'حضور القاعة بـ QR Code',
    desc: 'كارت QR لكل طالب ومسح سريع بكاميرا الموبايل أو اللابتوب مع تسجيل فوري للغياب.',
  },
  {
    icon: MessageCircle,
    title: 'تقارير ولي الأمر على واتساب',
    desc: 'بوابة خاصة لولي الأمر وتقرير جاهز للواتساب بالحضور والدرجات والكورسات المفعّلة.',
  },
];

export default function HomePage() {
  const { demoLogin } = useAuth();
  const router = useRouter();
  const [busyRole, setBusyRole] = useState<UserRole | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleDemo(role: UserRole, target: string) {
    setBusyRole(role);
    setError(null);
    try {
      await demoLogin(role);
      router.push(target);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تسجيل الدخول التجريبي');
    } finally {
      setBusyRole(null);
    }
  }

  return (
    <div className="min-h-screen">
      <Navbar subtitle="WEB • MOBILE • SYSTEMS" />

      <main className="mx-auto max-w-7xl px-4 pb-20 pt-10 sm:pt-14">
        {/* Hero */}
        <section className="glass-card relative overflow-hidden rounded-3xl p-6 sm:p-10 lg:p-12">
          <div className="pointer-events-none absolute -left-24 -top-24 h-64 w-64 rounded-full bg-cyan-500/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -right-24 h-64 w-64 rounded-full bg-blue-600/20 blur-3xl" />

          <div className="relative z-10 grid items-center gap-8 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-7">
              <DemoBadge text="نسخة تجريبية حية • جاهزة للعرض على المدرسين" />
              <h1 className="text-3xl font-extrabold leading-tight text-white sm:text-5xl">
                منصتك التعليمية..{' '}
                <span className="bg-gradient-to-l from-cyan-300 to-blue-400 bg-clip-text text-transparent">
                  باسمك
                </span>
              </h1>
              <p className="max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
                موقع + تطبيق موبايل مخصص للمدرسين والسناتر التعليمية في مصر. احمِ فيديوهاتك من
                السرقة، حصّل اشتراكاتك بأكواد أو فودافون كاش وفوري، وتابع الحضور والامتحانات مع
                ولي الأمر تلقائياً.
              </p>

              {error ? (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-200">
                  {error}
                </div>
              ) : null}

              {/* One-Click Demo Launchers */}
              <div className="grid gap-3 pt-2 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={busyRole !== null}
                  onClick={() => void handleDemo('teacher', '/teacher')}
                  className="flex items-center justify-between rounded-2xl bg-gradient-to-l from-cyan-400 to-blue-500 px-5 py-3.5 text-right text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:opacity-95 disabled:opacity-60"
                >
                  <div>
                    <p className="text-sm font-extrabold">
                      {busyRole === 'teacher' ? 'جاري الدخول...' : 'دخول كمدرس (لوحة التحكم)'}
                    </p>
                    <p className="text-xs font-medium text-slate-900/80">
                      أ. أحمد سمير • الإيرادات، الأكواد، الامتحانات، QR
                    </p>
                  </div>
                  <ArrowLeft className="h-5 w-5 shrink-0" />
                </button>

                <button
                  type="button"
                  disabled={busyRole !== null}
                  onClick={() => void handleDemo('student', '/student')}
                  className="flex items-center justify-between rounded-2xl border border-cyan-400/40 bg-cyan-400/10 px-5 py-3.5 text-right text-white transition hover:bg-cyan-400/20 disabled:opacity-60"
                >
                  <div>
                    <p className="text-sm font-extrabold text-cyan-200">
                      {busyRole === 'student' ? 'جاري الدخول...' : 'دخول كطالب'}
                    </p>
                    <p className="text-xs text-slate-300">
                      يوسف محمد • فيديو بعلامة مائية، كود تفعيل، امتحان
                    </p>
                  </div>
                  <GraduationCap className="h-5 w-5 shrink-0 text-cyan-300" />
                </button>

                <button
                  type="button"
                  disabled={busyRole !== null}
                  onClick={() => void handleDemo('parent', '/parent')}
                  className="flex items-center justify-between rounded-2xl border border-slate-700 bg-navy-900/90 px-5 py-3.5 text-right text-white transition hover:border-cyan-400/50 disabled:opacity-60"
                >
                  <div>
                    <p className="text-sm font-extrabold">
                      {busyRole === 'parent' ? 'جاري الدخول...' : 'دخول كولي أمر'}
                    </p>
                    <p className="text-xs text-slate-400">
                      م. محمد علي • متابعة الدرجات والحضور وتقرير واتساب
                    </p>
                  </div>
                  <Users className="h-5 w-5 shrink-0 text-blue-400" />
                </button>

                <Link
                  href="/t/ahmed-samir"
                  className="flex items-center justify-between rounded-2xl border border-slate-700 bg-navy-900/90 px-5 py-3.5 text-right text-white transition hover:border-cyan-400/50"
                >
                  <div>
                    <p className="text-sm font-extrabold">معاينة صفحة المدرس العامة</p>
                    <p className="text-xs text-slate-400">
                      /t/ahmed-samir • واجهة المدرس بهويته وكورساته
                    </p>
                  </div>
                  <Sparkles className="h-5 w-5 shrink-0 text-amber-300" />
                </Link>
              </div>
            </div>

            {/* Demo Quick-Guide Card */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-slate-700/80 bg-navy-950/90 p-5 shadow-xl">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-sm font-bold text-cyan-300">سيناريو عرض سريع (دقيقتين)</span>
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                    بيانات تجريبية جاهزة
                  </span>
                </div>
                <ol className="space-y-2.5 text-xs leading-relaxed text-slate-300">
                  <li className="flex gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                    <span>
                      افتح <strong className="text-white">حساب الطالب</strong> وجرّب تشغيل فيديو
                      الفصل الأول لرؤية <strong className="text-cyan-300">العلامة المائية المتحركة</strong>.
                    </span>
                  </li>
                  <li className="flex gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                    <span>
                      فعّل الفصل الثاني بالكود التجريبي{' '}
                      <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-cyan-300">
                        PHY-2026-A101
                      </code>{' '}
                      أو افتح الفصل الثالث بالدفع أونلاين (فودافون كاش / فوري).
                    </span>
                  </li>
                  <li className="flex gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                    <span>
                      ادخل <strong className="text-white">الامتحان السريع</strong> وشاهد التصحيح
                      الفوري والدرجة.
                    </span>
                  </li>
                  <li className="flex gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                    <span>
                      انتقل إلى <strong className="text-white">لوحة المدرس</strong> لتوليد أكواد
                      جديدة وتسجيل حضور الطالب{' '}
                      <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-cyan-300">
                        STU-1001
                      </code>
                      .
                    </span>
                  </li>
                  <li className="flex gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                    <span>
                      افتح <strong className="text-white">حساب ولي الأمر</strong> واضغط إرسال
                      التقرير على واتساب.
                    </span>
                  </li>
                </ol>

                <div className="mt-4 rounded-xl border border-cyan-500/25 bg-cyan-500/10 p-3 text-xs text-cyan-100">
                  <p className="font-bold text-cyan-300">🎯 عرض أول 5 مدرسين (العملاء المؤسسين)</p>
                  <p className="mt-1 text-slate-200">
                    خصم حتى 40% على التأسيس + شهر دعم فني مجاني + تسليم خلال 1–2 أسبوع.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section className="mt-12">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-2xl font-extrabold text-white">كل اللي المدرس محتاجه في مكان واحد</h2>
              <p className="mt-1 text-sm text-slate-400">
                مبنية بالكامل بالعربية (RTL) ومصممة لطريقة شغل المدرسين والسناتر في مصر
              </p>
            </div>
            <span className="text-xs text-slate-400">Next.js • Express API • PostgreSQL • Multi-Tenant</span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="glass-card rounded-2xl p-5 transition hover:border-cyan-400/40"
                >
                  <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-white">{f.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
