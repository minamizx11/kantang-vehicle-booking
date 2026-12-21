import { Suspense } from 'react';
import Link from 'next/link';
import {
  ArrowDown,
  ArrowUpRight,
  Bike,
  CalendarDays,
  CarFront,
  CheckCircle2,
  ClipboardList,
  SearchX,
  ShieldCheck,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { Prisma } from '@prisma/client';
import { FilterBar } from '@/components/user/FilterBar';
import { VehicleCard } from '@/components/user/VehicleCard';
import { buttonStyles } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusDot } from '@/components/ui/StatusBadge';
import { prisma } from '@/lib/prisma';
import { serializeVehicle } from '@/lib/serializers';
import {
  getVehicleTypeOf,
  VEHICLE_STATUS_CONFIG,
  VEHICLE_STATUS_ORDER,
} from '@/lib/status-config';
import { formatDateKey, todayKey } from '@/lib/date';
import {
  VEHICLE_TYPE_TABS,
  VEHICLE_STATUSES,
  type VehicleStatus,
  type VehicleTypeFilter,
  type VehicleView,
} from '@/lib/types';
import { cn } from '@/lib/utils';

export const dynamic = 'force-dynamic';

interface HomeSearchParams {
  q?: string;
  type?: string;
  brand?: string;
  status?: string;
}

const HOW_TO_STEPS: Array<{ icon: LucideIcon; title: string; description: string }> = [
  {
    icon: CarFront,
    title: 'เลือกรถและช่วงเวลา',
    description: 'ตรวจสอบสถานะสีของรถแต่ละคัน แล้วเลือกวัน-เวลาไปและกลับพร้อมกรอกข้อมูลผู้ขอใช้',
  },
  {
    icon: ShieldCheck,
    title: 'รอเจ้าหน้าที่อนุมัติ',
    description: 'ระบบตรวจเวลาชนกันอัตโนมัติ คำขอที่รออนุมัติจะกันช่วงเวลาไว้ไม่ให้ผู้อื่นจองทับ',
  },
  {
    icon: ClipboardList,
    title: 'รับรถและคืนรถตามกำหนด',
    description: 'ติดตามสถานะได้ที่หน้าตรวจสอบการจอง เมื่อใช้งานเสร็จเจ้าหน้าที่จะบันทึกการคืนรถเข้าสู่ระบบ',
  },
];

function FleetSection({
  title,
  subtitle,
  icon: Icon,
  vehicles,
  countLabel,
}: {
  title: string;
  subtitle: string;
  icon: LucideIcon;
  vehicles: VehicleView[];
  countLabel: string;
}) {
  if (vehicles.length === 0) return null;
  return (
    <section aria-label={title} className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-matte-border bg-matte-surface text-matte-text-primary">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="text-lg font-semibold leading-normal text-matte-text-primary md:text-xl">{title}</h2>
            <p className="mt-0.5 text-xs leading-relaxed text-matte-text-secondary sm:text-sm">{subtitle}</p>
          </div>
        </div>
        <span className="shrink-0 rounded-full border border-matte-border bg-matte-surface px-3 py-1 text-xs font-medium leading-normal tabular-nums text-matte-text-secondary">
          {countLabel}
        </span>
      </div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {vehicles.map((vehicle) => (
          <VehicleCard key={vehicle.id} vehicle={vehicle} />
        ))}
      </div>
    </section>
  );
}

export default async function HomePage({ searchParams }: { searchParams: Promise<HomeSearchParams> }) {
  const sp = await searchParams;
  const q = (sp.q ?? '').trim().slice(0, 100);
  const type: VehicleTypeFilter = VEHICLE_TYPE_TABS.some((tab) => tab.value === sp.type)
    ? (sp.type as VehicleTypeFilter)
    : 'all';
  const status: VehicleStatus | null =
    sp.status && (VEHICLE_STATUSES as readonly string[]).includes(sp.status)
      ? (sp.status as VehicleStatus)
      : null;

  const today = todayKey();

  const allVehicles = await prisma.vehicle.findMany({
    orderBy: [{ group: 'asc' }, { code: 'asc' }],
    select: { name: true, brand: true, group: true, subType: true, status: true },
  });

  const brands = Array.from(new Set(allVehicles.map((v) => v.brand))).sort((a, b) => a.localeCompare(b));
  const brand = sp.brand && brands.includes(sp.brand) ? sp.brand : '';

  const counts: Record<VehicleStatus, number> = { AVAILABLE: 0, IN_USE: 0, MAINTENANCE: 0 };
  const typeCounts: Record<VehicleTypeFilter, number> = { all: 0, van: 0, car: 0, motorcycle: 0 };
  const brandCounts: Record<string, number> = {};
  let waveCount = 0;
  for (const vehicle of allVehicles) {
    if ((VEHICLE_STATUSES as readonly string[]).includes(vehicle.status)) {
      counts[vehicle.status as VehicleStatus] += 1;
    }
    typeCounts.all += 1;
    typeCounts[getVehicleTypeOf(vehicle)] += 1;
    brandCounts[vehicle.brand] = (brandCounts[vehicle.brand] ?? 0) + 1;
    if (vehicle.group === 'MOTORCYCLE' && vehicle.name.toLowerCase().includes('wave')) waveCount += 1;
  }
  const totalCount = allVehicles.length;

  const where: Prisma.VehicleWhereInput = {};
  const and: Prisma.VehicleWhereInput[] = [];

  if (type === 'van') and.push({ group: 'CAR', subType: 'VAN' });
  else if (type === 'car') and.push({ group: 'CAR', subType: { in: ['SEDAN', 'PICKUP', 'SUV'] } });
  else if (type === 'motorcycle') and.push({ group: 'MOTORCYCLE' });

  if (brand) and.push({ brand });
  if (status) and.push({ status });
  if (q) {
    and.push({
      OR: [
        { name: { contains: q } },
        { brand: { contains: q } },
        { model: { contains: q } },
        { plateNumber: { contains: q } },
      ],
    });
  }
  if (and.length > 0) where.AND = and;

  const filtered = await prisma.vehicle.findMany({
    where,
    orderBy: [{ group: 'asc' }, { code: 'asc' }],
  });
  const vehicles = filtered.map(serializeVehicle);
  const carVehicles = vehicles.filter((v) => v.group === 'CAR');
  const motoVehicles = vehicles.filter((v) => v.group === 'MOTORCYCLE');

  const showCars = type === 'all' || type === 'van' || type === 'car';
  const showMotos = type === 'all' || type === 'motorcycle';

  const hasActiveFilter = Boolean(q) || type !== 'all' || Boolean(brand) || Boolean(status);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {/* ───────────── Hero + Live Status Summary Strip ───────────── */}
      <section className="relative overflow-hidden rounded-3xl border border-matte-border bg-matte-surface">
        <div className="matte-grid-bg pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
        <div
          className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full border border-matte-border/70"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-28 -left-16 h-64 w-64 rounded-full border border-matte-border/50"
          aria-hidden="true"
        />

        <div className="relative grid gap-8 p-6 sm:p-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-10 lg:p-10 xl:gap-14">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-matte-border bg-matte-canvas/70 px-3 py-1.5">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: VEHICLE_STATUS_CONFIG.AVAILABLE.color }}
                aria-hidden="true"
              />
              <span className="font-inter text-[10px] font-semibold uppercase tracking-[0.16em] text-matte-text-secondary">
                KICE Fleet · Vehicle Booking
              </span>
            </p>

            <h1 className="mt-5 text-[30px] font-semibold leading-[1.3] tracking-tight text-matte-text-primary sm:text-4xl lg:text-[40px] xl:text-[46px]">
              จองรถส่วนกลาง
              <br />
              <span className="text-matte-text-secondary">วิทยาลัยการอาชีพกันตัง</span>
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-matte-text-secondary sm:text-[15px]">
              ตรวจสอบสถานะรถตู้ รถยนต์ และรถจักรยานยนต์ของวิทยาลัยฯ ได้แบบเรียลไทม์
              เลือกวันและเวลาที่ต้องการ ระบบตรวจสอบเวลาชนกันให้อัตโนมัติก่อนส่งคำขอ
            </p>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <Link href="#vehicles" className={buttonStyles({ variant: 'primary', size: 'lg' })}>
                ดูรถที่พร้อมจอง
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/schedule" className={buttonStyles({ variant: 'outline', size: 'lg' })}>
                <CalendarDays className="h-4 w-4" aria-hidden="true" />
                ดูตารางการใช้รถ
              </Link>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs leading-relaxed text-matte-text-muted">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                ข้อมูลสถานะล่าสุด {formatDateKey(today, 'long')}
              </span>
              <span className="tabular-nums">ยานพาหนะทั้งหมด {totalCount} คัน</span>
            </div>
          </div>

          <div className="rounded-2xl border border-matte-border bg-matte-canvas/60 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold leading-normal text-matte-text-primary">
                สถานะยานพาหนะขณะนี้
              </h2>
              <span className="inline-flex items-center gap-1.5 text-[11px] leading-normal text-matte-text-secondary">
                <StatusDot tone={VEHICLE_STATUS_CONFIG.IN_USE} />
                Live
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-matte-text-muted">
              คลิกการ์ดสถานะเพื่อกรองรายการรถด้านล่างได้ทันที
            </p>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
              {VEHICLE_STATUS_ORDER.map((statusKey) => {
                const tone = VEHICLE_STATUS_CONFIG[statusKey];
                const active = status === statusKey;
                const href = active ? '/#vehicles' : `/?status=${statusKey}#vehicles`;
                return (
                  <Link
                    key={statusKey}
                    href={href}
                    aria-label={`กรองรถสถานะ${tone.label} (${counts[statusKey]} คัน)`}
                    className={cn(
                      'group relative flex flex-col overflow-hidden rounded-xl border p-3.5 pl-4 transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60',
                      active ? '' : 'bg-matte-elevated hover:-translate-y-0.5 hover:border-matte-border-hover',
                    )}
                    style={active ? { backgroundColor: tone.bg, borderColor: tone.color } : undefined}
                  >
                    <span
                      className="absolute inset-y-0 left-0 w-[3px]"
                      style={{ backgroundColor: tone.color }}
                      aria-hidden="true"
                    />
                    <span className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-xs font-medium leading-normal text-matte-text-secondary">
                        <StatusDot tone={tone} />
                        {tone.label}
                      </span>
                      <ArrowUpRight
                        className="h-3.5 w-3.5 shrink-0 text-matte-text-muted transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                    <span className="mt-2.5 flex items-baseline gap-1.5">
                      <span className="font-inter text-3xl font-semibold leading-none tabular-nums text-matte-text-primary">
                        {counts[statusKey]}
                      </span>
                      <span className="text-xs leading-normal text-matte-text-secondary">คัน</span>
                    </span>
                    <span className="mt-1.5 text-[11px] leading-relaxed" style={{ color: tone.text }}>
                      {tone.description}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ───────────── รายการรถ + ตัวกรอง ───────────── */}
      <section id="vehicles" className="mt-8 scroll-mt-24 space-y-5 sm:mt-10">
        <Suspense fallback={<Skeleton className="h-[236px] w-full rounded-2xl" />}>
          <FilterBar
            brands={brands}
            totalCount={totalCount}
            statusCounts={counts}
            typeCounts={typeCounts}
            brandCounts={brandCounts}
            waveCount={waveCount}
          />
        </Suspense>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">Fleet Overview</p>
            <h2 className="mt-1 text-xl font-semibold leading-snug text-matte-text-primary md:text-2xl">
              รายการยานพาหนะ
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs leading-relaxed text-matte-text-secondary">
            <span className="rounded-full border border-matte-border bg-matte-surface px-3 py-1.5 font-medium tabular-nums">
              พบ {vehicles.length} คัน
            </span>
            {brand ? (
              <span className="rounded-full border border-matte-border bg-matte-surface px-3 py-1.5">
                ยี่ห้อ: {brand}
              </span>
            ) : null}
            {status ? (
              <span
                className="rounded-full border px-3 py-1.5 font-medium"
                style={{
                  backgroundColor: VEHICLE_STATUS_CONFIG[status].bg,
                  borderColor: VEHICLE_STATUS_CONFIG[status].border,
                  color: VEHICLE_STATUS_CONFIG[status].text,
                }}
              >
                สถานะ: {VEHICLE_STATUS_CONFIG[status].label}
              </span>
            ) : null}
            {q ? (
              <span className="rounded-full border border-matte-border bg-matte-surface px-3 py-1.5">
                ค้นหา: “{q}”
              </span>
            ) : null}
          </div>
        </div>

        {vehicles.length === 0 ? (
          <EmptyState
            icon={SearchX}
            title="ไม่พบรถที่ตรงกับเงื่อนไข"
            description="ลองปรับประเภท ยี่ห้อ สถานะ หรือคำค้นหาใหม่อีกครั้ง หรือล้างตัวกรองทั้งหมดเพื่อดูรถทุกคัน"
            action={
              <Link href="/#vehicles" className={buttonStyles({ variant: 'primary' })}>
                ล้างตัวกรองทั้งหมด
              </Link>
            }
          />
        ) : (
          <div className="space-y-9">
            {showCars ? (
              <FleetSection
                title={type === 'van' ? 'รถตู้' : 'รถยนต์'}
                subtitle={
                  type === 'van'
                    ? 'รถตู้ส่วนกลางสำหรับคณะศึกษาดูงาน รับส่งแขก และกิจกรรมของวิทยาลัยฯ'
                    : 'รถตู้ รถเก๋ง รถกระบะ และ SUV สำหรับภารกิจของวิทยาลัยฯ'
                }
                icon={CarFront}
                vehicles={carVehicles}
                countLabel={`${carVehicles.length} คัน`}
              />
            ) : null}
            {showMotos ? (
              <FleetSection
                title="รถมอเตอร์ไซค์"
                subtitle="Honda Wave และรถจักรยานยนต์ส่วนกลางสำหรับติดต่อราชการในเขตอำเภอกันตัง"
                icon={Bike}
                vehicles={motoVehicles}
                countLabel={`${motoVehicles.length} คัน`}
              />
            ) : null}
          </div>
        )}
      </section>

      {/* ───────────── ขั้นตอนการจอง ───────────── */}
      <section className="mt-12">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow">How it works</p>
            <h2 className="mt-1 text-xl font-semibold leading-snug text-matte-text-primary md:text-2xl">
              ขั้นตอนการจองรถส่วนกลาง
            </h2>
          </div>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {HOW_TO_STEPS.map((step, index) => {
            const Icon = step.icon;
            return (
              <div key={step.title} className="matte-panel hover-lift p-5 hover:border-matte-border-hover">
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-matte-border bg-matte-elevated text-matte-text-primary">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="font-inter text-2xl font-semibold tabular-nums text-matte-border-hover">
                    0{index + 1}
                  </span>
                </div>
                <h3 className="mt-4 text-base font-semibold leading-normal text-matte-text-primary">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-matte-text-secondary">{step.description}</p>
              </div>
            );
          })}
        </div>
        {hasActiveFilter ? (
          <p className="mt-4 text-xs leading-relaxed text-matte-text-muted">
            กำลังแสดงผลตามตัวกรองที่เลือก —{' '}
            <Link href="/#vehicles" className="font-medium text-matte-text-secondary underline underline-offset-4 hover:text-matte-text-primary">
              ล้างตัวกรองเพื่อดูรถทั้งหมด
            </Link>
          </p>
        ) : null}
      </section>
    </div>
  );
}
