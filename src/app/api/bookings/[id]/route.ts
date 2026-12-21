import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { jsonError, readJson, requireAdminApi, serverError, validationError } from '@/lib/api-helpers';
import { APPROVED_BOOKING_STATUSES, findConflictingBooking } from '@/lib/booking-utils';
import { formatDateTimeRange } from '@/lib/date';
import { serializeBooking } from '@/lib/serializers';
import { bookingActionSchema } from '@/lib/validations';

export const dynamic = 'force-dynamic';

type RouteContext = { params: Promise<{ id: string }> };

/** PATCH /api/bookings/[id] — อนุมัติ / ปฏิเสธ / รับรถ / คืนรถ / ยกเลิก / บันทึกหมายเหตุ (ผู้ดูแลระบบ) */
export async function PATCH(request: Request, { params }: RouteContext) {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  const body = await readJson(request);
  if (!body) return jsonError('รูปแบบข้อมูลไม่ถูกต้อง', 400);

  const parsed = bookingActionSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);
  const { action } = parsed.data;
  const noteProvided = parsed.data.adminNote !== undefined;
  const normalizedNote = noteProvided ? parsed.data.adminNote?.trim() || null : undefined;

  try {
    const booking = await prisma.booking.findUnique({
      where: { id },
      include: { vehicle: true },
    });
    if (!booking) return jsonError('ไม่พบรายการจองนี้', 404);

    const now = new Date();

    switch (action) {
      case 'approve': {
        if (booking.status !== 'PENDING') {
          return jsonError('อนุมัติได้เฉพาะคำขอที่อยู่ในสถานะรออนุมัติเท่านั้น', 409);
        }
        if (booking.vehicle.status === 'MAINTENANCE') {
          return jsonError('รถคันนี้อยู่ระหว่างซ่อมบำรุง ไม่สามารถอนุมัติคำขอได้', 409, {
            code: 'VEHICLE_MAINTENANCE',
          });
        }
        const conflict = await findConflictingBooking({
          vehicleId: booking.vehicleId,
          startTime: booking.startTime,
          endTime: booking.endTime,
          excludeId: booking.id,
          statuses: APPROVED_BOOKING_STATUSES,
        });
        if (conflict) {
          return jsonError(
            `ไม่สามารถอนุมัติได้ เนื่องจากทับซ้อนกับรายการที่อนุมัติแล้ว ${conflict.bookingCode} (${formatDateTimeRange(
              conflict.startTime,
              conflict.endTime,
            )})`,
            409,
            { code: 'BOOKING_CONFLICT' },
          );
        }
        const updated = await prisma.booking.update({
          where: { id },
          data: {
            status: 'APPROVED',
            ...(noteProvided ? { adminNote: normalizedNote } : {}),
          },
          include: { vehicle: true },
        });
        return NextResponse.json({ booking: serializeBooking(updated) });
      }

      case 'reject': {
        if (!['PENDING', 'APPROVED'].includes(booking.status)) {
          return jsonError('ไม่สามารถปฏิเสธคำขอที่อยู่ในสถานะนี้ได้', 409);
        }
        const updated = await prisma.booking.update({
          where: { id },
          data: {
            status: 'REJECTED',
            ...(noteProvided ? { adminNote: normalizedNote } : {}),
          },
          include: { vehicle: true },
        });
        return NextResponse.json({ booking: serializeBooking(updated) });
      }

      case 'pickup': {
        if (booking.status !== 'APPROVED') {
          return jsonError('ต้องอนุมัติคำขอก่อนจึงจะบันทึกรับรถได้', 409);
        }
        if (booking.vehicle.status === 'MAINTENANCE') {
          return jsonError('รถคันนี้อยู่ระหว่างซ่อมบำรุง ไม่สามารถบันทึกรับรถได้', 409, {
            code: 'VEHICLE_MAINTENANCE',
          });
        }
        const updated = await prisma.$transaction(async (tx) => {
          await tx.vehicle.update({
            where: { id: booking.vehicleId },
            data: { status: 'IN_USE' },
          });
          return tx.booking.update({
            where: { id },
            data: {
              status: 'IN_PROGRESS',
              ...(noteProvided ? { adminNote: normalizedNote } : {}),
            },
            include: { vehicle: true },
          });
        });
        return NextResponse.json({ booking: serializeBooking(updated) });
      }

      case 'return': {
        if (booking.status !== 'IN_PROGRESS') {
          return jsonError('บันทึกคืนรถได้เฉพาะรายการที่อยู่ระหว่างการใช้งานเท่านั้น', 409);
        }
        // คืนสถานะรถเป็นว่าง (สีเขียว) อัตโนมัติ เว้นแต่ยังมีงานซ่อมที่เปิดค้างอยู่
        const openMaintenance = await prisma.maintenanceLog.count({
          where: { vehicleId: booking.vehicleId, isResolved: false },
        });
        const nextVehicleStatus = openMaintenance > 0 ? 'MAINTENANCE' : 'AVAILABLE';
        const updated = await prisma.$transaction(async (tx) => {
          await tx.vehicle.update({
            where: { id: booking.vehicleId },
            data: { status: nextVehicleStatus },
          });
          return tx.booking.update({
            where: { id },
            data: {
              status: 'COMPLETED',
              ...(noteProvided ? { adminNote: normalizedNote } : {}),
            },
            include: { vehicle: true },
          });
        });
        return NextResponse.json({ booking: serializeBooking(updated) });
      }

      case 'cancel': {
        if (!['PENDING', 'APPROVED'].includes(booking.status)) {
          return jsonError('ยกเลิกได้เฉพาะคำขอที่ยังไม่เริ่มใช้งานหรือยังไม่อนุมัติเท่านั้น', 409);
        }
        const updated = await prisma.booking.update({
          where: { id },
          data: {
            status: 'CANCELLED',
            ...(noteProvided ? { adminNote: normalizedNote } : {}),
          },
          include: { vehicle: true },
        });
        return NextResponse.json({ booking: serializeBooking(updated) });
      }

      case 'note': {
        const updated = await prisma.booking.update({
          where: { id },
          data: { adminNote: normalizedNote ?? null },
          include: { vehicle: true },
        });
        return NextResponse.json({ booking: serializeBooking(updated) });
      }

      default:
        return jsonError(`ไม่รู้จักคำสั่ง ${String(action)}`, 400);
    }
  } catch (error) {
    return serverError(`PATCH /api/bookings/[id] (${action})`, error);
  }
}

export async function DELETE() {
  return jsonError('ไม่อนุญาตให้ลบประวัติการจองออกจากระบบ', 405);
}
