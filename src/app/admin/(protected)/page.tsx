import Link from 'next/link';
import type { Metadata } from 'next';
import type { LucideIcon } from 'lucide-react';
import {
  ArrowRight,
  BusFront,
  CircleCheckBig,
  ClipboardCheck,
  ClipboardClock,
  Clock3,
  Navigation,
  Plus,
  Wrench,
} from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { DocumentExpiryBanner } from '@/components/admin/DocumentExpiryBanner';
import { LineNotifyCard } from '@/components/admin/LineNotifyCard';
import { OverdueAlertBanner } from '@/components/admin/OverdueAlertBanner';
import { ReportExportBar } from '@/components/admin/ReportExportBar';
import { ServiceAlertBanner } from '@/components/admin/ServiceAlertBanner';
import {
  BookingStatusBadge,
  StatusDot,
  VehicleStatusBadge,
  toneStyle,
} from '@/components/ui/StatusBadge';
import { buttonStyles } from '@/components/ui/Button';
import { getLineConfigStatus } from '@/lib/line-notify';
import { getBookingPolicy } from '@/lib/policy';
import { prisma } from '@/lib/prisma';
import { serializeBooking, serializeVehicle } from '@/lib/serializers';
import {
  BOOKING_STATUS_CONFIG,
  VEHICLE_STATUS_CONFIG,
  VEHICLE_STATUS_ORDER,
  type StatusTone,
} from '@/lib/status-config';
import {
  addDaysKey,
  bangkokDayStart,
  formatDate,
  formatDateKey,
  formatDateTimeRange,
  formatTimeRange,
  todayKey,
} from '@/lib/date';
import type { VehicleStatus } from '@/lib/types';
import { cn } from '@/lib/utils';

export const metadata: Metadata = { title: 'แดชบอร์ดภาพรวม' };
export const dynamic = 'force-dynamic';

function KpiCard({
  href,
  label,
  value,
  unit,
  helper,
  icon: Icon,
  tone,
}: {
  href: string;
  label: string;
  value: number;
  unit: string;
  helper: string;
  icon: LucideIcon;
  tone?: StatusTone;
}) {
  const iconStyle = tone
    ? toneStyle(tone)
    : {
        backgroundColor: 'var(--matte-elevated)',
        borderColor: 'var(--matte-border)',
        color: 'var(--matte-text-secondary)',
      };

  return (
    <Link
      href={href}
      className="group matte-panel relative flex flex-col overflow-hidden p-4 transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-matte-border-hover hover:bg-[#282C31] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60 sm:p-5"
    >
      {tone ? (
        <span
          className="absolute inset-x-0 top-0 h-[3px]"
          style={{ backgroundColor: tone.color }}
          aria-hidden="true"
        />
      ) : null}
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium leading-normal text-matte-text-secondary">{label}</p>
        <span
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-transform duration-200 ease-out group-hover:scale-105"
          style={iconStyle}
        >
          <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-3 flex items-baseline gap-1.5">
        <span className="font-inter text-[32px] font-semibold leading-none tabular-nums text-matte-text-primary">
          {value}
        </span>
        <span className="text-xs leading-normal text-matte-text-secondary">{unit}</span>
      </p>
      <p className="mt-2.5 flex items-center justify-between gap-2 text-[11px] leading-relaxed text-matte-text-muted">
        <span>{helper}</span>
        <ArrowRight
          className="h-3.5 w-3.5 shrink-0 opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:opacity-100"
          aria-hidden="true"
        />
      </p>
    </Link>
  );
}

export default async function AdminDashboardPage() {
  const now = new Date();
  const today = todayKey(now);
  const todayStart = bangkokDayStart(today);
  const todayEnd = bangkokDayStart(addDaysKey(today, 1));

  const [
    vehicles,
    pendingCount,
    pendingBookings,
    inProgressBookings,
    overdueBookings,
    openLogs,
    bookingGroups,
    policy,
  ] = await Promise.all([
    prisma.vehicle.findMany({ orderBy: [{ group: 'asc' }, { code: 'asc' }] }),
    prisma.booking.count({ where: { status: 'PENDING' } }),
    prisma.booking.findMany({
      where: { status: 'PENDING' },
      include: { vehicle: true },
      orderBy: { createdAt: 'asc' },
      take: 5,
    }),
    prisma.booking.findMany({
      where: { status: 'IN_PROGRESS' },
      include: { vehicle: true },
      orderBy: { endTime: 'asc' },
      take: 5,
    }),
    prisma.booking.findMany({
      where: { status: 'IN_PROGRESS', endTime: { lt: now } },
      include: { vehicle: true, driver: true },
      orderBy: { endTime: 'asc' },
    }),
    prisma.maintenanceLog.findMany({
      where: { isResolved: false },
      include: { vehicle: true },
      orderBy: { startedAt: 'desc' },
      take: 5,
    }),
    prisma.booking.groupBy({ by: ['status'], _count: { _all: true } }),
    getBookingPolicy(),
  ]);

  const serializedVehicles = vehicles.map(serializeVehicle);
  const serializedOverdueBookings = overdueBookings.map(serializeBooking);

  const totalVehicles = vehicles.length;
  const counts: Record<VehicleStatus, number> = { AVAILABLE: 0, IN_USE: 0, MAINTENANCE: 0 };
  for (const vehicle of vehicles) {
    if ((VEHICLE_STATUS_ORDER as string[]).includes(vehicle.status)) {
      counts[vehicle.status as VehicleStatus] += 1;
    }
  }

  const bookingCounts: Record<string, number> = {};
  for (const group of bookingGroups) {
    bookingCounts[group.status] = group._count._all;
  }

  const dueTodayCount = inProgressBookings.filter(
    (b) => b.endTime >= todayStart && b.endTime < todayEnd,
  ).length;
  const totalBookings = Object.values(bookingCounts).reduce((sum, n) => sum + n, 0);

  return (
    <div>
      <PageHeader
        eyebrow="Dashboard"
        icon={BusFront}
        title="แดชบอร์ดภาพรวม"
        description={`สรุปสถานะยานพาหนะ คำขอจอง และงานซ่อมบำรุงของวิทยาลัยการอาชีพกันตัง — ข้อมูล ณ วัน${formatDate(now, 'full')}`}
        actions={
          <>
            <Link href="/admin/bookings" className={buttonStyles({ variant: 'primary' })}>
              <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
              จัดการคำขอจอง
            </Link>
            <Link href="/admin/vehicles/cars" className={buttonStyles({ variant: 'outline' })}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              เพิ่ม/แก้ไขรถ
            </Link>
          </>
        }
      />

      <OverdueAlertBanner overdueBookings={serializedOverdueBookings} showManageLink />

      {/* KPI สถานะรถและคำขอรออนุมัติ */}
      <section aria-label="ตัวชี้วัดภาพรวม" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <KpiCard
          href="/admin/vehicles/cars"
          label="ยานพาหนะทั้งหมด"
          value={totalVehicles}
          unit="คัน"
          helper="รถยนต์และรถมอเตอร์ไซค์ในความดูแล"
          icon={BusFront}
        />
        <KpiCard
          href="/admin/vehicles/cars"
          label="ว่าง พร้อมให้จอง"
          value={counts.AVAILABLE}
          unit="คัน"
          helper="สถานะสีเขียว · พร้อมใช้งานทันที"
          icon={CircleCheckBig}
          tone={VEHICLE_STATUS_CONFIG.AVAILABLE}
        />
        <KpiCard
          href="/admin/vehicles/cars"
          label="มีคนใช้งานอยู่"
          value={counts.IN_USE}
          unit="คัน"
          helper="สถานะสีส้ม · กำลังใช้งาน/ถูกจอง"
          icon={Navigation}
          tone={VEHICLE_STATUS_CONFIG.IN_USE}
        />
        <KpiCard
          href="/admin/maintenance"
          label="ซ่อมแซม"
          value={counts.MAINTENANCE}
          unit="คัน"
          helper="สถานะสีแดง · งดให้บริการชั่วคราว"
          icon={Wrench}
          tone={VEHICLE_STATUS_CONFIG.MAINTENANCE}
        />
        <KpiCard
          href="/admin/bookings"
          label="คำขอรออนุมัติ"
          value={pendingCount}
          unit="รายการ"
          helper="ต้องตรวจสอบและดำเนินการ"
          icon={ClipboardClock}
          tone={BOOKING_STATUS_CONFIG.PENDING}
        />
      </section>

      {/* แจ้งเตือนรถใกล้ถึงรอบ / เลยรอบเช็คระยะ และเอกสารรถหมดอายุ */}
      <div className="mt-5 space-y-4">
        <ServiceAlertBanner vehicles={serializedVehicles} />
        <DocumentExpiryBanner vehicles={serializedVehicles} alertDays={policy.expiryAlertDays} />
      </div>

      {/* ส่งออกรายงาน Excel ประจำเดือน */}
      <ReportExportBar className="mt-5" />

      {/* สถานะการแจ้งเตือน LINE Messaging API */}
      <LineNotifyCard configured={getLineConfigStatus().configured} className="mt-4" />

      {/* คำขอรออนุมัติ + กำลังใช้งาน */}
      <div className="mt-6 grid gap-5 xl:grid-cols-[1.35fr_0.65fr]">
        <section className="matte-panel overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-matte-border px-5 py-4">
            <div>
              <h2 className="text-base font-semibold leading-normal text-matte-text-primary">
                คำขอจองที่รออนุมัติ
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-matte-text-secondary">
                คำขอที่เข้ามาล่าสุด ตรวจสอบช่วงเวลาและรถก่อนอนุมัติ
              </p>
            </div>
            <Link href="/admin/bookings" className={buttonStyles({ variant: 'outline', size: 'sm' })}>
              จัดการทั้งหมด
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {pendingBookings.length === 0 ? (
            <EmptyState
              icon={CircleCheckBig}
              title="ไม่มีคำขอรออนุมัติในขณะนี้"
              description="คำขอจองใหม่จะแสดงที่นี่เมื่อมีผู้ใช้งานส่งคำขอเข้ามา"
              className="m-4 border-0 bg-transparent py-10"
            />
          ) : (
            <ul className="divide-y divide-matte-border">
              {pendingBookings.map((booking) => (
                <li key={booking.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-inter text-xs font-semibold leading-normal tabular-nums text-matte-text-primary">
                        {booking.bookingCode}
                      </span>
                      <BookingStatusBadge status="PENDING" />
                    </div>
                    <p className="mt-1.5 text-sm font-medium leading-normal text-matte-text-primary">
                      {booking.vehicle.name}
                      <span className="ml-2 text-xs font-normal tabular-nums text-matte-text-secondary">
                        {booking.vehicle.plateNumber}
                      </span>
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-matte-text-secondary">
                      {booking.requesterName} · {booking.department}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-matte-text-muted">
                      {booking.destination}
                    </p>
                  </div>
                  <div className="shrink-0 sm:text-right">
                    <p className="font-inter text-xs font-medium leading-relaxed tabular-nums text-matte-text-primary">
                      {formatDateTimeRange(booking.startTime, booking.endTime)}
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1.5 text-[11px] leading-normal text-matte-text-muted">
                      <Clock3 className="h-3 w-3" aria-hidden="true" />
                      ส่งคำขอ {formatDate(booking.createdAt)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="matte-panel overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-matte-border px-5 py-4">
            <div>
              <h2 className="text-base font-semibold leading-normal text-matte-text-primary">
                กำลังใช้งาน / กำหนดคืนรถ
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-matte-text-secondary">
                ต้องคืนวันนี้ {dueTodayCount} รายการ
              </p>
            </div>
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
              style={toneStyle(VEHICLE_STATUS_CONFIG.IN_USE)}
            >
              <Navigation className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>

          {inProgressBookings.length === 0 ? (
            <EmptyState
              icon={Clock3}
              title="ไม่มีรถที่กำลังใช้งาน"
              description="เมื่อเจ้าหน้าที่บันทึกรับรถ รายการจะแสดงที่นี่พร้อมกำหนดเวลาคืน"
              className="m-4 border-0 bg-transparent py-10"
            />
          ) : (
            <ul className="divide-y divide-matte-border">
              {inProgressBookings.map((booking) => {
                const overdue = booking.endTime < now;
                const dueToday = booking.endTime >= todayStart && booking.endTime < todayEnd;
                return (
                  <li key={booking.id} className="px-5 py-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium leading-normal text-matte-text-primary">
                          {booking.vehicle.name}
                        </p>
                        <p className="mt-0.5 text-xs leading-normal tabular-nums text-matte-text-secondary">
                          {booking.vehicle.plateNumber} · {booking.requesterName}
                        </p>
                      </div>
                      <span className="shrink-0 font-inter text-xs font-medium leading-normal tabular-nums text-matte-text-primary">
                        {formatTimeRange(booking.startTime, booking.endTime)}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] leading-normal">
                      <span className="inline-flex items-center gap-1.5 text-matte-text-secondary">
                        <Clock3 className="h-3 w-3" aria-hidden="true" />
                        กำหนดคืน {formatDate(booking.endTime)} เวลา {formatTimeRange(booking.endTime, booking.endTime).split('–')[0]} น.
                      </span>
                      {overdue ? (
                        <span
                          className="rounded-full border px-2 py-0.5 font-medium"
                          style={toneStyle(BOOKING_STATUS_CONFIG.REJECTED)}
                        >
                          เลยกำหนดคืน
                        </span>
                      ) : dueToday ? (
                        <span
                          className="rounded-full border px-2 py-0.5 font-medium"
                          style={toneStyle(BOOKING_STATUS_CONFIG.IN_PROGRESS)}
                        >
                          ต้องคืนวันนี้
                        </span>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="grid grid-cols-2 gap-2 border-t border-matte-border p-4">
            <div className="rounded-xl border border-matte-border bg-matte-canvas/50 px-3 py-2.5">
              <p className="text-[11px] leading-normal text-matte-text-muted">อนุมัติแล้วรอรับรถ</p>
              <p className="mt-1 font-inter text-lg font-semibold leading-none tabular-nums text-matte-text-primary">
                {bookingCounts.APPROVED ?? 0}
              </p>
            </div>
            <div className="rounded-xl border border-matte-border bg-matte-canvas/50 px-3 py-2.5">
              <p className="text-[11px] leading-normal text-matte-text-muted">คืนรถแล้วทั้งหมด</p>
              <p className="mt-1 font-inter text-lg font-semibold leading-none tabular-nums text-matte-text-primary">
                {bookingCounts.COMPLETED ?? 0}
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* สถานะรถทุกคัน + งานซ่อมที่เปิดอยู่ */}
      <div className="mt-6 grid gap-5 xl:grid-cols-[1.35fr_0.65fr]">
        <section className="matte-panel overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-matte-border px-5 py-4">
            <div>
              <h2 className="text-base font-semibold leading-normal text-matte-text-primary">
                สถานะยานพาหนะทุกคัน
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-matte-text-secondary">
                สีสถานะดึงจากศูนย์กลางเดียวกันกับหน้าเว็บผู้ใช้งาน
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link href="/admin/vehicles/cars" className={buttonStyles({ variant: 'outline', size: 'sm' })}>
                จัดการรถยนต์
              </Link>
              <Link href="/admin/vehicles/motorcycles" className={buttonStyles({ variant: 'outline', size: 'sm' })}>
                จัดการรถมอเตอร์ไซค์
              </Link>
            </div>
          </div>

          <ul className="divide-y divide-matte-border">
            {vehicles.map((vehicle) => (
              <li
                key={vehicle.id}
                className="flex items-center gap-3 px-4 py-3 transition-colors duration-200 hover:bg-matte-elevated/30 sm:px-5"
              >
                <div className="h-14 w-[88px] shrink-0 overflow-hidden rounded-xl border border-matte-border bg-matte-elevated">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={vehicle.imageUrl || '/vehicles/placeholder.svg'}
                    alt=""
                    className={cn(
                      'h-full w-full object-cover',
                      vehicle.status === 'MAINTENANCE' && 'opacity-75 grayscale-[30%]',
                    )}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium leading-normal text-matte-text-primary">
                    {vehicle.name}
                  </p>
                  <p className="mt-0.5 text-xs leading-normal tabular-nums text-matte-text-secondary">
                    {vehicle.plateNumber} · {vehicle.code}
                  </p>
                </div>
                <div className="shrink-0">
                  <VehicleStatusBadge status={vehicle.status as VehicleStatus} />
                </div>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-matte-border px-5 py-3">
            {VEHICLE_STATUS_ORDER.map((status) => {
              const tone = VEHICLE_STATUS_CONFIG[status];
              return (
                <span key={status} className="inline-flex items-center gap-2 text-xs leading-normal text-matte-text-secondary">
                  <StatusDot tone={tone} pulse={false} />
                  {tone.label}
                  <span className="font-inter font-medium tabular-nums text-matte-text-primary">{counts[status]}</span>
                </span>
              );
            })}
            <span className="ml-auto text-[11px] leading-normal text-matte-text-muted tabular-nums">
              คำขอจองทั้งหมด {totalBookings} รายการ
            </span>
          </div>
        </section>

        <section className="matte-panel overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-matte-border px-5 py-4">
            <div>
              <h2 className="text-base font-semibold leading-normal text-matte-text-primary">
                งานซ่อมที่เปิดอยู่
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-matte-text-secondary">
                {openLogs.length > 0 ? `มี ${openLogs.length} งานที่ยังไม่ปิด` : 'ไม่มีงานซ่อมค้าง'}
              </p>
            </div>
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
              style={toneStyle(VEHICLE_STATUS_CONFIG.MAINTENANCE)}
            >
              <Wrench className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>

          {openLogs.length === 0 ? (
            <EmptyState
              icon={CircleCheckBig}
              title="ยานพาหนะทุกคันพร้อมใช้งาน"
              description="ไม่มีรายการแจ้งซ่อมที่เปิดค้างอยู่ในขณะนี้"
              className="m-4 border-0 bg-transparent py-10"
            />
          ) : (
            <ul className="divide-y divide-matte-border">
              {openLogs.map((log) => (
                <li key={log.id} className="px-5 py-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-medium leading-normal text-matte-text-primary">{log.issueTitle}</p>
                    <span
                      className="shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-normal"
                      style={toneStyle(VEHICLE_STATUS_CONFIG.MAINTENANCE)}
                    >
                      กำลังซ่อม
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-normal tabular-nums text-matte-text-secondary">
                    {log.vehicle.name} · {log.vehicle.plateNumber}
                  </p>
                  <p className="mt-1 text-[11px] leading-normal text-matte-text-muted">
                    เริ่มแจ้งซ่อม {formatDate(log.startedAt, 'long')}
                  </p>
                </li>
              ))}
            </ul>
          )}

          <div className="border-t border-matte-border p-4">
            <Link href="/admin/maintenance" className={buttonStyles({ variant: 'outline', className: 'w-full' })}>
              <Wrench className="h-4 w-4" aria-hidden="true" />
              ไปที่บันทึกการซ่อมแซม
            </Link>
          </div>
        </section>
      </div>

      <p className="mt-4 text-xs leading-relaxed text-matte-text-muted">
        ข้อมูล ณ วันที่ {formatDateKey(today, 'full')} · เวลาอ้างอิงประเทศไทย (UTC+7)
      </p>
    </div>
  );
}
