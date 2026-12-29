'use client';

import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  Bike,
  CarFront,
  CheckSquare,
  KeyRound,
  LayoutGrid,
  Printer,
  QrCode,
  Square,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageHeader } from '@/components/ui/PageHeader';
import { VEHICLE_SUBTYPE_CONFIG } from '@/lib/status-config';
import type { VehicleGroup, VehicleView } from '@/lib/types';
import { cn } from '@/lib/utils';

type GroupFilter = 'ALL' | VehicleGroup;
type PrintMode = 'windshield' | 'keychain';

export function VehicleQrSheet({
  vehicles,
  initialVehicleId,
}: {
  vehicles: VehicleView[];
  initialVehicleId?: string;
}) {
  const [groupFilter, setGroupFilter] = useState<GroupFilter>('ALL');
  const [printMode, setPrintMode] = useState<PrintMode>('windshield');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => {
    if (initialVehicleId && vehicles.some((v) => v.id === initialVehicleId)) {
      return new Set([initialVehicleId]);
    }
    return new Set(vehicles.map((v) => v.id));
  });
  const [qrMap, setQrMap] = useState<Record<string, string>>({});

  const visibleVehicles = useMemo(() => {
    if (groupFilter === 'ALL') return vehicles;
    return vehicles.filter((v) => v.group === groupFilter);
  }, [vehicles, groupFilter]);

  const printableVehicles = useMemo(
    () => visibleVehicles.filter((v) => selectedIds.has(v.id)),
    [visibleVehicles, selectedIds],
  );

  useEffect(() => {
    let active = true;
    const origin =
      typeof window !== 'undefined'
        ? window.location.origin
        : (process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000').replace(/\/+$/, '');

    async function generateAll() {
      const entries = await Promise.all(
        vehicles.map(async (v) => {
          try {
            const url = `${origin}/vehicles/${v.id}`;
            const dataUrl = await QRCode.toDataURL(url, {
              width: 320,
              margin: 1,
              errorCorrectionLevel: 'M',
              color: { dark: '#111827', light: '#FFFFFF' },
            });
            return [v.id, dataUrl] as const;
          } catch {
            return [v.id, ''] as const;
          }
        }),
      );
      if (active) {
        setQrMap(Object.fromEntries(entries));
      }
    }

    void generateAll();
    return () => {
      active = false;
    };
  }, [vehicles]);

  function toggleVehicle(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectAllVisible() {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      for (const v of visibleVehicles) next.add(v.id);
      return next;
    });
  }

  function clearVisible() {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      for (const v of visibleVehicles) next.delete(v.id);
      return next;
    });
  }

  const allVisibleSelected =
    visibleVehicles.length > 0 && visibleVehicles.every((v) => selectedIds.has(v.id));

  return (
    <div>
      {/* ส่วนควบคุม (ซ่อนตอนพิมพ์) */}
      <div className="no-print">
        <PageHeader
          eyebrow="Vehicle QR Codes"
          icon={QrCode}
          title="ป้าย QR Code ประจำรถ"
          description="พิมพ์ป้ายติดกระจกรถ บอร์ด หรือพวงกุญแจ — สแกนจากมือถือเพื่อเปิดหน้าตรวจสอบสถานะและจองรถคันนั้นได้ทันที"
          actions={
            <Button
              onClick={() => window.print()}
              disabled={printableVehicles.length === 0}
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              พิมพ์ป้าย QR ({printableVehicles.length} คัน)
            </Button>
          }
        />

        <div className="matte-panel mb-5 space-y-4 p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            {/* ตัวกรองหมวดหมู่ */}
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="กรองประเภทรถ">
              {(
                [
                  { value: 'ALL', label: 'ทั้งหมด', icon: LayoutGrid, count: vehicles.length },
                  {
                    value: 'CAR',
                    label: 'รถยนต์',
                    icon: CarFront,
                    count: vehicles.filter((v) => v.group === 'CAR').length,
                  },
                  {
                    value: 'MOTORCYCLE',
                    label: 'รถมอเตอร์ไซค์',
                    icon: Bike,
                    count: vehicles.filter((v) => v.group === 'MOTORCYCLE').length,
                  },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = groupFilter === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setGroupFilter(tab.value)}
                    className={cn(
                      'inline-flex h-10 items-center gap-2 rounded-xl border px-3.5 text-xs font-medium transition-colors',
                      active
                        ? 'border-matte-border-hover bg-matte-elevated text-matte-text-primary'
                        : 'border-matte-border bg-matte-canvas/50 text-matte-text-secondary hover:border-matte-border-hover hover:text-matte-text-primary',
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    {tab.label}
                    <span className="font-inter tabular-nums text-matte-text-muted">{tab.count}</span>
                  </button>
                );
              })}
            </div>

            {/* โหมดการพิมพ์ A4 */}
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="โหมดการพิมพ์">
              <button
                type="button"
                aria-pressed={printMode === 'windshield'}
                onClick={() => setPrintMode('windshield')}
                className={cn(
                  'inline-flex h-10 items-center gap-2 rounded-xl border px-3.5 text-xs font-medium transition-colors',
                  printMode === 'windshield'
                    ? 'border-matte-accent bg-matte-elevated text-matte-text-primary'
                    : 'border-matte-border bg-matte-canvas/50 text-matte-text-secondary hover:border-matte-border-hover',
                )}
              >
                <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                ป้ายติดกระจกรถ / บอร์ด (4 ป้าย/หน้า A4)
              </button>
              <button
                type="button"
                aria-pressed={printMode === 'keychain'}
                onClick={() => setPrintMode('keychain')}
                className={cn(
                  'inline-flex h-10 items-center gap-2 rounded-xl border px-3.5 text-xs font-medium transition-colors',
                  printMode === 'keychain'
                    ? 'border-matte-accent bg-matte-elevated text-matte-text-primary'
                    : 'border-matte-border bg-matte-canvas/50 text-matte-text-secondary hover:border-matte-border-hover',
                )}
              >
                <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                ป้ายคล้องพวงกุญแจ (9 ป้าย/หน้า A4)
              </button>
            </div>
          </div>

          {/* เลือกรถที่จะพิมพ์ */}
          <div className="border-t border-matte-border pt-3">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-matte-text-secondary">
                เลือกคันที่ต้องการพิมพ์ ({printableVehicles.length} / {visibleVehicles.length} คัน)
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={allVisibleSelected ? clearVisible : selectAllVisible}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-matte-border bg-matte-elevated px-2.5 py-1 text-xs text-matte-text-primary hover:border-matte-border-hover"
                >
                  {allVisibleSelected ? (
                    <>
                      <Square className="h-3.5 w-3.5" aria-hidden="true" />
                      ล้างการเลือกทั้งหมด
                    </>
                  ) : (
                    <>
                      <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
                      เลือกทั้งหมดที่แสดง
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {visibleVehicles.map((vehicle) => {
                const checked = selectedIds.has(vehicle.id);
                return (
                  <button
                    key={vehicle.id}
                    type="button"
                    aria-pressed={checked}
                    onClick={() => toggleVehicle(vehicle.id)}
                    className={cn(
                      'inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs transition-colors',
                      checked
                        ? 'border-matte-accent bg-matte-elevated text-matte-text-primary'
                        : 'border-matte-border bg-matte-canvas/40 text-matte-text-muted hover:border-matte-border-hover hover:text-matte-text-secondary',
                    )}
                  >
                    {checked ? (
                      <CheckSquare className="h-3.5 w-3.5 shrink-0 text-[#4ADE80]" aria-hidden="true" />
                    ) : (
                      <Square className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span className="font-inter font-semibold tabular-nums">{vehicle.code}</span>
                    <span>{vehicle.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* พื้นที่แสดงตัวอย่างและพิมพ์ A4 */}
      {printableVehicles.length === 0 ? (
        <div className="no-print">
          <EmptyState
            icon={QrCode}
            title="ยังไม่ได้เลือกรถสำหรับพิมพ์ป้าย QR"
            description="กรุณาติ๊กเลือกรถอย่างน้อย 1 คันด้านบน เพื่อดูตัวอย่างและสั่งพิมพ์ป้าย QR Code"
            action={<Button onClick={selectAllVisible}>เลือกรถทั้งหมด</Button>}
          />
        </div>
      ) : (
        <div
          className={cn(
            'qr-print-grid grid gap-4',
            printMode === 'windshield'
              ? 'grid-cols-1 sm:grid-cols-2 print:grid-cols-2 print:gap-4'
              : 'grid-cols-2 sm:grid-cols-3 print:grid-cols-3 print:gap-3',
          )}
        >
          {printableVehicles.map((vehicle) => {
            const qrSrc = qrMap[vehicle.id];
            const subLabel = VEHICLE_SUBTYPE_CONFIG[vehicle.subType]?.shortLabel ?? vehicle.subType;

            if (printMode === 'keychain') {
              return (
                <article
                  key={vehicle.id}
                  className="break-inside-avoid flex flex-col items-center rounded-xl border border-dashed border-[#9CA3AF] bg-white p-3 text-center text-[#111827] print:rounded-lg"
                >
                  {/* จุดเจาะรูคล้องห่วงพวงกุญแจ */}
                  <span
                    className="mb-1.5 inline-block h-3 w-3 rounded-full border border-[#6B7280]"
                    aria-hidden="true"
                  />
                  <p className="text-[9px] font-semibold tracking-wide text-[#4B5563]">
                    วิทยาลัยการอาชีพกันตัง
                  </p>
                  <div className="my-1.5 flex h-[112px] w-[112px] items-center justify-center rounded-lg border border-[#E5E7EB] bg-white p-1">
                    {qrSrc ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={qrSrc} alt={`QR ${vehicle.code}`} className="h-full w-full" />
                    ) : null}
                  </div>
                  <p className="font-inter text-[11px] font-bold tabular-nums text-[#111827]">
                    {vehicle.code}
                  </p>
                  <p className="mt-0.5 line-clamp-1 text-[11px] font-semibold text-[#1F2937]">
                    {vehicle.name}
                  </p>
                  <span className="mt-1 inline-block rounded border border-[#111827] px-2 py-0.5 font-inter text-[10px] font-bold tabular-nums text-[#111827]">
                    {vehicle.plateNumber}
                  </span>
                </article>
              );
            }

            return (
              <article
                key={vehicle.id}
                className="break-inside-avoid flex flex-col items-center rounded-2xl border-2 border-[#1F2937] bg-white p-6 text-center text-[#111827] print:rounded-xl print:p-5"
              >
                <p className="text-xs font-semibold tracking-wide text-[#4B5563]">
                  ระบบจองยานพาหนะส่วนกลาง
                </p>
                <h2 className="mt-0.5 text-base font-bold text-[#111827]">
                  วิทยาลัยการอาชีพกันตัง
                </h2>

                <div className="my-4 flex h-[196px] w-[196px] items-center justify-center rounded-xl border border-[#D1D5DB] bg-white p-2">
                  {qrSrc ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={qrSrc} alt={`QR ${vehicle.name}`} className="h-full w-full" />
                  ) : null}
                </div>

                <div className="flex items-center gap-2">
                  <span className="rounded bg-[#111827] px-2.5 py-0.5 font-inter text-xs font-bold tabular-nums text-white">
                    {vehicle.code}
                  </span>
                  <span className="text-xs font-medium text-[#4B5563]">{subLabel}</span>
                </div>

                <p className="mt-2 text-lg font-bold leading-snug text-[#111827]">{vehicle.name}</p>
                <span className="mt-1.5 inline-block rounded-lg border-2 border-[#111827] px-3.5 py-1 font-inter text-sm font-bold tabular-nums text-[#111827]">
                  {vehicle.plateNumber}
                </span>

                <p className="mt-3 text-xs font-medium text-[#374151]">
                  สแกนเพื่อตรวจสอบสถานะและจองรถ
                </p>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
