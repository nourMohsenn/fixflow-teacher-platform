'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogOut, ShieldCheck, Sparkles, UserCheck } from 'lucide-react';
import type { UserRole } from '@fixflow/shared';
import { useAuth } from '@/lib/auth';

const ROLE_LABELS: Record<UserRole, string> = {
  teacher: 'حساب المدرس',
  assistant: 'حساب المساعد',
  student: 'حساب الطالب',
  parent: 'حساب ولي الأمر',
};

const ROLE_HOME: Record<UserRole, string> = {
  teacher: '/teacher',
  assistant: '/teacher',
  student: '/student',
  parent: '/parent',
};

export function Navbar({ subtitle }: { subtitle?: string }) {
  const { user, demoLogin, logout } = useAuth();
  const router = useRouter();

  async function switchRole(role: UserRole) {
    await demoLogin(role);
    router.push(ROLE_HOME[role]);
  }

  async function handleLogout() {
    await logout();
    router.push('/');
  }

  return (
    <header className="no-print sticky top-0 z-40 border-b border-slate-800/80 bg-navy-950/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 text-sm font-extrabold text-slate-950 shadow-lg shadow-cyan-500/20">
              FF
            </span>
            <div>
              <div className="flex items-center gap-1.5 text-base font-extrabold tracking-tight text-white">
                <span>FixFlow</span>
                <span className="text-cyan-400">Tech</span>
              </div>
              <p className="text-[11px] text-slate-400">
                {subtitle ?? 'منصتك التعليمية.. باسمك'}
              </p>
            </div>
          </Link>
        </div>

        <nav className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
          <Link
            href="/t/ahmed-samir"
            className="rounded-lg border border-slate-700/80 bg-navy-800/80 px-3 py-1.5 text-slate-200 transition hover:border-cyan-400/60 hover:text-cyan-300"
          >
            صفحة المدرس
          </Link>
          <button
            type="button"
            onClick={() => void switchRole('teacher')}
            className={`rounded-lg px-3 py-1.5 transition ${
              user?.role === 'teacher'
                ? 'bg-cyan-400 font-bold text-slate-950'
                : 'border border-slate-700/80 bg-navy-800/80 text-slate-200 hover:border-cyan-400/60'
            }`}
          >
            المدرس
          </button>
          <button
            type="button"
            onClick={() => void switchRole('student')}
            className={`rounded-lg px-3 py-1.5 transition ${
              user?.role === 'student'
                ? 'bg-cyan-400 font-bold text-slate-950'
                : 'border border-slate-700/80 bg-navy-800/80 text-slate-200 hover:border-cyan-400/60'
            }`}
          >
            الطالب
          </button>
          <button
            type="button"
            onClick={() => void switchRole('parent')}
            className={`rounded-lg px-3 py-1.5 transition ${
              user?.role === 'parent'
                ? 'bg-cyan-400 font-bold text-slate-950'
                : 'border border-slate-700/80 bg-navy-800/80 text-slate-200 hover:border-cyan-400/60'
            }`}
          >
            ولي الأمر
          </button>

          {user ? (
            <div className="flex items-center gap-2 border-r border-slate-700 pr-2">
              <span className="hidden items-center gap-1 rounded-full bg-cyan-500/10 px-2.5 py-1 text-xs font-medium text-cyan-300 md:inline-flex">
                <UserCheck className="h-3.5 w-3.5" />
                {user.name} ({ROLE_LABELS[user.role]})
              </span>
              <button
                type="button"
                onClick={() => void handleLogout()}
                title="تسجيل الخروج"
                className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-xs text-rose-300 transition hover:bg-rose-500/20"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">خروج</span>
              </button>
            </div>
          ) : (
            <span className="hidden items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs text-emerald-300 md:inline-flex">
              <Sparkles className="h-3.5 w-3.5" />
              نسخة تجريبية حية
            </span>
          )}
        </nav>
      </div>
    </header>
  );
}

export function DemoBadge({ text }: { text: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-xs font-semibold text-cyan-300">
      <ShieldCheck className="h-3.5 w-3.5" />
      {text}
    </span>
  );
}
