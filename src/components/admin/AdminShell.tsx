'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { LucideIcon } from 'lucide-react';
import {
  BarChart3,
  Bike,
  BusFront,
  CarFront,
  ClipboardCheck,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  QrCode,
  Settings,
  ShieldCheck,
  UserCheck,
  UsersRound,
  Wrench,
  X,
} from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { toneStyle } from '@/components/ui/StatusBadge';
import { BOOKING_STATUS_CONFIG } from '@/lib/status-config';
import { cn, getInitials } from '@/lib/utils';

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  hint?: string;
  exact?: boolean;
  showPendingBadge?: boolean;
}

const NAV_GROUPS: Array<{ label: string; items: NavItem[] }> = [
  {
    label: 'ภาพรวม',
    items: [
      { href: '/admin', label: 'แดชบอร์ดภาพรวม', icon: LayoutDashboard, exact: true },
      {
        href: '/admin/analytics',
        label: 'สถิติและรายงาน',
        hint: 'กราฟการใช้งานและค่าใช้จ่าย',
        icon: BarChart3,
      },
    ],
  },
  {
    label: 'จัดการยานพาหนะ',
    items: [
      {
        href: '/admin/vehicles/cars',
        label: 'จัดการรถยนต์',
        hint: 'รถตู้, Honda, Toyota',
        icon: CarFront,
      },
      {
        href: '/admin/vehicles/motorcycles',
        label: 'จัดการรถมอเตอร์ไซค์',
        hint: 'Honda Wave และอื่น ๆ',
        icon: Bike,
      },
      {
        href: '/admin/vehicles/qr',
        label: 'ป้าย QR ประจำรถ',
        hint: 'ติดกระจกรถ / พวงกุญแจ',
        icon: QrCode,
      },
      {
        href: '/admin/drivers',
        label: 'พนักงานขับรถ',
        hint: 'มอบหมายคิวและใบขับขี่',
        icon: UserCheck,
      },
    ],
  },
  {
    label: 'จัดการผู้ใช้งาน',
    items: [
      {
        href: '/admin/users',
        label: 'จัดการผู้ใช้งาน',
        hint: 'นักเรียน/นักศึกษา, ครู, ผู้เชี่ยวชาญ',
        icon: UsersRound,
      },
    ],
  },
  {
    label: 'การจองและซ่อมบำรุง',
    items: [
      {
        href: '/admin/bookings',
        label: 'อนุมัติการจอง',
        icon: ClipboardCheck,
        showPendingBadge: true,
      },
      {
        href: '/admin/maintenance',
        label: 'บันทึกการซ่อมแซม',
        icon: Wrench,
      },
      {
        href: '/admin/settings',
        label: 'ตั้งค่าระบบ',
        hint: 'กฎการจองและ LINE',
        icon: Settings,
      },
    ],
  },
];

function isItemActive(pathname: string, item: NavItem): boolean {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function AdminShell({
  username,
  fullName,
  pendingCount,
  children,
}: {
  username: string;
  fullName?: string;
  pendingCount: number;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { showToast } = useToast();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const pendingTone = BOOKING_STATUS_CONFIG.PENDING;

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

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

  const sidebar = (
    <div className="flex h-full flex-col">
      {/* โลโก้ */}
      <div className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-matte-gold/20 px-5 lg:h-[72px]">
        <Link
          href="/admin"
          className="flex min-w-0 items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60"
        >
          <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-matte-gold/35 bg-matte-elevated p-1 shadow-[0_0_0_1px_rgba(229,184,42,0.12)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/kice-logo.png"
              alt="ตราสัญลักษณ์ วิทยาลัยการอาชีพกันตัง"
              className="h-full w-full object-contain"
            />
            <span
              className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-matte-surface"
              style={{ backgroundColor: BOOKING_STATUS_CONFIG.PENDING.color }}
              aria-hidden="true"
            />
          </span>
          <span className="flex min-w-0 flex-col leading-normal">
            <span className="truncate text-sm font-semibold text-matte-text-primary">KICE Admin</span>
            <span className="truncate text-[11px] text-matte-text-secondary">ระบบจัดการยานพาหนะ</span>
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="ปิดเมนู"
          className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-matte-text-secondary transition-colors hover:bg-matte-elevated hover:text-matte-text-primary lg:hidden"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* เมนูนำทาง */}
      <nav aria-label="เมนูผู้ดูแลระบบ" className="scrollbar-thin flex-1 space-y-6 overflow-y-auto px-3 py-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-matte-text-secondary">
              {group.label}
            </p>
            <ul className="space-y-1">
              {group.items.map((item) => {
                const active = isItemActive(pathname, item);
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'relative flex min-h-[48px] items-center gap-3 rounded-xl border px-3 py-2.5 transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60',
                        active
                          ? 'border-matte-gold/40 bg-[rgba(122,18,22,0.22)] text-matte-text-primary'
                          : 'border-transparent text-matte-text-secondary hover:border-matte-border-hover hover:bg-matte-elevated/60 hover:text-matte-text-primary',
                      )}
                    >
                      {active ? (
                        <span
                          className="absolute -left-3 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-full bg-matte-gold"
                          aria-hidden="true"
                        />
                      ) : null}
                      <span
                        className={cn(
                          'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border',
                          active
                            ? 'border-matte-gold/40 bg-matte-brand/30 text-matte-gold'
                            : 'border-matte-border bg-matte-canvas/50 text-matte-text-secondary',
                        )}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium leading-normal">{item.label}</span>
                        {item.hint ? (
                          <span className="mt-0.5 block truncate text-[11px] leading-normal text-matte-text-secondary">
                            {item.hint}
                          </span>
                        ) : null}
                      </span>
                      {item.showPendingBadge && pendingCount > 0 ? (
                        <span
                          className="shrink-0 rounded-full border border-matte-border px-2 py-0.5 font-inter text-[11px] font-semibold leading-normal tabular-nums"
                          style={toneStyle(pendingTone)}
                          aria-label={`มีคำขอรออนุมัติ ${pendingCount} รายการ`}
                        >
                          {pendingCount > 99 ? '99+' : pendingCount}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* ส่วนท้าย Sidebar */}
      <div className="shrink-0 space-y-2 border-t border-matte-border p-3">
        <ThemeToggle variant="pill" className="w-full" />

        <Link
          href="/"
          className="flex min-h-[44px] items-center gap-2.5 rounded-xl border border-transparent px-3 text-sm font-medium text-matte-text-secondary transition-colors hover:border-matte-border-hover hover:bg-matte-elevated hover:text-matte-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60"
        >
          <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
          ดูหน้าเว็บผู้ใช้งาน
        </Link>

        <div className="flex items-center gap-3 rounded-xl border border-matte-border bg-matte-canvas/50 p-2.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-matte-border bg-matte-elevated font-inter text-xs font-semibold tabular-nums text-matte-text-primary">
            {getInitials(username)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium leading-normal text-matte-text-primary">
              {fullName || 'ผู้ดูแลระบบ'}
            </p>
            <p className="flex items-center gap-1 truncate text-[11px] leading-normal text-matte-text-secondary">
              <ShieldCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
              ADMIN · {username}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            aria-label="ออกจากระบบ"
            title="ออกจากระบบ"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-matte-text-secondary transition-colors hover:bg-matte-elevated hover:text-[#F87171] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60 disabled:opacity-50"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-matte-canvas">
      {/* Sidebar เดสก์ท็อป + Drawer มือถือ */}
      <aside
        className={cn(
          'no-print fixed inset-y-0 left-0 z-50 w-[260px] border-r border-matte-gold/20 bg-matte-surface transition-transform duration-200 ease-out lg:translate-x-0',
          mobileOpen ? 'translate-x-0' : '-translate-x-full',
        )}
        aria-label="แถบเมนูด้านข้าง"
      >
        {sidebar}
      </aside>

      {mobileOpen ? (
        <button
          type="button"
          aria-label="ปิดเมนูด้านข้าง"
          onClick={() => setMobileOpen(false)}
          className="no-print fixed inset-0 z-40 cursor-default bg-black/65 backdrop-blur-sm animate-fade-in lg:hidden"
        />
      ) : null}

      <div className="flex min-h-screen flex-col lg:pl-[260px] print:min-h-0 print:pl-0">
        {/* Topbar มือถือ */}
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-matte-gold/20 bg-matte-canvas/92 px-4 backdrop-blur-md lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="เปิดเมนูด้านข้าง"
            aria-expanded={mobileOpen}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-matte-border bg-matte-surface text-matte-text-primary transition-colors hover:border-matte-border-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-matte-gold/30 bg-matte-elevated p-0.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/kice-logo.png"
                alt="ตราสัญลักษณ์ วิทยาลัยการอาชีพกันตัง"
                className="h-full w-full object-contain"
              />
            </span>
            <span className="truncate text-sm font-semibold text-matte-text-primary">KICE Admin</span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle variant="icon" />
            {pendingCount > 0 ? (
              <Link
                href="/admin/bookings"
                className="shrink-0 rounded-full border px-2.5 py-1 font-inter text-[11px] font-semibold leading-normal tabular-nums"
                style={toneStyle(pendingTone)}
                aria-label={`มีคำขอรออนุมัติ ${pendingCount} รายการ`}
              >
                รออนุมัติ {pendingCount > 99 ? '99+' : pendingCount}
              </Link>
            ) : null}
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 md:py-8 lg:px-8 print:max-w-none print:p-0">{children}</main>
      </div>
    </div>
  );
}
