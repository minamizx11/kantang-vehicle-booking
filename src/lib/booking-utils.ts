import { randomInt } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { prisma } from './prisma';
import { dateKeyOf } from './date';
import {
  APPROVED_BOOKING_STATUSES,
  BLOCKING_BOOKING_STATUSES,
  buildBookingConflictMessage,
} from './booking-overlap';
import type { BookingStatus } from './types';

export { APPROVED_BOOKING_STATUSES, BLOCKING_BOOKING_STATUSES, buildBookingConflictMessage };

export interface ConflictInfo {
  bookingCode: string;
  startTime: Date;
  endTime: Date;
  status: BookingStatus;
}

export class BookingConflictError extends Error {
  constructor(
    public readonly status: number,
    public readonly payload: Record<string, unknown>,
  ) {
    super(String(payload.error ?? 'Conflict'));
    this.name = 'BookingConflictError';
  }
}

export interface CreateBookingTxInput {
  bookingCode: string;
  vehicleId: string;
  userId: string;
  userType: 'STUDENT' | 'TEACHER' | 'EXPERT' | 'ADMIN';
  requesterName: string;
  department: string;
  phone: string;
  advisorName: string | null;
  destination: string;
  purpose: string;
  needDriver: boolean;
  startTime: Date;
  endTime: Date;
}

/**
 * สร้างรายการจองภายใน Serializable Transaction พร้อมตรวจช่วงเวลาทับซ้อน
 * (startTime < existingEnd && endTime > existingStart) สำหรับสถานะ PENDING / APPROVED / IN_PROGRESS
 * หากชนกันจะ throw BookingConflictError (409) พร้อมข้อความภาษาไทยที่ระบุช่วงเวลาที่ติดจอง
 */
export async function createBookingWithOverlapCheck(input: CreateBookingTxInput) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await prisma.$transaction(
        async (tx) => {
          const conflict = await tx.booking.findFirst({
            where: {
              vehicleId: input.vehicleId,
              status: { in: BLOCKING_BOOKING_STATUSES },
              startTime: { lt: input.endTime },
              endTime: { gt: input.startTime },
            },
            orderBy: { startTime: 'asc' },
            select: { bookingCode: true, startTime: true, endTime: true, status: true },
          });

          if (conflict) {
            throw new BookingConflictError(409, {
              error: buildBookingConflictMessage(conflict),
              code: 'BOOKING_CONFLICT',
              conflict: {
                bookingCode: conflict.bookingCode,
                startTime: conflict.startTime.toISOString(),
                endTime: conflict.endTime.toISOString(),
                status: conflict.status,
              },
            });
          }

          return tx.booking.create({
            data: {
              bookingCode: input.bookingCode,
              vehicleId: input.vehicleId,
              userId: input.userId,
              userType: input.userType,
              requesterName: input.requesterName,
              department: input.department,
              phone: input.phone,
              advisorName: input.advisorName,
              destination: input.destination,
              purpose: input.purpose,
              needDriver: input.needDriver,
              startTime: input.startTime,
              endTime: input.endTime,
              status: 'PENDING',
            },
            include: { vehicle: true, driver: true },
          });
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (err) {
      if (err instanceof BookingConflictError) {
        throw err;
      }
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2034') {
        if (attempt === 2) {
          throw new BookingConflictError(409, {
            error:
              'มีรายการจองรถคันนี้เข้ามาพร้อมกันในช่วงเวลาเดียวกัน กรุณาตรวจสอบตารางเวลาแล้วลองใหม่อีกครั้ง',
            code: 'SERIALIZATION_CONFLICT',
          });
        }
        continue;
      }
      throw err;
    }
  }

  throw new BookingConflictError(409, {
    error: 'ไม่สามารถสร้างคำขอจองได้ กรุณาลองใหม่อีกครั้ง',
    code: 'BOOKING_CONFLICT',
  });
}

export interface RecurringBookingSlot {
  weekIndex: number;
  bookingCode: string;
  startTime: Date;
  endTime: Date;
}

/**
 * สร้างรายการจองซ้ำรายสัปดาห์ทั้งหมดแบบ Atomic ภายใน Serializable Transaction เดียว
 * หากสัปดาห์ใดสัปดาห์หนึ่งชนกับคิวที่มีอยู่ จะยกเลิกทั้งหมดและคืน 409 พร้อมระบุสัปดาห์ที่ชน
 */
export async function createRecurringBookingsWithOverlapCheck(
  base: Omit<CreateBookingTxInput, 'bookingCode' | 'startTime' | 'endTime'>,
  slots: RecurringBookingSlot[],
) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await prisma.$transaction(
        async (tx) => {
          for (const slot of slots) {
            const conflict = await tx.booking.findFirst({
              where: {
                vehicleId: base.vehicleId,
                status: { in: BLOCKING_BOOKING_STATUSES },
                startTime: { lt: slot.endTime },
                endTime: { gt: slot.startTime },
              },
              orderBy: { startTime: 'asc' },
              select: { bookingCode: true, startTime: true, endTime: true, status: true },
            });

            if (conflict) {
              throw new BookingConflictError(409, {
                error: `สัปดาห์ที่ ${slot.weekIndex} ชนกับรายการที่มีอยู่แล้ว — ${buildBookingConflictMessage(conflict)}`,
                code: 'BOOKING_CONFLICT',
                conflictWeek: slot.weekIndex,
                conflict: {
                  bookingCode: conflict.bookingCode,
                  startTime: conflict.startTime.toISOString(),
                  endTime: conflict.endTime.toISOString(),
                  status: conflict.status,
                },
              });
            }
          }

          const createdList = [];
          for (const slot of slots) {
            const row = await tx.booking.create({
              data: {
                bookingCode: slot.bookingCode,
                vehicleId: base.vehicleId,
                userId: base.userId,
                userType: base.userType,
                requesterName: base.requesterName,
                department: base.department,
                phone: base.phone,
                advisorName: base.advisorName,
                destination: base.destination,
                purpose: base.purpose,
                needDriver: base.needDriver,
                startTime: slot.startTime,
                endTime: slot.endTime,
                status: 'PENDING',
              },
              include: { vehicle: true, driver: true },
            });
            createdList.push(row);
          }

          return createdList;
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (err) {
      if (err instanceof BookingConflictError) {
        throw err;
      }
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2034') {
        if (attempt === 2) {
          throw new BookingConflictError(409, {
            error:
              'มีรายการจองรถคันนี้เข้ามาพร้อมกันในช่วงเวลาเดียวกัน กรุณาตรวจสอบตารางเวลาแล้วลองใหม่อีกครั้ง',
            code: 'SERIALIZATION_CONFLICT',
          });
        }
        continue;
      }
      throw err;
    }
  }

  throw new BookingConflictError(409, {
    error: 'ไม่สามารถสร้างคำขอจองแบบรายสัปดาห์ได้ กรุณาลองใหม่อีกครั้ง',
    code: 'BOOKING_CONFLICT',
  });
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
