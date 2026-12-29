'use client';

import Link from 'next/link';
import { FileWarning, ShieldAlert } from 'lucide-react';
import { buttonStyles } from '@/components/ui/Button';
import { toneStyle } from '@/components/ui/StatusBadge';
import { formatDate } from '@/lib/date';
import { DOC_EXPIRY_CONFIG, getVehicleDocumentChecks } from '@/lib/status-config';
import type { VehicleView } from '@/lib/types';

export function DocumentExpiryBanner({
  vehicles,
  alertDays = 30,
}: {
  vehicles: VehicleView[];
  alertDays?: number;
}) {
  const flagged = vehicles
    .map((vehicle) => {
      const check = getVehicleDocumentChecks(vehicle, alertDays);
      const urgentItems = check.items.filter(
        (item) => item.status === 'EXPIRED' || item.status === 'EXPIRING_SOON',
      );
      return { vehicle, worstStatus: check.worstStatus, urgentItems };
    })
    .filter((entry) => entry.urgentItems.length > 0)
    .sort((a, b) => {
      if (a.worstStatus !== b.worstStatus) {
        return a.worstStatus === 'EXPIRED' ? -1 : 1;
      }
      return a.vehicle.code.localeCompare(b.vehicle.code);
    });

  if (flagged.length === 0) return null;

  const expiredCount = flagged.filter((f) => f.worstStatus === 'EXPIRED').length;
  const soonCount = flagged.length - expiredCount;
  const headerTone =
    expiredCount > 0 ? DOC_EXPIRY_CONFIG.EXPIRED : DOC_EXPIRY_CONFIG.EXPIRING_SOON;

  return (
    <section
      aria-label="แจ้งเตือนเอกสารรถใกล้หมดอายุหรือหมดอายุแล้ว"
      className="matte-panel overflow-hidden"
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
            <FileWarning className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-semibold leading-normal text-matte-text-primary sm:text-base">
              เอกสารรถใกล้หมดอายุ / หมดอายุแล้ว (พ.ร.บ. · ภาษี · ประกันภัย)
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-matte-text-secondary tabular-nums">
              {expiredCount > 0 ? `หมดอายุแล้ว ${expiredCount} คัน` : ''}
              {expiredCount > 0 && soonCount > 0 ? ' · ' : ''}
              {soonCount > 0 ? `ใกล้หมดอายุภายใน ${alertDays} วัน ${soonCount} คัน` : ''}
            </p>
          </div>
        </div>
        <span
          className="rounded-full border px-3 py-1 font-inter text-xs font-semibold tabular-nums"
          style={toneStyle(headerTone)}
        >
          {flagged.length} คัน
        </span>
      </div>

      <ul className="divide-y divide-matte-border">
        {flagged.map(({ vehicle, urgentItems }) => {
          const manageHref =
            vehicle.group === 'CAR' ? '/admin/vehicles/cars' : '/admin/vehicles/motorcycles';
          return (
            <li
              key={vehicle.id}
              className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-matte-text-primary">
                    {vehicle.name}
                  </span>
                  <span className="font-inter text-xs tabular-nums text-matte-text-secondary">
                    {vehicle.plateNumber} ({vehicle.code})
                  </span>
                  {vehicle.insuranceProvider ? (
                    <span className="text-xs text-matte-text-muted">
                      · {vehicle.insuranceProvider}
                    </span>
                  ) : null}
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {urgentItems.map((item) => {
                    const tone =
                      item.status === 'EXPIRED'
                        ? DOC_EXPIRY_CONFIG.EXPIRED
                        : DOC_EXPIRY_CONFIG.EXPIRING_SOON;
                    return (
                      <span
                        key={item.key}
                        className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tabular-nums"
                        style={toneStyle(tone)}
                      >
                        <ShieldAlert className="h-3 w-3 shrink-0" aria-hidden="true" />
                        {item.label}:{' '}
                        {item.status === 'EXPIRED'
                          ? `หมดอายุแล้ว (${item.expiryDate ? formatDate(item.expiryDate) : ''})`
                          : `อีก ${item.daysRemaining} วัน (${item.expiryDate ? formatDate(item.expiryDate) : ''})`}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div className="shrink-0">
                <Link
                  href={manageHref}
                  className={buttonStyles({ variant: 'outline', size: 'sm' })}
                >
                  อัปเดตวันหมดอายุ
                </Link>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
