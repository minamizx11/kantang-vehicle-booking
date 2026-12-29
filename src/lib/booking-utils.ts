import { randomInt } from 'node:crypto';
import { prisma } from './prisma';
import { dateKeyOf } from './date';
import type { BookingStatus } from './types';

/** สถานะการจองที่ถือว่าครองช่วงเวลาของรถอยู่ (ใช้ตรวจเวลาชนกัน) */
export const BLOCKING_BOOKING_STATUSES: BookingStatus[] = ['PENDING', 'APPROVED', 'IN_PROGRESS'];

/** สถานะที่ถือว่าอนุมัติแล้วสำหรับตรวจสอบตอนอนุมัติคำขอเพิ่มเติม */
export const APPROVED_BOOKING_STATUSES: BookingStatus[] = ['APPROVED', 'IN_PROGRESS'];

export interface ConflictInfo {
  bookingCode: string;
  startTime: Date;
  endTime: Date;
  status: BookingStatus;
}

/** ค้นหารายการจองที่เวลาทับซ้อนกัน */
export async function findConflictingBooking(params: {
  vehicleId: string;
  startTime: Date;
  endTime: Date;
  excludeId?: string;
  statuses?: BookingStatus[];
}): Promise<ConflictInfo | null> {
  const { vehicleId, startTime, endTime, excludeId, statuses = BLOCKING_BOOKING_STATUSES } = params;
  const conflict = await prisma.booking.findFirst({
    where: {
      vehicleId,
      status: { in: statuses },
      ...(excludeId ? { id: { not: excludeId } } : {}),
      startTime: { lt: endTime },
      endTime: { gt: startTime },
    },
    orderBy: { startTime: 'asc' },
    select: { bookingCode: true, startTime: true, endTime: true, status: true },
  });

  if (!conflict) return null;
  return {
    bookingCode: conflict.bookingCode,
    startTime: conflict.startTime,
    endTime: conflict.endTime,
    status: conflict.status as BookingStatus,
  };
}

/** สร้างรหัสการจองรูปแบบ BK-YYMMDD-XXXX โดยตรวจไม่ให้ซ้ำ */
export async function generateBookingCode(now: Date = new Date()): Promise<string> {
  const datePart = dateKeyOf(now).slice(2).replace(/-/g, '');
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const suffix = String(randomInt(0, 10000)).padStart(4, '0');
    const code = `BK-${datePart}-${suffix}`;
    const exists = await prisma.booking.findUnique({ where: { bookingCode: code }, select: { id: true } });
    if (!exists) return code;
  }
  return `BK-${datePart}-${Date.now().toString().slice(-6)}`;
}

/** สร้างรหัสรถรูปแบบ CAR-005 / MOTO-003 */
export async function generateVehicleCode(group: 'CAR' | 'MOTORCYCLE'): Promise<string> {
  const prefix = group === 'CAR' ? 'CAR' : 'MOTO';
  const existing = await prisma.vehicle.findMany({
    where: { code: { startsWith: `${prefix}-` } },
    select: { code: true },
  });
  const max = existing.reduce((acc, item) => {
    const n = Number.parseInt(item.code.split('-')[1] ?? '0', 10);
    return Number.isFinite(n) && n > acc ? n : acc;
  }, 0);
  return `${prefix}-${String(max + 1).padStart(3, '0')}`;
}

/** ค้นหารายการจองที่พนักงานขับรถติดคิวในช่วงเวลาเดียวกัน (APPROVED / IN_PROGRESS) */
export async function findConflictingDriverBooking(params: {
  driverId: string;
  startTime: Date;
  endTime: Date;
  excludeId?: string;
  statuses?: BookingStatus[];
}): Promise<ConflictInfo | null> {
  const { driverId, startTime, endTime, excludeId, statuses = APPROVED_BOOKING_STATUSES } = params;
  const conflict = await prisma.booking.findFirst({
    where: {
      driverId,
      status: { in: statuses },
      ...(excludeId ? { id: { not: excludeId } } : {}),
      startTime: { lt: endTime },
      endTime: { gt: startTime },
    },
    orderBy: { startTime: 'asc' },
    select: { bookingCode: true, startTime: true, endTime: true, status: true },
  });

  if (!conflict) return null;
  return {
    bookingCode: conflict.bookingCode,
    startTime: conflict.startTime,
    endTime: conflict.endTime,
    status: conflict.status as BookingStatus,
  };
}

/** สร้างรหัสพนักงานขับรถรูปแบบ DRV-001 */
export async function generateDriverCode(): Promise<string> {
  const existing = await prisma.driver.findMany({
    where: { code: { startsWith: 'DRV-' } },
    select: { code: true },
  });
  const max = existing.reduce((acc, item) => {
    const n = Number.parseInt(item.code.split('-')[1] ?? '0', 10);
    return Number.isFinite(n) && n > acc ? n : acc;
  }, 0);
  return `DRV-${String(max + 1).padStart(3, '0')}`;
}
