import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  ArrowLeft,
  BusFront,
  CalendarCheck2,
  CarFront,
  ClipboardList,
  ShieldCheck,
  UserRound,
  Wrench,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { LoginForm } from '@/components/auth/LoginForm';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { getSession } from '@/lib/auth';
import { VEHICLE_STATUS_CONFIG } from '@/lib/status-config';
import type { UserRole } from '@/lib/types';
import { cn } from '@/lib/utils';

export const metadata: Metadata = {
  title: 'เข้าสู่ระบบ',
  description: 'เข้าสู่ระบบจองรถและระบบบริหารรถ วิทยาลัยการอาชีพกันตัง (ผู้ใช้งานทั่วไปและผู้ดูแลระบบ)',
};

export const dynamic = 'force-dynamic';

interface Feature {
  icon: LucideIcon;
  title: string;
  description: string;
}

const ROLE_CONTENT: Record<
  UserRole,
  {
    eyebrow: string;
    heading: [string, string];
    description: string;
    features: Feature[];
    badge: string;
    formTitle: string;
    formDescription: string;
  }
> = {
  USER: {
    eyebrow: 'User Portal',
    heading: ['จองรถส่วนกลาง', 'วิทยาลัยการอาชีพกันตัง'],
    description:
      'สำหรับบุคลากรและอาจารย์ ตรวจสอบสถานะรถพร้อมใช้งานแบบเรียลไทม์ ส่งคำขอจองรถ และติดตามสถานะการอนุมัติได้ในที่เดียว',
    features: [
      {
        icon: CarFront,
        title: 'ดูสถานะรถทั้งหมด',
        description: 'รถตู้ รถยนต์ และรถมอเตอร์ไซค์ พร้อมสถานะสี ว่าง / ใช้งานอยู่ / ซ่อมแซม',
      },
      {
        icon: CalendarCheck2,
        title: 'ส่งคำขอจองรถ',
        description: 'ระบบเติมข้อมูลผู้ขอใช้จากบัญชีให้อัตโนมัติ และตรวจเวลาชนกันก่อนยืนยัน',
      },
      {
        icon: ClipboardList,
        title: 'ติดตามคำขอของฉัน',
        description: 'ดูประวัติการจองเฉพาะบัญชีของตนเอง พร้อมยกเลิกคำขอที่ยังไม่อนุมัติ',
      },
    ],
    badge: 'สำหรับบุคลากร / อาจารย์',
    formTitle: 'เข้าสู่ระบบผู้ใช้งานทั่วไป',
    formDescription: 'กรอกชื่อผู้ใช้และรหัสผ่านบัญชีผู้ใช้งานทั่วไปเพื่อเข้าสู่หน้าเว็บจองรถ',
  },
  ADMIN: {
    eyebrow: 'Admin Portal',
    heading: ['ระบบบริหารรถ', 'ส่วนกลางวิทยาลัยฯ'],
    description:
      'ศูนย์ควบคุมสถานะรถ การอนุมัติคำขอจอง และประวัติการซ่อมบำรุง เพื่อให้การใช้งานรถของวิทยาลัยฯ โปร่งใส ตรวจสอบได้ และพร้อมใช้งานเสมอ',
    features: [
      {
        icon: CarFront,
        title: 'จัดการยานพาหนะ',
        description: 'แยกเมนูรถยนต์และรถมอเตอร์ไซค์ พร้อมสลับสถานะสีได้ในคลิกเดียว',
      },
      {
        icon: CalendarCheck2,
        title: 'อนุมัติคำขอจอง',
        description: 'ตรวจสอบคำขอ อนุมัติ ปฏิเสธ และบันทึกรับรถ-คืนรถ',
      },
      {
        icon: Wrench,
        title: 'บันทึกการซ่อมบำรุง',
        description: 'แจ้งซ่อมและปิดงานซ่อม พร้อมอัปเดตสถานะรถอัตโนมัติ',
      },
    ],
    badge: 'สำหรับเจ้าหน้าที่',
    formTitle: 'เข้าสู่ระบบผู้ดูแลระบบ',
    formDescription: 'กรอกชื่อผู้ใช้และรหัสผ่านเพื่อจัดการข้อมูลยานพาหนะ การจอง และการซ่อมบำรุง',
  },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  const session = await getSession();
  if (session) {
    redirect(session.role === 'ADMIN' ? '/admin' : '/');
  }

  const sp = await searchParams;
  const role: UserRole = sp.role === 'admin' || sp.role === 'ADMIN' ? 'ADMIN' : 'USER';
  const content = ROLE_CONTENT[role];

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-5 sm:px-6 sm:py-10">
      <div className="matte-grid-bg pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
      <div
        className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full border border-matte-gold/15"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-28 -left-20 h-72 w-72 rounded-full border border-matte-brand/30"
        aria-hidden="true"
      />

      <div className="relative grid w-full max-w-5xl overflow-hidden rounded-3xl border border-matte-border bg-matte-surface lg:grid-cols-[1.02fr_0.98fr]">
        {/* ฝั่งซ้าย: แบรนด์และภาพรวมระบบตามสิทธิ์ */}
        <div className="relative hidden flex-col justify-between border-r border-matte-gold/20 bg-matte-canvas/60 p-10 lg:flex">
          <div className="matte-grid-bg pointer-events-none absolute inset-0 opacity-50" aria-hidden="true" />
          <div className="relative">
            <div className="flex items-center gap-3">
              <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-matte-gold/35 bg-matte-elevated p-1 shadow-[0_0_0_1px_rgba(229,184,42,0.12)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/kice-logo.png"
                  alt="ตราสัญลักษณ์ วิทยาลัยการอาชีพกันตัง"
                  className="h-full w-full object-contain"
                />
                <span
                  className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full ring-2 ring-matte-canvas"
                  style={{ backgroundColor: VEHICLE_STATUS_CONFIG.AVAILABLE.color }}
                  aria-hidden="true"
                />
              </span>
              <div className="leading-normal">
                <p className="text-sm font-semibold text-matte-text-primary">KICE Vehicle Booking</p>
                <p className="text-xs text-matte-text-secondary">วิทยาลัยการอาชีพกันตัง</p>
              </div>
            </div>

            <p className="eyebrow mt-10 text-matte-gold">{content.eyebrow}</p>
            <h1 className="mt-3 text-3xl font-semibold leading-snug tracking-tight text-matte-text-primary xl:text-[34px]">
              {content.heading[0]}
              <br />
              {content.heading[1]}
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-matte-text-secondary">
              {content.description}
            </p>
          </div>

          <ul className="relative mt-10 space-y-4">
            {content.features.map((feature) => {
              const Icon = feature.icon;
              return (
                <li key={feature.title} className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-matte-gold/25 bg-matte-surface text-matte-gold">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium leading-normal text-matte-text-primary">{feature.title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-matte-text-secondary">
                      {feature.description}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        {/* ฝั่งขวา: แท็บเลือกสิทธิ์ + ฟอร์มเข้าสู่ระบบ */}
        <div className="p-5 sm:p-8 lg:p-10">
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-matte-gold/30 bg-[rgba(122,18,22,0.2)] px-3 py-1.5 text-xs font-medium leading-normal text-matte-text-primary">
              {role === 'ADMIN' ? (
                <ShieldCheck className="h-3.5 w-3.5 text-matte-gold" aria-hidden="true" />
              ) : (
                <UserRound className="h-3.5 w-3.5 text-matte-gold" aria-hidden="true" />
              )}
              {content.badge}
            </span>
            <div className="flex items-center gap-2">
              <Link
                href="/"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-1 text-xs font-medium text-matte-text-secondary transition-colors hover:text-matte-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                กลับหน้าเว็บผู้ใช้งาน
              </Link>
              <ThemeToggle variant="icon" />
            </div>
          </div>

          {/* แท็บแยกสิทธิ์ผู้ใช้งานทั่วไป / ผู้ดูแลระบบ */}
          <div
            role="tablist"
            aria-label="เลือกประเภทบัญชีเพื่อเข้าสู่ระบบ"
            className="mt-4 grid grid-cols-2 gap-1 rounded-xl border border-matte-border bg-matte-canvas/60 p-1 sm:mt-6"
          >
            {(
              [
                { value: 'USER', label: 'ผู้ใช้งานทั่วไป', icon: UserRound },
                { value: 'ADMIN', label: 'ผู้ดูแลระบบ', icon: ShieldCheck },
              ] as const
            ).map((tab) => {
              const active = tab.value === role;
              const Icon = tab.icon;
              return (
                <Link
                  key={tab.value}
                  href={tab.value === 'ADMIN' ? '/login?role=admin' : '/login'}
                  role="tab"
                  aria-selected={active}
                  className={cn(
                    'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border px-3 text-sm font-medium leading-normal transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60',
                    active
                      ? 'border-matte-gold/45 bg-[rgba(122,18,22,0.24)] text-matte-text-primary'
                      : 'border-transparent text-matte-text-secondary hover:bg-matte-elevated/60 hover:text-matte-text-primary',
                  )}
                >
                  <Icon className={cn('h-4 w-4', active && 'text-matte-gold')} aria-hidden="true" />
                  {tab.label}
                </Link>
              );
            })}
          </div>

          <div className="mt-4 sm:mt-6">
            <div className="flex items-center gap-3 lg:hidden">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-matte-gold/35 bg-matte-elevated p-1 shadow-[0_0_0_1px_rgba(229,184,42,0.12)] sm:h-11 sm:w-11">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/kice-logo.png"
                  alt="ตราสัญลักษณ์ วิทยาลัยการอาชีพกันตัง"
                  className="h-full w-full object-contain"
                />
              </span>
              <div className="leading-normal">
                <p className="text-sm font-semibold text-matte-text-primary">KICE Vehicle Booking</p>
                <p className="text-xs text-matte-text-secondary">วิทยาลัยการอาชีพกันตัง</p>
              </div>
            </div>
            <h2 className="mt-4 text-xl font-semibold leading-snug tracking-tight text-matte-text-primary sm:mt-6 sm:text-2xl lg:mt-0">
              {content.formTitle}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-matte-text-secondary sm:mt-1.5">
              {content.formDescription}
            </p>
          </div>

          <div className="mt-5 sm:mt-6">
            <LoginForm role={role} />
          </div>

          <p className="mt-5 text-center text-xs leading-relaxed text-matte-text-muted">
            {role === 'USER' ? (
              <>
                ยังไม่มีบัญชีผู้ใช้งานทั่วไป?{' '}
                <Link
                  href="/register"
                  className="font-medium text-matte-text-primary underline underline-offset-4 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60"
                >
                  สมัครสมาชิก
                </Link>
              </>
            ) : (
              'ระบบหลังบ้านสำหรับเจ้าหน้าที่ดูแลยานพาหนะของวิทยาลัยฯ เท่านั้น'
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
