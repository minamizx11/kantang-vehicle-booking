import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import QRCode from 'qrcode';
import { ShieldAlert } from 'lucide-react';
import { PrintToolbar } from '@/components/print/PrintToolbar';
import { buttonStyles } from '@/components/ui/Button';
import { getSession } from '@/lib/auth';
import {
  formatDate,
  formatDateTime,
  formatDuration,
  formatNumber,
  formatTime,
} from '@/lib/date';
import { prisma } from '@/lib/prisma';
import {
  BOOKING_STATUS_CONFIG,
  FUEL_LEVEL_CONFIG,
  VEHICLE_GROUP_LABELS,
  VEHICLE_SUBTYPE_CONFIG,
} from '@/lib/status-config';
import { USER_TYPE_CONFIG } from '@/lib/user-config';
import type { BookingStatus, FuelLevel, UserType, VehicleGroup, VehicleSubType } from '@/lib/types';

export const dynamic = 'force-dynamic';

type PageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const booking = await prisma.booking.findUnique({
    where: { id },
    select: { bookingCode: true },
  });
  return {
    title: booking ? `ใบขออนุญาตใช้รถ ${booking.bookingCode}` : 'ใบขออนุญาตใช้รถส่วนกลาง',
  };
}

export default async function BookingPrintPage({ params }: PageProps) {
  const session = await getSession();
  if (!session) redirect('/login');

  const { id } = await params;
  const booking = await prisma.booking.findUnique({
    where: { id },
    include: {
      vehicle: true,
      driver: true,
    },
  });

  if (!booking) notFound();

  const isAdmin = session.role === 'ADMIN';
  const isOwner = booking.userId === session.id;
  if (!isAdmin && !isOwner) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-matte-canvas px-4">
        <div className="matte-panel max-w-md p-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[rgba(239,68,68,0.35)] bg-[rgba(239,68,68,0.14)] text-[#F87171]">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-lg font-semibold text-matte-text-primary">
            ไม่มีสิทธิ์เข้าถึงเอกสารนี้ (403)
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-matte-text-secondary">
            เอกสารใบขออนุญาตใช้รถสงวนไว้สำหรับผู้ขอใช้รถที่เป็นเจ้าของใบจองหรือเจ้าหน้าที่ผู้ดูแลระบบเท่านั้น
          </p>
          <div className="mt-5">
            <Link href="/bookings" className={buttonStyles({ variant: 'primary' })}>
              กลับหน้ารายการจองของฉัน
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const backHref = isAdmin ? '/admin/bookings' : '/bookings';
  const statusTone = BOOKING_STATUS_CONFIG[booking.status as BookingStatus];
  const userTypeLabel = booking.userType
    ? USER_TYPE_CONFIG[booking.userType as UserType]?.label ?? booking.userType
    : 'บุคลากร / ผู้ใช้งาน';
  const vehicleGroupLabel =
    VEHICLE_GROUP_LABELS[booking.vehicle.group as VehicleGroup] ?? booking.vehicle.group;
  const vehicleSubTypeLabel =
    VEHICLE_SUBTYPE_CONFIG[booking.vehicle.subType as VehicleSubType]?.label ??
    booking.vehicle.subType;
  const checkoutFuelLabel = booking.checkoutFuelLevel
    ? FUEL_LEVEL_CONFIG[booking.checkoutFuelLevel as FuelLevel]?.shortLabel
    : null;
  const checkinFuelLabel = booking.checkinFuelLevel
    ? FUEL_LEVEL_CONFIG[booking.checkinFuelLevel as FuelLevel]?.shortLabel
    : null;

  const reqHeaders = await headers();
  const host = reqHeaders.get('x-forwarded-host') ?? reqHeaders.get('host');
  const proto = reqHeaders.get('x-forwarded-proto') ?? 'http';
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/+$/, '') ||
    (host ? `${proto}://${host}` : 'http://localhost:3000');
  const verifyPath = `/verify/${encodeURIComponent(booking.bookingCode)}`;
  const verifyUrl = `${baseUrl}${verifyPath}`;
  const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
    width: 160,
    margin: 1,
    color: { dark: '#111827', light: '#FFFFFF' },
  });

  const hasInspectionPhotos = Boolean(booking.checkoutPhotoUrl || booking.checkinPhotoUrl);

  return (
    <div className="min-h-screen bg-matte-canvas pb-10 print:min-h-0 print:bg-white print:pb-0">
      <style>{`.print-hide-photos .print-inspection-photos { display: none !important; }`}</style>
      <PrintToolbar
        backHref={backHref}
        bookingCode={booking.bookingCode}
        verifyHref={verifyPath}
        hasPhotos={hasInspectionPhotos}
      />

      <div className="px-3 pt-5 sm:px-6 print:p-0">
        <article
          className="print-sheet mx-auto w-full max-w-[210mm] rounded-xl border border-matte-border bg-white px-7 py-8 text-[#111827] shadow-lg sm:px-10 sm:py-10"
          style={{ fontFamily: "'IBM Plex Sans Thai', 'Inter', sans-serif" }}
        >
          {/* 1. หัวเอกสาร + เลขที่ใบจอง + QR Code ตรวจสอบสถานะ */}
          <header className="border-b-2 border-[#111827] pb-4">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium tracking-wide text-[#4B5563]">
                  สำนักงานคณะกรรมการการอาชีวศึกษา · งานยานพาหนะ
                </p>
                <h1 className="mt-1 text-xl font-bold leading-snug text-[#111827]">
                  ใบขออนุญาตใช้รถยนต์ส่วนกลาง / ยานพาหนะส่วนกลาง
                </h1>
                <p className="text-sm font-semibold text-[#1F2937]">
                  วิทยาลัยการอาชีพกันตัง อำเภอกันตัง จังหวัดตรัง
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2.5">
                <div className="rounded-lg border border-[#111827] px-3 py-2 text-right">
                  <p className="text-[11px] text-[#4B5563]">เลขที่ใบจอง</p>
                  <p className="font-inter text-base font-bold tabular-nums text-[#111827]">
                    {booking.bookingCode}
                  </p>
                  <p className="mt-0.5 text-[11px] font-medium text-[#374151]">
                    สถานะ: {statusTone?.label ?? booking.status}
                  </p>
                </div>
                <div className="flex flex-col items-center rounded-lg border border-[#9CA3AF] bg-white p-1.5 text-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={qrDataUrl}
                    alt={`QR Code ตรวจสอบสถานะใบจอง ${booking.bookingCode}`}
                    width={64}
                    height={64}
                    className="h-16 w-16"
                  />
                  <span className="mt-0.5 text-[9px] font-medium leading-tight text-[#4B5563]">
                    สแกนตรวจสถานะ
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#374151]">
              <span>
                วันที่ยื่นคำขอ:{' '}
                <strong className="font-semibold text-[#111827] tabular-nums">
                  {formatDate(booking.createdAt, 'full')}
                </strong>
              </span>
              <span className="tabular-nums">
                เวลาที่ยื่นคำขอ: {formatTime(booking.createdAt)} น.
              </span>
            </div>
          </header>

          {/* 2. ข้อมูลผู้ขอใช้รถ */}
          <section className="mt-5">
            <h2 className="border-b border-[#D1D5DB] pb-1 text-sm font-bold text-[#111827]">
              1. ข้อมูลผู้ขออนุญาตใช้รถ
            </h2>
            <div className="mt-2.5 grid grid-cols-2 gap-x-6 gap-y-2 text-[13px] leading-relaxed">
              <div>
                <span className="text-[#4B5563]">ชื่อ–สกุลผู้ขอใช้: </span>
                <span className="font-semibold text-[#111827]">{booking.requesterName}</span>
              </div>
              <div>
                <span className="text-[#4B5563]">กลุ่มผู้ใช้งาน: </span>
                <span className="font-medium text-[#111827]">{userTypeLabel}</span>
              </div>
              <div>
                <span className="text-[#4B5563]">แผนกวิชา / ฝ่าย / สังกัด: </span>
                <span className="font-medium text-[#111827]">{booking.department || '—'}</span>
              </div>
              <div>
                <span className="text-[#4B5563]">เบอร์โทรศัพท์ติดต่อ: </span>
                <span className="font-inter font-medium tabular-nums text-[#111827]">
                  {booking.phone}
                </span>
              </div>
              {booking.advisorName ? (
                <div className="col-span-2">
                  <span className="text-[#4B5563]">ครูที่ปรึกษา / ครูผู้รับรอง: </span>
                  <span className="font-semibold text-[#111827]">{booking.advisorName}</span>
                </div>
              ) : null}
            </div>
          </section>

          {/* 3. รายละเอียดการเดินทาง */}
          <section className="mt-5">
            <h2 className="border-b border-[#D1D5DB] pb-1 text-sm font-bold text-[#111827]">
              2. รายละเอียดการเดินทางและภารกิจราชการ
            </h2>
            <div className="mt-2.5 space-y-2 text-[13px] leading-relaxed">
              <div className="grid grid-cols-1 gap-y-1.5 sm:grid-cols-2 sm:gap-x-6">
                <div>
                  <span className="text-[#4B5563]">จุดหมายปลายทาง: </span>
                  <span className="font-semibold text-[#111827]">{booking.destination}</span>
                </div>
                <div>
                  <span className="text-[#4B5563]">ระยะเวลาขอใช้: </span>
                  <span className="font-medium text-[#111827]">
                    {formatDuration(booking.startTime, booking.endTime)}
                  </span>
                </div>
              </div>
              <div>
                <span className="text-[#4B5563]">เพื่อปฏิบัติราชการ / วัตถุประสงค์: </span>
                <span className="font-medium text-[#111827]">{booking.purpose}</span>
              </div>
              <div className="grid grid-cols-2 gap-x-6 pt-1">
                <div className="rounded border border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2">
                  <p className="text-[11px] text-[#4B5563]">วันและเวลาออกเดินทาง</p>
                  <p className="mt-0.5 font-inter text-[13px] font-semibold tabular-nums text-[#111827]">
                    {formatDateTime(booking.startTime)}
                  </p>
                </div>
                <div className="rounded border border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2">
                  <p className="text-[11px] text-[#4B5563]">วันและเวลากลับโดยประมาณ</p>
                  <p className="mt-0.5 font-inter text-[13px] font-semibold tabular-nums text-[#111827]">
                    {formatDateTime(booking.endTime)}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* 4. ข้อมูลรถและพนักงานขับรถ */}
          <section className="mt-5">
            <h2 className="border-b border-[#D1D5DB] pb-1 text-sm font-bold text-[#111827]">
              3. ข้อมูลยานพาหนะและพนักงานขับรถ
            </h2>
            <div className="mt-2.5 grid grid-cols-2 gap-x-6 gap-y-2 text-[13px] leading-relaxed">
              <div>
                <span className="text-[#4B5563]">ยานพาหนะ: </span>
                <span className="font-semibold text-[#111827]">
                  {booking.vehicle.name} ({booking.vehicle.code})
                </span>
              </div>
              <div>
                <span className="text-[#4B5563]">หมายเลขทะเบียน: </span>
                <span className="font-inter font-semibold tabular-nums text-[#111827]">
                  {booking.vehicle.plateNumber}
                </span>
              </div>
              <div>
                <span className="text-[#4B5563]">ประเภทยานพาหนะ: </span>
                <span className="font-medium text-[#111827]">
                  {vehicleGroupLabel} ({vehicleSubTypeLabel})
                </span>
              </div>
              <div>
                <span className="text-[#4B5563]">การขับขี่: </span>
                <span className="font-medium text-[#111827]">
                  {booking.needDriver ? 'ขอใช้พนักงานขับรถของวิทยาลัยฯ' : 'ผู้ขอใช้ขับเอง'}
                </span>
              </div>
              {booking.needDriver || booking.driver ? (
                <div className="col-span-2">
                  <span className="text-[#4B5563]">พนักงานขับรถที่ได้รับมอบหมาย: </span>
                  {booking.driver ? (
                    <span className="font-semibold text-[#111827]">
                      {booking.driver.fullName} ({booking.driver.code}) · โทร.{' '}
                      <span className="font-inter tabular-nums">{booking.driver.phone}</span>
                    </span>
                  ) : (
                    <span className="text-[#6B7280]">
                      ............................................................................
                    </span>
                  )}
                </div>
              ) : null}
            </div>
          </section>

          {/* 5. ส่วนบันทึกการใช้รถจริง */}
          <section className="mt-5">
            <h2 className="border-b border-[#D1D5DB] pb-1 text-sm font-bold text-[#111827]">
              4. บันทึกการใช้ยานพาหนะจริง (สำหรับเจ้าหน้าที่ยานพาหนะ / พนักงานขับรถ)
            </h2>
            <table className="mt-2.5 w-full border-collapse text-[12px]">
              <thead>
                <tr className="bg-[#F3F4F6] text-left">
                  <th className="border border-[#9CA3AF] px-2.5 py-2 font-semibold text-[#111827]">
                    เลขไมล์ก่อนออก (กม.)
                  </th>
                  <th className="border border-[#9CA3AF] px-2.5 py-2 font-semibold text-[#111827]">
                    เลขไมล์หลังกลับ (กม.)
                  </th>
                  <th className="border border-[#9CA3AF] px-2.5 py-2 font-semibold text-[#111827]">
                    ระยะทางรวม (กม.)
                  </th>
                  <th className="border border-[#9CA3AF] px-2.5 py-2 font-semibold text-[#111827]">
                    ระดับน้ำมัน (ออก / คืน)
                  </th>
                  <th className="border border-[#9CA3AF] px-2.5 py-2 font-semibold text-[#111827]">
                    ค่าน้ำมัน (บาท)
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr className="font-inter tabular-nums">
                  <td className="h-10 border border-[#9CA3AF] px-2.5 py-2 text-center font-medium">
                    {booking.startMileage !== null ? formatNumber(booking.startMileage) : ''}
                  </td>
                  <td className="h-10 border border-[#9CA3AF] px-2.5 py-2 text-center font-medium">
                    {booking.endMileage !== null ? formatNumber(booking.endMileage) : ''}
                  </td>
                  <td className="h-10 border border-[#9CA3AF] px-2.5 py-2 text-center font-semibold">
                    {booking.distanceKm !== null ? formatNumber(booking.distanceKm) : ''}
                  </td>
                  <td className="h-10 border border-[#9CA3AF] px-2.5 py-2 text-center font-sans">
                    {checkoutFuelLabel || checkinFuelLabel
                      ? `${checkoutFuelLabel ?? '—'} / ${checkinFuelLabel ?? '—'}`
                      : ''}
                  </td>
                  <td className="h-10 border border-[#9CA3AF] px-2.5 py-2 text-center font-medium">
                    {booking.fuelCost !== null
                      ? new Intl.NumberFormat('en-US', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        }).format(booking.fuelCost)
                      : ''}
                  </td>
                </tr>
              </tbody>
            </table>

            <div className="mt-2 rounded border border-[#9CA3AF] px-3 py-2 text-[12px] leading-relaxed">
              <span className="font-semibold text-[#111827]">บันทึกสภาพรถและหมายเหตุ: </span>
              {booking.checkoutNote || booking.checkinNote || booking.adminNote ? (
                <span className="text-[#1F2937]">
                  {[
                    booking.checkoutNote ? `ก่อนออก: ${booking.checkoutNote}` : null,
                    booking.checkinNote ? `ตอนคืน: ${booking.checkinNote}` : null,
                    booking.adminNote ? `หมายเหตุเจ้าหน้าที่: ${booking.adminNote}` : null,
                  ]
                    .filter(Boolean)
                    .join(' | ')}
                </span>
              ) : (
                <span className="text-[#9CA3AF]">
                  ........................................................................................................................................
                </span>
              )}
            </div>

            {hasInspectionPhotos ? (
              <div className="print-inspection-photos mt-3 break-inside-avoid rounded border border-[#9CA3AF] p-2.5">
                <p className="text-[12px] font-semibold text-[#111827]">
                  ภาพถ่ายตรวจสภาพรถประกอบการรับ-ส่งคืน (Inspection Photos)
                </p>
                <div className="mt-2 grid grid-cols-2 gap-3">
                  <div className="rounded border border-[#D1D5DB] bg-[#F9FAFB] p-2 text-center">
                    <p className="mb-1.5 text-[11px] font-semibold text-[#374151]">
                      สภาพรถก่อนออก (Check-out)
                    </p>
                    {booking.checkoutPhotoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={booking.checkoutPhotoUrl}
                        alt="ภาพถ่ายสภาพรถก่อนออก"
                        className="mx-auto max-h-40 w-full rounded object-contain"
                      />
                    ) : (
                      <p className="py-8 text-[11px] text-[#9CA3AF]">ไม่มีภาพถ่ายก่อนออก</p>
                    )}
                  </div>
                  <div className="rounded border border-[#D1D5DB] bg-[#F9FAFB] p-2 text-center">
                    <p className="mb-1.5 text-[11px] font-semibold text-[#374151]">
                      สภาพรถตอนคืน (Check-in)
                    </p>
                    {booking.checkinPhotoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={booking.checkinPhotoUrl}
                        alt="ภาพถ่ายสภาพรถตอนคืน"
                        className="mx-auto max-h-40 w-full rounded object-contain"
                      />
                    ) : (
                      <p className="py-8 text-[11px] text-[#9CA3AF]">ไม่มีภาพถ่ายตอนคืน</p>
                    )}
                  </div>
                </div>
              </div>
            ) : null}
          </section>

          {/* 6. ช่องลงนาม 3 ระดับ */}
          <section className="mt-7 grid grid-cols-3 gap-4 border-t border-[#D1D5DB] pt-5 text-center text-[12px] leading-relaxed">
            {/* ระดับ 1: ผู้ขออนุญาตใช้รถ */}
            <div className="flex flex-col justify-between rounded border border-[#E5E7EB] px-3 py-3">
              <div>
                <p className="font-bold text-[#111827]">1. ผู้ขออนุญาตใช้รถ</p>
                <p className="mt-1 text-[11px] text-[#4B5563]">ขอรับรองว่าเป็นไปเพื่อราชการ</p>
              </div>
              <div className="mt-9">
                <p>ลงชื่อ ..........................................</p>
                <p className="mt-1 font-medium text-[#111827]">({booking.requesterName})</p>
                <p className="mt-0.5 text-[11px] text-[#4B5563]">วันที่ ......../......../............</p>
              </div>
            </div>

            {/* ระดับ 2: หัวหน้างานยานพาหนะ / พัสดุ */}
            <div className="flex flex-col justify-between rounded border border-[#E5E7EB] px-3 py-3">
              <div>
                <p className="font-bold text-[#111827]">2. ความเห็นหัวหน้างานยานพาหนะ / พัสดุ</p>
                <div className="mt-2 flex items-center justify-center gap-3 text-[11px] text-[#111827]">
                  <span className="inline-flex items-center gap-1">
                    <span className="inline-block h-3 w-3 border border-[#111827]" /> เห็นควรอนุมัติ
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="inline-block h-3 w-3 border border-[#111827]" /> ไม่เห็นควรอนุมัติ
                  </span>
                </div>
              </div>
              <div className="mt-7">
                <p>ลงชื่อ ..........................................</p>
                <p className="mt-1 text-[#4B5563]">(..............................................)</p>
                <p className="mt-0.5 text-[11px] text-[#4B5563]">วันที่ ......../......../............</p>
              </div>
            </div>

            {/* ระดับ 3: ผู้อำนวยการวิทยาลัยการอาชีพกันตัง */}
            <div className="flex flex-col justify-between rounded border border-[#E5E7EB] px-3 py-3">
              <div>
                <p className="font-bold text-[#111827]">3. คำสั่งผู้อำนวยการวิทยาลัยการอาชีพกันตัง</p>
                <div className="mt-2 flex items-center justify-center gap-4 text-[11px] text-[#111827]">
                  <span className="inline-flex items-center gap-1">
                    <span className="inline-block h-3 w-3 border border-[#111827]" /> อนุมัติ
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="inline-block h-3 w-3 border border-[#111827]" /> ไม่อนุมัติ
                  </span>
                </div>
              </div>
              <div className="mt-7">
                <p>ลงชื่อ ..........................................</p>
                <p className="mt-1 text-[#4B5563]">(..............................................)</p>
                <p className="mt-0.5 text-[11px] text-[#4B5563]">
                  ผู้อำนวยการวิทยาลัยการอาชีพกันตัง
                </p>
              </div>
            </div>
          </section>

          <footer className="mt-5 flex items-center justify-between border-t border-[#E5E7EB] pt-2 text-[10px] text-[#6B7280] tabular-nums">
            <span>ระบบจองยานพาหนะส่วนกลาง วิทยาลัยการอาชีพกันตัง (KICE Vehicle Booking)</span>
            <span>พิมพ์เอกสารเมื่อ {formatDateTime(new Date())}</span>
          </footer>
        </article>
      </div>
    </div>
  );
}
