'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Building2,
  CalendarClock,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  KeyRound,
  MapPin,
  MessageSquarePlus,
  Phone,
  RotateCcw,
  Search,
  SearchX,
  UserRound,
  UsersRound,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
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
  VEHICLE_STATUS_CONFIG,
} from '@/lib/status-config';
import {
  formatDateTime,
  formatDateTimeRange,
  formatDuration,
} from '@/lib/date';
import type { BookingStatus, BookingView } from '@/lib/types';
import { cn } from '@/lib/utils';

type AdminAction = 'approve' | 'reject' | 'pickup' | 'return' | 'cancel' | 'note';

const ACTION_SUCCESS_MESSAGE: Record<AdminAction, string> = {
  approve: 'อนุมัติคำขอจองเรียบร้อยแล้ว',
  reject: 'ปฏิเสธคำขอจองเรียบร้อยแล้ว',
  pickup: 'บันทึกรับรถเรียบร้อยแล้ว สถานะรถเปลี่ยนเป็น “มีคนใช้งานอยู่”',
  return: 'บันทึกคืนรถเรียบร้อยแล้ว สถานะรถเปลี่ยนเป็น “ว่าง”',
  cancel: 'ยกเลิกคำขอจองเรียบร้อยแล้ว',
  note: 'บันทึกหมายเหตุเจ้าหน้าที่เรียบร้อยแล้ว',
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

  const [rejectTarget, setRejectTarget] = useState<BookingView | null>(null);
  const [rejectNote, setRejectNote] = useState('');
  const [noteTarget, setNoteTarget] = useState<BookingView | null>(null);
  const [noteText, setNoteText] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);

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
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [bookings, statusFilter, query]);

  async function runAction(
    booking: BookingView,
    action: AdminAction,
    adminNote?: string | null,
  ): Promise<boolean> {
    if (busy) return false;
    setBusy({ id: booking.id, action });
    try {
      const response = await fetch(`/api/bookings/${booking.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ...(adminNote !== undefined ? { adminNote } : {}) }),
      });
      const data = (await response.json().catch(() => null)) as
        | { booking?: BookingView; error?: string }
        | null;
      if (!response.ok || !data?.booking) {
        const message = data?.error ?? 'ดำเนินการไม่สำเร็จ กรุณาลองใหม่อีกครั้ง';
        if (action === 'reject' || action === 'note') setModalError(message);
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
      if (action === 'reject' || action === 'note') setModalError(message);
      else showToast(message, 'error');
      return false;
    } finally {
      setBusy(null);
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
    const ok = await runAction(rejectTarget, 'reject', rejectNote.trim() || null);
    if (ok) {
      setRejectTarget(null);
      setRejectNote('');
    }
  }

  async function confirmNote() {
    if (!noteTarget) return;
    const ok = await runAction(noteTarget, 'note', noteText.trim() || null);
    if (ok) {
      setNoteTarget(null);
      setNoteText('');
    }
  }

  const hasFilters = Boolean(query.trim()) || statusFilter !== 'ALL';
  const pendingCount = counts.PENDING;

  return (
    <div>
      <PageHeader
        eyebrow="Booking Approval"
        icon={ClipboardCheck}
        title="อนุมัติคำขอจอง"
        description="ตรวจสอบคำขอจองรถทั้งหมด อนุมัติหรือปฏิเสธคำขอ และบันทึกการรับรถ-คืนรถเพื่ออัปเดตสถานะสีของยานพาหนะให้อัตโนมัติ"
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
              placeholder="ค้นหารหัสการจอง ชื่อผู้ขอใช้ เบอร์โทร หรือทะเบียนรถ..."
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
            const isPickedUp = busy?.id === booking.id && busy.action === 'pickup';
            const isReturned = busy?.id === booking.id && busy.action === 'return';
            const isApproving = busy?.id === booking.id && busy.action === 'approve';
            const anyBusy = Boolean(busy);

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
                                  {vehicle.plateNumber}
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
                        </BookingMeta>
                        <BookingMeta icon={Phone} label="เบอร์โทรศัพท์">
                          <p className="tabular-nums">{booking.phone}</p>
                        </BookingMeta>
                        <BookingMeta icon={UsersRound} label="การเดินทาง">
                          <p>{booking.needDriver ? 'ต้องการพนักงานขับรถ' : 'ผู้ขอใช้ขับเอง'}</p>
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

                      {booking.adminNote ? (
                        <div className="mt-4 rounded-xl border border-matte-border bg-matte-elevated px-3.5 py-3 text-sm leading-relaxed">
                          <span className="font-medium text-matte-text-primary">หมายเหตุเจ้าหน้าที่: </span>
                          <span className="text-matte-text-secondary">{booking.adminNote}</span>
                        </div>
                      ) : null}
                    </div>

                    {/* ปุ่มดำเนินการ */}
                    <div className="flex shrink-0 flex-wrap gap-2 border-t border-matte-border pt-4 xl:w-[200px] xl:flex-col xl:border-l xl:border-t-0 xl:pl-5 xl:pt-0">
                      {booking.status === 'PENDING' ? (
                        <>
                          <Button
                            variant="outline"
                            loading={isApproving}
                            disabled={anyBusy && !isApproving}
                            onClick={() => runAction(booking, 'approve')}
                            style={toneStyle(VEHICLE_STATUS_CONFIG.AVAILABLE)}
                            className="flex-1 xl:w-full xl:flex-none"
                          >
                            {!isApproving ? <Check className="h-4 w-4" aria-hidden="true" /> : null}
                            อนุมัติคำขอ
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
                            loading={isPickedUp}
                            disabled={anyBusy && !isPickedUp}
                            onClick={() => runAction(booking, 'pickup')}
                            className="flex-1 xl:w-full xl:flex-none"
                          >
                            {!isPickedUp ? <KeyRound className="h-4 w-4" aria-hidden="true" /> : null}
                            บันทึกรับรถ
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
                          loading={isReturned}
                          disabled={anyBusy && !isReturned}
                          onClick={() => runAction(booking, 'return')}
                          style={toneStyle(VEHICLE_STATUS_CONFIG.AVAILABLE)}
                          className="flex-1 xl:w-full xl:flex-none"
                        >
                          {!isReturned ? <RotateCcw className="h-4 w-4" aria-hidden="true" /> : null}
                          บันทึกคืนรถ
                        </Button>
                      ) : null}

                      {['COMPLETED', 'REJECTED', 'CANCELLED'].includes(booking.status) ? (
                        <div className="flex w-full items-start gap-2 rounded-xl border border-matte-border bg-matte-canvas/50 px-3.5 py-3 text-xs leading-relaxed text-matte-text-secondary">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-matte-text-muted" aria-hidden="true" />
                          <span>
                            {booking.status === 'COMPLETED'
                              ? 'รายการนี้คืนรถเรียบร้อยแล้ว ไม่สามารถแก้ไขสถานะได้'
                              : 'รายการนี้สิ้นสุดแล้ว ไม่สามารถแก้ไขสถานะได้'}
                          </span>
                        </div>
                      ) : null}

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
            <p className="mt-1.5 text-xs leading-relaxed text-matte-text-muted">
              ไม่บังคับระบุ แต่แนะนำเพื่อให้ผู้ขอใช้เข้าใจเหตุผลและสามารถปรับปรุงคำขอครั้งถัดไปได้
            </p>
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
              placeholder="เช่น อนุมัติแล้ว กรุณารับรถก่อนเวลา 08:00 น. หรือมอบหมายพนักงานขับรถนาย..."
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
