'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Camera, Printer, QrCode } from 'lucide-react';
import { Button, buttonStyles } from '@/components/ui/Button';

export function PrintToolbar({
  backHref,
  bookingCode,
  verifyHref,
  hasPhotos = false,
}: {
  backHref: string;
  bookingCode: string;
  verifyHref?: string;
  hasPhotos?: boolean;
}) {
  const [includePhotos, setIncludePhotos] = useState(true);

  useEffect(() => {
    document.body.classList.toggle('print-hide-photos', !includePhotos);
    return () => {
      document.body.classList.remove('print-hide-photos');
    };
  }, [includePhotos]);

  return (
    <div className="no-print sticky top-0 z-30 border-b border-matte-border bg-matte-surface/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[210mm] flex-wrap items-center justify-between gap-3 px-4 py-3">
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

        <div className="flex flex-wrap items-center gap-2">
          {hasPhotos ? (
            <label className="inline-flex min-h-[36px] cursor-pointer items-center gap-2 rounded-xl border border-matte-border bg-matte-elevated px-3 text-xs font-medium text-matte-text-secondary transition-colors hover:text-matte-text-primary">
              <input
                type="checkbox"
                checked={includePhotos}
                onChange={(event) => setIncludePhotos(event.target.checked)}
                className="h-3.5 w-3.5 accent-matte-accent"
              />
              <Camera className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>แนบรูปตรวจสภาพรถ</span>
            </label>
          ) : null}
          {verifyHref ? (
            <Link
              href={verifyHref}
              target="_blank"
              className={buttonStyles({ variant: 'outline', size: 'sm', className: 'hidden sm:inline-flex' })}
            >
              <QrCode className="h-4 w-4" aria-hidden="true" />
              หน้าตรวจสถานะ
            </Link>
          ) : null}
          <Button onClick={() => window.print()} size="sm">
            <Printer className="h-4 w-4" aria-hidden="true" />
            พิมพ์ / บันทึก PDF
          </Button>
        </div>
      </div>
    </div>
  );
}
