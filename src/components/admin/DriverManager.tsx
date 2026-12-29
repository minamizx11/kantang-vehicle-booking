'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Pencil,
  Phone,
  Plus,
  Power,
  Save,
  Search,
  SearchX,
  Trash2,
  UserCheck,
  UserX,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import { toneStyle } from '@/components/ui/StatusBadge';
import { useToast } from '@/components/ui/Toast';
import {
  BOOKING_STATUS_CONFIG,
  DRIVER_LICENSE_TYPES,
  VEHICLE_STATUS_CONFIG,
} from '@/lib/status-config';
import type { DriverView } from '@/lib/types';
import { cn } from '@/lib/utils';

type StatusTab = 'ALL' | 'ACTIVE' | 'INACTIVE';

interface DriverFormState {
  fullName: string;
  phone: string;
  licenseNo: string;
  licenseType: string;
  isActive: boolean;
  note: string;
}

const EMPTY_FORM: DriverFormState = {
  fullName: '',
  phone: '',
  licenseNo: '',
  licenseType: 'ท.2',
  isActive: true,
  note: '',
};

const TABLE_ACTION_BUTTON =
  'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-matte-border bg-matte-elevated text-matte-text-secondary transition-colors hover:border-matte-border-hover hover:text-matte-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60 disabled:cursor-not-allowed disabled:opacity-50';

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1.5 text-xs leading-relaxed text-[#F87171]">{message}</p>;
}

export function DriverManager({ initialDrivers }: { initialDrivers: DriverView[] }) {
  const router = useRouter();
  const { showToast } = useToast();

  const [drivers, setDrivers] = useState<DriverView[]>(initialDrivers);
  useEffect(() => {
    setDrivers(initialDrivers);
  }, [initialDrivers]);

  const [tab, setTab] = useState<StatusTab>('ALL');
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const [formModal, setFormModal] = useState<{
    open: boolean;
    mode: 'create' | 'edit';
    driver: DriverView | null;
  }>({ open: false, mode: 'create', driver: null });
  const [form, setForm] = useState<DriverFormState>(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [formSubmitError, setFormSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<DriverView | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const activeDriversCount = useMemo(() => drivers.filter((d) => d.isActive).length, [drivers]);
  const inactiveDriversCount = drivers.length - activeDriversCount;
  const totalActiveAssignments = useMemo(
    () => drivers.reduce((sum, d) => sum + (d.activeBookingCount ?? 0), 0),
    [drivers],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return drivers.filter((driver) => {
      if (tab === 'ACTIVE' && !driver.isActive) return false;
      if (tab === 'INACTIVE' && driver.isActive) return false;
      if (!q) return true;
      const haystack = [
        driver.code,
        driver.fullName,
        driver.phone,
        driver.licenseNo ?? '',
        driver.licenseType ?? '',
        driver.note ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [drivers, tab, query]);

  function openCreate() {
    setForm(EMPTY_FORM);
    setFormErrors({});
    setFormSubmitError(null);
    setFormModal({ open: true, mode: 'create', driver: null });
  }

  function openEdit(driver: DriverView) {
    setForm({
      fullName: driver.fullName,
      phone: driver.phone,
      licenseNo: driver.licenseNo ?? '',
      licenseType: driver.licenseType ?? '',
      isActive: driver.isActive,
      note: driver.note ?? '',
    });
    setFormErrors({});
    setFormSubmitError(null);
    setFormModal({ open: true, mode: 'edit', driver });
  }

  function closeForm() {
    if (submitting) return;
    setFormModal((prev) => ({ ...prev, open: false }));
  }

  async function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const errors: Record<string, string> = {};
    if (form.fullName.trim().length < 2) errors.fullName = 'กรุณากรอกชื่อ-นามสกุล';
    if (!/^[0-9+\-\s]{9,15}$/.test(form.phone.trim())) {
      errors.phone = 'กรุณากรอกเบอร์โทรศัพท์ให้ถูกต้อง (9–10 หลัก)';
    }
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setSubmitting(true);
    setFormSubmitError(null);

    try {
      const url =
        formModal.mode === 'create' ? '/api/drivers' : `/api/drivers/${formModal.driver?.id}`;
      const response = await fetch(url, {
        method: formModal.mode === 'create' ? 'POST' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: form.fullName.trim(),
          phone: form.phone.trim(),
          licenseNo: form.licenseNo.trim() || null,
          licenseType: form.licenseType.trim() || null,
          isActive: form.isActive,
          note: form.note.trim() || null,
        }),
      });
      const data = (await response.json().catch(() => null)) as
        | { driver?: DriverView; error?: string; fieldErrors?: Record<string, string[]> }
        | null;

      if (!response.ok || !data?.driver) {
        if (data?.fieldErrors) {
          const mapped: Record<string, string> = {};
          for (const [key, messages] of Object.entries(data.fieldErrors)) {
            if (messages?.[0]) mapped[key] = messages[0];
          }
          setFormErrors(mapped);
        }
        setFormSubmitError(data?.error ?? 'ไม่สามารถบันทึกข้อมูลพนักงานขับรถได้');
        return;
      }

      const saved = data.driver;
      setDrivers((prev) =>
        formModal.mode === 'create'
          ? [...prev, saved].sort((a, b) => a.code.localeCompare(b.code))
          : prev.map((item) => (item.id === saved.id ? saved : item)),
      );
      setFormModal((prev) => ({ ...prev, open: false }));
      showToast(
        formModal.mode === 'create'
          ? `เพิ่มพนักงานขับรถ ${saved.fullName} (${saved.code}) เรียบร้อยแล้ว`
          : `บันทึกการแก้ไข ${saved.fullName} เรียบร้อยแล้ว`,
        'success',
      );
      router.refresh();
    } catch {
      setFormSubmitError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleActive(driver: DriverView) {
    if (busyId) return;
    setBusyId(driver.id);
    try {
      const response = await fetch(`/api/drivers/${driver.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !driver.isActive }),
      });
      const data = (await response.json().catch(() => null)) as
        | { driver?: DriverView; error?: string }
        | null;
      if (!response.ok || !data?.driver) {
        showToast(data?.error ?? 'เปลี่ยนสถานะไม่สำเร็จ', 'error');
        return;
      }
      const updated = data.driver;
      setDrivers((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      showToast(
        updated.isActive
          ? `เปิดใช้งาน ${updated.fullName} เรียบร้อยแล้ว`
          : `ปิดใช้งาน ${updated.fullName} ชั่วคราวแล้ว`,
        'success',
      );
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
      const response = await fetch(`/api/drivers/${deleteTarget.id}`, { method: 'DELETE' });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setDeleteError(data?.error ?? 'ไม่สามารถลบพนักงานขับรถได้');
        return;
      }
      const removedName = deleteTarget.fullName;
      setDrivers((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
      showToast(`ลบข้อมูล ${removedName} ออกจากระบบเรียบร้อยแล้ว`, 'success');
      router.refresh();
    } catch {
      setDeleteError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Driver Management"
        icon={UserCheck}
        title="จัดการพนักงานขับรถ"
        description="เพิ่ม แก้ไข และเปิด-ปิดสถานะพนักงานขับรถประจำวิทยาลัยฯ เพื่อใช้มอบหมายคิวเมื่อคำขอจองระบุต้องการพนักงานขับรถ"
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            เพิ่มพนักงานขับรถ
          </Button>
        }
      />

      {/* สรุปจำนวน */}
      <section aria-label="สรุปพนักงานขับรถ" className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="matte-panel flex items-start gap-3 p-4">
          <span
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border"
            style={toneStyle(VEHICLE_STATUS_CONFIG.AVAILABLE)}
          >
            <UserCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs text-matte-text-secondary">พร้อมปฏิบัติงาน</p>
            <p className="mt-1 font-inter text-2xl font-semibold leading-none tabular-nums text-matte-text-primary">
              {activeDriversCount}
              <span className="ml-1.5 font-sans text-xs font-normal text-matte-text-muted">คน</span>
            </p>
            <p className="mt-1 text-[11px] text-matte-text-muted">แสดงในตัวเลือกมอบหมายคิว</p>
          </div>
        </div>

        <div className="matte-panel flex items-start gap-3 p-4">
          <span
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border"
            style={toneStyle(BOOKING_STATUS_CONFIG.APPROVED)}
          >
            <ClipboardList className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs text-matte-text-secondary">งานที่กำลังรับผิดชอบ</p>
            <p className="mt-1 font-inter text-2xl font-semibold leading-none tabular-nums text-matte-text-primary">
              {totalActiveAssignments}
              <span className="ml-1.5 font-sans text-xs font-normal text-matte-text-muted">คิว</span>
            </p>
            <p className="mt-1 text-[11px] text-matte-text-muted">อนุมัติแล้วและกำลังใช้งานอยู่</p>
          </div>
        </div>

        <div className="matte-panel flex items-start gap-3 p-4">
          <span
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border"
            style={toneStyle(BOOKING_STATUS_CONFIG.CANCELLED)}
          >
            <UserX className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs text-matte-text-secondary">ปิดการใช้งาน / พักงาน</p>
            <p className="mt-1 font-inter text-2xl font-semibold leading-none tabular-nums text-matte-text-primary">
              {inactiveDriversCount}
              <span className="ml-1.5 font-sans text-xs font-normal text-matte-text-muted">คน</span>
            </p>
            <p className="mt-1 text-[11px] text-matte-text-muted">ไม่แสดงในรายการมอบหมายงาน</p>
          </div>
        </div>
      </section>

      {/* ตัวกรองและค้นหา */}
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
            placeholder="ค้นหารหัส ชื่อ เบอร์โทร หรือเลขใบขับขี่..."
            aria-label="ค้นหาพนักงานขับรถ"
            className="input-base pl-10"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1 rounded-xl border border-matte-border bg-matte-canvas/60 p-1">
            {(
              [
                { value: 'ALL', label: 'ทั้งหมด', count: drivers.length },
                { value: 'ACTIVE', label: 'พร้อมใช้งาน', count: activeDriversCount },
                { value: 'INACTIVE', label: 'ปิดใช้งาน', count: inactiveDriversCount },
              ] as const
            ).map((item) => (
              <button
                key={item.value}
                type="button"
                aria-pressed={tab === item.value}
                onClick={() => setTab(item.value)}
                className={cn(
                  'inline-flex h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors',
                  tab === item.value
                    ? 'border-matte-border-hover bg-matte-elevated text-matte-text-primary'
                    : 'border-transparent text-matte-text-secondary hover:bg-matte-elevated/60 hover:text-matte-text-primary',
                )}
              >
                {item.label}
                <span className="font-inter text-[11px] tabular-nums text-matte-text-muted">
                  {item.count}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {drivers.length === 0 ? (
        <EmptyState
          icon={UserCheck}
          title="ยังไม่มีข้อมูลพนักงานขับรถ"
          description="เพิ่มรายชื่อพนักงานขับรถประจำวิทยาลัยฯ เพื่อใช้มอบหมายงานเมื่อมีคำขอจองรถที่ต้องการคนขับ"
          action={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              เพิ่มพนักงานขับรถ
            </Button>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="ไม่พบพนักงานขับรถที่ตรงกับเงื่อนไข"
          description="ลองค้นหาด้วยคำอื่น หรือเปลี่ยนแท็บสถานะเพื่อดูรายชื่อเพิ่มเติม"
          action={
            <Button
              variant="outline"
              onClick={() => {
                setQuery('');
                setTab('ALL');
              }}
            >
              ล้างตัวกรอง
            </Button>
          }
        />
      ) : (
        <div className="matte-panel overflow-hidden">
          <div className="scrollbar-thin overflow-x-auto">
            <table className="w-full min-w-[860px] border-collapse text-sm">
              <caption className="sr-only">รายชื่อพนักงานขับรถ</caption>
              <thead className="border-b border-matte-border bg-matte-canvas/40">
                <tr>
                  <th scope="col" className="table-th">รหัส / ชื่อ-นามสกุล</th>
                  <th scope="col" className="table-th">เบอร์โทรศัพท์</th>
                  <th scope="col" className="table-th">ใบขับขี่</th>
                  <th scope="col" className="table-th">จำนวนงานที่รับผิดชอบ</th>
                  <th scope="col" className="table-th">สถานะ</th>
                  <th scope="col" className="table-th text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-matte-border">
                {filtered.map((driver) => {
                  const isBusy = busyId === driver.id;
                  return (
                    <tr key={driver.id} className="transition-colors hover:bg-matte-elevated/25">
                      <td className="table-td">
                        <p className="font-medium text-matte-text-primary">{driver.fullName}</p>
                        <p className="mt-0.5 font-inter text-xs tabular-nums text-matte-text-secondary">
                          {driver.code}
                          {driver.note ? ` · ${driver.note}` : ''}
                        </p>
                      </td>
                      <td className="table-td">
                        <span className="inline-flex items-center gap-1.5 font-inter text-xs tabular-nums text-matte-text-primary">
                          <Phone className="h-3.5 w-3.5 text-matte-text-muted" aria-hidden="true" />
                          {driver.phone}
                        </span>
                      </td>
                      <td className="table-td">
                        <p className="text-xs font-medium text-matte-text-primary">
                          {driver.licenseType || 'ไม่ระบุประเภท'}
                        </p>
                        <p className="mt-0.5 font-inter text-xs tabular-nums text-matte-text-secondary">
                          {driver.licenseNo ? `เลขที่ ${driver.licenseNo}` : '—'}
                        </p>
                      </td>
                      <td className="table-td">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center rounded-lg border border-matte-border bg-matte-canvas/60 px-2.5 py-1 text-xs tabular-nums text-matte-text-primary">
                            กำลังรับผิดชอบ {driver.activeBookingCount ?? 0} คิว
                          </span>
                          <span className="text-xs tabular-nums text-matte-text-muted">
                            ทั้งหมด {driver.bookingCount ?? 0} งาน
                          </span>
                        </div>
                      </td>
                      <td className="table-td">
                        <span
                          className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium"
                          style={toneStyle(
                            driver.isActive
                              ? VEHICLE_STATUS_CONFIG.AVAILABLE
                              : BOOKING_STATUS_CONFIG.CANCELLED,
                          )}
                        >
                          {driver.isActive ? (
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          {driver.isActive ? 'พร้อมใช้งาน' : 'ปิดใช้งาน'}
                        </span>
                      </td>
                      <td className="table-td">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleToggleActive(driver)}
                            title={driver.isActive ? 'ปิดการใช้งานชั่วคราว' : 'เปิดการใช้งาน'}
                            aria-label={driver.isActive ? `ปิดใช้งาน ${driver.fullName}` : `เปิดใช้งาน ${driver.fullName}`}
                            className={TABLE_ACTION_BUTTON}
                          >
                            <Power className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => openEdit(driver)}
                            title="แก้ไขข้อมูล"
                            aria-label={`แก้ไข ${driver.fullName}`}
                            className={TABLE_ACTION_BUTTON}
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              setDeleteError(null);
                              setDeleteTarget(driver);
                            }}
                            title="ลบพนักงานขับรถ"
                            aria-label={`ลบ ${driver.fullName}`}
                            className={cn(
                              TABLE_ACTION_BUTTON,
                              'hover:border-[rgba(239,68,68,0.45)] hover:text-[#F87171]',
                            )}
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
        </div>
      )}

      {/* Modal เพิ่ม/แก้ไขพนักงานขับรถ */}
      <Modal
        open={formModal.open}
        onClose={closeForm}
        title={formModal.mode === 'create' ? 'เพิ่มพนักงานขับรถใหม่' : 'แก้ไขข้อมูลพนักงานขับรถ'}
        description={
          formModal.mode === 'create'
            ? 'กรอกข้อมูลพนักงานขับรถ ระบบจะสร้างรหัส DRV-XXX ให้อัตโนมัติ'
            : `แก้ไขข้อมูล ${formModal.driver?.fullName ?? ''} (${formModal.driver?.code ?? ''})`
        }
        size="md"
        preventClose={submitting}
        footer={
          <>
            <Button variant="outline" onClick={closeForm} disabled={submitting}>
              ยกเลิก
            </Button>
            <Button type="submit" form="driver-form" loading={submitting}>
              {!submitting ? <Save className="h-4 w-4" aria-hidden="true" /> : null}
              {formModal.mode === 'create' ? 'เพิ่มพนักงานขับรถ' : 'บันทึกการแก้ไข'}
            </Button>
          </>
        }
      >
        <form id="driver-form" onSubmit={handleFormSubmit} noValidate className="space-y-4">
          {formSubmitError ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-[rgba(239,68,68,0.4)] bg-[rgba(239,68,68,0.1)] px-3.5 py-3 text-sm text-[#F87171]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>{formSubmitError}</p>
            </div>
          ) : null}

          <div>
            <label htmlFor="driver-fullname" className="label-base">
              ชื่อ-นามสกุล <span className="text-[#F87171]">*</span>
            </label>
            <input
              id="driver-fullname"
              type="text"
              value={form.fullName}
              onChange={(event) => {
                setForm((prev) => ({ ...prev, fullName: event.target.value }));
                setFormErrors((prev) => ({ ...prev, fullName: '' }));
              }}
              placeholder="เช่น นายประเสริฐ ขับดี"
              maxLength={100}
              className={cn('input-base', formErrors.fullName && 'border-[#EF4444]')}
              disabled={submitting}
            />
            <FieldError message={formErrors.fullName} />
          </div>

          <div>
            <label htmlFor="driver-phone" className="label-base">
              เบอร์โทรศัพท์ <span className="text-[#F87171]">*</span>
            </label>
            <input
              id="driver-phone"
              type="tel"
              value={form.phone}
              onChange={(event) => {
                setForm((prev) => ({ ...prev, phone: event.target.value }));
                setFormErrors((prev) => ({ ...prev, phone: '' }));
              }}
              placeholder="เช่น 0891112233"
              maxLength={15}
              className={cn('input-base tabular-nums', formErrors.phone && 'border-[#EF4444]')}
              disabled={submitting}
            />
            <FieldError message={formErrors.phone} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="driver-license-type" className="label-base">
                ประเภทใบขับขี่
              </label>
              <select
                id="driver-license-type"
                value={form.licenseType}
                onChange={(event) => setForm((prev) => ({ ...prev, licenseType: event.target.value }))}
                className="select-base"
                disabled={submitting}
              >
                <option value="">ไม่ระบุ</option>
                {DRIVER_LICENSE_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="driver-license-no" className="label-base">
                เลขที่ใบขับขี่
              </label>
              <div className="relative">
                <CreditCard
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-matte-text-muted"
                  aria-hidden="true"
                />
                <input
                  id="driver-license-no"
                  type="text"
                  value={form.licenseNo}
                  onChange={(event) => setForm((prev) => ({ ...prev, licenseNo: event.target.value }))}
                  placeholder="เช่น 52001482"
                  maxLength={40}
                  className="input-base pl-10 tabular-nums"
                  disabled={submitting}
                />
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="driver-note" className="label-base">
              หมายเหตุ
            </label>
            <textarea
              id="driver-note"
              value={form.note}
              onChange={(event) => setForm((prev) => ({ ...prev, note: event.target.value }))}
              placeholder="เช่น ชำนาญเส้นทางต่างจังหวัด, ขับรถตู้เป็นหลัก"
              maxLength={500}
              rows={2}
              className="input-base resize-y"
              disabled={submitting}
            />
          </div>

          <label
            htmlFor="driver-active"
            className="flex cursor-pointer items-start gap-3 rounded-xl border border-matte-border bg-matte-elevated p-3.5"
          >
            <input
              id="driver-active"
              type="checkbox"
              checked={form.isActive}
              onChange={(event) => setForm((prev) => ({ ...prev, isActive: event.target.checked }))}
              className="mt-0.5 h-5 w-5 shrink-0 accent-[#D1D5DB]"
              disabled={submitting}
            />
            <span>
              <span className="block text-sm font-medium text-matte-text-primary">
                เปิดใช้งาน (พร้อมรับมอบหมายงาน)
              </span>
              <span className="mt-0.5 block text-xs text-matte-text-secondary">
                หากปิดไว้ พนักงานขับรถจะไม่แสดงในรายการเลือกมอบหมายคิวใหม่
              </span>
            </span>
          </label>
        </form>
      </Modal>

      {/* Modal ยืนยันการลบ */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleting) {
            setDeleteTarget(null);
            setDeleteError(null);
          }
        }}
        title="ยืนยันการลบพนักงานขับรถ"
        description="ลบได้เฉพาะพนักงานขับรถที่ไม่มีคิวงานค้าง (อนุมัติแล้ว/กำลังใช้งาน)"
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
              ยืนยันการลบ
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

            <div className="rounded-xl border border-matte-border bg-matte-elevated p-3.5">
              <p className="text-sm font-semibold text-matte-text-primary">{deleteTarget.fullName}</p>
              <p className="mt-1 font-inter text-xs tabular-nums text-matte-text-secondary">
                {deleteTarget.code} · {deleteTarget.phone}
              </p>
            </div>

            <p className="text-xs leading-relaxed text-matte-text-secondary">
              หากต้องการเก็บประวัติการทำงานไว้ แนะนำให้ใช้ปุ่ม “ปิดการใช้งาน” แทนการลบออกจากระบบ
            </p>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
