'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  ArrowRight,
  Bike,
  CarFront,
  CalendarClock,
  CalendarPlus,
  Cog,
  Fuel,
  ShieldCheck,
  UsersRound,
  Wrench,
} from 'lucide-react';
import { buttonStyles } from '@/components/ui/Button';
import { StatusTopBar, VehicleStatusBadge, toneStyle } from '@/components/ui/StatusBadge';
import {
  VEHICLE_GROUP_LABELS,
  VEHICLE_STATUS_CONFIG,
  VEHICLE_SUBTYPE_CONFIG,
} from '@/lib/status-config';
import type { VehicleView } from '@/lib/types';
import { cn } from '@/lib/utils';

export function VehicleCard({ vehicle }: { vehicle: VehicleView }) {
  const tone = VEHICLE_STATUS_CONFIG[vehicle.status];
  const isMaintenance = vehicle.status === 'MAINTENANCE';
  const isAvailable = vehicle.status === 'AVAILABLE';
  const subtype = VEHICLE_SUBTYPE_CONFIG[vehicle.subType];

  const specs: Array<{ icon: typeof UsersRound; label: string }> = [];
  if (vehicle.group === 'CAR') {
    if (vehicle.seats) specs.push({ icon: UsersRound, label: `${vehicle.seats} ที่นั่ง` });
    if (vehicle.transmission) specs.push({ icon: Cog, label: vehicle.transmission });
    if (vehicle.fuelType) specs.push({ icon: Fuel, label: vehicle.fuelType });
  } else {
    if (vehicle.cc) specs.push({ icon: Bike, label: `${vehicle.cc} ซีซี` });
    if (vehicle.helmets !== null) specs.push({ icon: ShieldCheck, label: `หมวก ${vehicle.helmets} ใบ` });
    if (vehicle.fuelType) specs.push({ icon: Fuel, label: vehicle.fuelType });
  }

  const detailHref = `/vehicles/${vehicle.id}`;
  const bookHref = `/vehicles/${vehicle.id}?book=1`;
  const [imageFailed, setImageFailed] = useState(false);

  const FallbackIcon = vehicle.group === 'CAR' ? CarFront : Bike;

  return (
    <article
      className={cn(
        'matte-card-interactive group relative flex flex-col overflow-hidden rounded-2xl border border-matte-border bg-matte-surface hover:bg-[#282C31] hover:border-[#525862]',
      )}
    >
      <StatusTopBar tone={tone} />

      {/* ───── รูปภาพรถ: object-contain บนพื้นสีเทาด้านพร้อม Subtle Radial Glow ───── */}
      <Link
        href={detailHref}
        className="relative m-2.5 mb-0 block aspect-[16/10] overflow-hidden rounded-xl border border-matte-border bg-matte-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60"
        style={{ background: 'linear-gradient(to bottom, #2a2f35 0%, #1e2124 100%)' }}
        aria-label={`ดูรายละเอียด ${vehicle.name}`}
      >
        {/* Subtle Radial Glow: แสงโคมอ่อนกึ่งกลางบนพื้นสีเทาด้าน (#25282C) ให้ภาพโปร่งใสวางได้เนียนไม่มีกรอบขาว */}
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(74,84,98,0.30)_0%,_transparent_65%)]"
          aria-hidden="true"
        />

        {imageFailed ? (
          <div
            className="h-full w-full flex items-center justify-center bg-matte-surface text-matte-text-muted"
            aria-hidden="true"
          >
            <FallbackIcon className="h-16 w-16 shrink-0 opacity-50" />
          </div>
        ) : (
          <img
            src={vehicle.imageUrl || '/vehicles/placeholder.svg'}
            alt={`${vehicle.name} ทะเบียน ${vehicle.plateNumber}`}
            loading="lazy"
            onError={() => setImageFailed(true)}
            className={cn(
              'h-full w-full object-contain px-6 pt-10 pb-4 transition-transform duration-200 ease-out group-hover:scale-[1.02]',
              isMaintenance && 'opacity-75 grayscale-[30%]',
            )}
          />
        )}

        <span className="media-chip absolute left-3 top-3">
          {VEHICLE_GROUP_LABELS[vehicle.group]} · {subtype.shortLabel}
        </span>

        <span className="absolute right-3 top-3">
          <VehicleStatusBadge status={vehicle.status} />
        </span>

        <span className="plate-badge absolute bottom-3 left-3">
          <span className="h-1.5 w-1.5 rounded-full bg-matte-accent/70" aria-hidden="true" />
          <span className="tabular-nums">{vehicle.plateNumber}</span>
        </span>
      </Link>

      {/* ───── ข้อมูลรถ + สเปกย่อ + ปุ่มจอง ───── */}
      <div className="flex flex-1 flex-col px-4 pb-4 pt-3.5">
        <div className="flex items-start justify-between gap-3">
          <p className="min-w-0 truncate text-[11px] font-medium uppercase tracking-[0.12em] text-matte-text-muted">
            {vehicle.brand} · {VEHICLE_GROUP_LABELS[vehicle.group]}
          </p>
          <span className="shrink-0 font-inter text-[11px] tabular-nums leading-normal text-matte-text-secondary">
            {vehicle.code}
          </span>
        </div>

        <h3 className="mt-1.5 text-[17px] font-semibold leading-normal text-matte-text-primary">
          <Link
            href={detailHref}
            className="rounded transition-colors duration-200 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60"
          >
            {vehicle.name}
          </Link>
        </h3>

        {vehicle.note ? (
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-matte-text-secondary">{vehicle.note}</p>
        ) : null}

        <div className="mt-3.5 grid grid-cols-3 gap-2">
          {specs.slice(0, 3).map((spec) => {
            const Icon = spec.icon;
            return (
              <div key={spec.label} className="spec-tile" title={spec.label}>
                <Icon className="h-4 w-4 shrink-0 text-matte-text-secondary" aria-hidden="true" />
                <span className="truncate text-[11px] leading-normal text-matte-text-secondary">{spec.label}</span>
              </div>
            );
          })}
        </div>

        <div className="mt-auto pt-4">
          <div className="mb-3 h-px w-full bg-matte-border/70" aria-hidden="true" />
          {isMaintenance ? (
            <button
              type="button"
              disabled
              className="inline-flex h-11 w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl border text-sm font-medium leading-normal opacity-90"
              style={toneStyle(tone)}
            >
              <Wrench className="h-4 w-4" aria-hidden="true" />
              อยู่ระหว่างซ่อมแซม
            </button>
          ) : (
            <Link
              href={bookHref}
              className={buttonStyles({
                variant: isAvailable ? 'primary' : 'outline',
                size: 'md',
                className: 'group/btn w-full justify-between px-4',
              })}
            >
              <span className="inline-flex items-center gap-2">
                {isAvailable ? (
                  <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <CalendarClock className="h-4 w-4" aria-hidden="true" />
                )}
                {isAvailable ? 'จองรถคันนี้' : 'ดูเวลาว่าง / จองล่วงหน้า'}
              </span>
              <ArrowRight
                className="h-4 w-4 shrink-0 transition-transform duration-200 ease-out group-hover/btn:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
