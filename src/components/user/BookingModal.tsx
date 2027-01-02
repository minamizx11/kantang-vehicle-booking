'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Info,
  MapPin,
  Phone,
  Repeat,
  UserRound,
  UsersRound,
} from 'lucide-react';
import { Button, buttonStyles } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { BookingStatusBadge, VehicleStatusBadge, toneStyle } from '@/components/ui/StatusBadge';
import { UserTypeBadge } from '@/components/ui/UserTypeBadge';
import {
  buildBookingConflictMessage,
  findFirstOverlappingBooking,
} from '@/lib/booking-overlap';
import {
  BOOKING_STATUS_CONFIG,
  VEHICLE_STATUS_CONFIG,
} from '@/lib/status-config';
import {
  bangkokLocalInputToISO,
  defaultBookingStart,
  formatDateTimeRange,
  formatDuration,
  toBangkokLocalInput,
} from '@/lib/date';
import type { BookingContact, BookingPolicyView, BookingView, VehicleView } from '@/lib/types';
import { cn } from '@/lib/utils';

interface BookingModalProps {
  open: boolean;
  onClose: () => void;
  vehicle: VehicleView;
  /** ข้อมูลบัญชีที่ล็อกอินอยู่ สำหรับ Auto-fill ฟอร์มจองรถ */
  contact?: BookingContact | null;
  policy?: BookingPolicyView | null;
  /** รายการจองที่มีอยู่แล้วของรถคันนี้ (PENDING / APPROVED / IN_PROGRESS) สำหรับแจ้งเตือนเวลาทับซ้อนทันที */
  existingBookings?: BookingView[];
}

interface FormState {
  requesterName: string;
  department: string;
  phone: string;
  advisorName: string;
  destination: string;
  purpose: string;
  needDriver: boolean;
  startLocal: string;
  endLocal: string;
  repeatWeeks: number;
}

const EMPTY_FORM: FormState = {
  requesterName: '',
  department: '',
  phone: '',
  advisorName: '',
  destination: '',
  purpose: '',
  needDriver: false,
  startLocal: '',
  endLocal: '',
  repeatWeeks: 1,
};

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1.5 text-xs leading-relaxed text-[#F87171]">{message}</p>;
}

export function BookingModal({
  open,
  onClose,
  vehicle,
  contact,
  policy,
  existingBookings = [],
}: BookingModalProps) {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<BookingView | null>(null);
  const [resultList, setResultList] = useState<BookingView[]>([]);

  useEffect(() => {
    if (!open) return;
    const start = defaultBookingStart();
    const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
    setForm({
      ...EMPTY_FORM,
      requesterName: contact?.fullName ?? '',
      department: contact?.department ?? '',
      phone: contact?.phone ?? '',
      startLocal: toBangkokLocalInput(start),
      endLocal: toBangkokLocalInput(end),
      repeatWeeks: 1,
    });
    setErrors({});
    setSubmitError(null);
    setSubmitting(false);
    setResult(null);
    setResultList([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, vehicle.id]);

  const errorTone = BOOKING_STATUS_CONFIG.REJECTED;
  const isMoto = vehicle.group === 'MOTORCYCLE';
  const isStudent = contact?.userType === 'STUDENT';
  const requireAdvisor = Boolean(isStudent && (policy ? policy.studentRequireAdvisor : true));
  const maxAdvanceDays = policy?.maxAdvanceBookingDays ?? 30;
  const maxDurationHours = policy?.maxBookingDurationHours ?? 72;

  const durationLabel = useMemo(() => {
    const startISO = bangkokLocalInputToISO(form.startLocal);
    const endISO = bangkokLocalInputToISO(form.endLocal);
    if (!startISO || !endISO) return null;
    const start = new Date(startISO).getTime();
    const end = new Date(endISO).getTime();
    if (end <= start) return null;
    return formatDuration(startISO, endISO);
  }, [form.startLocal, form.endLocal]);

  const recurringPreview = useMemo(() => {
    const startISO = bangkokLocalInputToISO(form.startLocal);
    const endISO = bangkokLocalInputToISO(form.endLocal);
    if (!startISO || !endISO) return [];
    const startMs = new Date(startISO).getTime();
    const endMs = new Date(endISO).getTime();
    if (endMs <= startMs) return [];
    const weekMs = 7 * 24 * 60 * 60 * 1000;
    return Array.from({ length: form.repeatWeeks }, (_, idx) => ({
      weekIndex: idx + 1,
      startISO: new Date(startMs + idx * weekMs).toISOString(),
      endISO: new Date(endMs + idx * weekMs).toISOString(),
    }));
  }, [form.startLocal, form.endLocal, form.repeatWeeks]);

  const liveConflictInfo = useMemo(() => {
    if (existingBookings.length === 0 || recurringPreview.length === 0) return null;
    for (const slot of recurringPreview) {
      const found = findFirstOverlappingBooking(existingBookings, {
        vehicleId: vehicle.id,
        startTime: slot.startISO,
        endTime: slot.endISO,
      });
      if (found) return { weekIndex: slot.weekIndex, booking: found };
    }
    return null;
  }, [existingBookings, recurringPreview, vehicle.id]);

  const liveConflict = liveConflictInfo?.booking ?? null;

  function updateField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
    if (submitError) setSubmitError(null);
  }

  function validate(): Record<string, string> {
    const next: Record<string, string> = {};
    if (form.requesterName.trim().length < 2) next.requesterName = 'กรุณาระบุชื่อผู้ขอใช้';
    if (form.department.trim().length < 2) next.department = 'กรุณาระบุแผนกหรือฝ่าย';
    const phoneDigits = form.phone.replace(/\D/g, '');
    if (!/^[0-9+\-\s]{9,15}$/.test(form.phone.trim()) || phoneDigits.length < 9) {
      next.phone = 'กรุณากรอกเบอร์โทรศัพท์ให้ถูกต้อง (9–10 หลัก)';
    }
    if (form.destination.trim().length < 2) next.destination = 'กรุณาระบุจุดหมายปลายทาง';
    if (form.purpose.trim().length < 2) next.purpose = 'กรุณาระบุวัตถุประสงค์การใช้งาน';
    if (requireAdvisor && form.advisorName.trim().length < 2) {
      next.advisorName = 'กรุณาระบุชื่อครูที่ปรึกษา / ครูผู้รับรอง';
    }

    const startISO = bangkokLocalInputToISO(form.startLocal);
    const endISO = bangkokLocalInputToISO(form.endLocal);
    if (!startISO) next.startLocal = 'กรุณาเลือกวันและเวลาเริ่มต้น';
    if (!endISO) next.endLocal = 'กรุณาเลือกวันและเวลาสิ้นสุด';
    if (startISO && endISO) {
      const start = new Date(startISO).getTime();
      const end = new Date(endISO).getTime();
      if (end <= start) next.endLocal = 'วันและเวลาสิ้นสุดต้องมากกว่าเวลาเริ่มต้น';
      else if (start < Date.now() - 5 * 60 * 1000) next.startLocal = 'ไม่สามารถจองย้อนหลังได้';
      else if (liveConflict) {
        next.startLocal = 'ช่วงเวลานี้ทับซ้อนกับรายการจองที่มีอยู่แล้ว';
        next.endLocal = 'กรุณาเลือกช่วงเวลาอื่นที่ไม่ชนกับรายการจองเดิม';
      }
    }
    return next;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const clientErrors = validate();
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      setSubmitError('กรุณาตรวจสอบข้อมูลในช่องที่ไฮไลต์ก่อนส่งคำขอ');
      return;
    }

    const startISO = bangkokLocalInputToISO(form.startLocal);
    const endISO = bangkokLocalInputToISO(form.endLocal);
    if (!startISO || !endISO) return;

    setSubmitting(true);
    setSubmitError(null);

    try {
      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vehicleId: vehicle.id,
          requesterName: form.requesterName.trim(),
          department: form.department.trim(),
          phone: form.phone.trim(),
          advisorName: isStudent ? form.advisorName.trim() || null : null,
          destination: form.destination.trim(),
          purpose: form.purpose.trim(),
          needDriver: isMoto ? false : form.needDriver,
          startTime: startISO,
          endTime: endISO,
          repeatWeeks: form.repeatWeeks,
        }),
      });
      const data = (await response.json().catch(() => null)) as
        | {
            booking?: BookingView;
            bookings?: BookingView[];
            count?: number;
            error?: string;
            fieldErrors?: Record<string, string[]>;
          }
        | null;

      if (!response.ok || !data?.booking) {
        if (data?.fieldErrors) {
          const mapped: Record<string, string> = {};
          for (const [key, messages] of Object.entries(data.fieldErrors)) {
            if (messages?.[0]) mapped[key] = messages[0];
          }
          setErrors(mapped);
        }
        setSubmitError(data?.error ?? 'ไม่สามารถส่งคำขอจองได้ กรุณาลองใหม่อีกครั้ง');
        return;
      }

      setResult(data.booking);
      setResultList(data.bookings && data.bookings.length > 0 ? data.bookings : [data.booking]);
      router.refresh();
    } catch {
      setSubmitError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่อีกครั้ง');
    } finally {
      setSubmitting(false);
    }
  }

  const footer = result ? (
    <>
      <Button variant="outline" onClick={onClose}>
        ปิด
      </Button>
      <Link
        href={`/bookings?q=${encodeURIComponent(result.bookingCode)}`}
        className={buttonStyles({ variant: 'primary', className: 'w-full sm:w-auto' })}
      >
        ตรวจสอบสถานะการจอง
      </Link>
    </>
  ) : (
    <>
      <Button variant="outline" onClick={onClose} disabled={submitting}>
        ยกเลิก
      </Button>
      <Button type="submit" form="booking-form" loading={submitting} disabled={Boolean(liveConflict)}>
        {submitting
          ? 'กำลังตรวจสอบเวลาว่าง...'
          : liveConflict
            ? 'ช่วงเวลาทับซ้อน'
            : 'ส่งคำขอจองรถ'}
      </Button>
    </>
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={result ? 'ส่งคำขอจองเรียบร้อยแล้ว' : 'จองรถ'}
      description={
        result
          ? 'คำขอของคุณถูกบันทึกเข้าระบบแล้ว กรุณาติดตามสถานะการอนุมัติ'
          : 'กรอกข้อมูลการใช้งาน ระบบจะตรวจสอบเวลาชนกันกับรายการจองอื่นให้อัตโนมัติ'
      }
      size="lg"
      preventClose={submitting}
      footer={footer}
    >
      {result ? (
        <div className="space-y-5">
          <div className="flex flex-col items-center rounded-2xl border border-matte-border bg-matte-elevated px-4 py-6 text-center">
            <span
              className="flex h-14 w-14 items-center justify-center rounded-full border"
              style={toneStyle(VEHICLE_STATUS_CONFIG.AVAILABLE)}
            >
              <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
            </span>
            <p className="mt-4 text-sm leading-relaxed text-matte-text-secondary">
              {resultList.length > 1
                ? `สร้างคำขอจองซ้ำรายสัปดาห์สำเร็จ ${resultList.length} รอบ`
                : 'รหัสการจองของคุณ'}
            </p>
            <p className="mt-1 font-inter text-2xl font-semibold tabular-nums tracking-wide text-matte-text-primary sm:text-3xl">
              {result.bookingCode}
            </p>
            <div className="mt-3">
              <BookingStatusBadge status={result.status} size="md" />
            </div>
            <p className="mt-3 max-w-md text-xs leading-relaxed text-matte-text-muted">
              {BOOKING_STATUS_CONFIG[result.status].description} — โปรดเก็บรหัสการจองไว้สำหรับตรวจสอบสถานะ
              หรือยกเลิกคำขอ
            </p>
            {resultList.length > 1 ? (
              <div className="mt-4 w-full max-w-md rounded-xl border border-matte-border bg-matte-canvas/60 p-3 text-left">
                <p className="text-[11px] font-medium text-matte-text-secondary">
                  รายการทั้งหมด ({resultList.length} สัปดาห์):
                </p>
                <ul className="mt-1.5 space-y-1 text-xs">
                  {resultList.map((item, idx) => (
                    <li key={item.id} className="flex items-center justify-between gap-2 tabular-nums">
                      <span className="font-inter font-medium text-matte-text-primary">
                        สัปดาห์ {idx + 1}: {item.bookingCode}
                      </span>
                      <span className="text-matte-text-secondary">
                        {formatDateTimeRange(item.startTime, item.endTime)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>

          <dl className="grid gap-3 rounded-2xl border border-matte-border bg-matte-canvas/50 p-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-matte-text-muted">รถที่จอง</dt>
              <dd className="mt-1 font-medium leading-normal text-matte-text-primary">
                {vehicle.name}
                <span className="ml-2 text-xs font-normal tabular-nums text-matte-text-secondary">
                  {vehicle.plateNumber}
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-matte-text-muted">ช่วงเวลาที่ขอใช้</dt>
              <dd className="mt-1 font-medium leading-normal tabular-nums text-matte-text-primary">
                {formatDateTimeRange(result.startTime, result.endTime)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-matte-text-muted">จุดหมายปลายทาง</dt>
              <dd className="mt-1 leading-normal text-matte-text-primary">{result.destination}</dd>
            </div>
            <div>
              <dt className="text-xs text-matte-text-muted">พนักงานขับรถ</dt>
              <dd className="mt-1 leading-normal text-matte-text-primary">
                {result.needDriver ? 'ต้องการพนักงานขับรถ' : 'ผู้ขอใช้ขับเอง'}
              </dd>
            </div>
          </dl>
        </div>
      ) : (
        <form id="booking-form" onSubmit={handleSubmit} noValidate className="space-y-5">
          {/* สรุปรถที่เลือก */}
          <div className="flex items-center gap-3 rounded-2xl border border-matte-border bg-matte-canvas/60 p-3">
            <div className="h-[72px] w-[104px] shrink-0 overflow-hidden rounded-xl border border-matte-border bg-matte-elevated">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={vehicle.imageUrl || '/vehicles/placeholder.svg'}
                alt=""
                className="h-full w-full object-cover"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-medium uppercase tracking-[0.12em] leading-normal text-matte-text-muted">
                {vehicle.brand} · {vehicle.group === 'MOTORCYCLE' ? 'รถมอเตอร์ไซค์' : 'รถยนต์'}
              </p>
              <p className="mt-1 truncate text-[15px] font-semibold leading-normal text-matte-text-primary">
                {vehicle.name}
              </p>
              <span className="mt-1.5 inline-flex items-center rounded-lg border border-matte-border bg-matte-elevated px-2.5 py-1 text-xs font-medium leading-normal tabular-nums text-matte-text-primary">
                {vehicle.plateNumber}
              </span>
            </div>
            <VehicleStatusBadge status={vehicle.status} className="hidden shrink-0 sm:inline-flex" />
          </div>

          {submitError ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm leading-relaxed"
              style={toneStyle(errorTone)}
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p className="min-w-0">{submitError}</p>
            </div>
          ) : null}

          <fieldset className="space-y-4">
            <legend className="flex items-center gap-2.5 text-sm font-semibold leading-normal text-matte-text-primary">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-matte-border bg-matte-elevated font-inter text-[11px] font-semibold tabular-nums text-matte-text-secondary">
                01
              </span>
              <span className="inline-flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-matte-text-secondary" aria-hidden="true" />
                ช่วงเวลาที่ต้องการใช้รถ
              </span>
            </legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="booking-start" className="label-base">
                  วันและเวลาเริ่มต้น <span className="text-[#F87171]">*</span>
                </label>
                <input
                  id="booking-start"
                  type="datetime-local"
                  value={form.startLocal}
                  onChange={(event) => updateField('startLocal', event.target.value)}
                  className={cn(
                    'input-base tabular-nums',
                    (errors.startLocal || liveConflict) && 'border-[#EF4444]',
                  )}
                  aria-invalid={Boolean(errors.startLocal || liveConflict)}
                />
                <FieldError message={errors.startLocal} />
              </div>
              <div>
                <label htmlFor="booking-end" className="label-base">
                  วันและเวลาสิ้นสุด <span className="text-[#F87171]">*</span>
                </label>
                <input
                  id="booking-end"
                  type="datetime-local"
                  value={form.endLocal}
                  min={form.startLocal || undefined}
                  onChange={(event) => updateField('endLocal', event.target.value)}
                  className={cn(
                    'input-base tabular-nums',
                    (errors.endLocal || liveConflict) && 'border-[#EF4444]',
                  )}
                  aria-invalid={Boolean(errors.endLocal || liveConflict)}
                />
                <FieldError message={errors.endLocal} />
              </div>
            </div>

            {/* จองซ้ำรายสัปดาห์ (Recurring Weekly Booking) */}
            <div className="rounded-xl border border-matte-border bg-matte-canvas/55 p-3.5">
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <label
                  htmlFor="booking-repeat-weeks"
                  className="inline-flex items-center gap-2 text-xs font-medium text-matte-text-primary"
                >
                  <Repeat className="h-3.5 w-3.5 text-matte-text-secondary" aria-hidden="true" />
                  จองซ้ำรายสัปดาห์ (วันและเวลาเดียวกัน)
                </label>
                <select
                  id="booking-repeat-weeks"
                  value={form.repeatWeeks}
                  onChange={(event) => updateField('repeatWeeks', Number(event.target.value))}
                  className="input-base h-9 w-full py-1 text-xs sm:w-48"
                >
                  <option value={1}>จองครั้งเดียว (ไม่ซ้ำ)</option>
                  <option value={2}>ซ้ำ 2 สัปดาห์ต่อเนื่อง</option>
                  <option value={3}>ซ้ำ 3 สัปดาห์ต่อเนื่อง</option>
                  <option value={4}>ซ้ำ 4 สัปดาห์ต่อเนื่อง</option>
                  <option value={5}>ซ้ำ 5 สัปดาห์ต่อเนื่อง</option>
                  <option value={6}>ซ้ำ 6 สัปดาห์ต่อเนื่อง</option>
                  <option value={7}>ซ้ำ 7 สัปดาห์ต่อเนื่อง</option>
                  <option value={8}>ซ้ำ 8 สัปดาห์ต่อเนื่อง</option>
                </select>
              </div>
              {form.repeatWeeks > 1 && recurringPreview.length > 1 ? (
                <ul className="mt-2.5 grid gap-1.5 border-t border-matte-border/80 pt-2.5 text-[11px] text-matte-text-secondary sm:grid-cols-2">
                  {recurringPreview.map((slot) => (
                    <li
                      key={slot.weekIndex}
                      className="flex items-center justify-between gap-2 rounded-lg border border-matte-border/70 bg-matte-surface/70 px-2.5 py-1.5 tabular-nums"
                    >
                      <span className="font-medium text-matte-text-primary">สัปดาห์ {slot.weekIndex}</span>
                      <span>{formatDateTimeRange(slot.startISO, slot.endISO)}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>

            {liveConflict ? (
              <div
                role="alert"
                aria-live="assertive"
                className="flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-xs leading-relaxed"
                style={toneStyle(errorTone)}
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <div className="min-w-0 space-y-1">
                  <p className="font-semibold">
                    {form.repeatWeeks > 1 && liveConflictInfo
                      ? `สัปดาห์ที่ ${liveConflictInfo.weekIndex} ทับซ้อนกับรายการจองที่มีอยู่แล้ว`
                      : 'ช่วงเวลาที่เลือกทับซ้อนกับรายการจองที่มีอยู่แล้ว'}
                  </p>
                  <p className="opacity-95">{buildBookingConflictMessage(liveConflict)}</p>
                  <div className="pt-0.5">
                    <BookingStatusBadge status={liveConflict.status} />
                  </div>
                </div>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs leading-relaxed text-matte-text-muted">
              {durationLabel ? (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-matte-border bg-matte-elevated px-2.5 py-1.5 text-matte-text-secondary">
                  <Clock3 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  ระยะเวลาโดยประมาณ
                  <span className="font-inter font-semibold tabular-nums text-matte-text-primary">{durationLabel}</span>
                </span>
              ) : null}
              <span className="tabular-nums">
                จองล่วงหน้าไม่เกิน {maxAdvanceDays} วัน · ต่อเนื่องไม่เกิน {maxDurationHours} ชั่วโมง
              </span>
            </div>

            {existingBookings.length > 0 ? (
              <div className="rounded-xl border border-matte-border bg-matte-canvas/55 p-3">
                <p className="flex items-center justify-between gap-2 text-xs font-medium text-matte-text-secondary">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock3 className="h-3.5 w-3.5 text-matte-text-muted" aria-hidden="true" />
                    ช่วงเวลาที่รถคันนี้ถูกจองแล้ว
                  </span>
                  <span className="font-inter text-[11px] tabular-nums text-matte-text-muted">
                    {existingBookings.length} รายการ
                  </span>
                </p>
                <ul className="scrollbar-thin mt-2 max-h-36 space-y-1.5 overflow-y-auto pr-1">
                  {existingBookings.map((item) => {
                    const isConflicting = liveConflict?.id === item.id;
                    return (
                      <li
                        key={item.id}
                        className={cn(
                          'flex flex-wrap items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-xs',
                          isConflicting
                            ? 'border-[rgba(239,68,68,0.5)] bg-[rgba(239,68,68,0.12)] text-[#FCA5A5]'
                            : 'border-matte-border/80 bg-matte-surface/75 text-matte-text-secondary',
                        )}
                      >
                        <span className="font-inter font-medium tabular-nums text-matte-text-primary">
                          {formatDateTimeRange(item.startTime, item.endTime)}
                        </span>
                        <BookingStatusBadge status={item.status} />
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}
          </fieldset>

          <div className="h-px bg-matte-border" aria-hidden="true" />

          <fieldset className="space-y-4">
            <legend className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-sm font-semibold leading-normal text-matte-text-primary">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-matte-border bg-matte-elevated font-inter text-[11px] font-semibold tabular-nums text-matte-text-secondary">
                02
              </span>
              <span className="inline-flex items-center gap-2">
                <UserRound className="h-4 w-4 text-matte-text-secondary" aria-hidden="true" />
                ข้อมูลผู้ขอใช้รถ
              </span>
              {contact ? (
                <span className="inline-flex flex-wrap items-center gap-1.5 text-[11px] font-normal leading-normal text-matte-text-muted">
                  <UserTypeBadge userType={contact.userType} />
                  (เติมจากบัญชีที่เข้าสู่ระบบให้อัตโนมัติ)
                </span>
              ) : null}
            </legend>
            {contact ? (
              <p className="rounded-xl border border-matte-border bg-matte-canvas/50 px-3.5 py-2.5 text-xs leading-relaxed text-matte-text-secondary">
                ผู้ขอใช้: <span className="font-medium text-matte-text-primary">{contact.fullName}</span>
                {' · '}แผนก/สังกัด: <span className="text-matte-text-primary">{contact.department || 'ไม่ระบุ'}</span>
                {' · '}โทร.{' '}
                <span className="tabular-nums text-matte-text-primary">{contact.phone || 'ไม่ระบุ'}</span>
              </p>
            ) : null}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="booking-name" className="label-base">
                  ชื่อ-นามสกุลผู้ขอใช้ <span className="text-[#F87171]">*</span>
                </label>
                <input
                  id="booking-name"
                  type="text"
                  value={form.requesterName}
                  onChange={(event) => updateField('requesterName', event.target.value)}
                  placeholder="เช่น นายสมชาย ใจดี"
                  autoComplete="name"
                  maxLength={100}
                  className={cn('input-base', errors.requesterName && 'border-[#EF4444]')}
                  aria-invalid={Boolean(errors.requesterName)}
                />
                <FieldError message={errors.requesterName} />
              </div>
              <div>
                <label htmlFor="booking-department" className="label-base">
                  แผนก / สังกัด <span className="text-[#F87171]">*</span>
                </label>
                <div className="relative">
                  <Building2
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-matte-text-muted"
                    aria-hidden="true"
                  />
                  <input
                    id="booking-department"
                    type="text"
                    value={form.department}
                    onChange={(event) => updateField('department', event.target.value)}
                    placeholder="เช่น ฝ่ายวิชาการ"
                    maxLength={100}
                    className={cn('input-base pl-10', errors.department && 'border-[#EF4444]')}
                    aria-invalid={Boolean(errors.department)}
                  />
                </div>
                <FieldError message={errors.department} />
              </div>
              <div>
                <label htmlFor="booking-phone" className="label-base">
                  เบอร์โทรศัพท์ติดต่อ <span className="text-[#F87171]">*</span>
                </label>
                <div className="relative">
                  <Phone
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-matte-text-muted"
                    aria-hidden="true"
                  />
                  <input
                    id="booking-phone"
                    type="tel"
                    inputMode="tel"
                    value={form.phone}
                    onChange={(event) => updateField('phone', event.target.value)}
                    placeholder="เช่น 0812345678"
                    autoComplete="tel"
                    maxLength={15}
                    className={cn('input-base pl-10 tabular-nums', errors.phone && 'border-[#EF4444]')}
                    aria-invalid={Boolean(errors.phone)}
                  />
                </div>
                <FieldError message={errors.phone} />
              </div>
              <div>
                <label htmlFor="booking-destination" className="label-base">
                  จุดหมายปลายทาง <span className="text-[#F87171]">*</span>
                </label>
                <div className="relative">
                  <MapPin
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-matte-text-muted"
                    aria-hidden="true"
                  />
                  <input
                    id="booking-destination"
                    type="text"
                    value={form.destination}
                    onChange={(event) => updateField('destination', event.target.value)}
                    placeholder="เช่น วิทยาลัยการอาชีพตรัง"
                    maxLength={200}
                    className={cn('input-base pl-10', errors.destination && 'border-[#EF4444]')}
                    aria-invalid={Boolean(errors.destination)}
                  />
                </div>
                <FieldError message={errors.destination} />
              </div>
              {isStudent ? (
                <div className="sm:col-span-2">
                  <label htmlFor="booking-advisor" className="label-base">
                    ชื่อครูที่ปรึกษา / ครูผู้รับรอง{' '}
                    {requireAdvisor ? <span className="text-[#F87171]">*</span> : null}
                  </label>
                  <input
                    id="booking-advisor"
                    type="text"
                    value={form.advisorName}
                    onChange={(event) => updateField('advisorName', event.target.value)}
                    placeholder="เช่น ครูสมชาย ใจดี (แผนกวิชาช่างยนต์)"
                    maxLength={100}
                    className={cn('input-base', errors.advisorName && 'border-[#EF4444]')}
                    aria-invalid={Boolean(errors.advisorName)}
                  />
                  <FieldError message={errors.advisorName} />
                </div>
              ) : null}
              <div className="sm:col-span-2">
                <label htmlFor="booking-purpose" className="label-base">
                  วัตถุประสงค์การใช้งาน <span className="text-[#F87171]">*</span>
                </label>
                <textarea
                  id="booking-purpose"
                  value={form.purpose}
                  onChange={(event) => updateField('purpose', event.target.value)}
                  placeholder="ระบุภารกิจ เช่น นำนักเรียนร่วมแข่งขันทักษะวิชาชีพ"
                  maxLength={300}
                  rows={3}
                  className={cn('input-base resize-y', errors.purpose && 'border-[#EF4444]')}
                  aria-invalid={Boolean(errors.purpose)}
                />
                <FieldError message={errors.purpose} />
              </div>
            </div>
          </fieldset>

          <div>
            <p className="mb-2.5 flex items-center gap-2.5 text-sm font-semibold leading-normal text-matte-text-primary">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-matte-border bg-matte-elevated font-inter text-[11px] font-semibold tabular-nums text-matte-text-secondary">
                03
              </span>
              ตัวเลือกเพิ่มเติม
            </p>
            <label
              htmlFor="booking-need-driver"
              className={cn(
                'flex items-start gap-3 rounded-xl border border-matte-border bg-matte-elevated p-3.5 transition-colors',
                isMoto || !vehicle.needDriverAvailable ? 'cursor-not-allowed opacity-70' : 'cursor-pointer hover:border-matte-border-hover',
              )}
            >
              <input
                id="booking-need-driver"
                type="checkbox"
                checked={isMoto ? false : form.needDriver}
                disabled={isMoto || !vehicle.needDriverAvailable}
                onChange={(event) => updateField('needDriver', event.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0 rounded border-matte-border bg-matte-canvas accent-[#D1D5DB]"
              />
              <span className="min-w-0">
                <span className="flex items-center gap-2 text-sm font-medium leading-normal text-matte-text-primary">
                  <UsersRound className="h-4 w-4 text-matte-text-secondary" aria-hidden="true" />
                  ต้องการพนักงานขับรถ
                </span>
                <span className="mt-1 block text-xs leading-relaxed text-matte-text-secondary">
                  {isMoto || !vehicle.needDriverAvailable
                    ? 'รถประเภทนี้ไม่มีบริการพนักงานขับรถ ผู้ขอใช้ต้องรับรถและขับเอง'
                    : 'เจ้าหน้าที่จะจัดสรรพนักงานขับรถให้ตามความเหมาะสมของภารกิจ'}
                </span>
              </span>
            </label>
            <FieldError message={errors.needDriver} />
          </div>

          <p className="flex items-start gap-2 rounded-xl border border-matte-border bg-matte-canvas/50 px-3.5 py-3 text-xs leading-relaxed text-matte-text-secondary">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-matte-text-muted" aria-hidden="true" />
            คำขอที่ส่งเข้ามาจะอยู่ในสถานะ “รออนุมัติ” และกันช่วงเวลาไว้ไม่ให้ผู้อื่นจองทับ
            จนกว่าเจ้าหน้าที่จะอนุมัติหรือปฏิเสธ
          </p>
        </form>
      )}
    </Modal>
  );
}
