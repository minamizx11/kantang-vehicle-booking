import Link from 'next/link';
import { BusFront, CalendarDays, Compass, Home } from 'lucide-react';
import { buttonStyles } from '@/components/ui/Button';

export default function NotFound() {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-16">
      <div className="matte-grid-bg pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
      <div
        className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full border border-matte-border/60"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-28 -left-20 h-72 w-72 rounded-full border border-matte-border/50"
        aria-hidden="true"
      />

      <div className="relative w-full max-w-lg text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-matte-border bg-matte-surface">
          <Compass className="h-7 w-7 text-matte-text-primary" aria-hidden="true" />
        </span>
        <p className="eyebrow mt-6">404 — Not Found</p>
        <h1 className="mt-2 text-3xl font-semibold leading-snug tracking-tight text-matte-text-primary sm:text-4xl">
          ไม่พบหน้าที่คุณกำลังค้นหา
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-matte-text-secondary sm:text-[15px]">
          หน้าเว็บอาจถูกย้าย ลบออก หรือลิงก์ที่คุณเข้าถึงไม่ถูกต้อง
          คุณสามารถกลับไปเลือกดูรถที่พร้อมให้บริการหรือตรวจสอบตารางการใช้รถได้ตามปกติ
        </p>

        <div className="mt-7 flex flex-col justify-center gap-2.5 sm:flex-row">
          <Link href="/" className={buttonStyles({ variant: 'primary', size: 'lg' })}>
            <Home className="h-4 w-4" aria-hidden="true" />
            กลับสู่หน้าแรก
          </Link>
          <Link href="/schedule" className={buttonStyles({ variant: 'outline', size: 'lg' })}>
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
            ดูตารางการใช้รถ
          </Link>
        </div>

        <p className="mt-8 inline-flex items-center gap-2 text-xs leading-normal text-matte-text-muted">
          <BusFront className="h-3.5 w-3.5" aria-hidden="true" />
          ระบบจองรถ วิทยาลัยการอาชีพกันตัง
        </p>
      </div>
    </div>
  );
}
