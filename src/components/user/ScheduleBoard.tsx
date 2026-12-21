'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  CalendarDays,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from 'lucide-react';
import { Button, buttonStyles } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  BookingStatusBadge,
  StatusDot,
  StatusTopBar,
  VehicleStatusBadge,
  toneStyle,
} from '@/components/ui/StatusBadge';
import {
  BOOKING_STATUS_CONFIG,
  VEHICLE_STATUS_CONFIG,
  VEHICLE_STATUS_ORDER,
} from '@/lib/status-config';
import {
  addDaysKey,
  dateKeyOf,
  formatDateKey,
  formatTime,
  formatTimeRange,
  overlapsDay,
  startOfWeekKey,
  weekdayFullOfKey,
  weekdayShortOfKey,
} from '@/lib/date';
import type {
  BookingStatus,
  ScheduleBooking,
  ScheduleResponse,
  VehicleGroup,
  VehicleView,
} from '@/lib/types';
import { cn } from '@/lib/utils';

type ViewMode = 'week' | 'day';
type GroupFilter = 'ALL' | VehicleGroup;

const LEGEND_BOOKING_STATUSES: BookingStatus[] = ['PENDING', 'APPROVED', 'IN_PROGRESS'];

function ScheduleSkeleton({ view }: { view: ViewMode }) {
  return (
    <div className="space-y-3" aria-hidden="true">
      {view === 'week' ? (
        <div className="matte-panel overflow-hidden p-4">
          <div className="mb-4 grid grid-cols-8 gap-2">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-9 w-full" />
            ))}
          </div>
          {Array.from({ length: 4 }).map((_, row) => (
            <div key={row} className="mb-2 grid grid-cols-8 gap-2">
              <Skeleton className="h-24 w-full" />
              {Array.from({ length: 7 }).map((__, col) => (
                <Skeleton key={col} className="h-24 w-full" />
              ))}
            </div>
          ))}
        </div>
      ) : (
        Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32 w-full rounded-2xl" />)
      )}
    </div>
  );
}

function WeekBookingChip({ booking, dayKey }: { booking: ScheduleBooking; dayKey: string }) {
  const tone = BOOKING_STATUS_CONFIG[booking.status];
  const continuesFromBefore = dateKeyOf(booking.startTime) !== dayKey;

  return (
    <div
      className="rounded-lg border px-2.5 py-2"
      style={toneStyle(tone)}
      title={`${booking.bookingCode} · ${formatTimeRange(booking.startTime, booking.endTime)} · ${booking.destination} · ${booking.requesterName}`}
    >
      <p className="font-inter text-[11px] font-semibold leading-normal tabular-nums">
        {formatTime(booking.startTime)}–{formatTime(booking.endTime)} น.
      </p>
      {continuesFromBefore ? (
        <p className="mt-0.5 text-[10px] leading-normal opacity-80">ต่อเนื่องจากวันก่อน</p>
      ) : null}
      <p className="mt-1 line-clamp-1 text-xs font-medium leading-normal">{booking.destination}</p>
      <p className="mt-0.5 line-clamp-1 text-[11px] leading-normal opacity-80">{booking.requesterName}</p>
    </div>
  );
}

export function ScheduleBoard({ initialStart, today }: { initialStart: string; today: string }) {
  const [view, setView] = useState<ViewMode>('week');
  const [weekStart, setWeekStart] = useState(() => startOfWeekKey(initialStart));
  const [dayKey, setDayKey] = useState(initialStart);
  const [group, setGroup] = useState<GroupFilter>('ALL');
  const [data, setData] = useState<ScheduleResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const requestStart = view === 'week' ? weekStart : dayKey;
  const requestDays = view === 'week' ? 7 : 1;

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setData(null);

    const params = new URLSearchParams({ start: requestStart, days: String(requestDays) });
    if (group !== 'ALL') params.set('group', group);

    fetch(`/api/schedule?${params.toString()}`, { cache: 'no-store', signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('schedule request failed');
        return (await response.json()) as ScheduleResponse;
      })
      .then((payload) => {
        if (!controller.signal.aborted) {
          setData(payload);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError('ไม่สามารถโหลดตารางการใช้รถได้ กรุณาลองใหม่อีกครั้ง');
        setLoading(false);
      });

    return () => controller.abort();
  }, [requestStart, requestDays, group, reloadKey]);

  // อัปเดตตารางแบบเงียบ ๆ ระหว่างเปิดหน้าไว้ (ไม่แสดง Skeleton ซ้ำ)
  useEffect(() => {
    const params = new URLSearchParams({ start: requestStart, days: String(requestDays) });
    if (group !== 'ALL') params.set('group', group);
    const url = `/api/schedule?${params.toString()}`;
    let cancelled = false;

    const loadSilently = () => {
      if (document.visibilityState !== 'visible') return;
      fetch(url, { cache: 'no-store' })
        .then((response) => (response.ok ? (response.json() as Promise<ScheduleResponse>) : null))
        .then((payload) => {
          if (!cancelled && payload) setData(payload);
        })
        .catch(() => {
          /* รอบถัดไปค่อยลองใหม่ */
        });
    };

    const timer = window.setInterval(loadSilently, 15_000);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') loadSilently();
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [requestStart, requestDays, group]);

  const shift = useCallback(
    (delta: number) => {
      if (view === 'week') setWeekStart((prev) => addDaysKey(prev, delta * 7));
      else setDayKey((prev) => addDaysKey(prev, delta));
    },
    [view],
  );

  const goToday = useCallback(() => {
    if (view === 'week') setWeekStart(startOfWeekKey(today));
    else setDayKey(today);
  }, [view, today]);

  function switchView(next: ViewMode) {
    if (next === view) return;
    if (next === 'day') {
      const weekEnd = addDaysKey(weekStart, 6);
      if (dayKey < weekStart || dayKey > weekEnd) setDayKey(weekStart);
    } else {
      setWeekStart(startOfWeekKey(dayKey));
    }
    setView(next);
  }

  function handleDateChange(value: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return;
    if (view === 'week') setWeekStart(startOfWeekKey(value));
    else setDayKey(value);
  }

  const rangeLabel = (() => {
    if (view === 'week') {
      const weekEnd = addDaysKey(weekStart, 6);
      return `${formatDateKey(weekStart, 'long')} – ${formatDateKey(weekEnd, 'short')}`;
    }
    return `วัน${weekdayFullOfKey(dayKey)}ที่ ${formatDateKey(dayKey, 'long')}`;
  })();

  return (
    <div className="space-y-5">
      {/* แถบควบคุม */}
      <div className="matte-panel p-3 sm:p-4">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div
              className="inline-flex w-full rounded-xl border border-matte-border bg-matte-canvas p-1 sm:w-auto"
              role="group"
              aria-label="เลือกรูปแบบมุมมอง"
            >
              <button
                type="button"
                aria-pressed={view === 'week'}
                onClick={() => switchView('week')}
                className={cn(
                  'inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium leading-normal transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60 sm:flex-none',
                  view === 'week'
                    ? 'bg-matte-elevated text-matte-text-primary'
                    : 'text-matte-text-secondary hover:text-matte-text-primary',
                )}
              >
                <CalendarRange className="h-4 w-4" aria-hidden="true" />
                รายสัปดาห์
              </button>
              <button
                type="button"
                aria-pressed={view === 'day'}
                onClick={() => switchView('day')}
                className={cn(
                  'inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium leading-normal transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60 sm:flex-none',
                  view === 'day'
                    ? 'bg-matte-elevated text-matte-text-primary'
                    : 'text-matte-text-secondary hover:text-matte-text-primary',
                )}
              >
                <CalendarDays className="h-4 w-4" aria-hidden="true" />
                รายวัน
              </button>
            </div>

            <div>
              <label htmlFor="schedule-group" className="sr-only">
                กรองตามหมวดยานพาหนะ
              </label>
              <select
                id="schedule-group"
                value={group}
                onChange={(event) => setGroup(event.target.value as GroupFilter)}
                className="select-base w-full sm:w-48"
              >
                <option value="ALL">ยานพาหนะทั้งหมด</option>
                <option value="CAR">รถยนต์</option>
                <option value="MOTORCYCLE">รถมอเตอร์ไซค์</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => shift(-1)}
              aria-label={view === 'week' ? 'สัปดาห์ก่อนหน้า' : 'วันก่อนหน้า'}
              className={buttonStyles({ variant: 'outline', size: 'icon' })}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <Button variant="outline" onClick={goToday}>
              วันนี้
            </Button>
            <button
              type="button"
              onClick={() => shift(1)}
              aria-label={view === 'week' ? 'สัปดาห์ถัดไป' : 'วันถัดไป'}
              className={buttonStyles({ variant: 'outline', size: 'icon' })}
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="w-full sm:w-auto">
              <label htmlFor="schedule-date" className="sr-only">
                เลือกวันที่ต้องการดู
              </label>
              <input
                id="schedule-date"
                type="date"
                value={requestStart}
                onChange={(event) => handleDateChange(event.target.value)}
                className="input-base w-full tabular-nums sm:w-[172px]"
              />
            </div>
          </div>
        </div>
      </div>

      {/* หัวตาราง + คำอธิบายสี */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="eyebrow">{view === 'week' ? 'ตารางการใช้รถรายสัปดาห์' : 'ตารางการใช้รถรายวัน'}</p>
          <h2 className="mt-1 text-xl font-semibold leading-snug text-matte-text-primary md:text-2xl">
            {rangeLabel}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-matte-text-secondary">
            แสดงเฉพาะรายการที่รออนุมัติ อนุมัติแล้ว และกำลังใช้งาน — ช่องที่ไม่มีรายการหมายถึงยังไม่มีผู้จองในช่วงนั้น
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {LEGEND_BOOKING_STATUSES.map((status) => (
            <BookingStatusBadge key={status} status={status} />
          ))}
        </div>
      </div>

      {loading ? <ScheduleSkeleton view={view} /> : null}

      {!loading && error ? (
        <EmptyState
          icon={AlertCircle}
          title="โหลดตารางการใช้รถไม่สำเร็จ"
          description={error}
          action={
            <Button variant="outline" onClick={() => setReloadKey((k) => k + 1)}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              ลองใหม่อีกครั้ง
            </Button>
          }
        />
      ) : null}

      {!loading && !error && data && data.vehicles.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="ไม่พบยานพาหนะในหมวดที่เลือก"
          description="ลองเปลี่ยนตัวกรองหมวดยานพาหนะ หรือกลับไปดูรายการรถทั้งหมด"
          action={
            <Button variant="outline" onClick={() => setGroup('ALL')}>
              ดูยานพาหนะทั้งหมด
            </Button>
          }
        />
      ) : null}

      {!loading && !error && data && data.vehicles.length > 0 && view === 'week' ? (
        <div className="matte-panel overflow-hidden">
          <div className="scrollbar-thin overflow-x-auto">
            <table className="w-full min-w-[1120px] border-separate border-spacing-0 text-sm">
              <caption className="sr-only">
                ตารางการใช้รถรายสัปดาห์ ตั้งแต่วันที่ {formatDateKey(data.range.start, 'long')}
              </caption>
              <thead>
                <tr>
                  <th
                    scope="col"
                    className="sticky left-0 z-20 w-[248px] min-w-[248px] border-b border-matte-border bg-matte-surface px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-[0.12em] text-matte-text-muted"
                  >
                    ยานพาหนะ
                  </th>
                  {data.range.dayKeys.map((key) => {
                    const isToday = key === today;
                    return (
                      <th
                        key={key}
                        scope="col"
                        className={cn(
                          'min-w-[154px] border-b border-l border-matte-border px-3 py-3 text-left align-middle',
                          isToday ? 'bg-matte-elevated' : 'bg-matte-surface',
                        )}
                      >
                        <span className="flex items-center gap-2">
                          <span
                            className={cn(
                              'font-inter text-[11px] font-semibold tabular-nums',
                              isToday ? 'text-matte-text-primary' : 'text-matte-text-muted',
                            )}
                          >
                            {weekdayShortOfKey(key)}
                          </span>
                          <span
                            className={cn(
                              'text-xs font-medium leading-normal tabular-nums',
                              isToday ? 'text-matte-text-primary' : 'text-matte-text-secondary',
                            )}
                          >
                            {formatDateKey(key, 'short')}
                          </span>
                          {isToday ? (
                            <span className="rounded-md border border-matte-border-hover bg-matte-canvas px-1.5 py-0.5 text-[10px] leading-normal text-matte-text-secondary">
                              วันนี้
                            </span>
                          ) : null}
                        </span>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {data.vehicles.map((vehicle) => (
                  <tr key={vehicle.id}>
                    <th
                      scope="row"
                      className="sticky left-0 z-10 border-b border-matte-border bg-matte-surface px-4 py-3 text-left align-top font-normal"
                    >
                      <div className="flex items-start gap-3">
                        <div className="h-12 w-[72px] shrink-0 overflow-hidden rounded-lg border border-matte-border bg-matte-elevated">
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
                          <Link
                            href={`/vehicles/${vehicle.id}`}
                            className="line-clamp-2 text-sm font-medium leading-normal text-matte-text-primary transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60"
                          >
                            {vehicle.name}
                          </Link>
                          <p className="mt-1 text-[11px] leading-normal tabular-nums text-matte-text-secondary">
                            {vehicle.plateNumber}
                          </p>
                          <div className="mt-1.5">
                            <VehicleStatusBadge status={vehicle.status} pulse={vehicle.status === 'IN_USE'} />
                          </div>
                        </div>
                      </div>
                    </th>

                    {data.range.dayKeys.map((key) => {
                      const isToday = key === today;
                      const dayBookings = data.bookings.filter(
                        (booking) => booking.vehicleId === vehicle.id && overlapsDay(booking.startTime, booking.endTime, key),
                      );
                      return (
                        <td
                          key={key}
                          className={cn(
                            'min-w-[154px] border-b border-l border-matte-border p-2 align-top',
                            isToday ? 'bg-matte-elevated/40' : 'bg-matte-canvas/30',
                          )}
                        >
                          {dayBookings.length > 0 ? (
                            <div className="space-y-2">
                              {dayBookings.map((booking) => (
                                <WeekBookingChip key={booking.id} booking={booking} dayKey={key} />
                              ))}
                            </div>
                          ) : (
                            <div className="flex min-h-[64px] items-center justify-center px-1 text-center">
                              {vehicle.status === 'MAINTENANCE' ? (
                                <span
                                  className="text-[11px] leading-normal"
                                  style={{ color: VEHICLE_STATUS_CONFIG.MAINTENANCE.text }}
                                >
                                  งดให้บริการ (ซ่อมแซม)
                                </span>
                              ) : (
                                <span className="text-[11px] leading-normal text-matte-text-muted">— ไม่มีรายการ —</span>
                              )}
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-matte-border px-4 py-3">
            <p className="text-xs leading-relaxed text-matte-text-muted lg:hidden">
              เคลื่อนตารางในแนวนอนเพื่อดูครบทั้งสัปดาห์
            </p>
            <div className="hidden flex-wrap items-center gap-x-4 gap-y-1 lg:flex">
              <span className="text-xs text-matte-text-muted">สถานะรถ:</span>
              {VEHICLE_STATUS_ORDER.map((status) => (
                <span
                  key={status}
                  className="inline-flex items-center gap-1.5 text-xs leading-normal text-matte-text-secondary"
                >
                  <StatusDot tone={VEHICLE_STATUS_CONFIG[status]} pulse={false} />
                  {VEHICLE_STATUS_CONFIG[status].label}
                </span>
              ))}
            </div>
            <Link
              href="/"
              className="inline-flex min-h-[40px] items-center text-xs font-medium text-matte-text-secondary transition-colors hover:text-matte-text-primary"
            >
              ดูรายการรถทั้งหมด →
            </Link>
          </div>
        </div>
      ) : null}

      {!loading && !error && data && data.vehicles.length > 0 && view === 'day' ? (
        <div className="space-y-3">
          {data.vehicles.map((vehicle) => {
            const dayBookings = data.bookings.filter(
              (booking) => booking.vehicleId === vehicle.id && overlapsDay(booking.startTime, booking.endTime, dayKey),
            );
            return <DayVehicleRow key={vehicle.id} vehicle={vehicle} bookings={dayBookings} dayKey={dayKey} />;
          })}
        </div>
      ) : null}
    </div>
  );
}

function DayVehicleRow({
  vehicle,
  bookings,
  dayKey,
}: {
  vehicle: VehicleView;
  bookings: ScheduleBooking[];
  dayKey: string;
}) {
  const vehicleTone = VEHICLE_STATUS_CONFIG[vehicle.status];
  const isMaintenance = vehicle.status === 'MAINTENANCE';

  return (
    <article className="overflow-hidden rounded-2xl border border-matte-border bg-matte-surface">
      <StatusTopBar tone={vehicleTone} />
      <div className="flex flex-col gap-4 p-4 lg:flex-row lg:items-start">
        <div className="flex min-w-0 items-center gap-3 lg:w-[300px] lg:shrink-0">
          <div className="h-16 w-24 shrink-0 overflow-hidden rounded-xl border border-matte-border bg-matte-elevated">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={vehicle.imageUrl || '/vehicles/placeholder.svg'}
              alt=""
              className={cn(
                'h-full w-full object-cover',
                isMaintenance && 'opacity-75 grayscale-[30%]',
              )}
            />
          </div>
          <div className="min-w-0">
            <Link
              href={`/vehicles/${vehicle.id}`}
              className="text-sm font-semibold leading-normal text-matte-text-primary transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60"
            >
              {vehicle.name}
            </Link>
            <p className="mt-1 text-xs leading-normal tabular-nums text-matte-text-secondary">
              {vehicle.plateNumber}
            </p>
            <div className="mt-2">
              <VehicleStatusBadge status={vehicle.status} />
            </div>
          </div>
        </div>

        <div className="min-w-0 flex-1 lg:border-l lg:border-matte-border lg:pl-5">
          {bookings.length > 0 ? (
            <div className="space-y-2.5">
              {bookings.map((booking) => {
                const tone = BOOKING_STATUS_CONFIG[booking.status];
                const continues = dateKeyOf(booking.startTime) !== dayKey;
                return (
                  <div
                    key={booking.id}
                    className="flex flex-col gap-2 rounded-xl border px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                    style={toneStyle(tone)}
                  >
                    <div className="min-w-0">
                      <p className="font-inter text-sm font-semibold leading-normal tabular-nums">
                        {formatTime(booking.startTime)}–{formatTime(booking.endTime)} น.
                        {continues ? (
                          <span className="ml-2 font-sans text-[11px] font-normal opacity-80">ต่อเนื่องจากวันก่อน</span>
                        ) : null}
                      </p>
                      <p className="mt-1 text-sm font-medium leading-normal">{booking.destination}</p>
                      <p className="mt-0.5 text-xs leading-relaxed opacity-85">
                        {booking.requesterName} · {booking.department}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-end">
                      <span className="font-inter text-[11px] font-medium leading-normal tabular-nums opacity-85">
                        {booking.bookingCode}
                      </span>
                      <span className="rounded-full border border-current/30 px-2.5 py-0.5 text-[11px] font-medium leading-normal">
                        {tone.label}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex min-h-[72px] items-center rounded-xl border border-dashed border-matte-border bg-matte-canvas/40 px-4 py-3">
              <p
                className="text-sm leading-relaxed"
                style={isMaintenance ? { color: vehicleTone.text } : undefined}
              >
                {isMaintenance
                  ? 'รถคันนี้อยู่ระหว่างซ่อมแซม งดให้บริการชั่วคราว'
                  : 'ไม่มีรายการจองในวันนี้ — ว่างทั้งวัน พร้อมให้จอง'}
              </p>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
