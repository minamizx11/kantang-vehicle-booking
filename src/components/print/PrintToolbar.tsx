'use client';

import Link from 'next/link';
import { ArrowLeft, Printer } from 'lucide-react';
import { Button, buttonStyles } from '@/components/ui/Button';

export function PrintToolbar({
  backHref,
  bookingCode,
}: {
  backHref: string;
  bookingCode: string;
}) {
  return (
    <div className="no-print sticky top-0 z-30 border-b border-matte-border bg-matte-surface/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[210mm] items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-3">
          <Link href={backHref} className={buttonStyles({ variant: 'outline', size: 'sm' })}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            กลับ
          </Link>
          <span className="hidden text-xs text-matte-text-secondary sm:inline">
            ใบขออนุญาตใช้รถส่วนกลาง ·{' '}
            <strong className="font-inter font-semibold tabular-nums text-matte-text-primary">
              {bookingCode}
            </strong>
          </span>
        </div>

        <Button onClick={() => window.print()} size="sm">
          <Printer className="h-4 w-4" aria-hidden="true" />
          พิมพ์ / บันทึกเป็น PDF
        </Button>
      </div>
    </div>
  );
}
