import { formatDateTimeRange } from './date';
import type { BookingStatus } from './types';

/** สถานะการจองที่ถือว่าครองช่วงเวลาของรถอยู่ (ใช้ตรวจเวลาชนกัน) */
export const BLOCKING_BOOKING_STATUSES: BookingStatus[] = ['PENDING', 'APPROVED', 'IN_PROGRESS'];

/** สถานะที่ถือว่าอนุมัติแล้วสำหรับตรวจสอบตอนอนุมัติคำขอเพิ่มเติม */
export const APPROVED_BOOKING_STATUSES: BookingStatus[] = ['APPROVED', 'IN_PROGRESS'];

export interface TimeRangeBooking {
  id?: string;
  bookingCode: string;
  vehicleId?: string;
  startTime: Date | string;
  endTime: Date | string;
  status: BookingStatus;
}

function toTimestamp(value: Date | string): number {
  return value instanceof Date ? value.getTime() : new Date(value).getTime();
}

/**
 * ตรวจสอบว่าช่วงเวลา [startA, endA) และ [startB, endB) ทับซ้อนกันหรือไม่
 * ใช้เงื่อนไข strict boundary: startA < endB && endA > startB
 * กรณีเวลาชิดกันพอดี (endA === startB หรือ startA === endB) ถือว่าไม่ทับซ้อน
 */
export function hasTimeRangeOverlap(
  startA: Date | string,
  endA: Date | string,
  startB: Date | string,
  endB: Date | string,
): boolean {
  const aStart = toTimestamp(startA);
  const aEnd = toTimestamp(endA);
  const bStart = toTimestamp(startB);
  const bEnd = toTimestamp(endB);

  if (
    !Number.isFinite(aStart) ||
    !Number.isFinite(aEnd) ||
    !Number.isFinite(bStart) ||
    !Number.isFinite(bEnd)
  ) {
    return false;
  }

  if (aEnd <= aStart || bEnd <= bStart) {
    return false;
  }

  return aStart < bEnd && aEnd > bStart;
}

/** ค้นหารายการจองแรกที่ทับซ้อนกับช่วงเวลาที่เลือก (เรียงตามเวลาเริ่มต้น) */
export function findFirstOverlappingBooking<T extends TimeRangeBooking>(
  bookings: readonly T[],
  target: {
    startTime: Date | string;
    endTime: Date | string;
    vehicleId?: string;
    excludeId?: string;
    blockingStatuses?: readonly BookingStatus[];
  },
): T | null {
  const allowedStatuses = target.blockingStatuses ?? BLOCKING_BOOKING_STATUSES;
  const sorted = [...bookings].sort(
    (a, b) => toTimestamp(a.startTime) - toTimestamp(b.startTime),
  );

  for (const booking of sorted) {
    if (target.excludeId && booking.id === target.excludeId) continue;
    if (target.vehicleId && booking.vehicleId && booking.vehicleId !== target.vehicleId) continue;
    if (!allowedStatuses.includes(booking.status)) continue;
    if (hasTimeRangeOverlap(target.startTime, target.endTime, booking.startTime, booking.endTime)) {
      return booking;
    }
  }

  return null;
}

/** ข้อความแจ้งเตือนภาษาไทยมาตรฐานเมื่อช่วงเวลาจองทับซ้อนกัน */
export function buildBookingConflictMessage(conflict: {
  bookingCode: string;
  startTime: Date | string;
  endTime: Date | string;
}): string {
  return `ช่วงเวลาที่เลือกทับซ้อนกับรายการจอง ${conflict.bookingCode} (${formatDateTimeRange(
    conflict.startTime,
    conflict.endTime,
  )}) กรุณาเลือกช่วงเวลาอื่น`;
}
