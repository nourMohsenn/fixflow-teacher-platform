'use client';

import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/lib/theme';

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { theme, setTheme } = useTheme();

  return (
    <div
      role="group"
      aria-label="تبديل المظهر الليلي والنهاري"
      className="inline-flex items-center gap-1 rounded-full border border-line-subtle bg-surface-2 p-1 text-xs font-bold"
    >
      <button
        type="button"
        onClick={() => setTheme('dark')}
        aria-pressed={theme === 'dark'}
        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 transition ${
          theme === 'dark'
            ? 'bg-surface-elevated text-goldPrestige shadow-sm'
            : 'text-ink-secondary hover:text-ink-primary'
        }`}
      >
        <Moon className="h-3.5 w-3.5" />
        {!compact ? <span>ليلي مريح</span> : null}
      </button>
      <button
        type="button"
        onClick={() => setTheme('light')}
        aria-pressed={theme === 'light'}
        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 transition ${
          theme === 'light'
            ? 'bg-surface-1 text-goldPrestige shadow-sm'
            : 'text-ink-secondary hover:text-ink-primary'
        }`}
      >
        <Sun className="h-3.5 w-3.5" />
        {!compact ? <span>نهاري ورقي</span> : null}
      </button>
    </div>
  );
}
