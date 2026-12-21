import { NextResponse } from 'next/server';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import {
  jsonError,
  readJson,
  requireAdminApi,
  requireUserApi,
  serverError,
  validationError,
} from '@/lib/api-helpers';
import { findConflictingBooking, generateBookingCode } from '@/lib/booking-utils';
import { formatDateTimeRange } from '@/lib/date';
import { serializeBooking } from '@/lib/serializers';
import { BOOKING_STATUSES } from '@/lib/types';
import { bookingCreateSchema } from '@/lib/validations';

export const dynamic = 'force-dynamic';

/** GET /api/bookings — รายการจองทั้งหมดสำหรับผู้ดูแล พร้อมตัวกรอง */
export async function GET(request: Request) {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;

  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const vehicleId = searchParams.get('vehicleId');

    const where: Prisma.BookingWhereInput = {};
    if (status && (BOOKING_STATUSES as readonly string[]).includes(status)) {
      where.status = status;
    }
    if (vehicleId) where.vehicleId = vehicleId;

    const bookings = await prisma.booking.findMany({
      where,
      include: { vehicle: true },
      orderBy: { createdAt: 'desc' },
      take: 300,
    });
    return NextResponse.json({ bookings: bookings.map(serializeBooking) });
  } catch (error) {
    return serverError('GET /api/bookings', error);
  }
}

/** POST /api/bookings — สร้างคำขอจองรถ (สาธารณะ) พร้อมตรวจสอบเวลาชนกัน */
export async function POST(request: Request) {
  const auth = await requireUserApi();
  if (auth.response) return auth.response;
  const { session } = auth;

  const body = await readJson(request);
  if (!body) return jsonError('รูปแบบข้อมูลไม่ถูกต้อง', 400);

  const parsed = bookingCreateSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);
  const data = parsed.data;
  const startTime = new Date(data.startTime);
  const endTime = new Date(data.endTime);

  try {
    const account = await prisma.user.findUnique({
      where: { id: session.id },
      select: { id: true, userType: true, isActive: true },
    });
    if (!account || !account.isActive) {
      return jsonError('ไม่พบบัญชีผู้ใช้งานหรือบัญชีถูกปิดการใช้งาน กรุณาติดต่อผู้ดูแลระบบ', 401);
    }

    const vehicle = await prisma.vehicle.findUnique({ where: { id: data.vehicleId } });
    if (!vehicle) return jsonError('ไม่พบข้อมูลรถคันนี้ อาจถูกลบออกจากระบบแล้ว', 404);

    if (vehicle.status === 'MAINTENANCE') {
      return jsonError('รถคันนี้อยู่ระหว่างซ่อมบำรุง ยังไม่สามารถจองได้ในขณะนี้', 409, {
        code: 'VEHICLE_MAINTENANCE',
      });
    }

    if (data.needDriver && !vehicle.needDriverAvailable) {
      return NextResponse.json(
        {
          error: 'รถประเภทนี้ไม่มีบริการพนักงานขับรถ กรุณาเลือกรับรถและขับเอง',
          fieldErrors: { needDriver: ['รถประเภทนี้ไม่มีบริการพนักงานขับรถ'] },
        },
        { status: 422 },
      );
    }

    const conflict = await findConflictingBooking({
      vehicleId: vehicle.id,
      startTime,
      endTime,
    });
    if (conflict) {
      return jsonError(
        `ช่วงเวลาที่เลือกทับซ้อนกับรายการจอง ${conflict.bookingCode} (${formatDateTimeRange(
          conflict.startTime,
          conflict.endTime,
        )}) กรุณาเลือกช่วงเวลาอื่น`,
        409,
        {
          code: 'BOOKING_CONFLICT',
          conflict: {
            bookingCode: conflict.bookingCode,
            startTime: conflict.startTime.toISOString(),
            endTime: conflict.endTime.toISOString(),
            status: conflict.status,
          },
        },
      );
    }

    const bookingCode = await generateBookingCode();
    const created = await prisma.booking.create({
      data: {
        bookingCode,
        vehicleId: vehicle.id,
        userId: account.id,
        // บันทึกประเภทผู้ใช้จากบัญชีอัตโนมัติ (snapshot ณ วันที่จอง)
        userType: account.userType,
        requesterName: data.requesterName,
        department: data.department,
        phone: data.phone,
        destination: data.destination,
        purpose: data.purpose,
        needDriver: data.needDriver,
        startTime,
        endTime,
        status: 'PENDING',
      },
      include: { vehicle: true },
    });

    return NextResponse.json({ booking: serializeBooking(created) }, { status: 201 });
  } catch (error) {
    return serverError('POST /api/bookings', error);
  }
}
