import Link from 'next/link';
import { ArrowRight, Compass } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
      <div className="surface-card max-w-md rounded-3xl p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigoBrand-soft text-indigoBrand">
          <Compass className="h-7 w-7" />
        </div>
        <p className="mt-4 font-mono text-sm font-extrabold text-goldPrestige">404</p>
        <h1 className="mt-1 text-2xl font-extrabold text-ink-primary">الصفحة غير موجودة</h1>
        <p className="mt-2 text-sm text-ink-secondary">
          الرابط الذي تبحث عنه غير متاح أو تم نقله. يمكنك العودة للرئيسية أو معاينة منصة المدرس.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="btn-emerald inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm"
          >
            <ArrowRight className="h-4 w-4" />
            العودة للرئيسية
          </Link>
          <Link
            href="/t/ahmed-samir"
            className="surface-subtle rounded-xl px-5 py-2.5 text-sm font-bold text-ink-primary"
          >
            صفحة المدرس
          </Link>
        </div>
      </div>
    </div>
  );
}
