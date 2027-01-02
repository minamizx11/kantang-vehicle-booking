'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  CalendarDays,
  CalendarPlus,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  Clock3,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Phone,
  RefreshCw,
  UserCheck,
} from 'lucide-react';
import { BookingCalendarButtons } from '@/components/user/BookingCalendarButtons';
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
  formatDateTimeRange,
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
  ScheduleDriverSummary,
  ScheduleResponse,
  VehicleGroup,
  VehicleView,
} from '@/lib/types';
import { cn } from '@/lib/utils';

type ViewMode = 'week' | 'day' | 'board' | 'driver';
type GroupFilter = 'ALL' | VehicleGroup;

const LEGEND_BOOKING_STATUSES: BookingStatus[] = ['PENDING', 'APPROVED', 'IN_PROGRESS'];

function ScheduleSkeleton({ view }: { view: ViewMode }) {
  return (
    <div className="space-y-3" aria-hidden="true">
      {view === 'week' || view === 'board' ? (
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
      {booking.driverName ? (
        <p className="mt-0.5 line-clamp-1 text-[10px] font-medium leading-normal opacity-90">
          พขร. {booking.driverName}
        </p>
      ) : null}
    </div>
  );
}

export function ScheduleBoard({ initialStart, today }: { initialStart: string; today: string }) {
  const [view, setView] = useState<ViewMode>('week');
  const [weekStart, setWeekStart] = useState(() => startOfWeekKey(initialStart));
  const [dayKey, setDayKey] = useState(initialStart);
  const [group, setGroup] = useState<GroupFilter>('ALL');
  const [selectedDriverId, setSelectedDriverId] = useState<string>('ALL');
  const [tvMode, setTvMode] = useState(false);
  const [nowClock, setNowClock] = useState('');
  const [data, setData] = useState<ScheduleResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const isWeeklyView = view !== 'day';
  const requestStart = isWeeklyView ? weekStart : dayKey;
  const requestDays = isWeeklyView ? 7 : 1;

  useEffect(() => {
    if (!tvMode) return;
    const formatNow = () =>
      new Intl.DateTimeFormat('th-TH', {
        timeZone: 'Asia/Bangkok',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }).format(new Date());
    setNowClock(formatNow());
    const clockTimer = window.setInterval(() => setNowClock(formatNow()), 1000);
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setTvMode(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      window.clearInterval(clockTimer);
      window.removeEventListener('keydown', handleKey);
    };
  }, [tvMode]);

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
      if (isWeeklyView) setWeekStart((prev) => addDaysKey(prev, delta * 7));
      else setDayKey((prev) => addDaysKey(prev, delta));
    },
    [isWeeklyView],
  );

  const goToday = useCallback(() => {
    if (isWeeklyView) setWeekStart(startOfWeekKey(today));
    else setDayKey(today);
  }, [isWeeklyView, today]);

  function switchView(next: ViewMode) {
    if (next === view) return;
    if (next === 'day') {
      const weekEnd = addDaysKey(weekStart, 6);
      if (dayKey < weekStart || dayKey > weekEnd) setDayKey(weekStart);
    } else if (view === 'day') {
      setWeekStart(startOfWeekKey(dayKey));
    }
    setView(next);
  }

  function handleDateChange(value: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return;
    if (isWeeklyView) setWeekStart(startOfWeekKey(value));
    else setDayKey(value);
  }

  const rangeLabel = (() => {
    if (isWeeklyView) {
      const weekEnd = addDaysKey(weekStart, 6);
      return `${formatDateKey(weekStart, 'long')} – ${formatDateKey(weekEnd, 'short')}`;
    }
    return `วัน${weekdayFullOfKey(dayKey)}ที่ ${formatDateKey(dayKey, 'long')}`;
  })();

  const vehicleById = useMemo(() => {
    const map = new Map<string, VehicleView>();
    for (const v of data?.vehicles ?? []) map.set(v.id, v);
    return map;
  }, [data?.vehicles]);

  return (
    <div className="space-y-5">
      {/* แถบควบคุม */}
      <div className="matte-panel p-3 sm:p-4">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div
              className="grid w-full grid-cols-2 gap-1 rounded-xl border border-matte-border bg-matte-canvas p-1 sm:inline-flex sm:w-auto"
              role="group"
              aria-label="เลือกรูปแบบมุมมอง"
            >
              <button
                type="button"
                aria-pressed={view === 'week'}
                onClick={() => switchView('week')}
                className={cn(
                  'inline-flex h-10 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-medium leading-normal transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60 sm:h-11 sm:text-sm',
                  view === 'week'
                    ? 'bg-matte-elevated text-matte-text-primary'
                    : 'text-matte-text-secondary hover:text-matte-text-primary',
                )}
              >
                <CalendarRange className="h-4 w-4 shrink-0" aria-hidden="true" />
                รายสัปดาห์
              </button>
              <button
                type="button"
                aria-pressed={view === 'day'}
                onClick={() => switchView('day')}
                className={cn(
                  'inline-flex h-10 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-medium leading-normal transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60 sm:h-11 sm:text-sm',
                  view === 'day'
                    ? 'bg-matte-elevated text-matte-text-primary'
                    : 'text-matte-text-secondary hover:text-matte-text-primary',
                )}
              >
                <CalendarDays className="h-4 w-4 shrink-0" aria-hidden="true" />
                รายวัน
              </button>
              <button
                type="button"
                aria-pressed={view === 'board'}
                onClick={() => switchView('board')}
                className={cn(
                  'inline-flex h-10 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-medium leading-normal transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60 sm:h-11 sm:text-sm',
                  view === 'board'
                    ? 'bg-matte-elevated text-matte-text-primary'
                    : 'text-matte-text-secondary hover:text-matte-text-primary',
                )}
              >
                <LayoutGrid className="h-4 w-4 shrink-0" aria-hidden="true" />
                กระดานบอร์ด
              </button>
              <button
                type="button"
                aria-pressed={view === 'driver'}
                onClick={() => switchView('driver')}
                className={cn(
                  'inline-flex h-10 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-medium leading-normal transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-matte-accent/60 sm:h-11 sm:text-sm',
                  view === 'driver'
                    ? 'bg-matte-elevated text-matte-text-primary'
                    : 'text-matte-text-secondary hover:text-matte-text-primary',
                )}
              >
                <UserCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                ตารางคนขับ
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
              aria-label={isWeeklyView ? 'สัปดาห์ก่อนหน้า' : 'วันก่อนหน้า'}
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
              aria-label={isWeeklyView ? 'สัปดาห์ถัดไป' : 'วันถัดไป'}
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
            {view === 'board' ? (
              <Button variant="primary" onClick={() => setTvMode(true)}>
                <Maximize2 className="h-4 w-4" aria-hidden="true" />
                โหมดทีวี (เต็มจอ)
              </Button>
            ) : null}
          </div>
        </div>
      </div>

      {/* หัวตาราง + คำอธิบายสี */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="eyebrow">
            {view === 'board'
              ? 'กระดานตารางการใช้รถ (Digital Whiteboard)'
              : view === 'driver'
                ? 'ตารางปฏิบัติงานพนักงานขับรถ (พขร.)'
                : view === 'week'
                  ? 'ตารางการใช้รถรายสัปดาห์'
                  : 'ตารางการใช้รถรายวัน'}
          </p>
          <h2 className="mt-1 text-xl font-semibold leading-snug text-matte-text-primary md:text-2xl">
            {rangeLabel}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-matte-text-secondary">
            {view === 'driver'
              ? 'ดูคิวเดินรถแยกตามพนักงานขับรถ พร้อมปุ่มเพิ่มลง Google Calendar หรือดาวน์โหลดไฟล์ .ics'
              : 'แสดงเฉพาะรายการที่รออนุมัติ อนุมัติแล้ว และกำลังใช้งาน — ช่องที่ไม่มีรายการหมายถึงยังไม่มีผู้จองในช่วงนั้น'}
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
        <>
          {/* มุมมองมือถือ (< md): การ์ดรายคันแสดงช่วงเวลาที่ถูกจองแล้วชัดเจนไม่ต้องเลื่อนซ้าย-ขวา */}
          <div className="space-y-3 md:hidden">
            {data.vehicles.map((vehicle) => {
              const vehicleBookings = data.bookings.filter((booking) => booking.vehicleId === vehicle.id);
              return (
                <MobileWeekVehicleCard
                  key={vehicle.id}
                  vehicle={vehicle}
                  bookings={vehicleBookings}
                />
              );
            })}
          </div>

          {/* มุมมองแท็บเล็ตและเดสก์ท็อป (md ขึ้นไป): ตารางรายสัปดาห์ */}
          <div className="matte-panel hidden overflow-hidden md:block">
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
        </>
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

      {/* โหมดกระดานบอร์ด (Digital Whiteboard) */}
      {!loading && !error && data && data.vehicles.length > 0 && view === 'board' ? (
        <WhiteboardGrid data={data} today={today} />
      ) : null}

      {/* โหมดตารางคนขับ (Driver Schedule View) */}
      {!loading && !error && data && view === 'driver' ? (
        <DriverScheduleView
          drivers={data.drivers ?? []}
          bookings={data.bookings}
          vehicleById={vehicleById}
          selectedDriverId={selectedDriverId}
          onSelectDriver={setSelectedDriverId}
        />
      ) : null}

      {/* โหมดทีวีเต็มจอ (TV Mode Overlay) */}
      {tvMode && data && data.vehicles.length > 0 ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="ตารางการใช้รถโหมดทีวี"
          className="fixed inset-0 z-[100] flex flex-col bg-matte-canvas p-4 sm:p-6"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-matte-border bg-matte-surface px-4 py-3">
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/kice-logo.png"
                alt="ตราวิทยาลัยการอาชีพกันตัง"
                className="h-11 w-11 shrink-0 rounded-full object-contain"
              />
              <div>
                <h2 className="text-lg font-bold leading-snug text-matte-text-primary sm:text-xl">
                  ตารางการใช้รถส่วนกลาง · วิทยาลัยการอาชีพกันตัง
                </h2>
                <p className="text-xs text-matte-text-secondary sm:text-sm">{rangeLabel}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="rounded-xl border border-matte-border bg-matte-elevated px-3.5 py-2 text-right">
                <p className="font-inter text-lg font-bold leading-none tabular-nums text-matte-text-primary">
                  {nowClock || '--:--:--'} น.
                </p>
                <p className="mt-1 text-[10px] text-matte-text-muted">อัปเดตอัตโนมัติทุก 15 วินาที</p>
              </div>
              <Button variant="outline" size="sm" onClick={() => setTvMode(false)}>
                <Minimize2 className="h-4 w-4" aria-hidden="true" />
                ออกจากโหมดทีวี (Esc)
              </Button>
            </div>
          </div>
          <div className="scrollbar-thin min-h-0 flex-1 overflow-auto">
            <WhiteboardGrid data={data} today={today} tvMode />
          </div>
        </div>
      ) : null}
    </div>
  );
}

function WhiteboardGrid({
  data,
  today,
  tvMode = false,
}: {
  data: ScheduleResponse;
  today: string;
  tvMode?: boolean;
}) {
  return (
    <div className="matte-panel overflow-hidden">
      <div className="scrollbar-thin overflow-x-auto">
        <table className="w-full border-separate border-spacing-0">
          <thead>
            <tr>
              <th
                scope="col"
                className="sticky left-0 z-20 w-[130px] min-w-[130px] border-b border-matte-border bg-matte-elevated px-3 py-3 text-left text-xs font-semibold text-matte-text-secondary"
              >
                วัน / วันที่
              </th>
              {data.vehicles.map((vehicle) => (
                <th
                  key={vehicle.id}
                  scope="col"
                  className={cn(
                    'border-b border-l border-matte-border bg-matte-elevated px-3.5 py-3 text-left align-top',
                    tvMode ? 'min-w-[240px]' : 'min-w-[220px]',
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={`/vehicles/${vehicle.id}`}
                        className={cn(
                          'line-clamp-1 font-semibold leading-snug text-matte-text-primary hover:underline',
                          tvMode ? 'text-base' : 'text-sm',
                        )}
                      >
                        {vehicle.name}
                      </Link>
                      <p className="mt-0.5 font-inter text-xs font-semibold tabular-nums text-matte-text-secondary">
                        {vehicle.plateNumber}
                      </p>
                    </div>
                    <VehicleStatusBadge status={vehicle.status} pulse={vehicle.status === 'IN_USE'} />
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.range.dayKeys.map((key) => {
              const isToday = key === today;
              return (
                <tr key={key}>
                  <th
                    scope="row"
                    className={cn(
                      'sticky left-0 z-10 border-b border-matte-border px-3 py-3 text-left align-top font-normal',
                      isToday ? 'bg-matte-elevated' : 'bg-matte-surface',
                    )}
                  >
                    <p className={cn('font-semibold text-matte-text-primary', tvMode ? 'text-base' : 'text-sm')}>
                      วัน{weekdayFullOfKey(key)}
                    </p>
                    <p className="mt-0.5 font-inter text-xs tabular-nums text-matte-text-secondary">
                      {formatDateKey(key, 'short')}
                    </p>
                    {isToday ? (
                      <span className="mt-1.5 inline-block rounded-full border border-matte-border-strong bg-matte-canvas px-2 py-0.5 text-[10px] font-medium text-matte-text-primary">
                        วันนี้
                      </span>
                    ) : null}
                  </th>
                  {data.vehicles.map((vehicle) => {
                    const cellBookings = data.bookings.filter(
                      (booking) =>
                        booking.vehicleId === vehicle.id && overlapsDay(booking.startTime, booking.endTime, key),
                    );
                    return (
                      <td
                        key={vehicle.id}
                        className={cn(
                          'border-b border-l border-matte-border p-2.5 align-top',
                          isToday ? 'bg-matte-elevated/35' : 'bg-matte-canvas/30',
                        )}
                      >
                        {cellBookings.length > 0 ? (
                          <div className="space-y-2">
                            {cellBookings.map((booking) => {
                              const tone = BOOKING_STATUS_CONFIG[booking.status];
                              return (
                                <div
                                  key={booking.id}
                                  className="rounded-xl border px-3 py-2"
                                  style={toneStyle(tone)}
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span
                                      className={cn(
                                        'font-inter font-semibold tabular-nums',
                                        tvMode ? 'text-sm' : 'text-xs',
                                      )}
                                    >
                                      {formatTime(booking.startTime)}–{formatTime(booking.endTime)} น.
                                    </span>
                                    <span className="rounded-full border border-current/30 px-2 py-0.5 text-[10px] font-medium">
                                      {tone.label}
                                    </span>
                                  </div>
                                  <p
                                    className={cn(
                                      'mt-1 font-semibold leading-snug',
                                      tvMode ? 'text-sm' : 'text-xs',
                                    )}
                                  >
                                    {booking.destination}
                                  </p>
                                  <p className="mt-0.5 text-[11px] leading-relaxed opacity-90">
                                    {booking.requesterName} · {booking.department}
                                  </p>
                                  {booking.driverName ? (
                                    <p className="mt-1 inline-flex items-center gap-1 rounded-md border border-current/25 bg-black/15 px-2 py-0.5 text-[11px] font-medium">
                                      <UserCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
                                      พขร. {booking.driverName}
                                    </p>
                                  ) : null}
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="flex min-h-[56px] items-center justify-center text-center">
                            {vehicle.status === 'MAINTENANCE' ? (
                              <span
                                className="text-[11px]"
                                style={{ color: VEHICLE_STATUS_CONFIG.MAINTENANCE.text }}
                              >
                                ซ่อมบำรุง
                              </span>
                            ) : (
                              <span className="text-[11px] text-matte-text-muted">—</span>
                            )}
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function DriverScheduleView({
  drivers,
  bookings,
  vehicleById,
  selectedDriverId,
  onSelectDriver,
}: {
  drivers: ScheduleDriverSummary[];
  bookings: ScheduleBooking[];
  vehicleById: Map<string, VehicleView>;
  selectedDriverId: string;
  onSelectDriver: (id: string) => void;
}) {
  const filteredBookings = useMemo(() => {
    if (selectedDriverId === 'ALL') {
      return bookings.filter((b) => Boolean(b.driverId));
    }
    if (selectedDriverId === 'UNASSIGNED') {
      return bookings.filter((b) => !b.driverId);
    }
    return bookings.filter((b) => b.driverId === selectedDriverId);
  }, [bookings, selectedDriverId]);

  const driverTripCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const b of bookings) {
      if (b.driverId) map.set(b.driverId, (map.get(b.driverId) ?? 0) + 1);
    }
    return map;
  }, [bookings]);

  const unassignedCount = useMemo(() => bookings.filter((b) => !b.driverId).length, [bookings]);

  return (
    <div className="space-y-4">
      <div className="matte-panel p-3.5">
        <p className="mb-2.5 text-xs font-medium text-matte-text-secondary">
          เลือกพนักงานขับรถ (พขร.) เพื่อดูตารางเดินรถในสัปดาห์นี้
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onSelectDriver('ALL')}
            className={cn(
              'inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-3.5 text-xs font-medium transition-colors',
              selectedDriverId === 'ALL'
                ? 'border-matte-border-strong bg-matte-elevated text-matte-text-primary'
                : 'border-matte-border bg-matte-canvas/60 text-matte-text-secondary hover:text-matte-text-primary',
            )}
          >
            <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
            พขร. ทั้งหมด ({bookings.filter((b) => Boolean(b.driverId)).length})
          </button>
          {drivers.map((driver) => (
            <button
              key={driver.id}
              type="button"
              onClick={() => onSelectDriver(driver.id)}
              className={cn(
                'inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-3.5 text-xs font-medium transition-colors',
                selectedDriverId === driver.id
                  ? 'border-matte-border-strong bg-matte-elevated text-matte-text-primary'
                  : 'border-matte-border bg-matte-canvas/60 text-matte-text-secondary hover:text-matte-text-primary',
              )}
            >
              <span>{driver.fullName}</span>
              <span className="rounded-full border border-matte-border bg-matte-canvas px-1.5 py-0.5 font-inter text-[10px] tabular-nums">
                {driverTripCounts.get(driver.id) ?? 0}
              </span>
            </button>
          ))}
          {unassignedCount > 0 ? (
            <button
              type="button"
              onClick={() => onSelectDriver('UNASSIGNED')}
              className={cn(
                'inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-3.5 text-xs font-medium transition-colors',
                selectedDriverId === 'UNASSIGNED'
                  ? 'border-matte-border-strong bg-matte-elevated text-matte-text-primary'
                  : 'border-matte-border bg-matte-canvas/60 text-matte-text-secondary hover:text-matte-text-primary',
              )}
            >
              ขับเอง / ยังไม่ระบุ พขร. ({unassignedCount})
            </button>
          ) : null}
        </div>
      </div>

      {filteredBookings.length === 0 ? (
        <EmptyState
          icon={UserCheck}
          title="ไม่มีคิวเดินรถในสัปดาห์นี้"
          description="พนักงานขับรถที่เลือกยังไม่มีรายการที่ได้รับมอบหมายในช่วงสัปดาห์นี้"
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filteredBookings.map((booking) => {
            const vehicle = vehicleById.get(booking.vehicleId);
            const tone = BOOKING_STATUS_CONFIG[booking.status];
            const driver = drivers.find((d) => d.id === booking.driverId);
            return (
              <article
                key={booking.id}
                className="overflow-hidden rounded-2xl border border-matte-border bg-matte-surface"
              >
                <StatusTopBar tone={tone} />
                <div className="space-y-3 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-matte-text-primary">
                        <UserCheck className="h-3.5 w-3.5 text-matte-text-secondary" aria-hidden="true" />
                        {booking.driverName ? `พขร. ${booking.driverName}` : 'ผู้ขอใช้ขับเอง / ยังไม่ระบุ พขร.'}
                      </p>
                      {driver?.phone ? (
                        <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] tabular-nums text-matte-text-muted">
                          <Phone className="h-3 w-3" aria-hidden="true" />
                          {driver.phone}
                        </p>
                      ) : null}
                    </div>
                    <BookingStatusBadge status={booking.status} />
                  </div>

                  <div className="rounded-xl border border-matte-border bg-matte-canvas/55 p-3 text-xs">
                    <p className="inline-flex items-center gap-1.5 font-inter font-semibold tabular-nums text-matte-text-primary">
                      <Clock3 className="h-3.5 w-3.5 text-matte-text-secondary" aria-hidden="true" />
                      {formatDateTimeRange(booking.startTime, booking.endTime)}
                    </p>
                    <p className="mt-1.5 text-sm font-semibold text-matte-text-primary">
                      {booking.destination}
                    </p>
                    <p className="mt-1 text-matte-text-secondary">
                      รถ: <span className="font-medium text-matte-text-primary">{vehicle?.name ?? 'รถส่วนกลาง'}</span>
                      {vehicle?.plateNumber ? ` (${vehicle.plateNumber})` : ''}
                    </p>
                    <p className="mt-0.5 text-matte-text-secondary">
                      ผู้ขอใช้: {booking.requesterName} · {booking.department}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                    <span className="font-inter text-[11px] tabular-nums text-matte-text-muted">
                      {booking.bookingCode}
                    </span>
                    <BookingCalendarButtons
                      compact
                      booking={{
                        bookingCode: booking.bookingCode,
                        vehicleName: vehicle?.name ?? 'รถส่วนกลาง',
                        plateNumber: vehicle?.plateNumber ?? '',
                        destination: booking.destination,
                        requesterName: booking.requesterName,
                        department: booking.department,
                        driverName: booking.driverName,
                        startTime: booking.startTime,
                        endTime: booking.endTime,
                      }}
                    />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

function MobileWeekVehicleCard({
  vehicle,
  bookings,
}: {
  vehicle: VehicleView;
  bookings: ScheduleBooking[];
}) {
  const vehicleTone = VEHICLE_STATUS_CONFIG[vehicle.status];
  const isMaintenance = vehicle.status === 'MAINTENANCE';

  return (
    <article className="overflow-hidden rounded-2xl border border-matte-border bg-matte-surface">
      <StatusTopBar tone={vehicleTone} />
      <div className="p-4">
        <div className="flex items-start gap-3">
          <div className="h-14 w-20 shrink-0 overflow-hidden rounded-xl border border-matte-border bg-matte-elevated">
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
          <div className="min-w-0 flex-1">
            <Link
              href={`/vehicles/${vehicle.id}`}
              className="line-clamp-1 text-sm font-semibold leading-normal text-matte-text-primary transition-colors hover:text-white"
            >
              {vehicle.name}
            </Link>
            <p className="mt-0.5 text-xs leading-normal tabular-nums text-matte-text-secondary">
              {vehicle.plateNumber}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <VehicleStatusBadge status={vehicle.status} pulse={vehicle.status === 'IN_USE'} />
              <span className="font-inter text-[11px] tabular-nums text-matte-text-muted">
                {bookings.length > 0 ? `ติดจอง ${bookings.length} ช่วง` : 'ว่างทั้งสัปดาห์'}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-3.5 border-t border-matte-border/80 pt-3">
          {bookings.length > 0 ? (
            <ul className="space-y-2">
              {bookings.map((booking) => {
                const tone = BOOKING_STATUS_CONFIG[booking.status];
                return (
                  <li
                    key={booking.id}
                    className="rounded-xl border px-3 py-2.5"
                    style={toneStyle(tone)}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="inline-flex items-center gap-1.5 font-inter text-xs font-semibold leading-normal tabular-nums">
                        <Clock3 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        {formatDateTimeRange(booking.startTime, booking.endTime)}
                      </p>
                      <span className="shrink-0 rounded-full border border-current/30 px-2 py-0.5 text-[10px] font-medium leading-normal">
                        {tone.label}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-1 text-xs font-medium leading-normal">
                      {booking.destination}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-normal opacity-85">
                      {booking.requesterName} · {booking.department}
                    </p>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="rounded-xl border border-dashed border-matte-border bg-matte-canvas/40 px-3 py-2.5 text-xs leading-relaxed text-matte-text-secondary">
              {isMaintenance ? (
                <span style={{ color: vehicleTone.text }}>
                  รถคันนี้อยู่ระหว่างซ่อมแซม งดให้บริการชั่วคราว
                </span>
              ) : (
                'ไม่มีรายการจองในสัปดาห์นี้ — ว่างพร้อมให้จอง'
              )}
            </div>
          )}

          {!isMaintenance ? (
            <div className="mt-3">
              <Link
                href={`/vehicles/${vehicle.id}?book=1`}
                className={buttonStyles({ variant: 'outline', size: 'sm', className: 'min-h-[44px] w-full' })}
              >
                <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                ดูเวลาว่าง / จองรถคันนี้
              </Link>
            </div>
          ) : null}
        </div>
      </div>
    </article>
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
                      <p className="inline-flex flex-wrap items-center gap-1.5 font-inter text-sm font-semibold leading-normal tabular-nums">
                        <Clock3 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        {formatTime(booking.startTime)}–{formatTime(booking.endTime)} น.
                        {continues ? (
                          <span className="font-sans text-[11px] font-normal opacity-80">· ต่อเนื่องจากวันก่อน</span>
                        ) : null}
                      </p>
                      <p className="mt-1 text-sm font-medium leading-normal">{booking.destination}</p>
                      <p className="mt-0.5 text-xs leading-relaxed opacity-85">
                        {booking.requesterName} · {booking.department}
                        {booking.driverName ? ` · พขร. ${booking.driverName}` : ''}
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
