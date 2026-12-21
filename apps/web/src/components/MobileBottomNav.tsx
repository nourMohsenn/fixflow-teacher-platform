'use client';

import type { LucideIcon } from 'lucide-react';

export interface MobileNavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  active?: boolean;
  onClick: () => void;
}

export function MobileBottomNav({ items }: { items: MobileNavItem[] }) {
  if (items.length === 0) return null;

  return (
    <nav
      aria-label="التنقل السفلي"
      className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-line-subtle bg-surface-1/95 backdrop-blur-md lg:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div
        className="mx-auto grid max-w-lg"
        style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
      >
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className={`flex min-h-[58px] flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-bold transition ${
                item.active ? 'text-indigoBrand' : 'text-ink-secondary hover:text-ink-primary'
              }`}
            >
              <span
                className={`flex h-7 w-11 items-center justify-center rounded-full transition ${
                  item.active ? 'bg-indigoBrand-soft text-indigoBrand' : ''
                }`}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span className="max-w-full truncate">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
