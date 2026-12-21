'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, Home, RefreshCw } from 'lucide-react';
import { Button, buttonStyles } from '@/components/ui/Button';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Application error:', error);
  }, [error]);

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-16">
      <div className="matte-grid-bg pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
      <div className="relative w-full max-w-lg rounded-3xl border border-matte-border bg-matte-surface p-6 text-center sm:p-8">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[rgba(239,68,68,0.35)] bg-[rgba(239,68,68,0.14)]">
          <AlertTriangle className="h-7 w-7 text-[#F87171]" aria-hidden="true" />
        </span>
        <p className="eyebrow mt-6">Unexpected Error</p>
        <h1 className="mt-2 text-2xl font-semibold leading-snug tracking-tight text-matte-text-primary sm:text-3xl">
          เกิดข้อผิดพลาดในการแสดงผล
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-matte-text-secondary">
          ขออภัยในความไม่สะดวก ระบบไม่สามารถโหลดข้อมูลส่วนนี้ได้ในขณะนี้
          กรุณาลองใหม่อีกครั้ง หรือกลับไปเริ่มต้นที่หน้าแรก
        </p>
        {error.digest ? (
          <p className="mt-3 font-inter text-[11px] leading-normal tabular-nums text-matte-text-muted">
            รหัสอ้างอิง: {error.digest}
          </p>
        ) : null}

        <div className="mt-7 flex flex-col justify-center gap-2.5 sm:flex-row">
          <Button size="lg" onClick={() => reset()}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            ลองใหม่อีกครั้ง
          </Button>
          <Link href="/" className={buttonStyles({ variant: 'outline', size: 'lg' })}>
            <Home className="h-4 w-4" aria-hidden="true" />
            กลับสู่หน้าแรก
          </Link>
        </div>
      </div>
    </div>
  );
}
