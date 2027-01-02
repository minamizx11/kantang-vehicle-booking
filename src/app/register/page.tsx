import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, BusFront, ShieldCheck, UserPlus } from 'lucide-react';
import { RegisterForm } from '@/components/auth/RegisterForm';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { getSession } from '@/lib/auth';
import { VEHICLE_STATUS_CONFIG } from '@/lib/status-config';

export const metadata: Metadata = {
  title: 'สมัครสมาชิก',
  description:
    'สมัครสมาชิกเพื่อจองรถส่วนกลาง วิทยาลัยการอาชีพกันตัง (นักเรียน/นักศึกษา, ครู และผู้เชี่ยวชาญ)',
};

export const dynamic = 'force-dynamic';

export default async function RegisterPage() {
  const session = await getSession();
  if (session) {
    redirect(session.role === 'ADMIN' ? '/admin' : '/');
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10 sm:px-6">
      <div className="matte-grid-bg pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
      <div
        className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full border border-matte-gold/15"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-28 -left-20 h-72 w-72 rounded-full border border-matte-brand/30"
        aria-hidden="true"
      />

      <div className="relative w-full max-w-3xl overflow-hidden rounded-3xl border border-matte-border bg-matte-surface">
        <div className="relative border-b border-matte-gold/20 bg-matte-canvas/60 px-6 py-6 sm:px-8">
          <div className="matte-grid-bg pointer-events-none absolute inset-0 opacity-50" aria-hidden="true" />
          <div className="relative flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-matte-gold/35 bg-matte-elevated p-1 shadow-[0_0_0_1px_rgba(229,184,42,0.12)]">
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
              <div className="leading-normal">
                <p className="text-sm font-semibold text-matte-text-primary">KICE Vehicle Booking</p>
                <p className="text-xs text-matte-text-secondary">วิทยาลัยการอาชีพกันตัง</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-1 text-xs font-medium text-matte-text-secondary transition-colors hover:text-matte-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                กลับหน้าเข้าสู่ระบบ
              </Link>
              <ThemeToggle variant="icon" />
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-matte-gold/30 bg-[rgba(122,18,22,0.2)] px-3 py-1.5 text-xs font-medium leading-normal text-matte-text-primary">
              <UserPlus className="h-3.5 w-3.5 text-matte-gold" aria-hidden="true" />
              สมัครสมาชิก
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-matte-border bg-matte-canvas/60 px-3 py-1.5 text-xs font-medium leading-normal text-matte-text-muted">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              สิทธิ์ USER · 3 กลุ่มผู้ใช้
            </span>
          </div>

          <h1 className="mt-4 text-2xl font-semibold leading-snug tracking-tight text-matte-text-primary">
            สร้างบัญชีสำหรับจองรถส่วนกลาง
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-matte-text-secondary">
            เลือกประเภทผู้ใช้งาน (นักเรียน/นักศึกษา, ครู หรือผู้เชี่ยวชาญ) แล้วกรอกข้อมูลเฉพาะกลุ่ม
            ระบบจะนำชื่อ ประเภทผู้ใช้ แผนก/สังกัด และเบอร์โทรไปเติมในฟอร์มจองรถให้อัตโนมัติ
          </p>

          <div className="mt-6">
            <RegisterForm />
          </div>

          <p className="mt-5 text-center text-xs leading-relaxed text-matte-text-muted">
            มีบัญชีอยู่แล้ว?{' '}
            <Link
              href="/login"
              className="font-medium text-matte-text-primary underline underline-offset-4 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60"
            >
              เข้าสู่ระบบ
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
