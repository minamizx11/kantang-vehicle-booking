'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BusFront,
  CalendarDays,
  ClipboardList,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Menu,
  ShieldCheck,
  UserRound,
  X,
} from 'lucide-react';
import { buttonStyles } from '@/components/ui/Button';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useToast } from '@/components/ui/Toast';
import { VEHICLE_STATUS_CONFIG } from '@/lib/status-config';
import { USER_TYPE_CONFIG } from '@/lib/user-config';
import type { SessionUser } from '@/lib/types';
import { cn, getInitials } from '@/lib/utils';

const NAV_ITEMS = [
  { href: '/', label: 'รายการรถทั้งหมด', icon: LayoutGrid },
  { href: '/schedule', label: 'ตารางการใช้รถ', icon: CalendarDays },
  { href: '/bookings', label: 'ตรวจสอบการจอง', icon: ClipboardList },
] as const;

function isActive(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/' || pathname.startsWith('/vehicles');
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function UserHeader({ user }: { user: SessionUser }) {
  const pathname = usePathname();
  const router = useRouter();
  const { showToast } = useToast();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [menuOpen]);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      const response = await fetch('/api/auth/logout', { method: 'POST' });
      if (!response.ok) throw new Error('logout failed');
      router.replace('/login');
      router.refresh();
    } catch {
      showToast('ออกจากระบบไม่สำเร็จ กรุณาลองใหม่อีกครั้ง', 'error');
      setLoggingOut(false);
    }
  }

  const isAdmin = user.role === 'ADMIN';
  const userTypeLabel = USER_TYPE_CONFIG[user.userType]?.shortLabel ?? 'ผู้ใช้งาน';

  return (
    <header className="sticky top-0 z-50 border-b border-matte-gold/20 bg-matte-canvas/92 backdrop-blur-md shadow-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 md:h-[72px] lg:px-8">
        <Link
          href="/"
          className="flex min-w-0 items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60"
          aria-label="ระบบจองรถ วิทยาลัยการอาชีพกันตัง — กลับหน้าแรก"
        >
          <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-matte-gold/35 bg-matte-surface p-1 shadow-[0_0_0_1px_rgba(229,184,42,0.12)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/kice-logo.png"
              alt="ตราสัญลักษณ์ วิทยาลัยการอาชีพกันตัง"
              className="h-full w-full object-contain"
            />
            <span
              className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-matte-canvas"
              style={{ backgroundColor: VEHICLE_STATUS_CONFIG.AVAILABLE.color }}
              aria-hidden="true"
            />
          </span>
          <span className="flex min-w-0 flex-col leading-normal">
            <span className="truncate text-sm font-semibold text-matte-text-primary sm:text-[15px]">
              ระบบจองรถ
            </span>
            <span className="truncate text-xs text-matte-text-secondary">วิทยาลัยการอาชีพกันตัง</span>
          </span>
        </Link>

        <nav aria-label="เมนูหลัก" className="hidden items-center gap-1 rounded-xl border border-matte-border bg-matte-surface p-1 shadow-[inset_0_1px_0_rgba(229,184,42,0.08)] lg:flex">
          {NAV_ITEMS.map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'inline-flex h-10 items-center gap-2 rounded-lg border px-3.5 text-sm font-medium leading-normal transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60',
                  active
                    ? 'border-matte-gold/40 bg-[rgba(122,18,22,0.22)] text-matte-text-primary'
                    : 'border-transparent text-matte-text-secondary hover:bg-matte-elevated/70 hover:text-matte-text-primary',
                )}
              >
                <Icon className={cn('h-4 w-4', active && 'text-matte-gold')} aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {/* ข้อมูลบัญชีที่ล็อกอินอยู่ */}
          <div className="hidden items-center gap-2.5 rounded-xl border border-matte-border bg-matte-surface px-2.5 py-1.5 md:flex hover:border-matte-border-hover transition-colors">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-matte-border bg-matte-elevated text-matte-text-primary">
              {isAdmin ? (
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              ) : (
                <UserRound className="h-4 w-4" aria-hidden="true" />
              )}
            </span>
            <span className="flex max-w-[168px] min-w-0 flex-col leading-normal">
              <span className="truncate text-xs font-medium text-matte-text-primary" title={user.fullName}>
                {user.fullName}
              </span>
              <span className="truncate text-[10px] tracking-[0.04em] text-matte-text-muted">
                {userTypeLabel} · <span className="font-inter">{user.username}</span>
              </span>
            </span>
          </div>

          {isAdmin ? (
            <Link
              href="/admin"
              className={buttonStyles({ variant: 'outline', size: 'md', className: 'hidden sm:inline-flex' })}
            >
              <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
              ระบบหลังบ้าน
            </Link>
          ) : null}

          <ThemeToggle variant="icon" />

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            aria-label="ออกจากระบบ"
            title="ออกจากระบบ"
            className="hidden h-11 items-center gap-2 rounded-xl border border-matte-border bg-matte-surface px-3.5 text-sm font-medium leading-normal text-matte-text-secondary transition-colors hover:border-matte-border-hover hover:text-matte-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60 disabled:cursor-not-allowed disabled:opacity-50 sm:inline-flex"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            {loggingOut ? 'กำลังออก...' : 'ออกจากระบบ'}
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? 'ปิดเมนู' : 'เปิดเมนู'}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-matte-border bg-matte-surface text-matte-text-primary transition-colors hover:border-matte-border-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60 lg:hidden"
          >
            {menuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {menuOpen ? (
        <div id="mobile-menu" className="border-t border-matte-border bg-matte-surface px-4 py-3 animate-fade-in lg:hidden">
          <nav aria-label="เมนูหลักบนมือถือ" className="mx-auto flex max-w-7xl flex-col gap-1">
            <div className="mb-2 flex items-center gap-3 rounded-xl border border-matte-border bg-matte-surface p-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-matte-border bg-matte-elevated font-inter text-xs font-semibold tabular-nums text-matte-text-primary">
                {getInitials(user.fullName)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium leading-normal text-matte-text-primary">
                  {user.fullName}
                </p>
                <p className="truncate text-[11px] leading-normal text-matte-text-muted">
                  {userTypeLabel} · {user.username}
                </p>
              </div>
            </div>

            {NAV_ITEMS.map((item) => {
              const active = isActive(pathname, item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setMenuOpen(false)}
                  className={cn(
                    'flex min-h-[48px] items-center gap-3 rounded-xl border px-3.5 text-sm font-medium leading-normal transition-colors',
                    active
                      ? 'border-matte-gold/40 bg-[rgba(122,18,22,0.22)] text-matte-text-primary'
                      : 'border-transparent text-matte-text-secondary hover:bg-matte-elevated hover:text-matte-text-primary',
                  )}
                >
                  <Icon className={cn('h-4 w-4', active && 'text-matte-gold')} aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}

            {isAdmin ? (
              <Link
                href="/admin"
                onClick={() => setMenuOpen(false)}
                className="mt-2 flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-matte-border bg-matte-canvas px-3.5 text-sm font-medium text-matte-text-primary transition-colors hover:bg-matte-elevated/60 hover:text-matte-text-primary"
              >
                <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                ไปยังระบบหลังบ้าน
              </Link>
            ) : null}

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="mt-2 flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-matte-border bg-matte-canvas px-3.5 text-sm font-medium text-matte-text-primary transition-colors hover:border-matte-border-hover disabled:opacity-50"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              {loggingOut ? 'กำลังออกจากระบบ...' : 'ออกจากระบบ'}
            </button>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
