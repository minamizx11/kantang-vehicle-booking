'use client';

import { Loader2 } from 'lucide-react';
import {
  StatusDot,
  toneSelectedStyle,
} from '@/components/ui/StatusBadge';
import {
  VEHICLE_STATUS_CONFIG,
  VEHICLE_STATUS_ORDER,
} from '@/lib/status-config';
import type { VehicleStatus } from '@/lib/types';
import { cn } from '@/lib/utils';

/** ปุ่มสลับสถานะสีรถ 3 สถานะ (เขียว = ว่าง, ส้ม = ใช้งานอยู่, แดง = ซ่อมแซม) */
export function QuickStatusSwitcher({
  value,
  onChange,
  loading = false,
  disabled = false,
  fullWidth = false,
  className,
}: {
  value: VehicleStatus;
  onChange: (next: VehicleStatus) => void;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label="เปลี่ยนสถานะรถ"
      className={cn(
        'rounded-xl border border-matte-border bg-matte-canvas p-1',
        fullWidth ? 'grid w-full grid-cols-3 gap-1' : 'inline-flex items-center gap-1',
        className,
      )}
    >
      {VEHICLE_STATUS_ORDER.map((status) => {
        const tone = VEHICLE_STATUS_CONFIG[status];
        const active = value === status;
        return (
          <button
            key={status}
            type="button"
            aria-pressed={active}
            disabled={disabled || loading}
            title={`เปลี่ยนสถานะเป็น ${tone.adminLabel}`}
            onClick={() => {
              if (!active && !loading && !disabled) onChange(status);
            }}
            className={cn(
              'inline-flex h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 text-xs font-medium leading-normal transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60 disabled:cursor-wait',
              active
                ? 'cursor-default'
                : 'border-transparent text-matte-text-secondary hover:bg-matte-elevated hover:text-matte-text-primary',
            )}
            style={active ? toneSelectedStyle(tone) : undefined}
          >
            {active && loading ? (
              <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />
            ) : (
              <StatusDot tone={tone} pulse={false} />
            )}
            {tone.adminLabel}
          </button>
        );
      })}
    </div>
  );
}
