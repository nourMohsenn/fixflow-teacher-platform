'use client';

import Link from 'next/link';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
      <div className="surface-card max-w-md rounded-3xl p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-dangerSoft-soft text-dangerSoft">
          <AlertTriangle className="h-7 w-7" />
        </div>
        <h1 className="mt-4 text-xl font-extrabold text-ink-primary">حدث خطأ غير متوقع</h1>
        <p className="mt-2 text-sm text-ink-secondary">
          {error.message || 'تعذر تحميل هذه الصفحة مؤقتاً، يمكنك إعادة المحاولة الآن.'}
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="btn-emerald inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm"
          >
            <RotateCcw className="h-4 w-4" />
            إعادة المحاولة
          </button>
          <Link
            href="/"
            className="surface-subtle rounded-xl px-5 py-2.5 text-sm font-bold text-ink-primary"
          >
            الرئيسية
          </Link>
        </div>
      </div>
    </div>
  );
}
