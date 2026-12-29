'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Banknote,
  CalendarClock,
  CheckCircle2,
  CircleCheckBig,
  ClipboardList,
  Plus,
  Wrench,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import {
  StatusTopBar,
  toneStyle,
} from '@/components/ui/StatusBadge';
import { useToast } from '@/components/ui/Toast';
import { VEHICLE_STATUS_CONFIG } from '@/lib/status-config';
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatNumber,
} from '@/lib/date';
import type { MaintenanceView, VehicleView } from '@/lib/types';
import { cn } from '@/lib/utils';
import { ServiceAlertBanner } from './ServiceAlertBanner';

type TabFilter = 'OPEN' | 'RESOLVED' | 'ALL';

const TABS: Array<{ value: TabFilter; label: string }> = [
  { value: 'OPEN', label: 'กำลังซ่อม' },
  { value: 'RESOLVED', label: 'ปิดงานแล้ว' },
  { value: 'ALL', label: 'ทั้งหมด' },
];

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1.5 text-xs leading-relaxed text-[#F87171]">{message}</p>;
}

function StatCard({
  icon: Icon,
  label,
  value,
  helper,
  tone,
}: {
  icon: typeof Wrench;
  label: string;
  value: string;
  helper: string;
  tone?: { bg: string; border: string; text: string };
}) {
  return (
    <div className="matte-panel flex items-start gap-3 p-4">
      <span
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border"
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
        <p className="text-xs leading-normal text-matte-text-secondary">{label}</p>
        <p className="mt-1 font-inter text-2xl font-semibold leading-none tabular-nums text-matte-text-primary">
          {value}
        </p>
        <p className="mt-1.5 text-[11px] leading-relaxed text-matte-text-muted">{helper}</p>
      </div>
    </div>
  );
}

export function MaintenanceManager({
  initialLogs,
  vehicles,
  initialVehicleId,
}: {
  initialLogs: MaintenanceView[];
  vehicles: VehicleView[];
  initialVehicleId?: string;
}) {
  const router = useRouter();
  const { showToast } = useToast();

  const [logs, setLogs] = useState<MaintenanceView[]>(initialLogs);
  useEffect(() => {
    setLogs(initialLogs);
  }, [initialLogs]);

  const [tab, setTab] = useState<TabFilter>('OPEN');
  const [busyId, setBusyId] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({ vehicleId: '', issueTitle: '', description: '', cost: '' });
  const [createErrors, setCreateErrors] = useState<Record<string, string>>({});
  const [createSubmitting, setCreateSubmitting] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const [resolveTarget, setResolveTarget] = useState<MaintenanceView | null>(null);
  const [resolveCost, setResolveCost] = useState('');
  const [resetServiceMileage, setResetServiceMileage] = useState(false);
  const [resolveSubmitting, setResolveSubmitting] = useState(false);
  const [resolveError, setResolveError] = useState<string | null>(null);

  const openLogs = useMemo(() => logs.filter((log) => !log.isResolved), [logs]);
  const resolvedLogs = useMemo(() => logs.filter((log) => log.isResolved), [logs]);
  const totalCost = useMemo(
    () => logs.reduce((sum, log) => sum + (log.cost ?? 0), 0),
    [logs],
  );

  const visibleLogs = useMemo(() => {
    if (tab === 'OPEN') return openLogs;
    if (tab === 'RESOLVED') return resolvedLogs;
    return logs;
  }, [tab, logs, openLogs, resolvedLogs]);

  // ตัวเลือกรถ เรียงตามรหัส และไม่แสดงรถที่กำลังซ่อมอยู่แล้ว
  const vehicleOptions = useMemo(() => {
    const openVehicleIds = new Set(openLogs.map((log) => log.vehicleId));
    return vehicles.filter((vehicle) => !openVehicleIds.has(vehicle.id));
  }, [vehicles, openLogs]);

  function resetCreate() {
    setCreateForm({ vehicleId: '', issueTitle: '', description: '', cost: '' });
    setCreateErrors({});
    setCreateError(null);
    setCreateSubmitting(false);
  }

  function openCreateForVehicle(vehicle?: VehicleView) {
    setCreateForm({
      vehicleId: vehicle?.id ?? '',
      issueTitle: vehicle ? 'เช็คระยะตามรอบบำรุงรักษา' : '',
      description: vehicle
        ? `ตรวจเช็กและบำรุงรักษาตามรอบที่เลขไมล์ ${formatNumber(vehicle.mileage)} กม. (เปลี่ยนถ่ายน้ำมันเครื่องและตรวจเช็กสภาพทั่วไป)`
        : '',
      cost: '',
    });
    setCreateErrors({});
    setCreateError(null);
    setCreateSubmitting(false);
    setCreateOpen(true);
  }

  function openCreate() {
    resetCreate();
    setCreateOpen(true);
  }

  useEffect(() => {
    if (!initialVehicleId) return;
    const match = vehicles.find((v) => v.id === initialVehicleId);
    const hasOpen = openLogs.some((log) => log.vehicleId === initialVehicleId);
    if (match && !hasOpen) {
      openCreateForVehicle(match);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialVehicleId]);

  function closeCreate() {
    if (createSubmitting) return;
    setCreateOpen(false);
  }

  async function submitCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (createSubmitting) return;

    const errors: Record<string, string> = {};
    if (!createForm.vehicleId) errors.vehicleId = 'กรุณาเลือกรถที่ต้องการแจ้งซ่อม';
    if (createForm.issueTitle.trim().length < 2) errors.issueTitle = 'กรุณาระบุหัวข้อการซ่อม';
    if (createForm.description.trim().length < 5) errors.description = 'กรุณาอธิบายอาการให้ละเอียดขึ้น';
    const costText = createForm.cost.trim();
    let cost: number | null = null;
    if (costText) {
      const parsed = Number(costText);
      if (!Number.isFinite(parsed) || parsed < 0) errors.cost = 'ค่าใช้จ่ายต้องไม่ติดลบ';
      else cost = parsed;
    }
    if (Object.keys(errors).length > 0) {
      setCreateErrors(errors);
      return;
    }

    setCreateSubmitting(true);
    setCreateError(null);
    try {
      const response = await fetch('/api/maintenance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vehicleId: createForm.vehicleId,
          issueTitle: createForm.issueTitle.trim(),
          description: createForm.description.trim(),
          cost,
        }),
      });
      const data = (await response.json().catch(() => null)) as
        | { log?: MaintenanceView; error?: string; fieldErrors?: Record<string, string[]> }
        | null;
      if (!response.ok || !data?.log) {
        if (data?.fieldErrors) {
          const mapped: Record<string, string> = {};
          for (const [key, messages] of Object.entries(data.fieldErrors)) {
            if (messages?.[0]) mapped[key] = messages[0];
          }
          setCreateErrors(mapped);
        }
        setCreateError(data?.error ?? 'ไม่สามารถบันทึกการแจ้งซ่อมได้ กรุณาลองใหม่อีกครั้ง');
        return;
      }
      const created = data.log;
      setLogs((prev) => [created, ...prev]);
      setCreateOpen(false);
      setTab('OPEN');
      showToast(`แจ้งซ่อม ${created.vehicle?.name ?? ''} เรียบร้อยแล้ว — สถานะรถเปลี่ยนเป็น “ซ่อมแซม”`, 'success');
      router.refresh();
    } catch {
      setCreateError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setCreateSubmitting(false);
    }
  }

  function openResolve(log: MaintenanceView) {
    setResolveTarget(log);
    setResolveCost(log.cost !== null ? String(log.cost) : '');
    setResetServiceMileage(log.issueTitle.includes('เช็คระยะ'));
    setResolveError(null);
  }

  async function submitResolve() {
    if (!resolveTarget || resolveSubmitting) return;
    const costText = resolveCost.trim();
    let cost: number | null = null;
    if (costText) {
      const parsed = Number(costText);
      if (!Number.isFinite(parsed) || parsed < 0) {
        setResolveError('ค่าใช้จ่ายต้องเป็นตัวเลขตั้งแต่ 0 ขึ้นไป');
        return;
      }
      cost = parsed;
    }

    setResolveSubmitting(true);
    setResolveError(null);
    try {
      const response = await fetch(`/api/maintenance/${resolveTarget.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cost, resetServiceMileage }),
      });
      const data = (await response.json().catch(() => null)) as
        | { log?: MaintenanceView; error?: string }
        | null;
      if (!response.ok || !data?.log) {
        setResolveError(data?.error ?? 'ไม่สามารถปิดงานซ่อมได้ กรุณาลองใหม่อีกครั้ง');
        return;
      }
      const updated = data.log;
      setLogs((prev) => prev.map((log) => (log.id === updated.id ? updated : log)));
      setResolveTarget(null);
      showToast(`ปิดงานซ่อม ${updated.vehicle?.name ?? ''} เรียบร้อยแล้ว — รถกลับมาพร้อมให้บริการ`, 'success');
      router.refresh();
    } catch {
      setResolveError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setResolveSubmitting(false);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Maintenance Log"
        icon={Wrench}
        title="บันทึกการซ่อมแซม"
        description="แจ้งซ่อมเพื่อเปลี่ยนสถานะรถเป็นสีแดงโดยอัตโนมัติ และปิดงานซ่อมเมื่อซ่อมเสร็จเพื่อคืนสถานะให้พร้อมใช้งาน"
        actions={
          <Button onClick={openCreate} disabled={vehicleOptions.length === 0 && vehicles.length > 0}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            แจ้งซ่อมรถ
          </Button>
        }
      />

      <section aria-label="สรุปงานซ่อม" className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={Wrench}
          label="งานซ่อมที่เปิดอยู่"
          value={String(openLogs.length)}
          helper="รถที่ถูกตั้งสถานะเป็นซ่อมแซม"
          tone={VEHICLE_STATUS_CONFIG.MAINTENANCE}
        />
        <StatCard
          icon={CircleCheckBig}
          label="ปิดงานแล้ว"
          value={String(resolvedLogs.length)}
          helper="ประวัติงานซ่อมที่เสร็จสิ้น"
        />
        <StatCard
          icon={Banknote}
          label="ค่าใช้จ่ายรวม"
          value={formatCurrency(totalCost)}
          helper="รวมทุกงานซ่อมที่บันทึกไว้"
        />
        <StatCard
          icon={ClipboardList}
          label="รายการทั้งหมด"
          value={String(logs.length)}
          helper="ประวัติการซ่อมบำรุงในระบบ"
        />
      </section>

      <ServiceAlertBanner
        vehicles={vehicles}
        onOpenMaintenance={(vehicle) => {
          const alreadyOpen = openLogs.some((log) => log.vehicleId === vehicle.id);
          if (alreadyOpen) {
            showToast(`${vehicle.name} มีใบแจ้งซ่อมที่เปิดอยู่แล้ว`, 'info');
            setTab('OPEN');
            return;
          }
          openCreateForVehicle(vehicle);
        }}
      />

      {/* แท็บสถานะ */}
      <div className="matte-panel mb-4 p-3 sm:p-4">
        <div
          className="scrollbar-thin -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1"
          role="group"
          aria-label="กรองตามสถานะงานซ่อม"
        >
          {TABS.map((item) => {
            const active = tab === item.value;
            const count =
              item.value === 'OPEN' ? openLogs.length : item.value === 'RESOLVED' ? resolvedLogs.length : logs.length;
            return (
              <button
                key={item.value}
                type="button"
                aria-pressed={active}
                onClick={() => setTab(item.value)}
                className={cn(
                  'inline-flex h-11 shrink-0 items-center gap-2 rounded-xl border px-3.5 text-sm font-medium leading-normal transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60',
                  active
                    ? 'border-matte-border-hover bg-matte-elevated text-matte-text-primary'
                    : 'border-transparent text-matte-text-secondary hover:bg-matte-elevated/60 hover:text-matte-text-primary',
                )}
              >
                {item.label}
                <span className="font-inter text-xs tabular-nums text-matte-text-muted">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {visibleLogs.length === 0 ? (
        <EmptyState
          icon={tab === 'OPEN' ? CircleCheckBig : Wrench}
          title={
            tab === 'OPEN'
              ? 'ไม่มีงานซ่อมที่เปิดอยู่ในขณะนี้'
              : tab === 'RESOLVED'
                ? 'ยังไม่มีประวัติงานซ่อมที่ปิดแล้ว'
                : 'ยังไม่มีบันทึกการซ่อมบำรุงในระบบ'
          }
          description={
            tab === 'OPEN'
              ? 'ยานพาหนะทุกคันพร้อมใช้งาน หากพบปัญหาสามารถกด “แจ้งซ่อมรถ” เพื่อเริ่มบันทึกงานซ่อมได้'
              : 'เมื่อมีการแจ้งซ่อมและปิดงานซ่อม รายการจะแสดงที่นี่พร้อมค่าใช้จ่ายและวันที่ดำเนินการ'
          }
          action={
            tab === 'OPEN' && vehicleOptions.length > 0 ? (
              <Button onClick={openCreate}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                แจ้งซ่อมรถ
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {visibleLogs.map((log) => {
            const vehicle = log.vehicle;
            const isOpen = !log.isResolved;
            const busy = busyId === log.id;
            return (
              <article
                key={log.id}
                className="overflow-hidden rounded-2xl border border-matte-border bg-matte-surface"
              >
                <StatusTopBar
                  tone={isOpen ? VEHICLE_STATUS_CONFIG.MAINTENANCE : VEHICLE_STATUS_CONFIG.AVAILABLE}
                />
                <div className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex min-w-0 items-start gap-3 sm:gap-4">
                    <div className="h-16 w-24 shrink-0 overflow-hidden rounded-xl border border-matte-border bg-matte-elevated">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={vehicle?.imageUrl || '/vehicles/placeholder.svg'}
                        alt=""
                        className={cn(
                          'h-full w-full object-cover',
                          isOpen && 'opacity-75 grayscale-[30%]',
                        )}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium leading-normal"
                          style={toneStyle(
                            isOpen ? VEHICLE_STATUS_CONFIG.MAINTENANCE : VEHICLE_STATUS_CONFIG.AVAILABLE,
                          )}
                        >
                          {isOpen ? <Wrench className="h-3 w-3" aria-hidden="true" /> : <CheckCircle2 className="h-3 w-3" aria-hidden="true" />}
                          {isOpen ? 'กำลังซ่อม' : 'ปิดงานแล้ว'}
                        </span>
                        <span className="text-[11px] leading-normal text-matte-text-muted">
                          {vehicle ? `${vehicle.name} · ${vehicle.plateNumber}` : 'ไม่พบข้อมูลรถ'}
                        </span>
                      </div>
                      <h3 className="mt-2 text-sm font-semibold leading-normal text-matte-text-primary sm:text-base">
                        {log.issueTitle}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-matte-text-secondary">{log.description}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] leading-normal text-matte-text-muted">
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                          เริ่ม {formatDate(log.startedAt, 'long')}
                        </span>
                        {log.completedAt ? (
                          <span className="inline-flex items-center gap-1.5">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            ปิด {formatDateTime(log.completedAt)}
                          </span>
                        ) : null}
                        {log.cost !== null ? (
                          <span className="inline-flex items-center gap-1.5 tabular-nums">
                            <Banknote className="h-3.5 w-3.5" aria-hidden="true" />
                            {formatCurrency(log.cost)}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  {isOpen ? (
                    <div className="flex shrink-0 flex-col gap-2 sm:flex-row lg:w-[180px] lg:flex-col">
                      <Button
                        onClick={() => openResolve(log)}
                        loading={busy}
                        style={toneStyle(VEHICLE_STATUS_CONFIG.AVAILABLE)}
                        className="w-full"
                      >
                        {!busy ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : null}
                        ปิดงานซ่อม
                      </Button>
                      <p className="text-center text-[11px] leading-normal text-matte-text-muted">
                        รถจะกลับเป็น “ว่าง”
                      </p>
                    </div>
                  ) : (
                    <span className="shrink-0 rounded-xl border border-matte-border bg-matte-canvas/50 px-3.5 py-2 text-center text-xs leading-normal text-matte-text-secondary">
                      งานซ่อมนี้เสร็จสิ้นแล้ว
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal แจ้งซ่อม */}
      <Modal
        open={createOpen}
        onClose={closeCreate}
        title="แจ้งซ่อมยานพาหนะ"
        description="เมื่อบันทึก ระบบจะเปลี่ยนสถานะรถเป็น “ซ่อมแซม” (สีแดง) และล็อกการจองใหม่ทันที"
        size="lg"
        preventClose={createSubmitting}
        footer={
          <>
            <Button variant="outline" onClick={closeCreate} disabled={createSubmitting}>
              ยกเลิก
            </Button>
            <Button type="submit" form="maintenance-create-form" loading={createSubmitting}>
              {!createSubmitting ? <Wrench className="h-4 w-4" aria-hidden="true" /> : null}
              บันทึกการแจ้งซ่อม
            </Button>
          </>
        }
      >
        <form id="maintenance-create-form" onSubmit={submitCreate} noValidate className="space-y-4">
          {createError ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-[rgba(239,68,68,0.4)] bg-[rgba(239,68,68,0.1)] px-3.5 py-3 text-sm leading-relaxed text-[#F87171]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>{createError}</p>
            </div>
          ) : null}

          <div>
            <label htmlFor="maintenance-vehicle" className="label-base">
              เลือกรถที่ต้องการแจ้งซ่อม <span className="text-[#F87171]">*</span>
            </label>
            <select
              id="maintenance-vehicle"
              value={createForm.vehicleId}
              onChange={(event) => {
                setCreateForm((prev) => ({ ...prev, vehicleId: event.target.value }));
                setCreateErrors((prev) => {
                  if (!prev.vehicleId) return prev;
                  const next = { ...prev };
                  delete next.vehicleId;
                  return next;
                });
              }}
              className={cn('select-base', createErrors.vehicleId && 'border-[#EF4444]')}
              disabled={createSubmitting}
            >
              <option value="">— เลือกรถ —</option>
              {vehicleOptions.map((vehicle) => (
                <option key={vehicle.id} value={vehicle.id}>
                  {vehicle.name} · {vehicle.plateNumber} ({vehicle.code})
                </option>
              ))}
            </select>
            <FieldError message={createErrors.vehicleId} />
            {vehicleOptions.length === 0 ? (
              <p className="mt-1.5 text-xs leading-relaxed text-matte-text-muted">
                รถทุกคันมีงานซ่อมที่เปิดอยู่แล้ว กรุณาปิดงานซ่อมเดิมก่อนแจ้งซ่อมใหม่
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="maintenance-title" className="label-base">
              หัวข้อการซ่อม <span className="text-[#F87171]">*</span>
            </label>
            <input
              id="maintenance-title"
              type="text"
              value={createForm.issueTitle}
              onChange={(event) => {
                setCreateForm((prev) => ({ ...prev, issueTitle: event.target.value }));
                setCreateErrors((prev) => {
                  if (!prev.issueTitle) return prev;
                  const next = { ...prev };
                  delete next.issueTitle;
                  return next;
                });
              }}
              placeholder="เช่น เปลี่ยนน้ำมันเครื่อง, ยางแตก, ระบบเบรกมีเสียง"
              maxLength={150}
              className={cn('input-base', createErrors.issueTitle && 'border-[#EF4444]')}
              disabled={createSubmitting}
            />
            <FieldError message={createErrors.issueTitle} />
          </div>

          <div>
            <label htmlFor="maintenance-description" className="label-base">
              รายละเอียด / อาการที่พบ <span className="text-[#F87171]">*</span>
            </label>
            <textarea
              id="maintenance-description"
              value={createForm.description}
              onChange={(event) => {
                setCreateForm((prev) => ({ ...prev, description: event.target.value }));
                setCreateErrors((prev) => {
                  if (!prev.description) return prev;
                  const next = { ...prev };
                  delete next.description;
                  return next;
                });
              }}
              placeholder="อธิบายอาการและสิ่งที่ต้องดำเนินการ เช่น มีเสียงดังบริเวณล้อหน้าเวลาเบรก ต้องเข้าศูนย์ตรวจเช็ก"
              maxLength={1000}
              rows={4}
              className={cn('input-base resize-y', createErrors.description && 'border-[#EF4444]')}
              disabled={createSubmitting}
            />
            <FieldError message={createErrors.description} />
          </div>

          <div>
            <label htmlFor="maintenance-cost" className="label-base">
              ค่าใช้จ่ายโดยประมาณ (บาท)
            </label>
            <input
              id="maintenance-cost"
              type="number"
              inputMode="decimal"
              min={0}
              value={createForm.cost}
              onChange={(event) => {
                setCreateForm((prev) => ({ ...prev, cost: event.target.value }));
                setCreateErrors((prev) => {
                  if (!prev.cost) return prev;
                  const next = { ...prev };
                  delete next.cost;
                  return next;
                });
              }}
              placeholder="ไม่บังคับ — เช่น 1500"
              className={cn('input-base tabular-nums', createErrors.cost && 'border-[#EF4444]')}
              disabled={createSubmitting}
            />
            <FieldError message={createErrors.cost} />
          </div>
        </form>
      </Modal>

      {/* Modal ปิดงานซ่อม */}
      <Modal
        open={Boolean(resolveTarget)}
        onClose={() => {
          if (!resolveSubmitting) setResolveTarget(null);
        }}
        title="ปิดงานซ่อม"
        description={
          resolveTarget
            ? `${resolveTarget.vehicle?.name ?? ''} · ${resolveTarget.issueTitle}`
            : undefined
        }
        size="md"
        preventClose={resolveSubmitting}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setResolveTarget(null)}
              disabled={resolveSubmitting}
            >
              ยกเลิก
            </Button>
            <Button
              onClick={submitResolve}
              loading={resolveSubmitting}
              style={toneStyle(VEHICLE_STATUS_CONFIG.AVAILABLE)}
            >
              {!resolveSubmitting ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : null}
              ยืนยันปิดงานซ่อม
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {resolveError ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm leading-relaxed"
              style={toneStyle(VEHICLE_STATUS_CONFIG.MAINTENANCE)}
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>{resolveError}</p>
            </div>
          ) : null}

          <div
            className="flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-xs leading-relaxed"
            style={toneStyle(VEHICLE_STATUS_CONFIG.AVAILABLE)}
          >
            <CircleCheckBig className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>
              เมื่อปิดงานซ่อม ระบบจะคืนสถานะรถเป็น “ว่าง” (สีเขียว) อัตโนมัติ
              เว้นแต่ยังมีรายการจองที่กำลังใช้งานอยู่ จะคงสถานะเป็น “มีคนใช้งานอยู่”
            </p>
          </div>

          <div>
            <label htmlFor="resolve-cost" className="label-base">
              ค่าใช้จ่ายจริง (บาท)
            </label>
            <input
              id="resolve-cost"
              type="number"
              inputMode="decimal"
              min={0}
              value={resolveCost}
              onChange={(event) => {
                setResolveCost(event.target.value);
                if (resolveError) setResolveError(null);
              }}
              placeholder="ไม่บังคับ"
              className="input-base tabular-nums"
              disabled={resolveSubmitting}
            />
            <p className="mt-1.5 text-xs leading-relaxed text-matte-text-muted">
              เว้นว่างได้หากไม่ทราบค่าใช้จ่าย หรือยังไม่มีการเรียกเก็บ
            </p>
          </div>

          <label
            htmlFor="resolve-reset-service"
            className="flex cursor-pointer items-start gap-3 rounded-xl border border-matte-border bg-matte-elevated p-3.5 transition-colors hover:border-matte-border-hover"
          >
            <input
              id="resolve-reset-service"
              type="checkbox"
              checked={resetServiceMileage}
              onChange={(event) => setResetServiceMileage(event.target.checked)}
              disabled={resolveSubmitting}
              className="mt-0.5 h-5 w-5 shrink-0 accent-[#D1D5DB]"
            />
            <span>
              <span className="block text-sm font-medium leading-normal text-matte-text-primary">
                บันทึกเป็นการเช็คระยะตามรอบ
              </span>
              <span className="mt-0.5 block text-xs leading-relaxed tabular-nums text-matte-text-secondary">
                รีเซ็ตเลขไมล์เช็คระยะล่าสุดเป็นเลขไมล์ปัจจุบันของรถ (
                {formatNumber(resolveTarget?.vehicle?.mileage ?? 0)} กม.)
              </span>
            </span>
          </label>
        </div>
      </Modal>
    </div>
  );
}
