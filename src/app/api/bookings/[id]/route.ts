import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { jsonError, readJson, requireAdminApi, serverError, validationError } from '@/lib/api-helpers';
import { APPROVED_BOOKING_STATUSES } from '@/lib/booking-utils';
import { formatDateTimeRange } from '@/lib/date';
import {
  notifyBookingDecision,
  notifyBookingTripUpdate,
  notifyVehicleServiceOverdue,
} from '@/lib/line-notify';
import { serializeBooking } from '@/lib/serializers';
import { getVehicleServiceStatus } from '@/lib/status-config';
import { bookingActionSchema } from '@/lib/validations';

export const dynamic = 'force-dynamic';

type RouteContext = { params: Promise<{ id: string }> };

class TxHttpError extends Error {
  constructor(
    public readonly status: number,
    public readonly payload: Record<string, unknown>,
  ) {
    super(String(payload.error ?? 'Error'));
  }
}

/** ตรวจสอบความพร้อมและคิวชนของพนักงานขับรถภายใน Transaction (กัน Race Condition) */
async function assertDriverAvailableTx(
  tx: Prisma.TransactionClient,
  params: {
    driverId: string;
    bookingId: string;
    startTime: Date;
    endTime: Date;
  },
) {
  const driver = await tx.driver.findUnique({ where: { id: params.driverId } });
  if (!driver) {
    throw new TxHttpError(404, { error: 'ไม่พบข้อมูลพนักงานขับรถที่เลือก' });
  }
  if (!driver.isActive) {
    throw new TxHttpError(409, {
      error: `ไม่สามารถมอบหมาย ${driver.fullName} ได้ เนื่องจากพนักงานขับรถถูกปิดการใช้งานอยู่`,
      code: 'DRIVER_INACTIVE',
    });
  }
  const conflict = await tx.booking.findFirst({
    where: {
      driverId: driver.id,
      status: { in: APPROVED_BOOKING_STATUSES },
      id: { not: params.bookingId },
      startTime: { lt: params.endTime },
      endTime: { gt: params.startTime },
    },
    orderBy: { startTime: 'asc' },
    select: { bookingCode: true, startTime: true, endTime: true },
  });
  if (conflict) {
    throw new TxHttpError(409, {
      error: `ไม่สามารถมอบหมาย ${driver.fullName} ได้ เนื่องจากติดคิวรายการจอง ${conflict.bookingCode} (${formatDateTimeRange(
        conflict.startTime,
        conflict.endTime,
      )})`,
      code: 'DRIVER_CONFLICT',
    });
  }
}

/** รัน Serializable Transaction พร้อม retry สั้นสำหรับ P2034 */
async function runSerializableTx<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await prisma.$transaction(fn, {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2034') {
        if (attempt === 2) {
          throw new TxHttpError(409, {
            error: 'มีการดำเนินการกับรายการจองหรือคิวคนขับพร้อมกัน กรุณาลองใหม่อีกครั้ง',
            code: 'SERIALIZATION_CONFLICT',
          });
        }
        continue;
      }
      throw err;
    }
  }
  throw new TxHttpError(409, { error: 'ไม่สามารถบันทึกข้อมูลได้ กรุณาลองใหม่อีกครั้ง' });
}

/** PATCH /api/bookings/[id] — อนุมัติ / ปฏิเสธ / มอบหมายคนขับ / รับรถ / คืนรถ / ยกเลิก / บันทึกหมายเหตุ */
export async function PATCH(request: Request, { params }: RouteContext) {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  const body = await readJson(request);
  if (!body) return jsonError('รูปแบบข้อมูลไม่ถูกต้อง', 400);

  const parsed = bookingActionSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);
  const payload = parsed.data;
  const { action } = payload;
  const noteProvided = payload.adminNote !== undefined;
  const normalizedNote = noteProvided ? payload.adminNote?.trim() || null : undefined;
  const driverProvided = payload.driverId !== undefined;
  const normalizedDriverId = driverProvided ? payload.driverId || null : undefined;

  try {
    const now = new Date();

    switch (action) {
      case 'approve': {
        const updated = await runSerializableTx(async (tx) => {
          const booking = await tx.booking.findUnique({
            where: { id },
            include: { vehicle: true, driver: true },
          });
          if (!booking) throw new TxHttpError(404, { error: 'ไม่พบรายการจองนี้' });
          if (booking.status !== 'PENDING') {
            throw new TxHttpError(409, {
              error: 'อนุมัติได้เฉพาะคำขอที่อยู่ในสถานะรออนุมัติเท่านั้น',
            });
          }
          if (booking.vehicle.status === 'MAINTENANCE') {
            throw new TxHttpError(409, {
              error: 'รถคันนี้อยู่ระหว่างซ่อมบำรุง ไม่สามารถอนุมัติคำขอได้',
              code: 'VEHICLE_MAINTENANCE',
            });
          }

          const conflict = await tx.booking.findFirst({
            where: {
              vehicleId: booking.vehicleId,
              status: { in: APPROVED_BOOKING_STATUSES },
              id: { not: booking.id },
              startTime: { lt: booking.endTime },
              endTime: { gt: booking.startTime },
            },
            orderBy: { startTime: 'asc' },
            select: { bookingCode: true, startTime: true, endTime: true },
          });
          if (conflict) {
            throw new TxHttpError(409, {
              error: `ไม่สามารถอนุมัติได้ เนื่องจากทับซ้อนกับรายการที่อนุมัติแล้ว ${conflict.bookingCode} (${formatDateTimeRange(
                conflict.startTime,
                conflict.endTime,
              )})`,
              code: 'BOOKING_CONFLICT',
            });
          }

          const effectiveDriverId = driverProvided ? normalizedDriverId : booking.driverId;
          if (effectiveDriverId) {
            await assertDriverAvailableTx(tx, {
              driverId: effectiveDriverId,
              bookingId: booking.id,
              startTime: booking.startTime,
              endTime: booking.endTime,
            });
          }

          return tx.booking.update({
            where: { id },
            data: {
              status: 'APPROVED',
              ...(noteProvided ? { adminNote: normalizedNote } : {}),
              ...(driverProvided ? { driverId: normalizedDriverId } : {}),
            },
            include: { vehicle: true, driver: true },
          });
        });

        const serialized = serializeBooking(updated);
        void notifyBookingDecision(serialized).catch(() => {});
        return NextResponse.json({ booking: serialized });
      }

      case 'assignDriver': {
        const updated = await runSerializableTx(async (tx) => {
          const booking = await tx.booking.findUnique({ where: { id } });
          if (!booking) throw new TxHttpError(404, { error: 'ไม่พบรายการจองนี้' });
          if (!['PENDING', 'APPROVED', 'IN_PROGRESS'].includes(booking.status)) {
            throw new TxHttpError(409, {
              error: 'ไม่สามารถแก้ไขพนักงานขับรถในรายการที่สิ้นสุดแล้วได้',
            });
          }
          if (normalizedDriverId) {
            await assertDriverAvailableTx(tx, {
              driverId: normalizedDriverId,
              bookingId: booking.id,
              startTime: booking.startTime,
              endTime: booking.endTime,
            });
          }
          return tx.booking.update({
            where: { id },
            data: { driverId: normalizedDriverId ?? null },
            include: { vehicle: true, driver: true },
          });
        });
        return NextResponse.json({ booking: serializeBooking(updated) });
      }

      case 'reject': {
        const booking = await prisma.booking.findUnique({ where: { id } });
        if (!booking) return jsonError('ไม่พบรายการจองนี้', 404);
        if (!['PENDING', 'APPROVED'].includes(booking.status)) {
          return jsonError('ไม่สามารถปฏิเสธคำขอที่อยู่ในสถานะนี้ได้', 409);
        }
        const updated = await prisma.booking.update({
          where: { id },
          data: {
            status: 'REJECTED',
            ...(noteProvided ? { adminNote: normalizedNote } : {}),
          },
          include: { vehicle: true, driver: true },
        });
        const serialized = serializeBooking(updated);
        void notifyBookingDecision(serialized).catch(() => {});
        return NextResponse.json({ booking: serialized });
      }

      case 'pickup': {
        const updated = await runSerializableTx(async (tx) => {
          const booking = await tx.booking.findUnique({
            where: { id },
            include: { vehicle: true },
          });
          if (!booking) throw new TxHttpError(404, { error: 'ไม่พบรายการจองนี้' });
          if (booking.status !== 'APPROVED') {
            throw new TxHttpError(409, { error: 'ต้องอนุมัติคำขอก่อนจึงจะบันทึกรับรถได้' });
          }
          if (booking.vehicle.status === 'MAINTENANCE') {
            throw new TxHttpError(409, {
              error: 'รถคันนี้อยู่ระหว่างซ่อมบำรุง ไม่สามารถบันทึกรับรถได้',
              code: 'VEHICLE_MAINTENANCE',
            });
          }
          if (driverProvided && normalizedDriverId) {
            await assertDriverAvailableTx(tx, {
              driverId: normalizedDriverId,
              bookingId: booking.id,
              startTime: booking.startTime,
              endTime: booking.endTime,
            });
          }

          const startMileage =
            payload.startMileage !== undefined && payload.startMileage !== null
              ? payload.startMileage
              : booking.vehicle.mileage;

          await tx.vehicle.update({
            where: { id: booking.vehicleId },
            data: { status: 'IN_USE' },
          });

          return tx.booking.update({
            where: { id },
            data: {
              status: 'IN_PROGRESS',
              startMileage,
              checkoutFuelLevel: payload.checkoutFuelLevel ?? null,
              checkoutNote: payload.checkoutNote?.trim() || null,
              checkoutPhotoUrl: payload.checkoutPhotoUrl?.trim() || null,
              checkedOutAt: now,
              ...(noteProvided ? { adminNote: normalizedNote } : {}),
              ...(driverProvided ? { driverId: normalizedDriverId } : {}),
            },
            include: { vehicle: true, driver: true },
          });
        });

        const serialized = serializeBooking(updated);
        void notifyBookingTripUpdate(serialized, 'checkout').catch(() => {});
        return NextResponse.json({ booking: serialized });
      }

      case 'return': {
        const updated = await runSerializableTx(async (tx) => {
          const booking = await tx.booking.findUnique({
            where: { id },
            include: { vehicle: true },
          });
          if (!booking) throw new TxHttpError(404, { error: 'ไม่พบรายการจองนี้' });
          if (booking.status !== 'IN_PROGRESS') {
            throw new TxHttpError(409, {
              error: 'บันทึกคืนรถได้เฉพาะรายการที่อยู่ระหว่างการใช้งานเท่านั้น',
            });
          }

          const baselineStartMileage = booking.startMileage ?? booking.vehicle.mileage;
          const endMileage =
            payload.endMileage !== undefined && payload.endMileage !== null
              ? payload.endMileage
              : null;

          if (endMileage !== null && endMileage < baselineStartMileage) {
            throw new TxHttpError(422, {
              error: `เลขไมล์หลังคืนรถ (${endMileage.toLocaleString('en-US')} กม.) ต้องมากกว่าหรือเท่ากับเลขไมล์ก่อนออกรถ (${baselineStartMileage.toLocaleString('en-US')} กม.)`,
              fieldErrors: {
                endMileage: ['เลขไมล์หลังคืนรถต้องมากกว่าหรือเท่ากับเลขไมล์ก่อนออกรถ'],
              },
            });
          }

          const distanceKm = endMileage !== null ? endMileage - baselineStartMileage : null;
          const [openMaintenance, otherInProgress] = await Promise.all([
            tx.maintenanceLog.count({
              where: { vehicleId: booking.vehicleId, isResolved: false },
            }),
            tx.booking.count({
              where: {
                vehicleId: booking.vehicleId,
                status: 'IN_PROGRESS',
                id: { not: booking.id },
              },
            }),
          ]);

          const nextVehicleStatus =
            openMaintenance > 0 ? 'MAINTENANCE' : otherInProgress > 0 ? 'IN_USE' : 'AVAILABLE';

          await tx.vehicle.update({
            where: { id: booking.vehicleId },
            data: {
              status: nextVehicleStatus,
              ...(endMileage !== null && endMileage > booking.vehicle.mileage
                ? { mileage: endMileage }
                : {}),
            },
          });

          return tx.booking.update({
            where: { id },
            data: {
              status: 'COMPLETED',
              startMileage: booking.startMileage ?? baselineStartMileage,
              endMileage,
              distanceKm,
              checkinFuelLevel: payload.checkinFuelLevel ?? null,
              fuelCost:
                payload.fuelCost !== undefined && payload.fuelCost !== null
                  ? payload.fuelCost
                  : null,
              checkinNote: payload.checkinNote?.trim() || null,
              checkinPhotoUrl: payload.checkinPhotoUrl?.trim() || null,
              checkedInAt: now,
              ...(noteProvided ? { adminNote: normalizedNote } : {}),
            },
            include: { vehicle: true, driver: true },
          });
        });

        const serialized = serializeBooking(updated);
        void notifyBookingTripUpdate(serialized, 'checkin').catch(() => {});
        if (
          serialized.vehicle &&
          getVehicleServiceStatus(serialized.vehicle).status === 'OVERDUE'
        ) {
          void notifyVehicleServiceOverdue(serialized.vehicle).catch(() => {});
        }
        return NextResponse.json({ booking: serialized });
      }

      case 'cancel': {
        const booking = await prisma.booking.findUnique({ where: { id } });
        if (!booking) return jsonError('ไม่พบรายการจองนี้', 404);
        if (!['PENDING', 'APPROVED'].includes(booking.status)) {
          return jsonError('ยกเลิกได้เฉพาะคำขอที่ยังไม่เริ่มใช้งานหรือยังไม่อนุมัติเท่านั้น', 409);
        }
        const updated = await prisma.booking.update({
          where: { id },
          data: {
            status: 'CANCELLED',
            ...(noteProvided ? { adminNote: normalizedNote } : {}),
          },
          include: { vehicle: true, driver: true },
        });
        return NextResponse.json({ booking: serializeBooking(updated) });
      }

      case 'note': {
        const booking = await prisma.booking.findUnique({ where: { id } });
        if (!booking) return jsonError('ไม่พบรายการจองนี้', 404);
        const updated = await prisma.booking.update({
          where: { id },
          data: { adminNote: normalizedNote ?? null },
          include: { vehicle: true, driver: true },
        });
        return NextResponse.json({ booking: serializeBooking(updated) });
      }

      default:
        return jsonError(`ไม่รู้จักคำสั่ง ${String(action)}`, 400);
    }
  } catch (error) {
    if (error instanceof TxHttpError) {
      return NextResponse.json(error.payload, { status: error.status });
    }
    return serverError(`PATCH /api/bookings/[id] (${action})`, error);
  }
}

export async function DELETE() {
  return jsonError('ไม่อนุญาตให้ลบประวัติการจองออกจากระบบ', 405);
}
