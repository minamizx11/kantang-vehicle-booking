'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Bike, BusFront, CarFront, RotateCcw, Search, Tag, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import {
  VEHICLE_STATUS_CONFIG,
  VEHICLE_STATUS_ORDER,
} from '@/lib/status-config';
import {
  VEHICLE_TYPE_TABS,
  type VehicleStatus,
  type VehicleTypeFilter,
} from '@/lib/types';
import { StatusDot, toneSelectedStyle } from '@/components/ui/StatusBadge';
import { cn } from '@/lib/utils';

interface FilterBarProps {
  brands: string[];
  totalCount: number;
  statusCounts: Record<VehicleStatus, number>;
  typeCounts: Record<VehicleTypeFilter, number>;
  brandCounts: Record<string, number>;
  waveCount: number;
}

interface QuickPatch {
  type?: string;
  brand?: string;
  q?: string;
}

export function FilterBar({ brands, totalCount, statusCounts, typeCounts, brandCounts, waveCount }: FilterBarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const typeParam = searchParams.get('type');
  const activeType: VehicleTypeFilter = VEHICLE_TYPE_TABS.some((t) => t.value === typeParam)
    ? (typeParam as VehicleTypeFilter)
    : 'all';
  const brandParam = searchParams.get('brand') ?? '';
  const activeBrand = brands.includes(brandParam) ? brandParam : '';
  const statusParam = searchParams.get('status');
  const activeStatus: VehicleStatus | 'all' = (VEHICLE_STATUS_ORDER as readonly string[]).includes(
    statusParam ?? '',
  )
    ? (statusParam as VehicleStatus)
    : 'all';
  const qParam = searchParams.get('q') ?? '';
  const isWaveQuery = activeType === 'motorcycle' && qParam.trim().toLowerCase() === 'wave';

  const [query, setQuery] = useState(qParam);

  // ซิงก์ช่องค้นหาเมื่อ URL เปลี่ยน (เช่น กดชิปด่วน กดล้างตัวกรอง หรือย้อนกลับ)
  useEffect(() => {
    setQuery(qParam);
  }, [qParam]);

  useEffect(() => {
    if (query.trim() === qParam) return;
    const timer = setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      const nextQuery = query.trim();
      if (nextQuery) params.set('q', nextQuery);
      else params.delete('q');
      const qs = params.toString();
      router.replace(qs ? `/?${qs}` : '/', { scroll: false });
    }, 400);
    return () => clearTimeout(timer);
  }, [query, qParam, searchParams, router]);

  function setParam(key: string, value: string | null) {
    const params = new URLSearchParams(searchParams.toString());
    if (!value || value === 'all') params.delete(key);
    else params.set(key, value);
    const qs = params.toString();
    router.replace(qs ? `/?${qs}` : '/', { scroll: false });
  }

  /** ใช้ชิปด่วน: เคลียร์ type/brand/q เดิมแล้วใส่ค่าใหม่ (คงสถานะที่กรองไว้) */
  function applyQuick(patch: QuickPatch | null) {
    const params = new URLSearchParams(searchParams.toString());
    params.delete('type');
    params.delete('brand');
    params.delete('q');
    if (patch?.type) params.set('type', patch.type);
    if (patch?.brand) params.set('brand', patch.brand);
    if (patch?.q) params.set('q', patch.q);
    setQuery(patch?.q ?? '');
    const qs = params.toString();
    router.replace(qs ? `/?${qs}` : '/', { scroll: false });
  }

  const hasActiveFilter =
    activeType !== 'all' || Boolean(activeBrand) || activeStatus !== 'all' || Boolean(qParam);

  function clearAll() {
    setQuery('');
    router.replace('/', { scroll: false });
  }

  // ชิปด่วนตามหมวดรถของวิทยาลัยฯ — แสดงเฉพาะหมวดที่มีรถในระบบจริง
  const quickChips: Array<{
    key: string;
    label: string;
    icon: LucideIcon;
    count: number;
    active: boolean;
    patch: QuickPatch | null;
  }> = [];

  if (typeCounts.van > 0) {
    quickChips.push({
      key: 'van',
      label: 'รถตู้',
      icon: BusFront,
      count: typeCounts.van,
      active: activeType === 'van',
      patch: { type: 'van' },
    });
  }
  const preferredBrands = ['Toyota', 'Honda', ...brands.filter((b) => b !== 'Toyota' && b !== 'Honda')];
  for (const brand of preferredBrands.filter((b) => brands.includes(b)).slice(0, 4)) {
    quickChips.push({
      key: `brand-${brand}`,
      label: brand,
      icon: brand === 'Honda' ? CarFront : Tag,
      count: brandCounts[brand] ?? 0,
      active: activeBrand === brand,
      patch: { brand },
    });
  }
  if (waveCount > 0) {
    quickChips.push({
      key: 'wave',
      label: 'Honda Wave',
      icon: Bike,
      count: waveCount,
      active: isWaveQuery,
      patch: { type: 'motorcycle', q: 'Wave' },
    });
  }

  return (
    <div className="matte-panel overflow-hidden p-3 sm:p-4">
      {/* ───── แถว 1: แท็บหมวดรถ (Segmented) + ช่องค้นหา ───── */}
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div
          className="scrollbar-thin -mx-1 flex gap-1 overflow-x-auto rounded-xl border border-matte-border bg-matte-canvas/60 p-1 xl:mx-0 xl:flex-wrap"
          role="group"
          aria-label="กรองตามประเภทรถ"
        >
          {VEHICLE_TYPE_TABS.map((tab) => {
            const active = activeType === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                aria-pressed={active}
                onClick={() => setParam('type', tab.value)}
                className={cn(
                  'inline-flex h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg border px-3.5 text-sm font-medium leading-normal transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60',
                  active
                    ? 'border-matte-gold/40 bg-[rgba(122,18,22,0.22)] text-matte-text-primary'
                    : 'border-transparent text-matte-text-secondary hover:bg-matte-elevated/60 hover:text-matte-text-primary',
                )}
              >
                {tab.label}
                <span
                  className={cn(
                    'rounded-md px-1.5 py-0.5 font-inter text-[11px] font-semibold leading-normal tabular-nums',
                    active ? 'bg-matte-canvas/80 text-matte-gold' : 'bg-matte-canvas/60 text-matte-text-muted',
                  )}
                >
                  {typeCounts[tab.value]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full xl:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-matte-text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="ค้นหาทะเบียนหรือรุ่นรถ..."
            aria-label="ค้นหาทะเบียนหรือรุ่นรถ"
            className="input-base pl-10 pr-10"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="ล้างคำค้นหา"
              className="absolute right-1.5 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-matte-text-muted transition-colors duration-200 hover:bg-matte-surface hover:text-matte-text-primary"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      {/* ───── แถว 2: ชิปด่วน (รถตู้ / Toyota / Honda / Honda Wave) + ยี่ห้อ + ล้างตัวกรอง ───── */}
      <div className="mt-3 flex flex-col gap-3 border-t border-matte-border pt-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="ตัวกรองด่วน">
          <span className="mr-1 text-xs font-medium leading-normal text-matte-text-secondary">เลือกด่วน</span>
          {quickChips.map((chip) => {
            const Icon = chip.icon;
            return (
              <button
                key={chip.key}
                type="button"
                aria-pressed={chip.active}
                onClick={() => applyQuick(chip.active ? null : chip.patch)}
                className={cn(
                  'inline-flex h-11 items-center gap-2 rounded-xl border px-3.5 text-xs font-medium leading-normal transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60',
                  chip.active
                    ? 'border-matte-gold/50 bg-matte-brand text-white'
                    : 'border-matte-border bg-matte-elevated/50 text-matte-text-secondary hover:border-matte-border-hover hover:bg-matte-elevated hover:text-matte-text-primary',
                )}
              >
                <Icon className={cn('h-3.5 w-3.5 shrink-0', chip.active && 'text-matte-gold')} aria-hidden="true" />
                {chip.label}
                {chip.count > 0 ? (
                  <span
                    className={cn(
                      'font-inter text-[11px] font-semibold tabular-nums',
                      chip.active ? 'text-matte-gold' : 'text-matte-text-secondary',
                    )}
                  >
                    {chip.count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <label htmlFor="brand-filter" className="sr-only">
            กรองตามยี่ห้อรถ
          </label>
          <select
            id="brand-filter"
            value={activeBrand}
            onChange={(event) => setParam('brand', event.target.value || null)}
            className="select-base sm:w-48"
          >
            <option value="">ทุกยี่ห้อ</option>
            {brands.map((brand) => (
              <option key={brand} value={brand}>
                {brand}
              </option>
            ))}
          </select>

          {hasActiveFilter ? (
            <button
              type="button"
              onClick={clearAll}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-matte-border bg-transparent px-3.5 text-xs font-medium text-matte-text-secondary transition-colors duration-200 hover:border-matte-border-hover hover:bg-matte-elevated/60 hover:text-matte-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              ล้างตัวกรอง
            </button>
          ) : null}
        </div>
      </div>

      {/* ───── แถว 3: แถบสถานะรถ (เขียว / ส้ม / แดง) พร้อมจำนวนคัน ───── */}
      <div className="mt-3 flex flex-col gap-2 border-t border-matte-border pt-3 xl:flex-row xl:items-center xl:justify-between">
        <div
          className="scrollbar-thin -mx-1 flex items-center gap-1.5 overflow-x-auto rounded-xl border border-matte-border/70 bg-matte-canvas/50 p-1.5 xl:mx-0 xl:flex-wrap"
          role="group"
          aria-label="กรองตามสถานะรถ"
        >
          <span className="shrink-0 px-2 text-xs font-medium leading-normal text-matte-text-muted">สถานะรถ</span>
          <button
            type="button"
            aria-pressed={activeStatus === 'all'}
            onClick={() => setParam('status', null)}
            className={cn(
              'inline-flex h-11 shrink-0 items-center gap-2 rounded-lg border px-3.5 text-xs font-medium leading-normal transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60',
              activeStatus === 'all'
                ? 'border-matte-gold/40 bg-[rgba(122,18,22,0.22)] text-matte-text-primary'
                : 'border-transparent text-matte-text-secondary hover:bg-matte-elevated/60 hover:text-matte-text-primary',
            )}
          >
            ทั้งหมด
            <span className="font-inter text-[11px] font-semibold tabular-nums text-matte-text-secondary">{totalCount}</span>
          </button>
          {VEHICLE_STATUS_ORDER.map((status) => {
            const tone = VEHICLE_STATUS_CONFIG[status];
            const active = activeStatus === status;
            return (
              <button
                key={status}
                type="button"
                aria-pressed={active}
                onClick={() => setParam('status', active ? null : status)}
                className={cn(
                  'inline-flex h-11 shrink-0 items-center gap-2 rounded-lg border border-matte-border px-3.5 text-xs font-medium leading-normal transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60',
                  !active && 'hover:bg-matte-elevated/60 hover:text-matte-text-primary',
                )}
                style={active ? toneSelectedStyle(tone) : undefined}
              >
                <StatusDot tone={tone} pulse={false} />
                {tone.shortLabel}
                <span className="font-inter text-[11px] font-semibold tabular-nums text-matte-text-secondary">{statusCounts[status]}</span>
              </button>
            );
          })}
        </div>

        <p className="text-[11px] leading-relaxed text-matte-text-secondary">
          สีเขียว = ว่างพร้อมจอง · สีส้ม = มีคนใช้งานอยู่ · สีแดง = ซ่อมแซม
        </p>
      </div>
    </div>
  );
}