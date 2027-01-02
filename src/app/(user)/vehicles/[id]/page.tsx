import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import {
  ArrowLeft,
  Bike,
  CalendarCheck2,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Clock3,
  Cog,
  Fuel,
  Gauge,
  Info,
  ShieldCheck,
  UsersRound,
  Wrench,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { BookingLauncher } from '@/components/user/BookingLauncher';
import { buttonStyles } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  BookingStatusBadge,
  StatusDot,
  StatusTopBar,
  VehicleStatusBadge,
  toneStyle,
} from '@/components/ui/StatusBadge';
import { UserTypeBadge } from '@/components/ui/UserTypeBadge';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { getBookingPolicy } from '@/lib/policy';
import { serializeBooking, serializeVehicle } from '@/lib/serializers';
import { affiliationOf } from '@/lib/user-config';
import {
  BOOKING_STATUS_CONFIG,
  VEHICLE_GROUP_LABELS,
  VEHICLE_STATUS_CONFIG,
  VEHICLE_SUBTYPE_CONFIG,
} from '@/lib/status-config';
import { formatDate, formatDateTimeRange, formatNumber, formatTimeRange, todayKey } from '@/lib/date';
import type { BookingStatus } from '@/lib/types';
import { cn } from '@/lib/utils';

export const dynamic = 'force-dynamic';

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ book?: string }>;
};

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const vehicle = await prisma.vehicle.findUnique({ where: { id }, select: { name: true, plateNumber: true } });
  if (!vehicle) return { title: 'ไม่พบรถคันนี้' };
  return {
    title: `${vehicle.name} (${vehicle.plateNumber})`,
    description: `รายละเอียดและตารางการใช้งาน ${vehicle.name} ทะเบียน ${vehicle.plateNumber} วิทยาลัยการอาชีพกันตัง`,
  };
}

function SpecItem({
  icon: Icon,
  label,
  value,
  numeric = false,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  numeric?: boolean;
}) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-matte-border bg-matte-canvas/50 p-3.5 transition-colors duration-200 hover:border-matte-border-hover">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-matte-border bg-matte-elevated text-matte-text-secondary">
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-xs leading-normal text-matte-text-muted">{label}</p>
        <p
          className={cn(
            'mt-0.5 text-sm font-medium leading-normal text-matte-text-primary',
            numeric && 'tabular-nums',
          )}
        >
          {value}
        </p>
      </div>
    </div>
  );
}

export default async function VehicleDetailPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const { book } = await searchParams;

  const vehicle = await prisma.vehicle.findUnique({
    where: { id },
    include: {
      maintenanceLogs: {
        where: { isResolved: false },
        orderBy: { startedAt: 'desc' },
        take: 1,
      },
    },
  });
  if (!vehicle) notFound();

  const [session, policy] = await Promise.all([getSession(), getBookingPolicy()]);
  const account = session
    ? await prisma.user.findUnique({
        where: { id: session.id },
        select: {
          fullName: true,
          department: true,
          phone: true,
          email: true,
          userType: true,
          studentCode: true,
          educationLevel: true,
          employeeCode: true,
          position: true,
          organization: true,
          expertise: true,
        },
      })
    : null;
  // ดึงชื่อ ประเภทผู้ใช้ แผนก/สังกัด และเบอร์โทรจากบัญชีที่ล็อกอินมาเติมในฟอร์มจองอัตโนมัติ
  const accountAffiliation = account ? affiliationOf(account) : '';
  const contact = {
    fullName: account?.fullName ?? session?.fullName ?? '',
    department: accountAffiliation,
    phone: account?.phone ?? '',
    userType: account?.userType ?? session?.userType ?? 'STUDENT',
    email: account?.email ?? null,
    studentCode: account?.studentCode ?? null,
    educationLevel: account?.educationLevel ?? null,
    employeeCode: account?.employeeCode ?? null,
    position: account?.position ?? null,
    organization: account?.organization ?? null,
    expertise: account?.expertise ?? null,
  };

  const now = new Date();
  const lookback = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const upcomingRaw = await prisma.booking.findMany({
    where: {
      vehicleId: vehicle.id,
      status: { in: ['PENDING', 'APPROVED', 'IN_PROGRESS'] },
      endTime: { gte: lookback },
    },
    orderBy: { startTime: 'asc' },
    take: 20,
  });

  const view = serializeVehicle(vehicle);
  const upcoming = upcomingRaw.map((b) => serializeBooking(b));
  const tone = VEHICLE_STATUS_CONFIG[view.status];
  const subtype = VEHICLE_SUBTYPE_CONFIG[view.subType];
  const isMaintenance = view.status === 'MAINTENANCE';
  const isAvailable = view.status === 'AVAILABLE';
  const openIssue = vehicle.maintenanceLogs[0];
  const today = todayKey();

  const specs: Array<{ icon: LucideIcon; label: string; value: string; numeric?: boolean }> = [];
  if (view.group === 'CAR') {
    specs.push(
      { icon: UsersRound, label: 'จำนวนที่นั่ง', value: view.seats ? `${view.seats} ที่นั่ง` : 'ไม่ระบุ', numeric: true },
      { icon: Cog, label: 'ระบบเกียร์', value: view.transmission || 'ไม่ระบุ' },
      { icon: Fuel, label: 'เชื้อเพลิง', value: view.fuelType || 'ไม่ระบุ' },
      { icon: Gauge, label: 'เลขไมล์ล่าสุด', value: `${formatNumber(view.mileage)} กม.`, numeric: true },
      {
        icon: UsersRound,
        label: 'บริการพนักงานขับรถ',
        value: view.needDriverAvailable ? 'มีบริการ (เลือกได้ตอนจอง)' : 'ไม่มีบริการ',
      },
    );
  } else {
    specs.push(
      { icon: Bike, label: 'ขนาดเครื่องยนต์', value: view.cc ? `${view.cc} ซีซี` : 'ไม่ระบุ', numeric: true },
      { icon: ShieldCheck, label: 'หมวกกันน็อกพร้อมใช้', value: view.helmets !== null ? `${view.helmets} ใบ` : 'ไม่ระบุ', numeric: true },
      { icon: Fuel, label: 'เชื้อเพลิง', value: view.fuelType || 'ไม่ระบุ' },
      { icon: Gauge, label: 'เลขไมล์ล่าสุด', value: `${formatNumber(view.mileage)} กม.`, numeric: true },
      { icon: Bike, label: 'ประเภทรถ', value: subtype.label },
    );
  }

  const statusMessage = isMaintenance
    ? openIssue
      ? `อยู่ระหว่างซ่อมแซม: ${openIssue.issueTitle} — งดให้บริการจนกว่าเจ้าหน้าที่จะปิดงานซ่อม`
      : 'อยู่ระหว่างซ่อมแซม งดให้บริการชั่วคราว'
    : isAvailable
      ? 'รถพร้อมให้บริการ คุณสามารถเลือกวันและเวลาที่ต้องการแล้วส่งคำขอจองได้ทันที'
      : 'รถกำลังถูกใช้งานอยู่ แต่คุณสามารถจองล่วงหน้าในช่วงเวลาที่ว่างได้';

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Breadcrumb */}
      <nav aria-label="เส้นทางนำทาง" className="mb-5 flex flex-wrap items-center gap-1 text-sm">
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-1 text-matte-text-secondary transition-colors hover:text-matte-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          รายการรถทั้งหมด
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-matte-text-muted" aria-hidden="true" />
        <span className="text-matte-text-muted">{VEHICLE_GROUP_LABELS[view.group]}</span>
        <ChevronRight className="h-3.5 w-3.5 text-matte-text-muted" aria-hidden="true" />
        <span className="font-medium text-matte-text-primary">{view.name}</span>
      </nav>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        {/* ───────────── คอลัมน์ซ้าย: รูปรถและข้อมูล ───────────── */}
        <div className="space-y-6">
          <article className="overflow-hidden rounded-2xl border border-matte-border bg-matte-surface">
            <StatusTopBar tone={tone} />
            <div className="relative m-3 mb-0 aspect-[16/9] overflow-hidden rounded-xl border border-matte-border bg-matte-elevated">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={view.imageUrl || '/vehicles/placeholder.svg'}
                alt={`${view.name} ทะเบียน ${view.plateNumber}`}
                className={cn('h-full w-full object-cover', isMaintenance && 'opacity-75 grayscale-[30%]')}
              />
              {/* Matte Scrim ด้านล่างรูปสำหรับป้ายทะเบียน */}
              <div
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#141619]/88 via-[#141619]/12 to-transparent"
                aria-hidden="true"
              />
              <span className="media-chip absolute left-4 top-4">
                {VEHICLE_GROUP_LABELS[view.group]} · {subtype.shortLabel}
              </span>
              <span className="absolute right-4 top-4">
                <VehicleStatusBadge status={view.status} size="md" />
              </span>
              <span className="plate-badge absolute bottom-4 left-4 !px-3 !py-1.5 !text-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-matte-accent/70" aria-hidden="true" />
                {view.plateNumber}
              </span>
              <span className="absolute bottom-4 right-4 font-inter text-xs font-semibold leading-normal tabular-nums text-matte-text-primary/80">
                {view.code}
              </span>
            </div>

            <div className="p-5 sm:p-6">
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-matte-text-muted">
                {VEHICLE_GROUP_LABELS[view.group]} · {subtype.label} · {view.brand}
              </p>
              <div className="mt-2">
                <h1 className="text-2xl font-semibold leading-snug tracking-tight text-matte-text-primary md:text-3xl">
                  {view.name}
                </h1>
              </div>

              {view.note ? (
                <p className="mt-3 text-sm leading-relaxed text-matte-text-secondary">{view.note}</p>
              ) : null}

              <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {specs.map((spec) => (
                  <SpecItem key={spec.label} {...spec} />
                ))}
              </div>
            </div>
          </article>

          {/* ตารางการใช้งานรถคันนี้ */}
          <section id="schedule" aria-label="ตารางการใช้งานรถคันนี้" className="scroll-mt-24">
            <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="eyebrow">Vehicle Schedule</p>
                <h2 className="mt-1 text-xl font-semibold leading-snug text-matte-text-primary">
                  ตารางการใช้งานรถคันนี้
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-matte-text-secondary">
                  รายการจองที่รออนุมัติ อนุมัติแล้ว และกำลังใช้งาน เรียงตามวันเวลาที่จะถึง
                </p>
              </div>
              <Link
                href="/schedule"
                className={buttonStyles({ variant: 'outline', size: 'sm', className: 'shrink-0' })}
              >
                <CalendarDays className="h-4 w-4" aria-hidden="true" />
                ดูตารางทั้งสัปดาห์
              </Link>
            </div>

            <div className="overflow-hidden rounded-2xl border border-matte-border bg-matte-surface">
              {upcoming.length === 0 ? (
                <EmptyState
                  icon={CalendarCheck2}
                  title="ยังไม่มีรายการจองล่วงหน้า"
                  description={
                    isMaintenance
                      ? 'รถคันนี้อยู่ระหว่างซ่อมแซม ยังไม่เปิดให้จองในขณะนี้'
                      : 'รถคันนี้ยังไม่มีคิวการใช้งานในช่วงเวลาข้างหน้า สามารถจองเป็นคันแรกได้เลย'
                  }
                  className="border-0 bg-transparent"
                  action={
                    !isMaintenance ? (
                      <a href="#booking-panel" className={buttonStyles({ variant: 'outline', size: 'sm' })}>
                        <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                        ไปที่แบบฟอร์มจองรถ
                      </a>
                    ) : undefined
                  }
                />
              ) : (
                <ul className="divide-y divide-matte-border">
                  {upcoming.map((booking) => {
                    const bTone = BOOKING_STATUS_CONFIG[booking.status as BookingStatus];
                    const isOngoing =
                      new Date(booking.startTime).getTime() <= now.getTime() &&
                      now.getTime() <= new Date(booking.endTime).getTime();
                    return (
                      <li key={booking.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-4 sm:p-5">
                        <div className="flex shrink-0 items-center gap-3 sm:w-[188px]">
                          <span className="h-10 w-1 shrink-0 rounded-full" style={{ backgroundColor: bTone.bar }} aria-hidden="true" />
                          <div>
                            <p className="font-inter text-sm font-semibold leading-normal tabular-nums text-matte-text-primary">
                              {formatTimeRange(booking.startTime, booking.endTime)}
                            </p>
                            <p className="mt-0.5 text-xs leading-normal text-matte-text-secondary">
                              {formatDate(booking.startTime, 'long')}
                              {isOngoing && booking.status === 'IN_PROGRESS' ? ' · กำลังใช้งาน' : ''}
                            </p>
                          </div>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium leading-normal text-matte-text-primary">
                            {booking.destination}
                          </p>
                          <p className="mt-0.5 text-xs leading-relaxed text-matte-text-secondary">
                            {booking.department} · {booking.needDriver ? 'ต้องการพนักงานขับรถ' : 'ผู้ขอใช้ขับเอง'}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end">
                          <BookingStatusBadge status={booking.status} />
                          <span className="font-inter text-[11px] leading-normal tabular-nums text-matte-text-muted">
                            {booking.bookingCode}
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>
        </div>

        {/* ───────────── คอลัมน์ขวา: กล่องจองรถ ───────────── */}
        <aside id="booking-panel" className="scroll-mt-24 lg:sticky lg:top-24 lg:self-start">
          <div className="overflow-hidden rounded-2xl border border-matte-border bg-matte-surface">
            <StatusTopBar tone={tone} />
            <div className="p-5 sm:p-6">
              <p className="eyebrow">จองรถคันนี้</p>
              <h2 className="mt-1.5 text-xl font-semibold leading-snug text-matte-text-primary">
                {isMaintenance ? 'งดให้บริการชั่วคราว' : 'พร้อมให้คุณจองใช้งาน'}
              </h2>

              <div
                className="mt-4 flex items-start gap-3 rounded-xl border px-3.5 py-3"
                style={toneStyle(tone)}
              >
                <StatusDot tone={tone} className="mt-1.5" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold leading-normal">{tone.badgeLabel}</p>
                  <p className="mt-1 text-xs leading-relaxed opacity-90">{statusMessage}</p>
                </div>
              </div>

              {/* สรุปรถแบบย่อ (Reservation Summary) */}
              <dl className="mt-4 grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-matte-border bg-matte-canvas/50 px-3 py-2.5">
                  <dt className="text-[11px] leading-normal text-matte-text-muted">ทะเบียนรถ</dt>
                  <dd className="mt-0.5 text-sm font-medium leading-normal tabular-nums text-matte-text-primary">
                    {view.plateNumber}
                  </dd>
                </div>
                <div className="rounded-xl border border-matte-border bg-matte-canvas/50 px-3 py-2.5">
                  <dt className="text-[11px] leading-normal text-matte-text-muted">ประเภทรถ</dt>
                  <dd className="mt-0.5 text-sm font-medium leading-normal text-matte-text-primary">
                    {subtype.shortLabel}
                  </dd>
                </div>
                <div className="rounded-xl border border-matte-border bg-matte-canvas/50 px-3 py-2.5">
                  <dt className="text-[11px] leading-normal text-matte-text-muted">
                    {view.group === 'CAR' ? 'จำนวนที่นั่ง' : 'ขนาดเครื่องยนต์'}
                  </dt>
                  <dd className="mt-0.5 text-sm font-medium leading-normal tabular-nums text-matte-text-primary">
                    {view.group === 'CAR'
                      ? view.seats
                        ? `${view.seats} ที่นั่ง`
                        : 'ไม่ระบุ'
                      : view.cc
                        ? `${view.cc} ซีซี`
                        : 'ไม่ระบุ'}
                  </dd>
                </div>
                <div className="rounded-xl border border-matte-border bg-matte-canvas/50 px-3 py-2.5">
                  <dt className="text-[11px] leading-normal text-matte-text-muted">
                    {view.group === 'CAR' ? 'เกียร์ / เชื้อเพลิง' : 'เชื้อเพลิง'}
                  </dt>
                  <dd className="mt-0.5 truncate text-sm font-medium leading-normal text-matte-text-primary">
                    {view.group === 'CAR'
                      ? `${view.transmission || 'ไม่ระบุ'} · ${view.fuelType || 'ไม่ระบุ'}`
                      : view.fuelType || 'ไม่ระบุ'}
                  </dd>
                </div>
              </dl>

              {account ? (
                <div className="mt-4 rounded-xl border border-matte-border bg-matte-canvas/50 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="eyebrow">ข้อมูลผู้ขอใช้จากบัญชี</p>
                    <UserTypeBadge userType={account.userType} />
                  </div>
                  <dl className="mt-2.5 space-y-1.5 text-xs leading-relaxed">
                    <div className="flex gap-2">
                      <dt className="w-24 shrink-0 text-matte-text-muted">ชื่อ-นามสกุล</dt>
                      <dd className="min-w-0 font-medium text-matte-text-primary">{account.fullName}</dd>
                    </div>
                    <div className="flex gap-2">
                      <dt className="w-24 shrink-0 text-matte-text-muted">แผนก/สังกัด</dt>
                      <dd className="min-w-0 text-matte-text-primary">{accountAffiliation || 'ไม่ระบุ'}</dd>
                    </div>
                    <div className="flex gap-2">
                      <dt className="w-24 shrink-0 text-matte-text-muted">เบอร์โทรศัพท์</dt>
                      <dd className="min-w-0 tabular-nums text-matte-text-primary">{account.phone || 'ไม่ระบุ'}</dd>
                    </div>
                  </dl>
                </div>
              ) : null}

              {upcoming.length > 0 ? (
                <div className="mt-4 rounded-xl border border-matte-border bg-matte-canvas/55 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-matte-text-primary">
                      <Clock3 className="h-3.5 w-3.5 text-matte-text-muted" aria-hidden="true" />
                      ช่วงเวลาที่ถูกจองแล้ว
                    </p>
                    <a
                      href="#schedule"
                      className="font-inter text-[11px] font-medium tabular-nums text-matte-text-secondary underline underline-offset-4 hover:text-matte-text-primary"
                    >
                      ทั้งหมด {upcoming.length} รายการ
                    </a>
                  </div>
                  <ul className="mt-2.5 space-y-1.5">
                    {upcoming.slice(0, 3).map((item) => (
                      <li
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-matte-border/80 bg-matte-surface/75 px-2.5 py-2 text-xs"
                      >
                        <span className="font-inter font-medium tabular-nums text-matte-text-primary">
                          {formatDateTimeRange(item.startTime, item.endTime)}
                        </span>
                        <BookingStatusBadge status={item.status} />
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <div className="mt-4">
                <BookingLauncher
                  vehicle={view}
                  contact={contact}
                  policy={policy}
                  existingBookings={upcoming}
                  autoOpen={book === '1' && !isMaintenance}
                />
              </div>

              <div className="mt-3 rounded-xl border border-matte-border bg-matte-canvas/40 px-3.5 py-2.5 text-[11px] leading-relaxed text-matte-text-muted tabular-nums">
                เงื่อนไขการจอง: จองล่วงหน้าได้ไม่เกิน {policy.maxAdvanceBookingDays} วัน ·
                ต่อเนื่องไม่เกิน {policy.maxBookingDurationHours} ชั่วโมง
                {contact.userType === 'STUDENT' && policy.studentRequireAdvisor
                  ? ' · นักเรียน/นักศึกษาต้องระบุชื่อครูที่ปรึกษา/ผู้รับรอง'
                  : ''}
              </div>

              {isMaintenance ? (
                <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-matte-text-secondary">
                  <Wrench className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  คุณยังสามารถดูรายละเอียดและประวัติการจองของรถคันนี้ได้ตามปกติ
                  กรุณากลับมาจองใหม่เมื่อสถานะเป็นสีเขียว
                </p>
              ) : (
                <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-matte-text-secondary">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  ระบบจะตรวจสอบเวลาชนกันกับรายการจองอื่นให้ทันทีเมื่อคุณส่งคำขอ
                </p>
              )}

              <div className="mt-5 h-px bg-matte-border" aria-hidden="true" />

              <ol className="mt-5 space-y-3.5">
                {[
                  {
                    icon: CalendarPlus,
                    title: 'เลือกวัน-เวลาไปและกลับ',
                    description: 'ระบุจุดหมายปลายทาง วัตถุประสงค์ และข้อมูลผู้ขอใช้ให้ครบถ้วน',
                  },
                  {
                    icon: Clock3,
                    title: 'รอการอนุมัติจากเจ้าหน้าที่',
                    description: 'ระหว่างรอ ระบบจะกันช่วงเวลาไว้ไม่ให้ผู้อื่นจองทับ',
                  },
                  {
                    icon: CheckCircle2,
                    title: 'รับรถและคืนรถตามกำหนด',
                    description: 'เจ้าหน้าที่จะบันทึกรับรถและคืนรถ พร้อมอัปเดตสถานะรถให้อัตโนมัติ',
                  },
                ].map((step, index) => {
                  const Icon = step.icon;
                  return (
                    <li key={step.title} className="flex items-start gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-matte-border bg-matte-elevated text-matte-text-secondary">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium leading-normal text-matte-text-primary">
                          <span className="mr-1.5 font-inter text-xs tabular-nums text-matte-text-muted">
                            {index + 1}.
                          </span>
                          {step.title}
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-matte-text-secondary">{step.description}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>

              <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-matte-border bg-matte-canvas/50 px-3.5 py-3 text-xs leading-relaxed text-matte-text-secondary">
                <ClipboardList className="mt-0.5 h-4 w-4 shrink-0 text-matte-text-muted" aria-hidden="true" />
                <p>
                  ต้องการดูประวัติหรือยกเลิกคำขอ? ไปที่{' '}
                  <Link
                    href="/bookings"
                    className="font-medium text-matte-text-primary underline underline-offset-4 hover:text-white"
                  >
                    ตรวจสอบการจอง
                  </Link>{' '}
                  แล้วค้นหาด้วยรหัสการจองหรือเบอร์โทรศัพท์
                </p>
              </div>
              <p className="mt-3 text-[11px] leading-relaxed text-matte-text-muted">
                ข้อมูลอัปเดต ณ วันที่ {formatDate(today, 'long')}
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
