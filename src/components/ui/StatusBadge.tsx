import type { CSSProperties } from 'react';
import {
  BOOKING_STATUS_CONFIG,
  VEHICLE_STATUS_CONFIG,
  type StatusTone,
} from '@/lib/status-config';
import type { BookingStatus, VehicleStatus } from '@/lib/types';
import { cn } from '@/lib/utils';

/** สไตล์พื้น/ขอบ/ตัวอักษรของโทนสถานะ (อ้างอิงสีจาก status-config เท่านั้น) */
export function toneStyle(tone: StatusTone): CSSProperties {
  return {
    backgroundColor: tone.bg,
    borderColor: tone.border,
    color: tone.text,
  };
}

/** สไตล์สำหรับปุ่มที่กำลังถูกเลือก (ขอบสีหลักของสถานะ) */
export function toneSelectedStyle(tone: StatusTone): CSSProperties {
  return {
    backgroundColor: tone.bg,
    borderColor: tone.color,
    color: tone.text,
  };
}

export function toneBarStyle(tone: StatusTone): CSSProperties {
  return { backgroundColor: tone.bar };
}

export function StatusDot({
  tone,
  pulse = true,
  className,
}: {
  tone: StatusTone;
  pulse?: boolean;
  className?: string;
}) {
  const style = {
    backgroundColor: tone.color,
    '--pulse-color': tone.border,
  } as CSSProperties;

  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-block h-2 w-2 shrink-0 rounded-full',
        tone.pulse && pulse && 'animate-status-pulse',
        className,
      )}
      style={style}
    />
  );
}

export function ToneBadge({
  tone,
  label,
  pulse = true,
  size = 'sm',
  className,
}: {
  tone: StatusTone;
  label?: string;
  pulse?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 whitespace-nowrap rounded-full border font-medium leading-normal backdrop-blur-sm',
        size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm',
        className,
      )}
      style={toneStyle(tone)}
    >
      <StatusDot tone={tone} pulse={pulse} />
      <span className="tone-badge-label">{label ?? tone.badgeLabel}</span>
    </span>
  );
}

export function VehicleStatusBadge({
  status,
  label,
  size = 'sm',
  pulse = true,
  className,
}: {
  status: VehicleStatus;
  label?: string;
  size?: 'sm' | 'md';
  pulse?: boolean;
  className?: string;
}) {
  const tone = VEHICLE_STATUS_CONFIG[status];
  return <ToneBadge tone={tone} label={label ?? tone.badgeLabel} pulse={pulse} size={size} className={className} />;
}

export function VehicleStatusDot({
  status,
  pulse = true,
  className,
}: {
  status: VehicleStatus;
  pulse?: boolean;
  className?: string;
}) {
  return <StatusDot tone={VEHICLE_STATUS_CONFIG[status]} pulse={pulse} className={className} />;
}

export function BookingStatusBadge({
  status,
  size = 'sm',
  className,
}: {
  status: BookingStatus;
  size?: 'sm' | 'md';
  className?: string;
}) {
  const tone = BOOKING_STATUS_CONFIG[status];
  return <ToneBadge tone={tone} label={tone.label} pulse={false} size={size} className={className} />;
}

/** แถบเส้นสีสถานะบาง 3px ด้านบนการ์ด */
export function StatusTopBar({ tone, className }: { tone: StatusTone; className?: string }) {
  return <div aria-hidden="true" className={cn('h-[3px] w-full', className)} style={toneBarStyle(tone)} />;
}
