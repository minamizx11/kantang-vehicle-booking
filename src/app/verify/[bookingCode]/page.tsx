import type { Metadata } from 'next';
import Link from 'next/link';
import {
  BusFront,
  CalendarClock,
  CarFront,
  CheckCircle2,
  Clock3,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { BookingStatusBadge, StatusTopBar, toneStyle } from '@/components/ui/StatusBadge';
import { formatDateTimeRange, formatDuration } from '@/lib/date';
import { prisma } from '@/lib/prisma';
import {
  BOOKING_STATUS_CONFIG,
  VEHICLE_GROUP_LABELS,
  VEHICLE_SUBTYPE_CONFIG,
} from '@/lib/status-config';
import type { BookingStatus, VehicleGroup, VehicleSubType } from '@/lib/types';

export const dynamic = 'force-dynamic';

type PageProps = {
  params: Promise<{ bookingCode: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { bookingCode } = await params;
  const code = decodeURIComponent(bookingCode).trim().toUpperCase();
  return {
    title: `ตรวจสอบใบขอใช้รถ ${code}`,
    description:
      'หน้าตรวจสอบสถานะใบขออนุญาตใช้รถส่วนกลาง วิทยาลัยการอาชีพกันตัง (ข้อมูลสาธารณะ)',
    robots: { index: false, follow: false },
  };
}

function StatusHeroIcon({ status }: { status: BookingStatus }) {
  if (status === 'APPROVED' || status === 'COMPLETED') {
    return <CheckCircle2 className="h-7 w-7" aria-hidden="true" />;
  }
  if (status === 'REJECTED' || status === 'CANCELLED') {
    return <XCircle className="h-7 w-7" aria-hidden="true" />;
  }
  return <Clock3 className="h-7 w-7" aria-hidden="true" />;
}

export default async function VerifyBookingPage({ params }: PageProps) {
  const { bookingCode } = await params;
  const normalizedCode = decodeURIComponent(bookingCode).trim().toUpperCase();

  // คิวรีเฉพาะฟิลด์สาธารณะที่จำเป็น ไม่ดึงข้อมูลส่วนบุคคล (ชื่อผู้ขอ, เบอร์โทร, แผนก, จุดหมาย, หมายเหตุ)
  const booking = normalizedCode
    ? await prisma.booking.findUnique({
        where: { bookingCode: normalizedCode },
        select: {
          bookingCode: true,
          status: true,
          startTime: true,
          endTime: true,
          needDriver: true,
          vehicle: {
            select: {
              name: true,
              code: true,
              plateNumber: true,
              group: true,
              subType: true,
            },
          },
        },
      })
    : null;

  if (!booking) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-matte-canvas px-4 py-8">
        <div className="matte-grid-bg pointer-events-none absolute inset-0 opacity-50" aria-hidden="true" />
        <main className="relative w-full max-w-md overflow-hidden rounded-3xl border border-matte-border bg-matte-surface">
          <div className="h-1 w-full bg-[#EF4444]" aria-hidden="true" />
          <div className="p-6 text-center sm:p-7">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[rgba(239,68,68,0.35)] bg-[rgba(239,68,68,0.14)] text-[#F87171]">
              <ShieldAlert className="h-7 w-7" aria-hidden="true" />
            </div>
            <p className="eyebrow mt-4">Verification Failed</p>
            <h1 className="mt-1.5 text-xl font-semibold leading-snug text-matte-text-primary">
              ไม่พบเลขที่ใบจองนี้ในระบบ
            </h1>
            <p className="mt-2 font-inter text-sm font-medium tabular-nums text-matte-text-secondary">
              {normalizedCode || '—'}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-matte-text-muted">
              กรุณาตรวจสอบ QR Code หรือเลขที่ใบขออนุญาตใช้รถอีกครั้ง
              หากมีข้อสงสัยโปรดติดต่อเจ้าหน้าที่ดูแลยานพาหนะ วิทยาลัยการอาชีพกันตัง
            </p>
            <div className="mt-6">
              <Link
                href="/login"
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-matte-border bg-matte-elevated px-4 text-sm font-medium text-matte-text-primary transition-colors hover:border-matte-border-hover"
              >
                เข้าสู่ระบบจองรถ
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const status = booking.status as BookingStatus;
  const tone = BOOKING_STATUS_CONFIG[status];
  const groupLabel =
    VEHICLE_GROUP_LABELS[booking.vehicle.group as VehicleGroup] ?? booking.vehicle.group;
  const subTypeLabel =
    VEHICLE_SUBTYPE_CONFIG[booking.vehicle.subType as VehicleSubType]?.shortLabel ??
    booking.vehicle.subType;
  const isAuthorized = status === 'APPROVED' || status === 'IN_PROGRESS' || status === 'COMPLETED';

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-matte-canvas px-4 py-6 sm:py-10">
      <div className="matte-grid-bg pointer-events-none absolute inset-0 opacity-50" aria-hidden="true" />

      <main className="relative w-full max-w-md space-y-4">
        {/* แบรนด์วิทยาลัย */}
        <header className="flex items-center justify-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-matte-border bg-matte-surface p-1">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/kice-logo.png"
              alt="ตราสัญลักษณ์ วิทยาลัยการอาชีพกันตัง"
              className="h-full w-full object-contain"
            />
          </span>
          <div className="leading-normal">
            <p className="text-sm font-semibold text-matte-text-primary">
              ระบบจองรถ วิทยาลัยการอาชีพกันตัง
            </p>
            <p className="text-[11px] text-matte-text-muted">
              ตรวจสอบสถานะใบขออนุญาตใช้รถส่วนกลาง
            </p>
          </div>
        </header>

        {/* การ์ดยืนยันเอกสาร */}
        <article className="overflow-hidden rounded-3xl border border-matte-border bg-matte-surface">
          <StatusTopBar tone={tone} />

          <div className="p-5 sm:p-6">
            {/* ส่วนหัวสถานะการอนุมัติ */}
            <div className="flex flex-col items-center rounded-2xl border border-matte-border bg-matte-canvas/60 px-4 py-5 text-center">
              <span
                className="flex h-14 w-14 items-center justify-center rounded-full border"
                style={toneStyle(tone)}
              >
                <StatusHeroIcon status={status} />
              </span>
              <p className="mt-3 text-[11px] font-medium uppercase tracking-[0.14em] text-matte-text-muted">
                เลขที่ใบขออนุญาตใช้รถ
              </p>
              <h1 className="mt-0.5 font-inter text-2xl font-semibold tabular-nums tracking-wide text-matte-text-primary">
                {booking.bookingCode}
              </h1>
              <div className="mt-3">
                <BookingStatusBadge status={status} size="md" />
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-matte-text-secondary">
                {tone.description}
              </p>
            </div>

            {/* ข้อมูลรถและวันเวลา (เฉพาะข้อมูลสาธารณะ) */}
            <dl className="mt-4 space-y-3">
              <div className="rounded-2xl border border-matte-border bg-matte-canvas/50 p-3.5">
                <dt className="flex items-center gap-1.5 text-xs text-matte-text-muted">
                  <CarFront className="h-3.5 w-3.5" aria-hidden="true" />
                  ยานพาหนะและทะเบียนรถ
                </dt>
                <dd className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-matte-text-primary">
                      {booking.vehicle.name}
                    </p>
                    <p className="mt-0.5 text-xs text-matte-text-secondary">
                      {groupLabel} · {subTypeLabel} ({booking.vehicle.code})
                    </p>
                  </div>
                  <span className="inline-flex items-center rounded-lg border border-matte-border bg-matte-elevated px-3 py-1.5 font-inter text-sm font-semibold tabular-nums text-matte-text-primary">
                    {booking.vehicle.plateNumber}
                  </span>
                </dd>
              </div>

              <div className="rounded-2xl border border-matte-border bg-matte-canvas/50 p-3.5">
                <dt className="flex items-center gap-1.5 text-xs text-matte-text-muted">
                  <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                  วันและเวลาที่ได้รับอนุญาต / ขอใช้รถ
                </dt>
                <dd className="mt-1.5">
                  <p className="font-inter text-sm font-semibold tabular-nums text-matte-text-primary">
                    {formatDateTimeRange(booking.startTime, booking.endTime)}
                  </p>
                  <p className="mt-1 text-xs text-matte-text-secondary">
                    ระยะเวลา {formatDuration(booking.startTime, booking.endTime)} ·{' '}
                    {booking.needDriver ? 'มีพนักงานขับรถ' : 'ผู้ขอใช้ขับเอง'}
                  </p>
                </dd>
              </div>
            </dl>

            {/* แถบยืนยันความถูกต้อง */}
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-matte-border/80 bg-matte-elevated/60 px-3.5 py-3 text-xs leading-relaxed text-matte-text-secondary">
              <ShieldCheck
                className="mt-0.5 h-4 w-4 shrink-0"
                style={{ color: isAuthorized ? '#4ADE80' : '#A1A8B3' }}
                aria-hidden="true"
              />
              <p>
                {isAuthorized
                  ? 'เอกสารนี้มีอยู่ในระบบจองรถส่วนกลางของวิทยาลัยการอาชีพกันตังจริง (แสดงเฉพาะสถานะ ทะเบียนรถ และวัน-เวลา เพื่อคุ้มครองข้อมูลส่วนบุคคล)'
                  : 'เอกสารนี้มีอยู่ในระบบ แต่ยังไม่ได้รับการอนุมัติหรือถูกยกเลิกแล้ว กรุณาตรวจสอบสถานะล่าสุดก่อนนำรถออกใช้งาน'}
              </p>
            </div>
          </div>
        </article>

        <footer className="text-center text-[11px] leading-relaxed text-matte-text-muted">
          วิทยาลัยการอาชีพกันตัง · KICE Vehicle Booking System
        </footer>
      </main>
    </div>
  );
}
