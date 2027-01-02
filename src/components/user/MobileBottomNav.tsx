'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CalendarDays, ClipboardList, Home } from 'lucide-react';
import { cn } from '@/lib/utils';

const BOTTOM_NAV_ITEMS = [
  { href: '/', label: 'หน้าหลัก', icon: Home },
  { href: '/schedule', label: 'ตารางรถ', icon: CalendarDays },
  { href: '/bookings', label: 'การจองของฉัน', icon: ClipboardList },
] as const;

function isNavItemActive(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/' || pathname.startsWith('/vehicles');
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function MobileBottomNav() {
  const pathname = usePathname();

  return (
    <div
      className="no-print pointer-events-none fixed inset-x-0 bottom-0 z-40 px-4 md:hidden"
      style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
    >
      <nav
        aria-label="แถบนำทางด้านล่างสำหรับมือถือ"
        className="pointer-events-auto mx-auto flex max-w-md items-center gap-1 rounded-full border border-matte-gold/25 bg-matte-surface/85 p-1.5 shadow-[0_10px_30px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(229,184,42,0.14)] backdrop-blur-xl backdrop-saturate-150"
      >
        {BOTTOM_NAV_ITEMS.map((item) => {
          const active = isNavItemActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'relative flex min-h-[48px] min-w-[44px] flex-1 flex-col items-center justify-center gap-1 rounded-full border px-2 py-1.5 text-[11px] font-medium leading-tight transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60 active:scale-[0.96]',
                active
                  ? 'border-matte-gold/40 bg-[rgba(122,18,22,0.28)] text-matte-text-primary shadow-[inset_0_1px_0_rgba(229,184,42,0.18)]'
                  : 'border-transparent text-matte-text-secondary hover:bg-matte-elevated/60 hover:text-matte-text-primary',
              )}
            >
              <Icon
                className={cn(
                  'h-[18px] w-[18px] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]',
                  active && 'scale-105 text-matte-gold',
                )}
                aria-hidden="true"
              />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
