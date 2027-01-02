'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Banknote,
  Building2,
  CalendarClock,
  Camera,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  ExternalLink,
  Fuel,
  Gauge,
  KeyRound,
  Loader2,
  MapPin,
  MessageSquarePlus,
  Phone,
  Printer,
  RotateCcw,
  Search,
  SearchX,
  Trash2,
  UserCheck,
  UserRound,
  UsersRound,
  X,
} from 'lucide-react';
import { Button, buttonStyles } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import {
  BookingStatusBadge,
  StatusTopBar,
  toneSelectedStyle,
  toneStyle,
} from '@/components/ui/StatusBadge';
import { useToast } from '@/components/ui/Toast';
import { UserTypeBadge } from '@/components/ui/UserTypeBadge';
import {
  BOOKING_STATUS_CONFIG,
  BOOKING_STATUS_ORDER,
  FUEL_LEVEL_CONFIG,
  VEHICLE_STATUS_CONFIG,
} from '@/lib/status-config';
import {
  formatCurrency,
  formatDateTime,
  formatDateTimeRange,
  formatDuration,
  formatNumber,
} from '@/lib/date';
import {
  FUEL_LEVELS,
  type BookingStatus,
  type BookingView,
  type DriverView,
  type FuelLevel,
} from '@/lib/types';
import { cn } from '@/lib/utils';
import { OverdueAlertBanner } from './OverdueAlertBanner';
import { ReportExportBar } from './ReportExportBar';

type AdminAction = 'approve' | 'reject' | 'pickup' | 'return' | 'cancel' | 'note' | 'assignDriver';

const ACTION_SUCCESS_MESSAGE: Record<AdminAction, string> = {
  approve: 'อนุมัติคำขอจองเรียบร้อยแล้ว',
  reject: 'ปฏิเสธคำขอจองเรียบร้อยแล้ว',
  pickup: 'บันทึกออกรถเรียบร้อยแล้ว สถานะรถเปลี่ยนเป็น “มีคนใช้งานอยู่”',
  return: 'บันทึกรับคืนรถและอัปเดตเลขไมล์เรียบร้อยแล้ว',
  cancel: 'ยกเลิกคำขอจองเรียบร้อยแล้ว',
  note: 'บันทึกหมายเหตุเจ้าหน้าที่เรียบร้อยแล้ว',
  assignDriver: 'อัปเดตพนักงานขับรถเรียบร้อยแล้ว',
};

function BookingMeta({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof UserRound;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <p className="flex items-center gap-1.5 text-[11px] leading-normal text-matte-text-muted">
        <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        {label}
      </p>
      <div className="mt-1 text-sm leading-relaxed text-matte-text-primary">{children}</div>
    </div>
  );
}

export function BookingManager({ initialBookings }: { initialBookings: BookingView[] }) {
  const router = useRouter();
  const { showToast } = useToast();

  const [bookings, setBookings] = useState<BookingView[]>(initialBookings);
  useEffect(() => {
    setBookings(initialBookings);
  }, [initialBookings]);

  const [statusFilter, setStatusFilter] = useState<'ALL' | BookingStatus>('ALL');
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState<{ id: string; action: AdminAction } | null>(null);

  // Modal: ปฏิเสธ / หมายเหตุ
  const [rejectTarget, setRejectTarget] = useState<BookingView | null>(null);
  const [rejectNote, setRejectNote] = useState('');
  const [noteTarget, setNoteTarget] = useState<BookingView | null>(null);
  const [noteText, setNoteText] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);

  // Modal: อนุมัติพร้อมมอบหมายคนขับ / แก้ไขคนขับ
  const [driverModal, setDriverModal] = useState<{
    booking: BookingView;
    mode: 'approve' | 'assignDriver';
  } | null>(null);
  const [driverOptions, setDriverOptions] = useState<DriverView[]>([]);
  const [driversLoading, setDriversLoading] = useState(false);
  const [selectedDriverId, setSelectedDriverId] = useState<string>('');
  const [approveNote, setApproveNote] = useState('');

  // Modal: ออกรถ (Check-out)
  const [checkoutTarget, setCheckoutTarget] = useState<BookingView | null>(null);
  const [startMileageInput, setStartMileageInput] = useState('');
  const [checkoutFuel, setCheckoutFuel] = useState<FuelLevel>('FULL');
  const [checkoutNote, setCheckoutNote] = useState('');
  const [checkoutPhotoUrl, setCheckoutPhotoUrl] = useState('');
  const [checkoutPhotoUploading, setCheckoutPhotoUploading] = useState(false);

  // Modal: รับคืนรถ (Check-in)
  const [checkinTarget, setCheckinTarget] = useState<BookingView | null>(null);
  const [endMileageInput, setEndMileageInput] = useState('');
  const [checkinFuel, setCheckinFuel] = useState<FuelLevel>('FULL');
  const [fuelCostInput, setFuelCostInput] = useState('');
  const [checkinNote, setCheckinNote] = useState('');
  const [checkinPhotoUrl, setCheckinPhotoUrl] = useState('');
  const [checkinPhotoUploading, setCheckinPhotoUploading] = useState(false);

  const counts = useMemo(() => {
    const result: Record<BookingStatus, number> = {
      PENDING: 0,
      APPROVED: 0,
      IN_PROGRESS: 0,
      COMPLETED: 0,
      REJECTED: 0,
      CANCELLED: 0,
    };
    for (const booking of bookings) result[booking.status] += 1;
    return result;
  }, [bookings]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return bookings.filter((booking) => {
      if (statusFilter !== 'ALL' && booking.status !== statusFilter) return false;
      if (!q) return true;
      const haystack = [
        booking.bookingCode,
        booking.requesterName,
        booking.userType ?? '',
        booking.department,
        booking.phone,
        booking.destination,
        booking.vehicle?.name ?? '',
        booking.vehicle?.plateNumber ?? '',
        booking.driver?.fullName ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [bookings, statusFilter, query]);

  async function loadDriversForBooking(booking: BookingView) {
    setDriversLoading(true);
    setDriverOptions([]);
    try {
      const params = new URLSearchParams({
        activeOnly: 'true',
        availableStart: booking.startTime,
        availableEnd: booking.endTime,
        excludeBookingId: booking.id,
      });
      const response = await fetch(`/api/drivers?${params.toString()}`);
      const data = (await response.json().catch(() => null)) as { drivers?: DriverView[] } | null;
      if (response.ok && data?.drivers) {
        setDriverOptions(data.drivers);
      }
    } finally {
      setDriversLoading(false);
    }
  }

  async function runAction(
    booking: BookingView,
    action: AdminAction,
    extraPayload: Record<string, unknown> = {},
    isModal = false,
  ): Promise<boolean> {
    if (busy) return false;
    setBusy({ id: booking.id, action });
    try {
      const response = await fetch(`/api/bookings/${booking.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ...extraPayload }),
      });
      const data = (await response.json().catch(() => null)) as
        | { booking?: BookingView; error?: string }
        | null;
      if (!response.ok || !data?.booking) {
        const message = data?.error ?? 'ดำเนินการไม่สำเร็จ กรุณาลองใหม่อีกครั้ง';
        if (isModal) setModalError(message);
        else showToast(message, 'error');
        return false;
      }
      const updated = data.booking;
      setBookings((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      showToast(`${ACTION_SUCCESS_MESSAGE[action]} · ${updated.bookingCode}`, 'success');
      router.refresh();
      return true;
    } catch {
      const message = 'ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่อีกครั้ง';
      if (isModal) setModalError(message);
      else showToast(message, 'error');
      return false;
    } finally {
      setBusy(null);
    }
  }

  function openDriverModal(booking: BookingView, mode: 'approve' | 'assignDriver') {
    setModalError(null);
    setSelectedDriverId(booking.driverId ?? '');
    setApproveNote(booking.adminNote ?? '');
    setDriverModal({ booking, mode });
    void loadDriversForBooking(booking);
  }

  async function confirmDriverModal() {
    if (!driverModal) return;
    const { booking, mode } = driverModal;
    const payload: Record<string, unknown> = {
      driverId: selectedDriverId || null,
    };
    if (mode === 'approve') {
      payload.adminNote = approveNote.trim() || null;
    }
    const ok = await runAction(booking, mode, payload, true);
    if (ok) {
      setDriverModal(null);
    }
  }

  async function handleInspectionPhotoUpload(file: File | undefined, stage: 'checkout' | 'checkin') {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setModalError('รองรับเฉพาะไฟล์รูปภาพ JPG, PNG หรือ WebP เท่านั้น');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setModalError('ขนาดไฟล์รูปภาพต้องไม่เกิน 5 MB');
      return;
    }

    setModalError(null);
    if (stage === 'checkout') setCheckoutPhotoUploading(true);
    else setCheckinPhotoUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('stage', stage);
      const response = await fetch('/api/uploads/booking-photo', {
        method: 'POST',
        body: formData,
      });
      const data = (await response.json().catch(() => null)) as {
        imageUrl?: string;
        error?: string;
      } | null;
      if (!response.ok || !data?.imageUrl) {
        setModalError(data?.error ?? 'อัปโหลดรูปภาพไม่สำเร็จ กรุณาลองใหม่อีกครั้ง');
        return;
      }
      if (stage === 'checkout') setCheckoutPhotoUrl(data.imageUrl);
      else setCheckinPhotoUrl(data.imageUrl);
    } catch {
      setModalError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์เพื่ออัปโหลดรูปได้');
    } finally {
      if (stage === 'checkout') setCheckoutPhotoUploading(false);
      else setCheckinPhotoUploading(false);
    }
  }

  function openCheckout(booking: BookingView) {
    setModalError(null);
    setStartMileageInput(String(booking.startMileage ?? booking.vehicle?.mileage ?? 0));
    setCheckoutFuel(booking.checkoutFuelLevel ?? 'FULL');
    setCheckoutNote(booking.checkoutNote ?? '');
    setCheckoutPhotoUrl(booking.checkoutPhotoUrl ?? '');
    setCheckoutTarget(booking);
  }

  async function confirmCheckout() {
    if (!checkoutTarget || checkoutPhotoUploading) return;
    const mileage = Number(startMileageInput);
    if (startMileageInput.trim() === '' || !Number.isInteger(mileage) || mileage < 0) {
      setModalError('กรุณากรอกเลขไมล์ก่อนออกรถเป็นจำนวนเต็มตั้งแต่ 0 ขึ้นไป');
      return;
    }
    const ok = await runAction(
      checkoutTarget,
      'pickup',
      {
        startMileage: mileage,
        checkoutFuelLevel: checkoutFuel,
        checkoutNote: checkoutNote.trim() || null,
        checkoutPhotoUrl: checkoutPhotoUrl.trim() || null,
      },
      true,
    );
    if (ok) {
      setCheckoutTarget(null);
    }
  }

  function openCheckin(booking: BookingView) {
    setModalError(null);
    const baseline = booking.startMileage ?? booking.vehicle?.mileage ?? 0;
    setEndMileageInput(String(baseline));
    setCheckinFuel(booking.checkoutFuelLevel ?? 'FULL');
    setFuelCostInput('');
    setCheckinNote('');
    setCheckinPhotoUrl(booking.checkinPhotoUrl ?? '');
    setCheckinTarget(booking);
  }

  const checkinStartMileage = checkinTarget
    ? checkinTarget.startMileage ?? checkinTarget.vehicle?.mileage ?? 0
    : 0;
  const parsedEndMileage = endMileageInput.trim() !== '' ? Number(endMileageInput) : Number.NaN;
  const computedDistance =
    Number.isInteger(parsedEndMileage) && parsedEndMileage >= checkinStartMileage
      ? parsedEndMileage - checkinStartMileage
      : null;

  async function confirmCheckin() {
    if (!checkinTarget) return;
    const endMileage = Number(endMileageInput);
    if (endMileageInput.trim() === '' || !Number.isInteger(endMileage) || endMileage < 0) {
      setModalError('กรุณากรอกเลขไมล์หลังคืนรถเป็นจำนวนเต็มตั้งแต่ 0 ขึ้นไป');
      return;
    }
    if (endMileage < checkinStartMileage) {
      setModalError(
        `เลขไมล์หลังคืนรถต้องมากกว่าหรือเท่ากับเลขไมล์ก่อนออกรถ (${formatNumber(checkinStartMileage)} กม.)`,
      );
      return;
    }
    let fuelCost: number | null = null;
    if (fuelCostInput.trim() !== '') {
      const parsedCost = Number(fuelCostInput);
      if (!Number.isFinite(parsedCost) || parsedCost < 0) {
        setModalError('ค่าน้ำมันต้องเป็นตัวเลขตั้งแต่ 0 ขึ้นไป');
        return;
      }
      fuelCost = parsedCost;
    }

    if (checkinPhotoUploading) return;
    const ok = await runAction(
      checkinTarget,
      'return',
      {
        endMileage,
        checkinFuelLevel: checkinFuel,
        fuelCost,
        checkinNote: checkinNote.trim() || null,
        checkinPhotoUrl: checkinPhotoUrl.trim() || null,
      },
      true,
    );
    if (ok) {
      setCheckinTarget(null);
    }
  }

  function openReject(booking: BookingView) {
    setModalError(null);
    setRejectNote(booking.adminNote ?? '');
    setRejectTarget(booking);
  }

  function openNote(booking: BookingView) {
    setModalError(null);
    setNoteText(booking.adminNote ?? '');
    setNoteTarget(booking);
  }

  async function confirmReject() {
    if (!rejectTarget) return;
    const ok = await runAction(rejectTarget, 'reject', { adminNote: rejectNote.trim() || null }, true);
    if (ok) {
      setRejectTarget(null);
      setRejectNote('');
    }
  }

  async function confirmNote() {
    if (!noteTarget) return;
    const ok = await runAction(noteTarget, 'note', { adminNote: noteText.trim() || null }, true);
    if (ok) {
      setNoteTarget(null);
      setNoteText('');
    }
  }

  const hasFilters = Boolean(query.trim()) || statusFilter !== 'ALL';
  const pendingCount = counts.PENDING;
  const overdueBookings = useMemo(() => {
    const nowMs = Date.now();
    return bookings.filter(
      (b) => b.status === 'IN_PROGRESS' && new Date(b.endTime).getTime() < nowMs,
    );
  }, [bookings]);

  return (
    <div>
      <PageHeader
        eyebrow="Booking Approval"
        icon={ClipboardCheck}
        title="อนุมัติคำขอจอง"
        description="ตรวจสอบคำขอจอง มอบหมายพนักงานขับรถ บันทึกเลขไมล์และสภาพรถตอนออกรถ-รับคืนรถ พร้อมพิมพ์ใบขอใช้รถและส่งออกรายงาน Excel"
        actions={
          <span
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 text-sm font-medium leading-normal tabular-nums"
            style={toneStyle(BOOKING_STATUS_CONFIG.PENDING)}
          >
            <Clock3 className="h-4 w-4" aria-hidden="true" />
            รออนุมัติ {pendingCount} รายการ
          </span>
        }
      />

      <OverdueAlertBanner overdueBookings={overdueBookings} />

      {/* แถบส่งออกรายงาน Excel */}
      <ReportExportBar compact className="mb-5" />

      {/* แท็บสถานะ + ค้นหา */}
      <div className="matte-panel mb-5 p-3 sm:p-4">
        <div
          className="scrollbar-thin -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-2"
          role="group"
          aria-label="กรองตามสถานะการจอง"
        >
          <button
            type="button"
            aria-pressed={statusFilter === 'ALL'}
            onClick={() => setStatusFilter('ALL')}
            className={cn(
              'inline-flex h-11 shrink-0 items-center gap-2 rounded-xl border px-3.5 text-sm font-medium leading-normal transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60',
              statusFilter === 'ALL'
                ? 'border-matte-border-hover bg-matte-elevated text-matte-text-primary'
                : 'border-transparent text-matte-text-secondary hover:bg-matte-elevated/60 hover:text-matte-text-primary',
            )}
          >
            ทั้งหมด
            <span className="font-inter text-xs tabular-nums text-matte-text-muted">{bookings.length}</span>
          </button>
          {BOOKING_STATUS_ORDER.map((status) => {
            const tone = BOOKING_STATUS_CONFIG[status];
            const active = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                aria-pressed={active}
                onClick={() => setStatusFilter(status)}
                className={cn(
                  'inline-flex h-11 shrink-0 items-center gap-2 rounded-xl border px-3.5 text-sm font-medium leading-normal transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60',
                  !active &&
                    'border-transparent text-matte-text-secondary hover:bg-matte-elevated/60 hover:text-matte-text-primary',
                )}
                style={active ? toneSelectedStyle(tone) : undefined}
              >
                {tone.label}
                <span className="font-inter text-xs tabular-nums opacity-80">{counts[status]}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex flex-col gap-3 border-t border-matte-border pt-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-md">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-matte-text-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="ค้นหารหัสการจอง ชื่อผู้ขอใช้ คนขับ เบอร์โทร หรือทะเบียนรถ..."
              aria-label="ค้นหาคำขอจอง"
              className="input-base pl-10"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex min-h-[44px] items-center rounded-xl border border-matte-border bg-matte-canvas/50 px-3.5 text-xs leading-normal tabular-nums text-matte-text-secondary">
              แสดง {filtered.length} / {bookings.length} รายการ
            </span>
            {hasFilters ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setQuery('');
                  setStatusFilter('ALL');
                }}
              >
                ล้างตัวกรอง
              </Button>
            ) : null}
          </div>
        </div>
      </div>

      {bookings.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="ยังไม่มีคำขอจองในระบบ"
          description="เมื่อผู้ใช้งานส่งคำขอจองรถผ่านหน้าเว็บ คำขอจะปรากฏที่นี่เพื่อรอการตรวจสอบและอนุมัติ"
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="ไม่พบคำขอจองที่ตรงกับเงื่อนไข"
          description="ลองเปลี่ยนสถานะที่ต้องการดู หรือค้นหาด้วยรหัสการจอง ชื่อผู้ขอใช้ หรือทะเบียนรถอีกครั้ง"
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
        <div className="space-y-4">
          {filtered.map((booking) => {
            const tone = BOOKING_STATUS_CONFIG[booking.status];
            const vehicle = booking.vehicle;
            const isBusy = Boolean(busy) && busy?.id === booking.id;
            const isApproving = busy?.id === booking.id && busy.action === 'approve';
            const anyBusy = Boolean(busy);
            const canAssignDriver =
              booking.needDriver && ['PENDING', 'APPROVED', 'IN_PROGRESS'].includes(booking.status);
            const hasTripRecord =
              booking.startMileage !== null ||
              booking.endMileage !== null ||
              booking.fuelCost !== null ||
              booking.checkoutNote ||
              booking.checkinNote ||
              booking.checkoutPhotoUrl ||
              booking.checkinPhotoUrl;

            return (
              <article key={booking.id} className="overflow-hidden rounded-2xl border border-matte-border bg-matte-surface">
                <StatusTopBar tone={tone} />
                <div className="p-4 sm:p-5">
                  <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
                    <div className="min-w-0 flex-1">
                      {/* หัวการ์ด */}
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                        <span className="font-inter text-base font-semibold leading-normal tabular-nums text-matte-text-primary">
                          {booking.bookingCode}
                        </span>
                        <BookingStatusBadge status={booking.status} />
                        {booking.userType ? <UserTypeBadge userType={booking.userType} /> : null}
                        <span className="text-xs leading-normal text-matte-text-muted">
                          ส่งคำขอ {formatDateTime(booking.createdAt)}
                        </span>
                      </div>

                      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
                        {/* รถ */}
                        <div className="rounded-xl border border-matte-border bg-matte-canvas/40 p-3">
                          <p className="text-[11px] leading-normal text-matte-text-muted">รถที่ขอใช้</p>
                          {vehicle ? (
                            <div className="mt-2 flex items-start gap-3">
                              <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg border border-matte-border bg-matte-elevated">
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
                                <p className="text-sm font-medium leading-normal text-matte-text-primary">
                                  {vehicle.name}
                                </p>
                                <p className="mt-1 text-xs leading-normal tabular-nums text-matte-text-secondary">
                                  {vehicle.plateNumber} · ไมล์ {formatNumber(vehicle.mileage)} กม.
                                </p>
                                <p className="mt-1 text-[11px] leading-normal text-matte-text-muted">
                                  สถานะรถ: {VEHICLE_STATUS_CONFIG[vehicle.status].label}
                                </p>
                              </div>
                            </div>
                          ) : (
                            <p className="mt-2 text-sm text-matte-text-secondary">ไม่พบข้อมูลรถ</p>
                          )}
                        </div>

                        {/* เวลา */}
                        <div className="rounded-xl border border-matte-border bg-matte-canvas/40 p-3">
                          <p className="flex items-center gap-1.5 text-[11px] leading-normal text-matte-text-muted">
                            <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                            ช่วงเวลาที่ขอใช้
                          </p>
                          <p className="mt-2 text-sm font-medium leading-relaxed tabular-nums text-matte-text-primary">
                            {formatDateTimeRange(booking.startTime, booking.endTime)}
                          </p>
                          <p className="mt-1 text-xs leading-normal text-matte-text-secondary">
                            ระยะเวลา {formatDuration(booking.startTime, booking.endTime)}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        <BookingMeta icon={UserRound} label="ผู้ขอใช้ / แผนก">
                          <p className="font-medium">{booking.requesterName}</p>
                          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-matte-text-secondary">
                            <Building2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            {booking.department}
                          </p>
                          {booking.advisorName ? (
                            <p className="mt-0.5 text-xs text-matte-text-muted">
                              ครูที่ปรึกษา/ผู้รับรอง: {booking.advisorName}
                            </p>
                          ) : null}
                        </BookingMeta>
                        <BookingMeta icon={Phone} label="เบอร์โทรศัพท์">
                          <p className="tabular-nums">{booking.phone}</p>
                        </BookingMeta>
                        <BookingMeta icon={UsersRound} label="พนักงานขับรถ">
                          {booking.needDriver ? (
                            booking.driver ? (
                              <div>
                                <p className="font-medium text-matte-text-primary">
                                  {booking.driver.fullName}
                                </p>
                                <p className="mt-0.5 font-inter text-xs tabular-nums text-matte-text-secondary">
                                  {booking.driver.code} · {booking.driver.phone}
                                </p>
                              </div>
                            ) : (
                              <p className="text-xs font-medium text-[#FBBF24]">
                                ต้องการคนขับ (ยังไม่ได้มอบหมาย)
                              </p>
                            )
                          ) : (
                            <p>ผู้ขอใช้ขับเอง</p>
                          )}
                        </BookingMeta>
                        <BookingMeta icon={MapPin} label="จุดหมายปลายทาง">
                          <p>{booking.destination}</p>
                        </BookingMeta>
                        <div className="sm:col-span-2 lg:col-span-2">
                          <BookingMeta icon={ClipboardCheck} label="วัตถุประสงค์">
                            <p>{booking.purpose}</p>
                          </BookingMeta>
                        </div>
                      </div>

                      {/* สรุปการออกรถ / คืนรถ (Check-out / Check-in) */}
                      {hasTripRecord ? (
                        <div className="mt-4 rounded-xl border border-matte-border bg-matte-canvas/50 p-3.5">
                          <p className="flex items-center gap-1.5 text-xs font-medium text-matte-text-secondary">
                            <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
                            บันทึกการใช้งานจริง (Check-out / Check-in)
                          </p>
                          <div className="mt-2.5 grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
                            <div>
                              <span className="text-matte-text-muted">เลขไมล์ออก – กลับ</span>
                              <p className="mt-0.5 font-inter font-medium tabular-nums text-matte-text-primary">
                                {booking.startMileage !== null ? formatNumber(booking.startMileage) : '—'}
                                {' → '}
                                {booking.endMileage !== null ? formatNumber(booking.endMileage) : '—'} กม.
                              </p>
                            </div>
                            <div>
                              <span className="text-matte-text-muted">ระยะทางรวม</span>
                              <p className="mt-0.5 font-inter font-medium tabular-nums text-matte-text-primary">
                                {booking.distanceKm !== null ? `${formatNumber(booking.distanceKm)} กม.` : '—'}
                              </p>
                            </div>
                            <div>
                              <span className="text-matte-text-muted">ระดับน้ำมัน (ออก / คืน)</span>
                              <p className="mt-0.5 font-medium text-matte-text-primary">
                                {booking.checkoutFuelLevel
                                  ? FUEL_LEVEL_CONFIG[booking.checkoutFuelLevel].shortLabel
                                  : '—'}
                                {' / '}
                                {booking.checkinFuelLevel
                                  ? FUEL_LEVEL_CONFIG[booking.checkinFuelLevel].shortLabel
                                  : '—'}
                              </p>
                            </div>
                            <div>
                              <span className="text-matte-text-muted">ค่าน้ำมันที่เบิก/เติม</span>
                              <p className="mt-0.5 font-inter font-medium tabular-nums text-matte-text-primary">
                                {formatCurrency(booking.fuelCost)}
                              </p>
                            </div>
                          </div>
                          {booking.checkoutNote || booking.checkinNote ? (
                            <div className="mt-2.5 space-y-1 border-t border-matte-border pt-2.5 text-xs text-matte-text-secondary">
                              {booking.checkoutNote ? (
                                <p>
                                  <span className="font-medium text-matte-text-primary">สภาพตอนออก: </span>
                                  {booking.checkoutNote}
                                </p>
                              ) : null}
                              {booking.checkinNote ? (
                                <p>
                                  <span className="font-medium text-matte-text-primary">สภาพตอนคืน: </span>
                                  {booking.checkinNote}
                                </p>
                              ) : null}
                            </div>
                          ) : null}
                          {booking.checkoutPhotoUrl || booking.checkinPhotoUrl ? (
                            <div className="mt-2.5 grid grid-cols-2 gap-3 border-t border-matte-border pt-2.5 sm:max-w-md">
                              {booking.checkoutPhotoUrl ? (
                                <a
                                  href={booking.checkoutPhotoUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="group block overflow-hidden rounded-xl border border-matte-border bg-matte-surface transition-colors hover:border-matte-border-hover"
                                >
                                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-matte-canvas">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                      src={booking.checkoutPhotoUrl}
                                      alt={`รูปสภาพรถก่อนออก ${booking.bookingCode}`}
                                      className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                                    />
                                  </div>
                                  <div className="flex items-center justify-between px-2.5 py-1.5 text-[11px] text-matte-text-secondary">
                                    <span>รูปก่อนออกรถ</span>
                                    <ExternalLink className="h-3 w-3 text-matte-text-muted" aria-hidden="true" />
                                  </div>
                                </a>
                              ) : null}
                              {booking.checkinPhotoUrl ? (
                                <a
                                  href={booking.checkinPhotoUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="group block overflow-hidden rounded-xl border border-matte-border bg-matte-surface transition-colors hover:border-matte-border-hover"
                                >
                                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-matte-canvas">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                      src={booking.checkinPhotoUrl}
                                      alt={`รูปสภาพรถตอนคืน ${booking.bookingCode}`}
                                      className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                                    />
                                  </div>
                                  <div className="flex items-center justify-between px-2.5 py-1.5 text-[11px] text-matte-text-secondary">
                                    <span>รูปตอนคืนรถ</span>
                                    <ExternalLink className="h-3 w-3 text-matte-text-muted" aria-hidden="true" />
                                  </div>
                                </a>
                              ) : null}
                            </div>
                          ) : null}
                        </div>
                      ) : null}

                      {booking.adminNote ? (
                        <div className="mt-4 rounded-xl border border-matte-border bg-matte-elevated px-3.5 py-3 text-sm leading-relaxed">
                          <span className="font-medium text-matte-text-primary">หมายเหตุเจ้าหน้าที่: </span>
                          <span className="text-matte-text-secondary">{booking.adminNote}</span>
                        </div>
                      ) : null}
                    </div>

                    {/* ปุ่มดำเนินการ */}
                    <div className="flex shrink-0 flex-wrap gap-2 border-t border-matte-border pt-4 xl:w-[210px] xl:flex-col xl:border-l xl:border-t-0 xl:pl-5 xl:pt-0">
                      {booking.status === 'PENDING' ? (
                        <>
                          <Button
                            variant="outline"
                            loading={isApproving}
                            disabled={anyBusy && !isApproving}
                            onClick={() =>
                              booking.needDriver
                                ? openDriverModal(booking, 'approve')
                                : runAction(booking, 'approve')
                            }
                            style={toneStyle(VEHICLE_STATUS_CONFIG.AVAILABLE)}
                            className="flex-1 xl:w-full xl:flex-none"
                          >
                            {!isApproving ? <Check className="h-4 w-4" aria-hidden="true" /> : null}
                            {booking.needDriver ? 'อนุมัติ / มอบหมายคนขับ' : 'อนุมัติคำขอ'}
                          </Button>
                          <Button
                            variant="outline"
                            disabled={anyBusy}
                            onClick={() => openReject(booking)}
                            style={toneStyle(BOOKING_STATUS_CONFIG.REJECTED)}
                            className="flex-1 xl:w-full xl:flex-none"
                          >
                            <X className="h-4 w-4" aria-hidden="true" />
                            ปฏิเสธคำขอ
                          </Button>
                        </>
                      ) : null}

                      {booking.status === 'APPROVED' ? (
                        <>
                          <Button
                            disabled={anyBusy}
                            onClick={() => openCheckout(booking)}
                            className="flex-1 xl:w-full xl:flex-none"
                          >
                            <KeyRound className="h-4 w-4" aria-hidden="true" />
                            ออกรถ (Check-out)
                          </Button>
                          <Button
                            variant="outline"
                            disabled={anyBusy}
                            onClick={() => openReject(booking)}
                            style={toneStyle(BOOKING_STATUS_CONFIG.REJECTED)}
                            className="flex-1 xl:w-full xl:flex-none"
                          >
                            <X className="h-4 w-4" aria-hidden="true" />
                            ไม่อนุมัติ / ยกเลิก
                          </Button>
                        </>
                      ) : null}

                      {booking.status === 'IN_PROGRESS' ? (
                        <Button
                          variant="outline"
                          disabled={anyBusy}
                          onClick={() => openCheckin(booking)}
                          style={toneStyle(VEHICLE_STATUS_CONFIG.AVAILABLE)}
                          className="flex-1 xl:w-full xl:flex-none"
                        >
                          <RotateCcw className="h-4 w-4" aria-hidden="true" />
                          รับคืนรถ (Check-in)
                        </Button>
                      ) : null}

                      {canAssignDriver ? (
                        <Button
                          variant="outline"
                          disabled={anyBusy}
                          onClick={() => openDriverModal(booking, 'assignDriver')}
                          className="flex-1 xl:w-full xl:flex-none"
                        >
                          <UserCheck className="h-4 w-4" aria-hidden="true" />
                          {booking.driver ? 'เปลี่ยนคนขับ' : 'มอบหมายคนขับ'}
                        </Button>
                      ) : null}

                      {['COMPLETED', 'REJECTED', 'CANCELLED'].includes(booking.status) ? (
                        <div className="flex w-full items-start gap-2 rounded-xl border border-matte-border bg-matte-canvas/50 px-3.5 py-3 text-xs leading-relaxed text-matte-text-secondary">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-matte-text-muted" aria-hidden="true" />
                          <span>
                            {booking.status === 'COMPLETED'
                              ? 'รายการนี้คืนรถเรียบร้อยแล้ว'
                              : 'รายการนี้สิ้นสุดแล้ว'}
                          </span>
                        </div>
                      ) : null}

                      <Link
                        href={`/bookings/${booking.id}/print`}
                        target="_blank"
                        className={buttonStyles({
                          variant: 'outline',
                          className: 'flex-1 xl:w-full xl:flex-none',
                        })}
                      >
                        <Printer className="h-4 w-4" aria-hidden="true" />
                        พิมพ์ใบขอใช้รถ
                      </Link>

                      <Button
                        variant="ghost"
                        disabled={anyBusy}
                        onClick={() => openNote(booking)}
                        className="flex-1 xl:w-full xl:flex-none"
                      >
                        <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
                        {booking.adminNote ? 'แก้ไขหมายเหตุ' : 'เพิ่มหมายเหตุ'}
                      </Button>

                      {isBusy && busy ? (
                        <p className="w-full text-center text-[11px] leading-normal text-matte-text-muted xl:text-left">
                          กำลังบันทึกการดำเนินการ...
                        </p>
                      ) : null}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal อนุมัติพร้อมมอบหมายพนักงานขับรถ / แก้ไขคนขับ */}
      <Modal
        open={Boolean(driverModal)}
        onClose={() => {
          if (!busy) {
            setDriverModal(null);
            setModalError(null);
          }
        }}
        title={
          driverModal?.mode === 'approve'
            ? 'อนุมัติคำขอและมอบหมายพนักงานขับรถ'
            : 'มอบหมาย / เปลี่ยนพนักงานขับรถ'
        }
        description={
          driverModal
            ? `${driverModal.booking.bookingCode} · ${driverModal.booking.vehicle?.name ?? ''} (${formatDateTimeRange(
                driverModal.booking.startTime,
                driverModal.booking.endTime,
              )})`
            : undefined
        }
        size="md"
        preventClose={Boolean(busy)}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => {
                setDriverModal(null);
                setModalError(null);
              }}
              disabled={Boolean(busy)}
            >
              ยกเลิก
            </Button>
            <Button
              variant={driverModal?.mode === 'approve' ? 'outline' : 'primary'}
              loading={busy?.action === driverModal?.mode}
              disabled={Boolean(busy)}
              onClick={confirmDriverModal}
              style={
                driverModal?.mode === 'approve'
                  ? toneStyle(VEHICLE_STATUS_CONFIG.AVAILABLE)
                  : undefined
              }
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              {driverModal?.mode === 'approve' ? 'ยืนยันอนุมัติคำขอ' : 'บันทึกพนักงานขับรถ'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {modalError ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm leading-relaxed"
              style={toneStyle(BOOKING_STATUS_CONFIG.REJECTED)}
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>{modalError}</p>
            </div>
          ) : null}

          <div>
            <label htmlFor="assign-driver-select" className="label-base">
              เลือกพนักงานขับรถ (เฉพาะผู้ที่เปิดใช้งานอยู่)
            </label>
            <select
              id="assign-driver-select"
              value={selectedDriverId}
              onChange={(event) => {
                setSelectedDriverId(event.target.value);
                if (modalError) setModalError(null);
              }}
              disabled={driversLoading || Boolean(busy)}
              className="select-base"
            >
              <option value="">— ยังไม่ระบุพนักงานขับรถ —</option>
              {driverOptions.map((driver) => {
                const available = driver.isAvailable !== false;
                return (
                  <option key={driver.id} value={driver.id} disabled={!available}>
                    {driver.fullName} ({driver.code}) —{' '}
                    {available
                      ? 'ว่าง'
                      : `ติดคิวช่วงเวลานี้${driver.conflictBookingCode ? ` (${driver.conflictBookingCode})` : ''}`}
                  </option>
                );
              })}
            </select>
            {driversLoading ? (
              <p className="mt-1.5 text-xs text-matte-text-muted">กำลังตรวจสอบคิวว่างของพนักงานขับรถ...</p>
            ) : driverOptions.length === 0 ? (
              <p className="mt-1.5 text-xs text-[#FBBF24]">
                ยังไม่มีพนักงานขับรถที่เปิดใช้งานในระบบ สามารถเพิ่มได้ที่เมนู “พนักงานขับรถ”
              </p>
            ) : (
              <p className="mt-1.5 text-xs text-matte-text-muted">
                ระบบตรวจสอบการทับซ้อนกับคำขอที่อนุมัติแล้วและกำลังใช้งานให้อัตโนมัติ
              </p>
            )}
          </div>

          {driverModal?.mode === 'approve' ? (
            <div>
              <label htmlFor="approve-note" className="label-base">
                หมายเหตุเจ้าหน้าที่ (ไม่บังคับ)
              </label>
              <textarea
                id="approve-note"
                value={approveNote}
                onChange={(event) => setApproveNote(event.target.value)}
                placeholder="เช่น กรุณามารับกุญแจก่อนเวลา 15 นาที"
                rows={3}
                maxLength={500}
                className="input-base resize-y"
                disabled={Boolean(busy)}
              />
            </div>
          ) : null}
        </div>
      </Modal>

      {/* Modal ออกรถ (Check-out) */}
      <Modal
        open={Boolean(checkoutTarget)}
        onClose={() => {
          if (!busy) {
            setCheckoutTarget(null);
            setModalError(null);
          }
        }}
        title="บันทึกออกรถ (Check-out)"
        description={
          checkoutTarget
            ? `${checkoutTarget.bookingCode} · ${checkoutTarget.vehicle?.name ?? ''} (${checkoutTarget.vehicle?.plateNumber ?? ''})`
            : undefined
        }
        size="md"
        preventClose={Boolean(busy)}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => {
                setCheckoutTarget(null);
                setModalError(null);
              }}
              disabled={Boolean(busy)}
            >
              ยกเลิก
            </Button>
            <Button
              loading={busy?.action === 'pickup'}
              disabled={Boolean(busy)}
              onClick={confirmCheckout}
            >
              {busy?.action !== 'pickup' ? <KeyRound className="h-4 w-4" aria-hidden="true" /> : null}
              ยืนยันปล่อยรถ
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {modalError ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm leading-relaxed"
              style={toneStyle(BOOKING_STATUS_CONFIG.REJECTED)}
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>{modalError}</p>
            </div>
          ) : null}

          <div>
            <label htmlFor="checkout-mileage" className="label-base">
              เลขไมล์ก่อนออกรถ (กม.) <span className="text-[#F87171]">*</span>
            </label>
            <div className="relative">
              <Gauge
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-matte-text-muted"
                aria-hidden="true"
              />
              <input
                id="checkout-mileage"
                type="number"
                inputMode="numeric"
                min={0}
                value={startMileageInput}
                onChange={(event) => {
                  setStartMileageInput(event.target.value);
                  if (modalError) setModalError(null);
                }}
                className="input-base pl-10 tabular-nums"
                disabled={Boolean(busy)}
              />
            </div>
            <p className="mt-1 text-xs tabular-nums text-matte-text-muted">
              เลขไมล์ล่าสุดในระบบ: {formatNumber(checkoutTarget?.vehicle?.mileage ?? 0)} กม.
            </p>
          </div>

          <div>
            <label htmlFor="checkout-fuel" className="label-base">
              ระดับน้ำมันก่อนออกรถ
            </label>
            <div className="relative">
              <Fuel
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-matte-text-muted"
                aria-hidden="true"
              />
              <select
                id="checkout-fuel"
                value={checkoutFuel}
                onChange={(event) => setCheckoutFuel(event.target.value as FuelLevel)}
                className="select-base pl-10"
                disabled={Boolean(busy)}
              >
                {FUEL_LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {FUEL_LEVEL_CONFIG[level].label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="checkout-note" className="label-base">
              หมายเหตุสภาพรถก่อนออกรถ
            </label>
            <textarea
              id="checkout-note"
              value={checkoutNote}
              onChange={(event) => setCheckoutNote(event.target.value)}
              placeholder="เช่น สภาพปกติ อุปกรณ์ครบ ยางอะไหล่และกุญแจพร้อม"
              rows={3}
              maxLength={500}
              className="input-base resize-y"
              disabled={Boolean(busy)}
            />
          </div>

          <div>
            <span className="label-base">รูปถ่ายสภาพรถก่อนออกรถ (ไม่บังคับ)</span>
            {checkoutPhotoUrl ? (
              <div className="overflow-hidden rounded-xl border border-matte-border bg-matte-canvas/60">
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-matte-canvas">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={checkoutPhotoUrl}
                    alt="ตัวอย่างรูปสภาพรถก่อนออกรถ"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex items-center justify-between gap-2 px-3 py-2">
                  <a
                    href={checkoutPhotoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs text-matte-text-secondary hover:text-matte-text-primary"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    เปิดดูรูปเต็ม
                  </a>
                  <button
                    type="button"
                    onClick={() => setCheckoutPhotoUrl('')}
                    disabled={Boolean(busy) || checkoutPhotoUploading}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-[#F87171] transition-colors hover:bg-[rgba(239,68,68,0.12)] disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    ลบรูป
                  </button>
                </div>
              </div>
            ) : (
              <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-matte-border bg-matte-canvas/50 px-4 py-4 text-center transition-colors hover:border-matte-border-hover hover:bg-matte-elevated/40">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  capture="environment"
                  className="sr-only"
                  disabled={Boolean(busy) || checkoutPhotoUploading}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    void handleInspectionPhotoUpload(file, 'checkout');
                    event.target.value = '';
                  }}
                />
                {checkoutPhotoUploading ? (
                  <Loader2 className="h-5 w-5 animate-spin text-matte-text-secondary" aria-hidden="true" />
                ) : (
                  <Camera className="h-5 w-5 text-matte-text-secondary" aria-hidden="true" />
                )}
                <span className="text-xs font-medium text-matte-text-primary">
                  {checkoutPhotoUploading ? 'กำลังอัปโหลดรูปภาพ...' : 'ถ่ายรูปหรือเลือกไฟล์สภาพรถก่อนออก'}
                </span>
                <span className="text-[11px] text-matte-text-muted">รองรับ JPG, PNG, WebP ไม่เกิน 5 MB</span>
              </label>
            )}
          </div>
        </div>
      </Modal>

      {/* Modal รับคืนรถ (Check-in) */}
      <Modal
        open={Boolean(checkinTarget)}
        onClose={() => {
          if (!busy) {
            setCheckinTarget(null);
            setModalError(null);
          }
        }}
        title="บันทึกรับคืนรถ (Check-in)"
        description={
          checkinTarget
            ? `${checkinTarget.bookingCode} · ${checkinTarget.vehicle?.name ?? ''} (${checkinTarget.vehicle?.plateNumber ?? ''})`
            : undefined
        }
        size="md"
        preventClose={Boolean(busy)}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => {
                setCheckinTarget(null);
                setModalError(null);
              }}
              disabled={Boolean(busy)}
            >
              ยกเลิก
            </Button>
            <Button
              variant="outline"
              loading={busy?.action === 'return'}
              disabled={Boolean(busy)}
              onClick={confirmCheckin}
              style={toneStyle(VEHICLE_STATUS_CONFIG.AVAILABLE)}
            >
              {busy?.action !== 'return' ? <RotateCcw className="h-4 w-4" aria-hidden="true" /> : null}
              ยืนยันรับคืนรถ
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {modalError ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm leading-relaxed"
              style={toneStyle(BOOKING_STATUS_CONFIG.REJECTED)}
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>{modalError}</p>
            </div>
          ) : null}

          <div className="grid grid-cols-2 gap-3 rounded-xl border border-matte-border bg-matte-canvas/50 p-3.5">
            <div>
              <p className="text-[11px] text-matte-text-muted">เลขไมล์ก่อนออกรถ</p>
              <p className="mt-1 font-inter text-base font-semibold tabular-nums text-matte-text-primary">
                {formatNumber(checkinStartMileage)} กม.
              </p>
            </div>
            <div>
              <p className="text-[11px] text-matte-text-muted">ระยะทางใช้งานจริง (คำนวณอัตโนมัติ)</p>
              <p
                className="mt-1 font-inter text-base font-semibold tabular-nums"
                style={{
                  color:
                    computedDistance !== null
                      ? VEHICLE_STATUS_CONFIG.AVAILABLE.text
                      : 'var(--matte-text-muted)',
                }}
              >
                {computedDistance !== null ? `${formatNumber(computedDistance)} กม.` : '—'}
              </p>
            </div>
          </div>

          <div>
            <label htmlFor="checkin-mileage" className="label-base">
              เลขไมล์หลังคืนรถ (กม.) <span className="text-[#F87171]">*</span>
            </label>
            <div className="relative">
              <Gauge
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-matte-text-muted"
                aria-hidden="true"
              />
              <input
                id="checkin-mileage"
                type="number"
                inputMode="numeric"
                min={checkinStartMileage}
                value={endMileageInput}
                onChange={(event) => {
                  setEndMileageInput(event.target.value);
                  if (modalError) setModalError(null);
                }}
                className="input-base pl-10 tabular-nums"
                disabled={Boolean(busy)}
              />
            </div>
            <p className="mt-1 text-xs text-matte-text-muted">
              ระบบจะอัปเดตเลขไมล์ล่าสุดของรถ และเปลี่ยนสถานะรถเป็น “ว่าง” ให้อัตโนมัติ
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="checkin-fuel" className="label-base">
                ระดับน้ำมันตอนคืนรถ
              </label>
              <select
                id="checkin-fuel"
                value={checkinFuel}
                onChange={(event) => setCheckinFuel(event.target.value as FuelLevel)}
                className="select-base"
                disabled={Boolean(busy)}
              >
                {FUEL_LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {FUEL_LEVEL_CONFIG[level].label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="checkin-fuel-cost" className="label-base">
                ค่าน้ำมันที่เบิก/เติมจริง (บาท)
              </label>
              <div className="relative">
                <Banknote
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-matte-text-muted"
                  aria-hidden="true"
                />
                <input
                  id="checkin-fuel-cost"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="0.01"
                  value={fuelCostInput}
                  onChange={(event) => setFuelCostInput(event.target.value)}
                  placeholder="ไม่บังคับ — เช่น 850"
                  className="input-base pl-10 tabular-nums"
                  disabled={Boolean(busy)}
                />
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="checkin-note" className="label-base">
              หมายเหตุสภาพรถตอนคืนรถ
            </label>
            <textarea
              id="checkin-note"
              value={checkinNote}
              onChange={(event) => setCheckinNote(event.target.value)}
              placeholder="เช่น สภาพเรียบร้อยดี หรือพบรอยขีดข่วนบริเวณกันชนหน้า"
              rows={3}
              maxLength={500}
              className="input-base resize-y"
              disabled={Boolean(busy)}
            />
          </div>

          <div>
            <span className="label-base">รูปถ่ายสภาพรถตอนคืนรถ (ไม่บังคับ)</span>
            {checkinPhotoUrl ? (
              <div className="overflow-hidden rounded-xl border border-matte-border bg-matte-canvas/60">
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-matte-canvas">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={checkinPhotoUrl}
                    alt="ตัวอย่างรูปสภาพรถตอนคืนรถ"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex items-center justify-between gap-2 px-3 py-2">
                  <a
                    href={checkinPhotoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs text-matte-text-secondary hover:text-matte-text-primary"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    เปิดดูรูปเต็ม
                  </a>
                  <button
                    type="button"
                    onClick={() => setCheckinPhotoUrl('')}
                    disabled={Boolean(busy) || checkinPhotoUploading}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-[#F87171] transition-colors hover:bg-[rgba(239,68,68,0.12)] disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    ลบรูป
                  </button>
                </div>
              </div>
            ) : (
              <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-matte-border bg-matte-canvas/50 px-4 py-4 text-center transition-colors hover:border-matte-border-hover hover:bg-matte-elevated/40">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  capture="environment"
                  className="sr-only"
                  disabled={Boolean(busy) || checkinPhotoUploading}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    void handleInspectionPhotoUpload(file, 'checkin');
                    event.target.value = '';
                  }}
                />
                {checkinPhotoUploading ? (
                  <Loader2 className="h-5 w-5 animate-spin text-matte-text-secondary" aria-hidden="true" />
                ) : (
                  <Camera className="h-5 w-5 text-matte-text-secondary" aria-hidden="true" />
                )}
                <span className="text-xs font-medium text-matte-text-primary">
                  {checkinPhotoUploading ? 'กำลังอัปโหลดรูปภาพ...' : 'ถ่ายรูปหรือเลือกไฟล์สภาพรถตอนคืน'}
                </span>
                <span className="text-[11px] text-matte-text-muted">รองรับ JPG, PNG, WebP ไม่เกิน 5 MB</span>
              </label>
            )}
          </div>
        </div>
      </Modal>

      {/* Modal ปฏิเสธคำขอ */}
      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => {
          if (!busy) {
            setRejectTarget(null);
            setModalError(null);
          }
        }}
        title={rejectTarget?.status === 'APPROVED' ? 'ยกเลิก/ไม่อนุมัติคำขอที่อนุมัติแล้ว' : 'ปฏิเสธคำขอจอง'}
        description={
          rejectTarget
            ? `${rejectTarget.bookingCode} · ${rejectTarget.requesterName} — คำขอจะเปลี่ยนเป็น “ไม่อนุมัติ” และคืนช่วงเวลาให้ผู้อื่นจองได้`
            : undefined
        }
        size="md"
        preventClose={Boolean(busy)}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => {
                setRejectTarget(null);
                setModalError(null);
              }}
              disabled={Boolean(busy)}
            >
              ยกเลิก
            </Button>
            <Button
              variant="outline"
              loading={busy?.action === 'reject'}
              disabled={Boolean(busy) && busy?.action !== 'reject'}
              onClick={confirmReject}
              style={toneStyle(BOOKING_STATUS_CONFIG.REJECTED)}
            >
              {busy?.action !== 'reject' ? <X className="h-4 w-4" aria-hidden="true" /> : null}
              ยืนยันการปฏิเสธ
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {modalError ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm leading-relaxed"
              style={toneStyle(BOOKING_STATUS_CONFIG.REJECTED)}
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>{modalError}</p>
            </div>
          ) : null}
          <div>
            <label htmlFor="reject-note" className="label-base">
              เหตุผลการปฏิเสธ (จะแสดงให้ผู้ขอใช้เห็น)
            </label>
            <textarea
              id="reject-note"
              value={rejectNote}
              onChange={(event) => {
                setRejectNote(event.target.value);
                if (modalError) setModalError(null);
              }}
              placeholder="เช่น รถอยู่ระหว่างซ่อมบำรุง หรือช่วงเวลาทับซ้อนกับภารกิจสำคัญของวิทยาลัยฯ"
              maxLength={500}
              rows={4}
              className="input-base resize-y"
              disabled={Boolean(busy)}
            />
          </div>
        </div>
      </Modal>

      {/* Modal หมายเหตุเจ้าหน้าที่ */}
      <Modal
        open={Boolean(noteTarget)}
        onClose={() => {
          if (!busy) {
            setNoteTarget(null);
            setModalError(null);
          }
        }}
        title="หมายเหตุเจ้าหน้าที่"
        description={noteTarget ? `สำหรับคำขอ ${noteTarget.bookingCode} — ผู้ขอใช้จะเห็นข้อความนี้ในหน้าตรวจสอบการจอง` : undefined}
        size="md"
        preventClose={Boolean(busy)}
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => {
                setNoteTarget(null);
                setModalError(null);
              }}
              disabled={Boolean(busy)}
            >
              ยกเลิก
            </Button>
            <Button
              loading={busy?.action === 'note'}
              disabled={Boolean(busy) && busy?.action !== 'note'}
              onClick={confirmNote}
            >
              {busy?.action !== 'note' ? <Check className="h-4 w-4" aria-hidden="true" /> : null}
              บันทึกหมายเหตุ
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {modalError ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm leading-relaxed"
              style={toneStyle(BOOKING_STATUS_CONFIG.REJECTED)}
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>{modalError}</p>
            </div>
          ) : null}
          <div>
            <label htmlFor="admin-note" className="label-base">
              รายละเอียดหมายเหตุ
            </label>
            <textarea
              id="admin-note"
              value={noteText}
              onChange={(event) => {
                setNoteText(event.target.value);
                if (modalError) setModalError(null);
              }}
              placeholder="เช่น อนุมัติแล้ว กรุณารับรถก่อนเวลา 08:00 น."
              maxLength={500}
              rows={4}
              className="input-base resize-y"
              disabled={Boolean(busy)}
            />
            <p className="mt-1.5 text-xs leading-relaxed text-matte-text-muted">
              เว้นว่างเพื่อลบหมายเหตุเดิมออก
            </p>
          </div>
        </div>
      </Modal>
    </div>
  );
}
