'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Bike,
  CarFront,
  CircleCheckBig,
  Navigation,
  Pencil,
  Plus,
  QrCode,
  Search,
  SearchX,
  Trash2,
  TriangleAlert,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import {
  StatusDot,
  StatusTopBar,
  VehicleStatusBadge,
  toneSelectedStyle,
  toneStyle,
} from '@/components/ui/StatusBadge';
import { useToast } from '@/components/ui/Toast';
import {
  DOC_EXPIRY_CONFIG,
  getVehicleDocumentChecks,
  VEHICLE_STATUS_CONFIG,
  VEHICLE_STATUS_ORDER,
  VEHICLE_SUBTYPE_CONFIG,
} from '@/lib/status-config';
import { formatNumber } from '@/lib/date';
import type {
  VehicleGroup,
  VehicleStatus,
  VehicleView,
} from '@/lib/types';
import { cn } from '@/lib/utils';
import { QuickStatusSwitcher } from './QuickStatusSwitcher';
import { VehicleFormModal } from './VehicleFormModal';
import { VehicleQrModal } from './VehicleQrModal';

type StatusFilter = 'ALL' | VehicleStatus;

const TABLE_ACTION_BUTTON =
  'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-matte-border bg-matte-elevated text-matte-text-secondary transition-colors hover:border-matte-border-hover hover:text-matte-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60 disabled:cursor-not-allowed disabled:opacity-50';

function specLines(vehicle: VehicleView): { line1: string; line2: string } {
  if (vehicle.group === 'CAR') {
    return {
      line1: `${vehicle.seats ?? '-'} ที่นั่ง · ${vehicle.transmission || 'ไม่ระบุเกียร์'} · ${vehicle.fuelType || 'ไม่ระบุเชื้อเพลิง'}`,
      line2: `ไมล์ ${formatNumber(vehicle.mileage)} กม.${vehicle.needDriverAvailable ? ' · มีบริการพนักงานขับรถ' : ''}`,
    };
  }
  return {
    line1: `${vehicle.cc ?? '-'} ซีซี · หมวกกันน็อก ${vehicle.helmets ?? 0} ใบ · ${vehicle.fuelType || 'ไม่ระบุเชื้อเพลิง'}`,
    line2: `ไมล์ ${formatNumber(vehicle.mileage)} กม. · ไม่มีบริการพนักงานขับรถ`,
  };
}

function MiniStat({
  icon: Icon,
  label,
  value,
  tone,
  active,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  tone?: { color: string; bg: string; border: string; text: string };
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'group matte-panel relative flex items-center gap-3 overflow-hidden p-4 text-left transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-matte-border-hover hover:bg-[#282C31] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60',
        active && 'border-matte-border-hover bg-matte-elevated ring-1 ring-matte-border-hover',
      )}
    >
      {tone ? (
        <span
          className="absolute inset-y-0 left-0 w-[3px]"
          style={{ backgroundColor: tone.color }}
          aria-hidden="true"
        />
      ) : null}
      <span
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-transform duration-200 ease-out group-hover:scale-105"
        style={
          tone
            ? { backgroundColor: tone.bg, borderColor: tone.border, color: tone.text }
            : {
                backgroundColor: 'var(--matte-elevated)',
                borderColor: 'var(--matte-border)',
                color: 'var(--matte-text-secondary)',
              }
        }
      >
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="truncate text-xs leading-normal text-matte-text-secondary">{label}</p>
        <p className="mt-0.5 font-inter text-2xl font-semibold leading-none tabular-nums text-matte-text-primary">
          {value}
          <span className="ml-1.5 font-sans text-xs font-normal text-matte-text-muted">คัน</span>
        </p>
      </div>
    </button>
  );
}

export function VehicleManager({
  initialVehicles,
  group,
}: {
  initialVehicles: VehicleView[];
  group: VehicleGroup;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const isCar = group === 'CAR';

  const [vehicles, setVehicles] = useState<VehicleView[]>(initialVehicles);
  useEffect(() => {
    setVehicles(initialVehicles);
  }, [initialVehicles]);

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [formState, setFormState] = useState<{
    open: boolean;
    mode: 'create' | 'edit';
    vehicle: VehicleView | null;
  }>({ open: false, mode: 'create', vehicle: null });
  const [deleteTarget, setDeleteTarget] = useState<VehicleView | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [qrTarget, setQrTarget] = useState<VehicleView | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const counts = useMemo(() => {
    const result: Record<VehicleStatus, number> = { AVAILABLE: 0, IN_USE: 0, MAINTENANCE: 0 };
    for (const vehicle of vehicles) result[vehicle.status] += 1;
    return result;
  }, [vehicles]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return vehicles.filter((vehicle) => {
      if (statusFilter !== 'ALL' && vehicle.status !== statusFilter) return false;
      if (!q) return true;
      const haystack = `${vehicle.name} ${vehicle.brand} ${vehicle.model} ${vehicle.plateNumber} ${vehicle.code}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [vehicles, query, statusFilter]);

  const groupIcon = isCar ? CarFront : Bike;
  const title = isCar ? 'จัดการรถยนต์' : 'จัดการรถมอเตอร์ไซค์';
  const description = isCar
    ? 'เพิ่ม แก้ไข ลบข้อมูลรถตู้ รถเก๋ง Honda และรถกระบะ Toyota พร้อมเปลี่ยนสถานะสีได้ทันที 1 คลิก'
    : 'เพิ่ม แก้ไข ลบข้อมูล Honda Wave และรถจักรยานยนต์ส่วนกลาง พร้อมเปลี่ยนสถานะสีได้ทันที 1 คลิก';
  const addLabel = isCar ? 'เพิ่มรถยนต์' : 'เพิ่มรถมอเตอร์ไซค์';

  function openCreate() {
    setFormState({ open: true, mode: 'create', vehicle: null });
  }

  function openEdit(vehicle: VehicleView) {
    setFormState({ open: true, mode: 'edit', vehicle });
  }

  function closeForm() {
    setFormState((prev) => ({ ...prev, open: false }));
  }

  function handleSaved(saved: VehicleView) {
    const wasCreate = formState.mode === 'create';
    setVehicles((prev) =>
      wasCreate ? [...prev, saved].sort((a, b) => a.code.localeCompare(b.code)) : prev.map((v) => (v.id === saved.id ? saved : v)),
    );
    setFormState((prev) => ({ ...prev, open: false }));
    showToast(
      wasCreate ? `เพิ่ม ${saved.name} (${saved.code}) เข้าระบบเรียบร้อยแล้ว` : `บันทึกการแก้ไข ${saved.name} เรียบร้อยแล้ว`,
      'success',
    );
    router.refresh();
  }

  async function handleStatusChange(vehicle: VehicleView, nextStatus: VehicleStatus) {
    if (busyId) return;
    setBusyId(vehicle.id);
    try {
      const response = await fetch(`/api/vehicles/${vehicle.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = (await response.json().catch(() => null)) as
        | { vehicle?: VehicleView; error?: string }
        | null;
      if (!response.ok || !data?.vehicle) {
        showToast(data?.error ?? 'เปลี่ยนสถานะรถไม่สำเร็จ', 'error');
        return;
      }
      const updated = data.vehicle;
      setVehicles((prev) => prev.map((v) => (v.id === updated.id ? updated : v)));
      const tone = VEHICLE_STATUS_CONFIG[nextStatus];
      showToast(`เปลี่ยนสถานะ ${updated.name} เป็น “${tone.label}” เรียบร้อยแล้ว`, 'success');
      router.refresh();
    } catch {
      showToast('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่อีกครั้ง', 'error');
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete() {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      const response = await fetch(`/api/vehicles/${deleteTarget.id}`, { method: 'DELETE' });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setDeleteError(data?.error ?? 'ไม่สามารถลบรถคันนี้ได้');
        return;
      }
      const removedName = deleteTarget.name;
      setVehicles((prev) => prev.filter((v) => v.id !== deleteTarget.id));
      setDeleteTarget(null);
      showToast(`ลบ ${removedName} ออกจากระบบเรียบร้อยแล้ว`, 'success');
      router.refresh();
    } catch {
      setDeleteError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setDeleting(false);
    }
  }

  const hasFilters = Boolean(query.trim()) || statusFilter !== 'ALL';

  return (
    <div>
      <PageHeader
        eyebrow="Fleet Management"
        icon={groupIcon}
        title={title}
        description={description}
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            {addLabel}
          </Button>
        }
      />

      {/* สรุปจำนวนตามสถานะ (คลิกเพื่อกรองได้ทันที) */}
      <section aria-label="สรุปสถานะรถ" className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <MiniStat
          icon={groupIcon}
          label={isCar ? 'รถยนต์ทั้งหมด' : 'รถมอเตอร์ไซค์ทั้งหมด'}
          value={vehicles.length}
          active={statusFilter === 'ALL'}
          onClick={() => setStatusFilter('ALL')}
        />
        {VEHICLE_STATUS_ORDER.map((status) => {
          const tone = VEHICLE_STATUS_CONFIG[status];
          const icon = status === 'AVAILABLE' ? CircleCheckBig : status === 'IN_USE' ? Navigation : TriangleAlert;
          return (
            <MiniStat
              key={status}
              icon={icon}
              label={tone.label}
              value={counts[status]}
              tone={tone}
              active={statusFilter === status}
              onClick={() => setStatusFilter((prev) => (prev === status ? 'ALL' : status))}
            />
          );
        })}
      </section>

      {/* ค้นหาและกรอง */}
      <div className="matte-panel mb-4 flex flex-col gap-3 p-3 sm:p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-sm">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-matte-text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="ค้นหาชื่อรถ ทะเบียน หรือรหัสรถ..."
            aria-label="ค้นหารถ"
            className="input-base pl-10"
          />
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div
            role="group"
            aria-label="กรองตามสถานะรถ"
            className="scrollbar-thin flex gap-1 overflow-x-auto rounded-xl border border-matte-border bg-matte-canvas/60 p-1"
          >
            <button
              type="button"
              aria-pressed={statusFilter === 'ALL'}
              onClick={() => setStatusFilter('ALL')}
              className={cn(
                'inline-flex h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3.5 text-xs font-medium leading-normal transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60',
                statusFilter === 'ALL'
                  ? 'border-matte-border-hover bg-matte-elevated text-matte-text-primary'
                  : 'border-transparent text-matte-text-secondary hover:bg-matte-elevated/60 hover:text-matte-text-primary',
              )}
            >
              ทั้งหมด
              <span className="font-inter text-[11px] font-semibold tabular-nums text-matte-text-muted">
                {vehicles.length}
              </span>
            </button>
            {VEHICLE_STATUS_ORDER.map((status) => {
              const tone = VEHICLE_STATUS_CONFIG[status];
              const active = statusFilter === status;
              return (
                <button
                  key={status}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStatusFilter(active ? 'ALL' : status)}
                  className={cn(
                    'inline-flex h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3.5 text-xs font-medium leading-normal transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60',
                    !active &&
                      'border-transparent text-matte-text-secondary hover:bg-matte-elevated/60 hover:text-matte-text-primary',
                  )}
                  style={active ? toneSelectedStyle(tone) : undefined}
                >
                  <StatusDot tone={tone} pulse={false} />
                  {tone.label}
                  <span className="font-inter text-[11px] font-semibold tabular-nums">{counts[status]}</span>
                </button>
              );
            })}
          </div>
          <span className="inline-flex h-11 items-center justify-center rounded-xl border border-matte-border bg-matte-canvas/50 px-3.5 text-xs leading-normal tabular-nums text-matte-text-secondary">
            แสดง {filtered.length} / {vehicles.length} คัน
          </span>
        </div>
      </div>

      {vehicles.length === 0 ? (
        <EmptyState
          icon={groupIcon}
          title={isCar ? 'ยังไม่มีข้อมูลรถยนต์ในระบบ' : 'ยังไม่มีข้อมูลรถมอเตอร์ไซค์ในระบบ'}
          description="เริ่มต้นด้วยการเพิ่มรถคันแรกของวิทยาลัยฯ พร้อมกำหนดทะเบียน สเปก และสถานะการใช้งาน"
          action={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              {addLabel}
            </Button>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="ไม่พบรถที่ตรงกับเงื่อนไข"
          description="ลองค้นหาด้วยคำอื่น หรือเปลี่ยนตัวกรองสถานะเพื่อดูรถเพิ่มเติม"
          action={
            <Button
              variant="outline"
              onClick={() => {
                setQuery('');
                setStatusFilter('ALL');
              }}
            >
              ล้างตัวกรอง
            </Button>
          }
        />
      ) : (
        <>
          {/* ตารางสำหรับเดสก์ท็อป */}
          <div className="matte-panel hidden overflow-hidden lg:block">
            <div className="scrollbar-thin overflow-x-auto">
              <table className="w-full min-w-[1080px] border-collapse text-sm">
                <caption className="sr-only">{title}</caption>
                <thead className="border-b border-matte-border bg-matte-canvas/40">
                  <tr>
                    <th scope="col" className="table-th">
                      รถ
                    </th>
                    <th scope="col" className="table-th">
                      ทะเบียนรถ
                    </th>
                    <th scope="col" className="table-th">
                      สเปกและเลขไมล์
                    </th>
                    <th scope="col" className="table-th">
                      สถานะ (คลิกเพื่อเปลี่ยน)
                    </th>
                    <th scope="col" className="table-th text-right">
                      จัดการ
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-matte-border">
                  {filtered.map((vehicle) => {
                    const specs = specLines(vehicle);
                    const docCheck = getVehicleDocumentChecks(vehicle);
                    const docTone =
                      docCheck.worstStatus === 'EXPIRED'
                        ? DOC_EXPIRY_CONFIG.EXPIRED
                        : docCheck.worstStatus === 'EXPIRING_SOON'
                          ? DOC_EXPIRY_CONFIG.EXPIRING_SOON
                          : null;
                    return (
                      <tr key={vehicle.id} className="transition-colors hover:bg-matte-elevated/25">
                        <td className="table-td">
                          <div className="flex items-center gap-3">
                            <div className="h-14 w-[88px] shrink-0 overflow-hidden rounded-xl border border-matte-border bg-matte-elevated">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={vehicle.imageUrl || '/vehicles/placeholder.svg'}
                                alt=""
                                className={cn(
                                  'h-full w-full object-cover',
                                  vehicle.status === 'MAINTENANCE' && 'opacity-75 grayscale-[30%]',
                                )}
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="max-w-[220px] truncate text-sm font-semibold leading-normal text-matte-text-primary">
                                {vehicle.name}
                              </p>
                              <p className="mt-1 text-xs leading-normal text-matte-text-secondary">
                                <span className="font-inter tabular-nums">{vehicle.code}</span>
                                {' · '}
                                {VEHICLE_SUBTYPE_CONFIG[vehicle.subType].shortLabel}
                              </p>
                              {docTone ? (
                                <span
                                  className="mt-1 inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium"
                                  style={toneStyle(docTone)}
                                >
                                  เอกสาร{docTone.label}
                                </span>
                              ) : null}
                            </div>
                          </div>
                        </td>
                        <td className="table-td">
                          <span className="inline-flex items-center whitespace-nowrap rounded-lg border border-matte-border bg-matte-elevated px-2.5 py-1 text-xs font-medium leading-normal tabular-nums text-matte-text-primary">
                            {vehicle.plateNumber}
                          </span>
                        </td>
                        <td className="table-td">
                          <p className="whitespace-nowrap text-xs leading-normal text-matte-text-primary">{specs.line1}</p>
                          <p className="mt-1 whitespace-nowrap text-xs leading-normal tabular-nums text-matte-text-secondary">
                            {specs.line2}
                          </p>
                        </td>
                        <td className="table-td">
                          <QuickStatusSwitcher
                            value={vehicle.status}
                            loading={busyId === vehicle.id}
                            disabled={Boolean(busyId) && busyId !== vehicle.id}
                            onChange={(next) => handleStatusChange(vehicle, next)}
                          />
                        </td>
                        <td className="table-td">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setQrTarget(vehicle)}
                              aria-label={`QR Code ${vehicle.name}`}
                              title="ดู QR Code ประจำรถ"
                              className={TABLE_ACTION_BUTTON}
                            >
                              <QrCode className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEdit(vehicle)}
                              aria-label={`แก้ไข ${vehicle.name}`}
                              title="แก้ไขข้อมูลรถ"
                              className={TABLE_ACTION_BUTTON}
                            >
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDeleteError(null);
                                setDeleteTarget(vehicle);
                              }}
                              aria-label={`ลบ ${vehicle.name}`}
                              title="ลบรถคันนี้"
                              className={cn(TABLE_ACTION_BUTTON, 'hover:border-[rgba(239,68,68,0.45)] hover:text-[#F87171]')}
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="border-t border-matte-border px-4 py-3 text-xs leading-relaxed text-matte-text-muted">
              การเปลี่ยนสถานะสีมีผลกับหน้าเว็บผู้ใช้งานทันที — สถานะ “ซ่อมแซม” จะล็อกการจองใหม่โดยอัตโนมัติ
            </p>
          </div>

          {/* การ์ดสำหรับมือถือ/แท็บเล็ต */}
          <div className="space-y-3 lg:hidden">
            {filtered.map((vehicle) => {
              const specs = specLines(vehicle);
              return (
                <article
                  key={vehicle.id}
                  className="matte-card-interactive matte-panel overflow-hidden hover:border-matte-border-hover"
                >
                  <StatusTopBar tone={VEHICLE_STATUS_CONFIG[vehicle.status]} />
                  <div className="p-3">
                    {/* รูปรถแบบ Image-led + ป้ายสถานะ/ป้ายทะเบียนลอยบนรูป */}
                    <div className="relative aspect-[16/10] overflow-hidden rounded-xl border border-matte-border bg-matte-elevated">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={vehicle.imageUrl || '/vehicles/placeholder.svg'}
                        alt=""
                        className={cn(
                          'h-full w-full object-cover',
                          vehicle.status === 'MAINTENANCE' && 'opacity-75 grayscale-[30%]',
                        )}
                      />
                      <div
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#141619]/88 via-[#141619]/12 to-transparent"
                        aria-hidden="true"
                      />
                      <span className="absolute left-3 top-3">
                        <VehicleStatusBadge status={vehicle.status} />
                      </span>
                      <span className="plate-badge absolute bottom-3 left-3">{vehicle.plateNumber}</span>
                      <span className="absolute bottom-3 right-3 font-inter text-[11px] font-semibold leading-normal tabular-nums text-matte-text-primary/80">
                        {vehicle.code}
                      </span>
                    </div>

                    <div className="px-1 pb-1 pt-3.5">
                      <p className="text-[11px] font-medium uppercase leading-normal tracking-[0.12em] text-matte-text-muted">
                        {vehicle.brand} · {VEHICLE_SUBTYPE_CONFIG[vehicle.subType].shortLabel}
                      </p>
                      <p className="mt-1 text-base font-semibold leading-normal text-matte-text-primary">
                        {vehicle.name}
                      </p>

                      <div className="mt-3 rounded-xl border border-matte-border bg-matte-canvas/50 px-3.5 py-3">
                        <p className="text-xs leading-relaxed text-matte-text-primary">{specs.line1}</p>
                        <p className="mt-1 text-xs leading-relaxed tabular-nums text-matte-text-secondary">
                          {specs.line2}
                        </p>
                      </div>

                      <div className="mt-4">
                        <p className="mb-2 flex flex-wrap items-center gap-2 text-xs font-medium leading-normal text-matte-text-secondary">
                          <StatusDot tone={VEHICLE_STATUS_CONFIG[vehicle.status]} pulse={false} />
                          สถานะปัจจุบัน: {VEHICLE_STATUS_CONFIG[vehicle.status].label}
                          <span className="font-normal text-matte-text-muted">(แตะเพื่อเปลี่ยน)</span>
                        </p>
                        <QuickStatusSwitcher
                          fullWidth
                          value={vehicle.status}
                          loading={busyId === vehicle.id}
                          disabled={Boolean(busyId) && busyId !== vehicle.id}
                          onChange={(next) => handleStatusChange(vehicle, next)}
                        />
                      </div>

                      <div className="mt-4 grid grid-cols-3 gap-2">
                        <Button variant="outline" onClick={() => setQrTarget(vehicle)}>
                          <QrCode className="h-4 w-4" aria-hidden="true" />
                          QR Code
                        </Button>
                        <Button variant="outline" onClick={() => openEdit(vehicle)}>
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                          แก้ไข
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => {
                            setDeleteError(null);
                            setDeleteTarget(vehicle);
                          }}
                          style={toneStyle(VEHICLE_STATUS_CONFIG.MAINTENANCE)}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                          ลบ
                        </Button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
            {hasFilters ? (
              <p className="text-center text-xs leading-relaxed text-matte-text-muted">
                แสดง {filtered.length} จาก {vehicles.length} คันตามตัวกรองที่เลือก
              </p>
            ) : null}
          </div>
        </>
      )}

      {/* Modal เพิ่ม/แก้ไขรถ */}
      <VehicleFormModal
        open={formState.open}
        onClose={closeForm}
        mode={formState.mode}
        group={group}
        vehicle={formState.vehicle}
        onSaved={handleSaved}
      />

      {/* Modal QR Code รายคัน */}
      <VehicleQrModal vehicle={qrTarget} onClose={() => setQrTarget(null)} />

      {/* Modal ยืนยันการลบ */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleting) {
            setDeleteTarget(null);
            setDeleteError(null);
          }
        }}
        title="ยืนยันการลบรถออกจากระบบ"
        description="การลบไม่สามารถย้อนกลับได้ กรุณาตรวจสอบข้อมูลรถก่อนยืนยัน"
        size="sm"
        preventClose={deleting}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => {
                setDeleteTarget(null);
                setDeleteError(null);
              }}
              disabled={deleting}
            >
              ยกเลิก
            </Button>
            <Button
              variant="outline"
              loading={deleting}
              onClick={handleDelete}
              style={toneStyle(VEHICLE_STATUS_CONFIG.MAINTENANCE)}
            >
              {!deleting ? <Trash2 className="h-4 w-4" aria-hidden="true" /> : null}
              ลบรถคันนี้
            </Button>
          </>
        }
      >
        {deleteTarget ? (
          <div className="space-y-4">
            {deleteError ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm leading-relaxed"
                style={toneStyle(VEHICLE_STATUS_CONFIG.MAINTENANCE)}
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <p>{deleteError}</p>
              </div>
            ) : null}

            <div className="flex items-center gap-3 rounded-xl border border-matte-border bg-matte-elevated p-3">
              <div className="h-16 w-24 shrink-0 overflow-hidden rounded-lg border border-matte-border bg-matte-canvas">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={deleteTarget.imageUrl || '/vehicles/placeholder.svg'}
                  alt=""
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold leading-normal text-matte-text-primary">{deleteTarget.name}</p>
                <p className="mt-1 text-xs leading-normal tabular-nums text-matte-text-secondary">
                  {deleteTarget.plateNumber} · {deleteTarget.code}
                </p>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-matte-text-secondary">
              หากรถคันนี้มีประวัติการจองหรือประวัติการซ่อมบำรุงอยู่ในระบบ ระบบจะไม่อนุญาตให้ลบ
              เพื่อรักษาข้อมูลย้อนหลังของวิทยาลัยฯ
            </p>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
