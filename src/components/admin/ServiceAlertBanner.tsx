'use client';

import Link from 'next/link';
import { AlertTriangle, Gauge, Wrench } from 'lucide-react';
import { Button, buttonStyles } from '@/components/ui/Button';
import { toneStyle } from '@/components/ui/StatusBadge';
import { formatNumber } from '@/lib/date';
import { getVehicleServiceStatus, SERVICE_ALERT_CONFIG } from '@/lib/status-config';
import type { VehicleView } from '@/lib/types';

export function ServiceAlertBanner({
  vehicles,
  onOpenMaintenance,
}: {
  vehicles: VehicleView[];
  onOpenMaintenance?: (vehicle: VehicleView) => void;
}) {
  const alerts = vehicles
    .map((vehicle) => ({
      vehicle,
      info: getVehicleServiceStatus(vehicle),
    }))
    .filter((item) => item.info.status !== 'OK')
    .sort((a, b) => {
      if (a.info.status !== b.info.status) {
        return a.info.status === 'OVERDUE' ? -1 : 1;
      }
      return a.info.kmRemaining - b.info.kmRemaining;
    });

  if (alerts.length === 0) return null;

  const overdueCount = alerts.filter((a) => a.info.status === 'OVERDUE').length;
  const dueSoonCount = alerts.length - overdueCount;
  const headerTone =
    overdueCount > 0 ? SERVICE_ALERT_CONFIG.OVERDUE : SERVICE_ALERT_CONFIG.DUE_SOON;

  return (
    <section
      aria-label="แจ้งเตือนรถใกล้ถึงรอบหรือเลยรอบเช็คระยะ"
      className="matte-panel mb-5 overflow-hidden"
    >
      <div
        className="flex flex-wrap items-center justify-between gap-3 border-b border-matte-border px-4 py-3.5 sm:px-5"
        style={{ backgroundColor: headerTone.bg }}
      >
        <div className="flex items-center gap-3">
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
            style={toneStyle(headerTone)}
          >
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-semibold leading-normal text-matte-text-primary sm:text-base">
              แจ้งเตือนรถใกล้ถึงรอบ / เลยรอบเช็คระยะ
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-matte-text-secondary tabular-nums">
              {overdueCount > 0 ? `เลยรอบแล้ว ${overdueCount} คัน` : ''}
              {overdueCount > 0 && dueSoonCount > 0 ? ' · ' : ''}
              {dueSoonCount > 0 ? `ใกล้ถึงรอบ (≤ 500 กม.) ${dueSoonCount} คัน` : ''}
            </p>
          </div>
        </div>
        <span
          className="rounded-full border px-3 py-1 font-inter text-xs font-semibold tabular-nums"
          style={toneStyle(headerTone)}
        >
          ทั้งหมด {alerts.length} คัน
        </span>
      </div>

      <ul className="divide-y divide-matte-border">
        {alerts.map(({ vehicle, info }) => {
          const tone = SERVICE_ALERT_CONFIG[info.status];
          const isOverdue = info.status === 'OVERDUE';
          return (
            <li
              key={vehicle.id}
              className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium"
                    style={toneStyle(tone)}
                  >
                    <Gauge className="h-3 w-3" aria-hidden="true" />
                    {tone.label}
                  </span>
                  <span className="text-sm font-semibold text-matte-text-primary">
                    {vehicle.name}
                  </span>
                  <span className="font-inter text-xs tabular-nums text-matte-text-secondary">
                    {vehicle.plateNumber} ({vehicle.code})
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed tabular-nums text-matte-text-secondary">
                  เลขไมล์ปัจจุบัน{' '}
                  <strong className="font-medium text-matte-text-primary">
                    {formatNumber(vehicle.mileage)} กม.
                  </strong>
                  {' · '}กำหนดเช็คระยะที่{' '}
                  <strong className="font-medium text-matte-text-primary">
                    {formatNumber(info.nextServiceMileage)} กม.
                  </strong>
                  {' · '}
                  <span style={{ color: tone.text }} className="font-medium">
                    {isOverdue
                      ? `เกินกำหนดแล้ว ${formatNumber(Math.abs(info.kmRemaining))} กม.`
                      : `เหลืออีก ${formatNumber(info.kmRemaining)} กม.`}
                  </span>
                </p>
              </div>

              <div className="shrink-0">
                {onOpenMaintenance ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onOpenMaintenance(vehicle)}
                    style={toneStyle(tone)}
                  >
                    <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                    เปิดใบแจ้งซ่อม
                  </Button>
                ) : (
                  <Link
                    href={`/admin/maintenance?vehicleId=${vehicle.id}`}
                    className={buttonStyles({ variant: 'outline', size: 'sm' })}
                    style={toneStyle(tone)}
                  >
                    <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                    เปิดใบแจ้งซ่อม
                  </Link>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
