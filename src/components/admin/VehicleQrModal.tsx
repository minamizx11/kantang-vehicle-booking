'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import QRCode from 'qrcode';
import { Download, ExternalLink, Printer, QrCode } from 'lucide-react';
import { Button, buttonStyles } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import type { VehicleView } from '@/lib/types';

export function VehicleQrModal({
  vehicle,
  onClose,
}: {
  vehicle: VehicleView | null;
  onClose: () => void;
}) {
  const [dataUrl, setDataUrl] = useState<string>('');
  const [targetUrl, setTargetUrl] = useState<string>('');

  useEffect(() => {
    if (!vehicle) return;
    let active = true;
    const origin =
      typeof window !== 'undefined'
        ? window.location.origin
        : (process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000').replace(/\/+$/, '');
    const url = `${origin}/vehicles/${vehicle.id}`;
    setTargetUrl(url);

    QRCode.toDataURL(url, {
      width: 360,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#111827', light: '#FFFFFF' },
    })
      .then((img) => {
        if (active) setDataUrl(img);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [vehicle]);

  function handleDownloadPng() {
    if (!vehicle || !dataUrl) return;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `qr-${vehicle.code.toLowerCase()}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  return (
    <Modal
      open={Boolean(vehicle)}
      onClose={onClose}
      title={vehicle ? `QR Code ประจำรถ · ${vehicle.code}` : 'QR Code ประจำรถ'}
      description="สแกนจากมือถือเพื่อเปิดหน้ารายละเอียดรถ เช็กสถานะ และกดจองรถได้ทันที"
      size="sm"
      footer={
        vehicle ? (
          <>
            <Link
              href={`/admin/vehicles/qr?vehicleId=${vehicle.id}`}
              className={buttonStyles({ variant: 'outline', size: 'sm' })}
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              หน้าพิมพ์ป้าย A4
            </Link>
            <Button size="sm" onClick={handleDownloadPng} disabled={!dataUrl}>
              <Download className="h-4 w-4" aria-hidden="true" />
              ดาวน์โหลด PNG
            </Button>
          </>
        ) : undefined
      }
    >
      {vehicle ? (
        <div className="space-y-4">
          <div className="mx-auto flex max-w-[280px] flex-col items-center rounded-2xl border border-matte-border bg-white p-5 text-center text-[#111827]">
            <p className="text-[11px] font-semibold tracking-wide text-[#4B5563]">
              วิทยาลัยการอาชีพกันตัง
            </p>
            <div className="mt-2.5 flex h-[210px] w-[210px] items-center justify-center rounded-xl border border-[#E5E7EB] bg-white p-2">
              {dataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={dataUrl} alt={`QR Code ${vehicle.name}`} className="h-full w-full" />
              ) : (
                <QrCode className="h-10 w-10 animate-pulse text-[#9CA3AF]" aria-hidden="true" />
              )}
            </div>
            <p className="mt-3 font-inter text-xs font-bold tracking-wider tabular-nums text-[#374151]">
              {vehicle.code}
            </p>
            <p className="mt-0.5 text-sm font-bold leading-snug text-[#111827]">{vehicle.name}</p>
            <span className="mt-1.5 inline-block rounded-md border border-[#111827] px-2.5 py-0.5 font-inter text-xs font-bold tabular-nums text-[#111827]">
              {vehicle.plateNumber}
            </span>
            <p className="mt-2 text-[11px] text-[#4B5563]">สแกนเพื่อตรวจสอบสถานะและจองรถ</p>
          </div>

          <div className="rounded-xl border border-matte-border bg-matte-canvas/60 px-3.5 py-2.5 text-xs">
            <p className="text-matte-text-muted">ลิงก์ปลายทาง</p>
            <a
              href={targetUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-1 flex items-center justify-between gap-2 break-all font-inter text-matte-text-primary hover:underline"
            >
              <span>{targetUrl}</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0 text-matte-text-secondary" aria-hidden="true" />
            </a>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
