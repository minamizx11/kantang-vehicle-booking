import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  ArrowRight,
  Building2,
  CalendarClock,
  ClipboardList,
  MapPin,
  Phone,
  Printer,
  Search,
  SearchX,
  UserCheck,
  UserRound,
  UsersRound,
} from 'lucide-react';
import type { Prisma } from '@prisma/client';
import { BookingCancelControl } from '@/components/user/BookingCancelControl';
import { BookingCalendarButtons } from '@/components/user/BookingCalendarButtons';
import { buttonStyles } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import {
  BookingStatusBadge,
  StatusTopBar,
  toneStyle,
} from '@/components/ui/StatusBadge';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { serializeBooking } from '@/lib/serializers';
import { BOOKING_STATUS_CONFIG } from '@/lib/status-config';
import { formatDateTime, formatDateTimeRange, formatDuration } from '@/lib/date';
import type { BookingStatus, BookingView } from '@/lib/types';

export const metadata: Metadata = {
  title: 'ตรวจสอบการจอง',
  description: 'ตรวจสอบสถานะคำขอจองและประวัติการจองรถวิทยาลัยการอาชีพกันตัง',
};

export const dynamic = 'force-dynamic';

function BookingResultCard({ booking }: { booking: BookingView }) {
  const tone = BOOKING_STATUS_CONFIG[booking.status];
  const vehicle = booking.vehicle;

  return (
    <article className="overflow-hidden rounded-2xl border border-matte-border bg-matte-surface">
      <StatusTopBar tone={tone} />
      <div className="p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-matte-text-muted">
              รหัสการจอง
            </p>
            <p className="mt-0.5 font-inter text-lg font-semibold leading-normal tabular-nums text-matte-text-primary">
              {booking.bookingCode}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-matte-text-muted">
              ส่งคำขอเมื่อ {formatDateTime(booking.createdAt)}
            </p>
          </div>
          <BookingStatusBadge status={booking.status} size="md" />
        </div>

        <p className="mt-3 text-sm leading-relaxed text-matte-text-secondary">
          {tone.description}
        </p>

        <div className="mt-4 grid gap-4 border-t border-matte-border pt-4 sm:grid-cols-2">
          {/* รถที่จอง */}
          <div className="sm:col-span-2">
            <p className="text-xs leading-normal text-matte-text-muted">รถที่จอง</p>
            {vehicle ? (
              <Link
                href={`/vehicles/${vehicle.id}`}
                className="group mt-2 flex items-center gap-3 rounded-xl border border-matte-border bg-matte-canvas/50 p-3 transition-colors hover:border-matte-border-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60"
              >
                <span className="h-14 w-20 shrink-0 overflow-hidden rounded-lg border border-matte-border bg-matte-elevated">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={vehicle.imageUrl || '/vehicles/placeholder.svg'}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold leading-normal text-matte-text-primary">
                    {vehicle.name}
                  </span>
                  <span className="mt-1 block text-xs leading-normal tabular-nums text-matte-text-secondary">
                    {vehicle.plateNumber} · {vehicle.brand}
                  </span>
                </span>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-matte-text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-matte-text-primary"
                  aria-hidden="true"
                />
              </Link>
            ) : (
              <p className="mt-1 text-sm text-matte-text-primary">ไม่พบข้อมูลรถ (อาจถูกลบออกจากระบบ)</p>
            )}
          </div>

          <div className="sm:col-span-2">
            <p className="text-xs leading-normal text-matte-text-muted">ช่วงเวลาที่ขอใช้</p>
            <p className="mt-1.5 flex items-start gap-2 text-sm font-medium leading-relaxed tabular-nums text-matte-text-primary">
              <CalendarClock className="mt-1 h-4 w-4 shrink-0 text-matte-text-secondary" aria-hidden="true" />
              <span>
                {formatDateTimeRange(booking.startTime, booking.endTime)}
                <span className="ml-2 text-xs font-normal text-matte-text-secondary">
                  ({formatDuration(booking.startTime, booking.endTime)})
                </span>
              </span>
            </p>
          </div>

          <div>
            <p className="text-xs leading-normal text-matte-text-muted">จุดหมายปลายทาง</p>
            <p className="mt-1.5 flex items-start gap-2 text-sm leading-relaxed text-matte-text-primary">
              <MapPin className="mt-1 h-4 w-4 shrink-0 text-matte-text-secondary" aria-hidden="true" />
              {booking.destination}
            </p>
          </div>
          <div>
            <p className="text-xs leading-normal text-matte-text-muted">วัตถุประสงค์</p>
            <p className="mt-1.5 text-sm leading-relaxed text-matte-text-primary">{booking.purpose}</p>
          </div>

          <div>
            <p className="text-xs leading-normal text-matte-text-muted">ผู้ขอใช้ / แผนก</p>
            <p className="mt-1.5 flex items-start gap-2 text-sm leading-relaxed text-matte-text-primary">
              <UserRound className="mt-1 h-4 w-4 shrink-0 text-matte-text-secondary" aria-hidden="true" />
              <span>
                {booking.requesterName}
                <span className="mt-0.5 flex items-center gap-1.5 text-xs text-matte-text-secondary">
                  <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {booking.department}
                </span>
              </span>
            </p>
          </div>
          <div>
            <p className="text-xs leading-normal text-matte-text-muted">เบอร์โทรศัพท์ / การขับรถ</p>
            <p className="mt-1.5 flex items-start gap-2 text-sm leading-relaxed tabular-nums text-matte-text-primary">
              <Phone className="mt-1 h-4 w-4 shrink-0 text-matte-text-secondary" aria-hidden="true" />
              <span>
                {booking.phone}
                <span className="mt-0.5 flex items-center gap-1.5 text-xs font-normal tabular-nums text-matte-text-secondary">
                  <UsersRound className="h-3.5 w-3.5" aria-hidden="true" />
                  {booking.needDriver ? 'ต้องการพนักงานขับรถ' : 'ผู้ขอใช้ขับเอง'}
                </span>
              </span>
            </p>
          </div>

          {booking.driver ? (
            <div className="sm:col-span-2 rounded-xl border border-matte-border bg-matte-canvas/50 px-3.5 py-3">
              <p className="flex items-center gap-1.5 text-xs leading-normal text-matte-text-muted">
                <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                พนักงานขับรถที่ได้รับมอบหมาย
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-matte-text-primary">
                <span className="font-medium">{booking.driver.fullName}</span>
                <span className="inline-flex items-center gap-1 font-inter text-xs tabular-nums text-matte-text-secondary">
                  <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                  {booking.driver.phone}
                </span>
              </div>
            </div>
          ) : null}
        </div>

        {booking.adminNote ? (
          <div
            className="mt-4 rounded-xl border px-3.5 py-3 text-sm leading-relaxed"
            style={toneStyle({
              ...tone,
              bg: 'rgba(255,255,255,0.025)',
              border: 'var(--matte-border)',
              text: 'var(--matte-text-secondary)',
            })}
          >
            <span className="font-medium text-matte-text-primary">หมายเหตุจากเจ้าหน้าที่: </span>
            {booking.adminNote}
          </div>
        ) : null}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-matte-border pt-4">
          <p className="text-xs leading-relaxed text-matte-text-muted">
            {booking.status === 'PENDING'
              ? 'เจ้าหน้าที่จะตรวจสอบคำขอของคุณโดยเร็วที่สุด'
              : booking.status === 'APPROVED'
                ? 'กรุณารับรถตามวันและเวลาที่ได้รับอนุมัติ'
                : booking.status === 'IN_PROGRESS'
                  ? 'กรุณาคืนรถตามกำหนดเวลาและบันทึกเลขไมล์กับเจ้าหน้าที่'
                  : 'หากมีข้อสงสัย กรุณาติดต่อเจ้าหน้าที่ดูแลยานพาหนะ'}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/bookings/${booking.id}/print`}
              target="_blank"
              className={buttonStyles({ variant: 'outline', size: 'sm' })}
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              พิมพ์ใบขอใช้รถ
            </Link>
            {vehicle ? (
              <Link
                href={`/vehicles/${vehicle.id}`}
                className={buttonStyles({ variant: 'outline', size: 'sm' })}
              >
                ดูรายละเอียดรถ
              </Link>
            ) : null}
            {booking.status === 'PENDING' ||
            booking.status === 'APPROVED' ||
            booking.status === 'IN_PROGRESS' ? (
              <BookingCalendarButtons
                compact
                booking={{
                  bookingCode: booking.bookingCode,
                  vehicleName: vehicle?.name ?? 'รถส่วนกลาง',
                  plateNumber: vehicle?.plateNumber ?? '',
                  destination: booking.destination,
                  purpose: booking.purpose,
                  requesterName: booking.requesterName,
                  department: booking.department,
                  driverName: booking.driver?.fullName ?? null,
                  startTime: booking.startTime,
                  endTime: booking.endTime,
                }}
              />
            ) : null}
            <BookingCancelControl
              bookingCode={booking.bookingCode}
              phone={booking.phone}
              status={booking.status}
            />
          </div>
        </div>
      </div>
    </article>
  );
}

export default async function BookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect('/login');

  const sp = await searchParams;
  const query = (sp.q ?? '').trim().slice(0, 80);

  // แสดงเฉพาะรายการจองที่ผูกกับบัญชีที่เข้าสู่ระบบอยู่เท่านั้น
  const where: Prisma.BookingWhereInput = { userId: session.id };
  if (query) {
    where.OR = [
      { bookingCode: { contains: query.toUpperCase() } },
      { bookingCode: { contains: query } },
      { requesterName: { contains: query } },
      { phone: { contains: query.replace(/[-\s]/g, '') } },
      { department: { contains: query } },
      { destination: { contains: query } },
      { purpose: { contains: query } },
    ];
  }
  const bookings = await prisma.booking.findMany({
    where,
    include: { vehicle: true, driver: true },
    orderBy: { createdAt: 'desc' },
    take: 80,
  });
  const results: BookingView[] = bookings.map(serializeBooking);
  const account = await prisma.user.findUnique({
    where: { id: session.id },
    select: { fullName: true, department: true, phone: true, username: true },
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <PageHeader
        eyebrow="My Booking"
        icon={ClipboardList}
        title="ตรวจสอบสถานะการจอง"
        description="แสดงเฉพาะรายการจองของบัญชีที่คุณเข้าสู่ระบบอยู่ สามารถค้นหาด้วยรหัสการจอง จุดหมายปลายทาง หรือกรองด้วยคำค้นภายในรายการของตนเอง"
      />

      {/* สรุปบัญชีที่เข้าสู่ระบบ */}
      <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-matte-border bg-matte-surface px-4 py-3.5 text-xs leading-relaxed">
        <span className="inline-flex items-center gap-2 font-medium text-matte-text-primary">
          <UserRound className="h-3.5 w-3.5 text-matte-text-secondary" aria-hidden="true" />
          {account?.fullName ?? session.fullName}
        </span>
        <span className="inline-flex items-center gap-1.5 text-matte-text-secondary">
          <Building2 className="h-3.5 w-3.5 text-matte-text-muted" aria-hidden="true" />
          {account?.department || 'ไม่ได้ระบุแผนก'}
        </span>
        <span className="inline-flex items-center gap-1.5 tabular-nums text-matte-text-secondary">
          <Phone className="h-3.5 w-3.5 text-matte-text-muted" aria-hidden="true" />
          {account?.phone || 'ไม่ได้ระบุเบอร์โทร'}
        </span>
        <span className="ml-auto rounded-full border border-matte-border bg-matte-elevated px-2.5 py-1 font-inter text-[10px] font-semibold uppercase tracking-[0.08em] text-matte-text-muted">
          {session.username}
        </span>
      </div>

      {/* ช่องค้นหาภายในรายการจองของตนเอง */}
      <form
        action="/bookings"
        method="get"
        role="search"
        className="matte-panel p-3 sm:p-4"
      >
        <label htmlFor="booking-search" className="label-base">
          ค้นหาประวัติการจองของฉัน
        </label>
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-matte-text-muted"
              aria-hidden="true"
            />
            <input
              id="booking-search"
              type="search"
              name="q"
              defaultValue={query}
              placeholder="ค้นหาด้วยรหัสการจอง (BK-...) จุดหมายปลายทาง หรือชื่อผู้ขอใช้"
              className="input-base pl-10"
              autoComplete="off"
            />
          </div>
          <button type="submit" className={buttonStyles({ variant: 'primary', className: 'sm:px-6' })}>
            <Search className="h-4 w-4" aria-hidden="true" />
            ค้นหา
          </button>
        </div>
      </form>

      {/* รายการจองของบัญชีที่ล็อกอินอยู่ */}
      <section aria-label={query ? 'ผลการค้นหา' : 'รายการจองของฉัน'} className="mt-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">{query ? 'Search Results' : 'My Bookings'}</p>
            <h2 className="mt-1 text-xl font-semibold leading-snug text-matte-text-primary">
              {query ? `ผลการค้นหาสำหรับ “${query}”` : 'รายการจองของฉัน'}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full border border-matte-border bg-matte-surface px-3 py-1.5 text-xs font-medium leading-normal tabular-nums text-matte-text-secondary">
              พบ {results.length} รายการ
            </span>
            {query ? (
              <Link href="/bookings" className={buttonStyles({ variant: 'ghost', size: 'sm' })}>
                ล้างการค้นหา
              </Link>
            ) : null}
          </div>
        </div>

        {results.length === 0 ? (
          <EmptyState
            icon={query ? SearchX : CalendarClock}
            title={query ? 'ไม่พบรายการจองที่ตรงกับคำค้นหา' : 'ยังไม่มีรายการจองในบัญชีนี้'}
            description={
              query
                ? 'ตรวจสอบการสะกดรหัสการจองหรือคำค้นอีกครั้ง หรือล้างการค้นหาเพื่อดูรายการจองทั้งหมดของบัญชีคุณ'
                : 'เลือกรถที่ว่างจากหน้าแรก กรอกวันและเวลา แล้วส่งคำขอจองได้ทันที ระบบจะแสดงรายการจองของคุณไว้ที่หน้านี้'
            }
            action={
              query ? (
                <Link href="/bookings" className={buttonStyles({ variant: 'outline' })}>
                  ดูรายการจองทั้งหมดของฉัน
                </Link>
              ) : (
                <Link href="/" className={buttonStyles({ variant: 'primary' })}>
                  ไปเลือกรถที่ต้องการจอง
                </Link>
              )
            }
          />
        ) : (
          <div className="space-y-4">
            {results.map((booking) => (
              <BookingResultCard key={booking.id} booking={booking} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
