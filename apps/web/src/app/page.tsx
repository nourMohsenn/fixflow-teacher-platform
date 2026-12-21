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
  LayoutDashboard,
  MessageCircle,
  QrCode,
  ShieldCheck,
  Store,
  Users,
} from 'lucide-react';
import type { UserRole } from '@fixflow/shared';
import { useAuth } from '@/lib/auth';
import { DemoBadge, Navbar } from '@/components/Navbar';

const FEATURES = [
  {
    icon: ShieldCheck,
    title: 'حماية الفيديوهات ضد التسريب',
    desc: 'علامة مائية متحركة باسم ورقم الطالب، منع التحميل، وجاهز للربط مع Bunny Stream / VdoCipher.',
  },
  {
    icon: KeyRound,
    title: 'كروت شحن للسناتر والمكتبات (A4)',
    desc: 'توليد دفعات أكواد صالحة لمرة واحدة بضغطة زر مع طباعة كروت جاهزة للقص وتصدير CSV آمن.',
  },
  {
    icon: CreditCard,
    title: 'دفع إلكتروني فوري في مصر',
    desc: 'فودافون كاش، فوري، والبطاقات البنكية مع تفعيل تلقائي للكورس فور الدفع (جاهز لـ Paymob).',
  },
  {
    icon: FileCheck2,
    title: 'امتحانات تابلت وتصحيح تلقائي',
    desc: 'نظام سؤال بسؤال مع خريطة تنقل ومؤقت تسليم تلقائي وتقرير تفصيلي بالإجابات الصحيحة.',
  },
  {
    icon: QrCode,
    title: 'حضور القاعة بـ QR Code',
    desc: 'بطاقة QR رقمية لكل طالب ومسح سريع بكاميرا الموبايل أو اللابتوب مع تسجيل فوري للغياب.',
  },
  {
    icon: MessageCircle,
    title: 'تقارير ولي الأمر على واتساب',
    desc: 'بوابة واضحة لولي الأمر ومؤشر التزام أسبوعي مع تقرير جاهز للمشاركة على واتساب.',
  },
];

const SUBJECT_PRESETS = [
  { key: 'physics', label: '⚡ فيزياء', defaultName: 'أ. أحمد سمير', sub: 'فيزياء الثانوية العامة • ٣ ثانوي', mono: 'أ س' },
  { key: 'chemistry', label: '🧪 كيمياء', defaultName: 'د. سارة نبيل', sub: 'كيمياء ثانوية عامة • عربي ولغات', mono: 'س ن' },
  { key: 'arabic', label: '📖 لغة عربية', defaultName: 'أ. محمد صلاح', sub: 'النحو والبلاغة للثانوية العامة', mono: 'م ص' },
];

export default function HomePage() {
  const { demoLogin } = useAuth();
  const router = useRouter();
  const [busyRole, setBusyRole] = useState<UserRole | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [presetIdx, setPresetIdx] = useState(0);
  const [customTeacherName, setCustomTeacherName] = useState('');

  const activePreset = SUBJECT_PRESETS[presetIdx] ?? SUBJECT_PRESETS[0];
  const previewName = customTeacherName.trim() || activePreset.defaultName;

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
    <div className="min-h-screen pb-14">
      <Navbar mode="fixflow" subtitle="WEB • MOBILE • SYSTEMS" />

      <main className="mx-auto max-w-7xl px-3 pb-12 pt-6 sm:px-4 sm:pt-10">
        {/* Hero */}
        <section className="surface-card relative overflow-hidden rounded-2xl p-5 sm:rounded-3xl sm:p-8 lg:p-12">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="space-y-4 sm:space-y-5 lg:col-span-7">
              <DemoBadge text="نسخة بيتا حية • وضع ليلي مريح + وضع نهاري ورقي" />
              <h1 className="text-2xl font-extrabold leading-tight text-ink-primary sm:text-4xl lg:text-5xl">
                منصتك التعليمية.. <span className="text-indigoBrand">باسمك وهويتك</span>
              </h1>
              <p className="max-w-2xl text-sm leading-relaxed text-ink-secondary sm:text-base lg:text-lg">
                نظام متكامل للمدرسين والسناتر في مصر: لوحة إدارة كاملة للمدرس، تطبيق مذاكرة
                وامتحانات للطلاب، وبوابة متابعة وتقارير واتساب لولي الأمر.
              </p>

              {error ? (
                <div className="rounded-xl border border-dangerSoft/40 bg-dangerSoft-soft px-4 py-2.5 text-sm font-bold text-dangerSoft">
                  {error}
                </div>
              ) : null}

              {/* Clean 3 Real App Roles */}
              <div className="space-y-2.5 pt-1">
                <p className="text-xs font-extrabold text-ink-muted">
                  اختر التطبيق الذي تريد تجربته الآن (٣ أدوار فعلية):
                </p>

                <button
                  type="button"
                  disabled={busyRole !== null}
                  onClick={() => void handleDemo('teacher', '/teacher')}
                  className="btn-emerald flex w-full items-center justify-between gap-3 rounded-2xl px-4 py-3.5 text-right shadow-sm disabled:opacity-60 sm:px-5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <LayoutDashboard className="h-5 w-5 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold">
                        {busyRole === 'teacher'
                          ? 'جاري فتح لوحة الإدارة...'
                          : '١. دخول كمدرس — لوحة الإدارة (Admin)'}
                      </p>
                      <p className="truncate text-xs opacity-85">
                        أ. أحمد سمير • إدارة الكورسات، الإيرادات، كروت A4، الامتحانات، بوابة QR
                      </p>
                    </div>
                  </div>
                  <ArrowLeft className="h-5 w-5 shrink-0" />
                </button>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    disabled={busyRole !== null}
                    onClick={() => void handleDemo('student', '/student')}
                    className="btn-indigo flex items-center justify-between gap-2 rounded-2xl px-4 py-3.5 text-right shadow-sm disabled:opacity-60"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold">
                        {busyRole === 'student' ? 'جاري الدخول...' : '٢. تطبيق الطالب'}
                      </p>
                      <p className="truncate text-xs opacity-85">
                        يوسف محمد • فيديو محمي، كود، امتحان
                      </p>
                    </div>
                    <GraduationCap className="h-5 w-5 shrink-0" />
                  </button>

                  <button
                    type="button"
                    disabled={busyRole !== null}
                    onClick={() => void handleDemo('parent', '/parent')}
                    className="surface-subtle flex items-center justify-between gap-2 rounded-2xl px-4 py-3.5 text-right text-ink-primary transition hover:border-indigoBrand disabled:opacity-60"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold">
                        {busyRole === 'parent' ? 'جاري الدخول...' : '٣. بوابة ولي الأمر'}
                      </p>
                      <p className="truncate text-xs text-ink-secondary">
                        م. محمد علي • الدرجات والحضور وواتساب
                      </p>
                    </div>
                    <Users className="h-5 w-5 shrink-0 text-emeraldAction" />
                  </button>
                </div>

                <Link
                  href="/t/ahmed-samir"
                  className="surface-subtle flex items-center justify-between gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-ink-secondary transition hover:border-goldPrestige hover:text-ink-primary"
                >
                  <span className="inline-flex items-center gap-2">
                    <Store className="h-4 w-4 shrink-0 text-goldPrestige" />
                    معاينة الموقع العام للأكاديمية كما يراه الزوار الجدد (/t/ahmed-samir)
                  </span>
                  <ArrowLeft className="h-4 w-4 shrink-0 text-goldPrestige" />
                </Link>
              </div>
            </div>

            {/* Interactive Brand Customizer + Quick Guide */}
            <div className="space-y-4 lg:col-span-5">
              <div className="surface-subtle rounded-2xl p-4 sm:p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-goldPrestige">
                    ✨ جرّب شكل منصتك باسمك الآن
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {SUBJECT_PRESETS.map((p, idx) => (
                      <button
                        key={p.key}
                        type="button"
                        onClick={() => setPresetIdx(idx)}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                          presetIdx === idx
                            ? 'bg-indigoBrand-solid text-indigoBrand-fg'
                            : 'bg-surface-1 text-ink-secondary hover:text-ink-primary'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <input
                  type="text"
                  value={customTeacherName}
                  onChange={(e) => setCustomTeacherName(e.target.value)}
                  placeholder={`اكتب اسمك هنا (مثال: ${activePreset.defaultName})`}
                  className="input-field mb-3 w-full rounded-xl px-3.5 py-2 text-xs"
                />

                <div className="surface-card rounded-xl p-3.5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-goldPrestige/40 bg-indigoBrand-solid text-sm font-black text-indigoBrand-fg">
                      {customTeacherName.trim()
                        ? customTeacherName.trim().slice(0, 2)
                        : activePreset.mono}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold text-ink-primary">
                        أكاديمية {previewName}
                      </p>
                      <p className="truncate text-[11px] font-semibold text-indigoBrand">
                        {activePreset.sub}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5 text-[10px] font-bold">
                    <span className="rounded-full bg-emeraldAction-soft px-2.5 py-0.5 text-emeraldAction">
                      ✓ بث محمي DRM
                    </span>
                    <span className="rounded-full bg-goldPrestige-soft px-2.5 py-0.5 text-goldPrestige">
                      فودافون كاش • فوري
                    </span>
                    <span className="rounded-full bg-indigoBrand-soft px-2.5 py-0.5 text-indigoBrand">
                      كروت سنتر QR
                    </span>
                  </div>
                </div>
              </div>

              <div className="surface-subtle rounded-2xl p-4 sm:p-5">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold text-ink-primary">
                    سيناريو تجربة سريعة (دقيقتين)
                  </span>
                  <span className="rounded-full bg-emeraldAction-soft px-2.5 py-0.5 text-[11px] font-bold text-emeraldAction">
                    بيانات جاهزة
                  </span>
                </div>
                <ol className="space-y-2 text-xs leading-relaxed text-ink-secondary">
                  <li className="flex gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emeraldAction" />
                    <span>
                      ادخل <strong className="text-ink-primary">لوحة المدرس (Admin)</strong> لتوليد
                      كروت طباعة A4، إنشاء امتحان، ومسح حضور{' '}
                      <code className="rounded bg-surface-1 px-1.5 py-0.5 font-mono text-indigoBrand" dir="ltr">
                        STU-1001
                      </code>
                      .
                    </span>
                  </li>
                  <li className="flex gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emeraldAction" />
                    <span>
                      بدّل إلى <strong className="text-ink-primary">تطبيق الطالب</strong> من القائمة
                      العلوية وفعّل الفصل الثاني بالكود{' '}
                      <code className="rounded bg-surface-1 px-1.5 py-0.5 font-mono text-goldPrestige" dir="ltr">
                        PHY-2026-A101
                      </code>
                      ، ثم جرّب امتحان التابلت.
                    </span>
                  </li>
                  <li className="flex gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emeraldAction" />
                    <span>
                      افتح <strong className="text-ink-primary">بوابة ولي الأمر</strong> لمشاهدة
                      مؤشر الالتزام ورسالة واتساب الجاهزة.
                    </span>
                  </li>
                </ol>
              </div>
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section className="mt-10 sm:mt-12">
          <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-xl font-extrabold text-ink-primary sm:text-2xl">
                كل ما يحتاجه المدرس والسنتر في منصة واحدة
              </h2>
              <p className="mt-1 text-xs text-ink-secondary sm:text-sm">
                مبنية بالكامل بالعربية (RTL) ومتجاوبة على الموبايل والتابلت والكمبيوتر
              </p>
            </div>
            <span className="w-fit rounded-full bg-goldPrestige-soft px-3 py-1 text-xs font-extrabold text-goldPrestige">
              🎯 عرض أول ٥ مدرسين: خصم ٤٠٪ على التأسيس
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="surface-card rounded-2xl p-5 transition hover:border-indigoBrand/50"
                >
                  <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-indigoBrand-soft text-indigoBrand">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-extrabold text-ink-primary">{f.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
