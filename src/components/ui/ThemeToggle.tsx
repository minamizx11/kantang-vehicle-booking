'use client';

import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/components/ui/ThemeProvider';
import { cn } from '@/lib/utils';

interface ThemeToggleProps {
  /** 'icon' สำหรับวางบน Header/Topbar, 'pill' สำหรับปุ่มเต็มความกว้างหรือมีข้อความกำกับ */
  variant?: 'icon' | 'pill';
  className?: string;
}

export function ThemeToggle({ variant = 'icon', className }: ThemeToggleProps) {
  const { theme, toggleTheme, mounted } = useTheme();
  const isLight = mounted && theme === 'light';
  const nextLabel = isLight ? 'สลับเป็นโหมดมืด' : 'สลับเป็นโหมดสว่าง';

  if (variant === 'pill') {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={nextLabel}
        title={nextLabel}
        className={cn(
          'inline-flex min-h-[44px] items-center justify-between gap-2.5 rounded-xl border border-matte-border bg-matte-surface px-3.5 text-sm font-medium leading-normal text-matte-text-secondary transition-colors duration-200 hover:border-matte-gold/40 hover:bg-matte-elevated hover:text-matte-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60',
          className,
        )}
      >
        <span className="inline-flex items-center gap-2.5">
          {isLight ? (
            <Moon className="h-4 w-4 shrink-0 text-matte-gold" aria-hidden="true" />
          ) : (
            <Sun className="h-4 w-4 shrink-0 text-matte-gold" aria-hidden="true" />
          )}
          <span>{isLight ? 'โหมดมืด' : 'โหมดสว่าง'}</span>
        </span>
        <span className="rounded-md border border-matte-border bg-matte-canvas/60 px-2 py-0.5 text-[11px] font-medium text-matte-text-muted">
          {isLight ? 'สว่าง' : 'มืด'}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={nextLabel}
      title={nextLabel}
      className={cn(
        'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-matte-border bg-matte-surface text-matte-text-secondary transition-colors duration-200 hover:border-matte-gold/45 hover:bg-matte-elevated hover:text-matte-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60',
        className,
      )}
    >
      {isLight ? (
        <Moon className="h-[18px] w-[18px]" aria-hidden="true" />
      ) : (
        <Sun className="h-[18px] w-[18px]" aria-hidden="true" />
      )}
    </button>
  );
}
