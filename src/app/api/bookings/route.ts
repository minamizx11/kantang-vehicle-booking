import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import {
  jsonError,
  readJson,
  requireAdminApi,
  requireUserApi,
  serverError,
  validationError,
} from '@/lib/api-helpers';
import {
  BookingConflictError,
  createBookingWithOverlapCheck,
  createRecurringBookingsWithOverlapCheck,
  generateBookingCode,
} from '@/lib/booking-utils';
import { notifyBookingCreated } from '@/lib/line-notify';
import { getBookingPolicy } from '@/lib/policy';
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
      include: { vehicle: true, driver: true },
      orderBy: { createdAt: 'desc' },
      take: 300,
    });
    return NextResponse.json({ bookings: bookings.map(serializeBooking) });
  } catch (error) {
    return serverError('GET /api/bookings', error);
  }
}

/** POST /api/bookings — สร้างคำขอจองรถ พร้อมบังคับใช้ BookingPolicy และป้องกัน Race Condition (Serializable) */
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
    const [account, vehicle, policy] = await Promise.all([
      prisma.user.findUnique({
        where: { id: session.id },
        select: { id: true, userType: true, isActive: true },
      }),
      prisma.vehicle.findUnique({ where: { id: data.vehicleId } }),
      getBookingPolicy(),
    ]);

    if (!account || !account.isActive) {
      return jsonError('ไม่พบบัญชีผู้ใช้งานหรือบัญชีถูกปิดการใช้งาน กรุณาติดต่อผู้ดูแลระบบ', 401);
    }

    if (!vehicle) return jsonError('ไม่พบข้อมูลรถคันนี้ อาจถูกลบออกจากระบบแล้ว', 404);

    if (vehicle.status === 'MAINTENANCE') {
      return jsonError('รถคันนี้อยู่ระหว่างซ่อมบำรุง ยังไม่สามารถจองได้ในขณะนี้', 409, {
        code: 'VEHICLE_MAINTENANCE',
      });
    }

    // บังคับใช้กฎสิทธิ์การจองตาม BookingPolicy
    if (account.userType === 'STUDENT' && !policy.studentCanBookCar && vehicle.group === 'CAR') {
      return jsonError(
        'นักเรียน/นักศึกษาไม่ได้รับอนุญาตให้จองรถยนต์ส่วนกลางตามนโยบายปัจจุบัน กรุณาจองรถมอเตอร์ไซค์หรือให้ครูผู้รับผิดชอบเป็นผู้ดำเนินการจอง',
        403,
        { code: 'STUDENT_CAR_FORBIDDEN' },
      );
    }

    const normalizedAdvisor = data.advisorName?.trim() || null;
    if (account.userType === 'STUDENT' && policy.studentRequireAdvisor && !normalizedAdvisor) {
      return NextResponse.json(
        {
          error: 'นักเรียน/นักศึกษาต้องระบุชื่อครูที่ปรึกษาหรือครูผู้รับรองก่อนส่งคำขอจอง',
          fieldErrors: {
            advisorName: ['กรุณาระบุชื่อครูที่ปรึกษา / ครูผู้รับรอง'],
          },
        },
        { status: 422 },
      );
    }

    const repeatWeeks = data.repeatWeeks ?? 1;
    const weekMs = 7 * 24 * 60 * 60 * 1000;
    const lastStartTime = new Date(startTime.getTime() + (repeatWeeks - 1) * weekMs);

    const nowMs = Date.now();
    const advanceLimitMs = policy.maxAdvanceBookingDays * 24 * 60 * 60 * 1000;
    if (lastStartTime.getTime() - nowMs > advanceLimitMs) {
      return NextResponse.json(
        {
          error:
            repeatWeeks > 1
              ? `การจองซ้ำ ${repeatWeeks} สัปดาห์มีรอบสุดท้ายเกินกำหนดจองล่วงหน้า ${policy.maxAdvanceBookingDays} วัน กรุณาลดจำนวนสัปดาห์`
              : `จองล่วงหน้าได้ไม่เกิน ${policy.maxAdvanceBookingDays} วันตามนโยบายปัจจุบัน`,
          fieldErrors: {
            startTime: [`จองล่วงหน้าได้ไม่เกิน ${policy.maxAdvanceBookingDays} วัน`],
          },
        },
        { status: 422 },
      );
    }

    const durationLimitMs = policy.maxBookingDurationHours * 60 * 60 * 1000;
    if (endTime.getTime() - startTime.getTime() > durationLimitMs) {
      return NextResponse.json(
        {
          error: `จองต่อเนื่องได้ครั้งละไม่เกิน ${policy.maxBookingDurationHours} ชั่วโมงตามนโยบายปัจจุบัน`,
          fieldErrors: {
            endTime: [`จองต่อเนื่องได้ครั้งละไม่เกิน ${policy.maxBookingDurationHours} ชั่วโมง`],
          },
        },
        { status: 422 },
      );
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

    if (repeatWeeks > 1) {
      const usedCodes = new Set<string>();
      const slots = [];
      for (let i = 0; i < repeatWeeks; i += 1) {
        let code = await generateBookingCode();
        while (usedCodes.has(code)) {
          code = await generateBookingCode();
        }
        usedCodes.add(code);
        slots.push({
          weekIndex: i + 1,
          bookingCode: code,
          startTime: new Date(startTime.getTime() + i * weekMs),
          endTime: new Date(endTime.getTime() + i * weekMs),
        });
      }

      let createdList;
      try {
        createdList = await createRecurringBookingsWithOverlapCheck(
          {
            vehicleId: vehicle.id,
            userId: account.id,
            userType: account.userType,
            requesterName: data.requesterName,
            department: data.department,
            phone: data.phone,
            advisorName: normalizedAdvisor,
            destination: data.destination,
            purpose: data.purpose,
            needDriver: data.needDriver,
          },
          slots,
        );
      } catch (err) {
        if (err instanceof BookingConflictError) {
          return NextResponse.json(err.payload, { status: err.status });
        }
        throw err;
      }

      const serializedList = createdList.map(serializeBooking);
      void notifyBookingCreated(serializedList[0]).catch(() => {});

      return NextResponse.json(
        {
          booking: serializedList[0],
          bookings: serializedList,
          count: serializedList.length,
        },
        { status: 201 },
      );
    }

    const bookingCode = await generateBookingCode();

    let created;
    try {
      created = await createBookingWithOverlapCheck({
        bookingCode,
        vehicleId: vehicle.id,
        userId: account.id,
        userType: account.userType,
        requesterName: data.requesterName,
        department: data.department,
        phone: data.phone,
        advisorName: normalizedAdvisor,
        destination: data.destination,
        purpose: data.purpose,
        needDriver: data.needDriver,
        startTime,
        endTime,
      });
    } catch (err) {
      if (err instanceof BookingConflictError) {
        return NextResponse.json(err.payload, { status: err.status });
      }
      throw err;
    }

    const serialized = serializeBooking(created);
    void notifyBookingCreated(serialized).catch(() => {});

    return NextResponse.json(
      { booking: serialized, bookings: [serialized], count: 1 },
      { status: 201 },
    );
  } catch (error) {
    return serverError('POST /api/bookings', error);
  }
}
