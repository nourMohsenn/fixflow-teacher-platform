'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ChevronDown,
  ExternalLink,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  RotateCcw,
  ShieldCheck,
  Store,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import type { TenantDTO, UserRole } from '@fixflow/shared';
import { useAuth } from '@/lib/auth';
import { isStandaloneBetaMode } from '@/lib/api';
import { resetBetaStore } from '@/lib/betaStore';
import { ThemeToggle } from './ThemeToggle';

const ROLE_LABELS: Record<UserRole, string> = {
  teacher: 'المدرس (الإدارة)',
  assistant: 'مساعد المدرس',
  student: 'طالب',
  parent: 'ولي أمر',
};

const ROLE_HOME: Record<UserRole, string> = {
  teacher: '/teacher',
  assistant: '/teacher',
  student: '/student',
  parent: '/parent',
};

export interface NavLinkItem {
  label: string;
  href: string;
  active?: boolean;
  externalStyle?: boolean;
}

interface NavbarProps {
  subtitle?: string;
  mode?: 'fixflow' | 'tenant';
  tenantOverride?: TenantDTO | null;
  navLinks?: NavLinkItem[];
}

export function Navbar({ subtitle, mode = 'tenant', tenantOverride, navLinks }: NavbarProps) {
  const { user, tenant: authTenant, demoLogin, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const activeTenant = tenantOverride ?? authTenant;
  const isFixFlow = mode === 'fixflow' || !activeTenant;

  const [menuOpen, setMenuOpen] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [switchingRole, setSwitchingRole] = useState<UserRole | null>(null);
  const [mounted, setMounted] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setRoleMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setRoleMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  async function handleSwitchRole(role: UserRole) {
    setSwitchingRole(role);
    try {
      await demoLogin(role);
      setRoleMenuOpen(false);
      setMenuOpen(false);
      router.push(ROLE_HOME[role]);
    } catch {
      // handled gracefully by target page
    } finally {
      setSwitchingRole(null);
    }
  }

  async function handleLogout() {
    await logout();
    setRoleMenuOpen(false);
    setMenuOpen(false);
    router.push('/');
  }

  function handleResetBeta() {
    resetBetaStore();
    window.location.reload();
  }

  // Default role-appropriate top navigation links when caller doesn't pass custom links
  const computedLinks: NavLinkItem[] = navLinks ?? (() => {
    if (isFixFlow) {
      return [
        { label: 'الرئيسية', href: '/', active: pathname === '/' },
        { label: 'الموقع العام للأكاديمية', href: '/t/ahmed-samir', active: pathname?.startsWith('/t/') },
      ];
    }
    if (user?.role === 'teacher' || user?.role === 'assistant') {
      return [
        { label: 'لوحة الإدارة', href: '/teacher', active: pathname === '/teacher' },
        {
          label: 'معاينة موقع الطلاب',
          href: `/t/${activeTenant.slug}`,
          active: pathname?.startsWith('/t/'),
          externalStyle: true,
        },
      ];
    }
    if (user?.role === 'student') {
      return [
        { label: 'قاعة المذاكرة', href: '/student', active: pathname === '/student' },
        { label: 'صفحة الأكاديمية', href: `/t/${activeTenant.slug}`, active: pathname?.startsWith('/t/') },
      ];
    }
    if (user?.role === 'parent') {
      return [
        { label: 'تقرير الطالب', href: '/parent', active: pathname === '/parent' },
        { label: 'عن الأكاديمية', href: `/t/${activeTenant.slug}`, active: pathname?.startsWith('/t/') },
      ];
    }
    return [
      { label: 'عن الأكاديمية', href: `/t/${activeTenant.slug}`, active: pathname?.startsWith('/t/') },
      { label: 'منصة FixFlow', href: '/', active: pathname === '/' },
    ];
  })();

  const brandHref = isFixFlow
    ? '/'
    : user?.role === 'teacher' || user?.role === 'assistant'
      ? '/teacher'
      : user?.role === 'student'
        ? '/student'
        : user?.role === 'parent'
          ? '/parent'
          : `/t/${activeTenant.slug}`;

  return (
    <header className="no-print sticky top-0 z-40 border-b border-line-subtle bg-surface-1/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-4">
        {/* Right (RTL Start): Brand */}
        <Link href={brandHref} className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          {isFixFlow ? (
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigoBrand-solid to-emeraldAction-solid text-xs font-black text-white shadow-sm sm:h-10 sm:w-10 sm:text-sm">
              FF
            </span>
          ) : (
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-goldPrestige/40 bg-indigoBrand-solid text-xs font-black text-indigoBrand-fg shadow-sm sm:h-10 sm:w-10 sm:text-sm">
              {activeTenant.logoText}
            </span>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-sm font-extrabold tracking-tight text-ink-primary sm:text-base">
              {isFixFlow ? (
                <>
                  <span>FixFlow</span>
                  <span className="text-indigoBrand">Tech</span>
                  <span className="rounded-full bg-goldPrestige-soft px-1.5 py-0.5 text-[10px] font-extrabold text-goldPrestige">
                    BETA
                  </span>
                </>
              ) : (
                <span className="truncate">أكاديمية {activeTenant.name}</span>
              )}
            </div>
            <p className="truncate text-[11px] font-medium text-ink-secondary">
              {subtitle ?? (isFixFlow ? 'منصتك التعليمية.. باسمك' : activeTenant.title)}
            </p>
          </div>
        </Link>

        {/* Center (Desktop): Context-Aware App Navigation */}
        <nav aria-label="التنقل الرئيسي" className="hidden items-center gap-1 lg:flex">
          {computedLinks.map((item) => (
            <Link
              key={item.href + item.label}
              href={item.href}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                item.active
                  ? 'bg-indigoBrand-soft text-indigoBrand'
                  : 'text-ink-secondary hover:bg-surface-2 hover:text-ink-primary'
              }`}
            >
              <span>{item.label}</span>
              {item.externalStyle ? <ExternalLink className="h-3.5 w-3.5 opacity-75" /> : null}
            </Link>
          ))}
        </nav>

        {/* Left (RTL End): Theme Toggle + Account/Role Switcher + Mobile Menu Button */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <div className="hidden md:block">
            <ThemeToggle />
          </div>
          <div className="md:hidden">
            <ThemeToggle compact />
          </div>

          {/* Desktop Account & Demo Role Switcher Dropdown */}
          <div ref={dropdownRef} className="relative hidden lg:block">
            <button
              type="button"
              onClick={() => setRoleMenuOpen((v) => !v)}
              className="inline-flex items-center gap-2 rounded-xl border border-line-subtle bg-surface-2 px-3 py-2 text-xs font-extrabold text-ink-primary transition hover:border-indigoBrand"
            >
              <UserCheck className="h-4 w-4 text-indigoBrand" />
              <span className="max-w-[140px] truncate">
                {user ? `${user.name} (${ROLE_LABELS[user.role]})` : 'تبديل الحساب (تجربة)'}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-ink-secondary" />
            </button>

            {roleMenuOpen ? (
              <div className="surface-card absolute left-0 mt-2 w-64 rounded-2xl border border-line-strong p-2 shadow-2xl">
                <p className="px-3 py-1.5 text-[11px] font-bold text-ink-muted">
                  تبديل الحساب للتجربة السريعة
                </p>
                <button
                  type="button"
                  disabled={switchingRole !== null}
                  onClick={() => void handleSwitchRole('teacher')}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-right text-xs font-bold transition ${
                    user?.role === 'teacher'
                      ? 'bg-indigoBrand-soft text-indigoBrand'
                      : 'text-ink-primary hover:bg-surface-2'
                  }`}
                >
                  <LayoutDashboard className="h-4 w-4 shrink-0 text-goldPrestige" />
                  <div className="min-w-0 flex-1">
                    <p>المدرس — لوحة الإدارة (Admin)</p>
                    <p className="text-[10px] font-normal text-ink-secondary">
                      إدارة الكورسات، الكروت، الامتحانات، QR
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  disabled={switchingRole !== null}
                  onClick={() => void handleSwitchRole('student')}
                  className={`mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-right text-xs font-bold transition ${
                    user?.role === 'student'
                      ? 'bg-indigoBrand-soft text-indigoBrand'
                      : 'text-ink-primary hover:bg-surface-2'
                  }`}
                >
                  <GraduationCap className="h-4 w-4 shrink-0 text-emeraldAction" />
                  <div className="min-w-0 flex-1">
                    <p>حساب الطالب (يوسف محمد)</p>
                    <p className="text-[10px] font-normal text-ink-secondary">
                      المشاهدة، شحن الكود، امتحان التابلت
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  disabled={switchingRole !== null}
                  onClick={() => void handleSwitchRole('parent')}
                  className={`mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-right text-xs font-bold transition ${
                    user?.role === 'parent'
                      ? 'bg-indigoBrand-soft text-indigoBrand'
                      : 'text-ink-primary hover:bg-surface-2'
                  }`}
                >
                  <Users className="h-4 w-4 shrink-0 text-indigoBrand" />
                  <div className="min-w-0 flex-1">
                    <p>حساب ولي الأمر (م. محمد علي)</p>
                    <p className="text-[10px] font-normal text-ink-secondary">
                      متابعة الحضور والدرجات وتقرير واتساب
                    </p>
                  </div>
                </button>

                <div className="my-1.5 border-t border-line-subtle" />

                <Link
                  href="/t/ahmed-samir"
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-ink-secondary hover:bg-surface-2 hover:text-ink-primary"
                >
                  <Store className="h-4 w-4" />
                  واجهة الأكاديمية العامة
                </Link>

                {mounted && isStandaloneBetaMode() ? (
                  <button
                    type="button"
                    onClick={handleResetBeta}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-goldPrestige hover:bg-goldPrestige-soft"
                  >
                    <RotateCcw className="h-4 w-4" />
                    إعادة ضبط بيانات التجربة
                  </button>
                ) : null}

                {user ? (
                  <button
                    type="button"
                    onClick={() => void handleLogout()}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-dangerSoft hover:bg-dangerSoft-soft"
                  >
                    <LogOut className="h-4 w-4" />
                    تسجيل الخروج
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>

          {/* Mobile Hamburger Menu Button */}
          <button
            type="button"
            aria-label={menuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
            onClick={() => setMenuOpen((v) => !v)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line-subtle bg-surface-2 text-ink-primary lg:hidden"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Slide-Down App Drawer */}
      {menuOpen ? (
        <div className="border-t border-line-subtle bg-surface-1 px-4 pb-5 pt-3 shadow-xl lg:hidden">
          {user ? (
            <div className="surface-subtle mb-3 flex items-center justify-between rounded-xl px-3.5 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-ink-primary">{user.name}</p>
                <p className="text-[11px] font-bold text-indigoBrand">{ROLE_LABELS[user.role]}</p>
              </div>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="inline-flex items-center gap-1 rounded-lg bg-dangerSoft-soft px-2.5 py-1.5 text-xs font-bold text-dangerSoft"
              >
                <LogOut className="h-3.5 w-3.5" />
                خروج
              </button>
            </div>
          ) : null}

          <div className="space-y-1">
            {computedLinks.map((item) => (
              <Link
                key={item.href + item.label}
                href={item.href}
                className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-extrabold ${
                  item.active
                    ? 'bg-indigoBrand-soft text-indigoBrand'
                    : 'text-ink-primary hover:bg-surface-2'
                }`}
              >
                <span>{item.label}</span>
                {item.externalStyle ? <ExternalLink className="h-3.5 w-3.5" /> : null}
              </Link>
            ))}
          </div>

          <div className="mt-3 border-t border-line-subtle pt-3">
            <p className="mb-2 px-1 text-[11px] font-bold text-ink-muted">
              تبديل نوع الحساب (وضع التجربة)
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={switchingRole !== null}
                onClick={() => void handleSwitchRole('teacher')}
                className={`flex flex-col items-center gap-1 rounded-xl border p-2.5 text-[11px] font-extrabold ${
                  user?.role === 'teacher'
                    ? 'border-indigoBrand bg-indigoBrand-soft text-indigoBrand'
                    : 'border-line-subtle bg-surface-2 text-ink-primary'
                }`}
              >
                <LayoutDashboard className="h-4 w-4 text-goldPrestige" />
                <span>المدرس</span>
              </button>
              <button
                type="button"
                disabled={switchingRole !== null}
                onClick={() => void handleSwitchRole('student')}
                className={`flex flex-col items-center gap-1 rounded-xl border p-2.5 text-[11px] font-extrabold ${
                  user?.role === 'student'
                    ? 'border-indigoBrand bg-indigoBrand-soft text-indigoBrand'
                    : 'border-line-subtle bg-surface-2 text-ink-primary'
                }`}
              >
                <GraduationCap className="h-4 w-4 text-emeraldAction" />
                <span>الطالب</span>
              </button>
              <button
                type="button"
                disabled={switchingRole !== null}
                onClick={() => void handleSwitchRole('parent')}
                className={`flex flex-col items-center gap-1 rounded-xl border p-2.5 text-[11px] font-extrabold ${
                  user?.role === 'parent'
                    ? 'border-indigoBrand bg-indigoBrand-soft text-indigoBrand'
                    : 'border-line-subtle bg-surface-2 text-ink-primary'
                }`}
              >
                <Users className="h-4 w-4 text-indigoBrand" />
                <span>ولي الأمر</span>
              </button>
            </div>

            {mounted && isStandaloneBetaMode() ? (
              <button
                type="button"
                onClick={handleResetBeta}
                className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-goldPrestige-soft py-2 text-xs font-bold text-goldPrestige"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                إعادة ضبط بيانات التجربة
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </header>
  );
}

export function DemoBadge({ text }: { text: string }) {
  return (
    <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-goldPrestige/35 bg-goldPrestige-soft px-3 py-1 text-[11px] font-bold text-goldPrestige sm:text-xs">
      <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
      <span className="truncate">{text}</span>
    </span>
  );
}
