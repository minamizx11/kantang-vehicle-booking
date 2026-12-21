import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  jsonError,
  readJson,
  requireUserApi,
  serverError,
  validationError,
} from '@/lib/api-helpers';
import { serializeBooking } from '@/lib/serializers';
import { bookingCancelSchema } from '@/lib/validations';

export const dynamic = 'force-dynamic';

const digitsOnly = (value: string) => value.replace(/\D/g, '');

/** POST /api/bookings/cancel — ผู้ขอใช้ยกเลิกคำขอของตนเอง (ต้องตรงทั้งรหัสการจองและเบอร์โทรศัพท์) */
export async function POST(request: Request) {
  const auth = await requireUserApi();
  if (auth.response) return auth.response;
  const { session } = auth;

  const body = await readJson(request);
  if (!body) return jsonError('รูปแบบข้อมูลไม่ถูกต้อง', 400);

  const parsed = bookingCancelSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);

  try {
    const booking = await prisma.booking.findUnique({
      where: { bookingCode: parsed.data.bookingCode.toUpperCase() },
      include: { vehicle: true },
    });

    if (
      !booking ||
      booking.userId !== session.id ||
      digitsOnly(booking.phone) !== digitsOnly(parsed.data.phone)
    ) {
      return jsonError('ไม่พบข้อมูลการจองในบัญชีของคุณที่ตรงกับรหัสและเบอร์โทรศัพท์', 404);
    }

    if (!['PENDING', 'APPROVED'].includes(booking.status)) {
      return jsonError('คำขอนี้ไม่สามารถยกเลิกได้ เนื่องจากเริ่มใช้งานหรือสิ้นสุดสถานะการยกเลิกแล้ว', 409);
    }

    const updated = await prisma.booking.update({
      where: { id: booking.id },
      data: {
        status: 'CANCELLED',
        adminNote: booking.adminNote ?? 'ผู้ขอใช้ยกเลิกคำขอผ่านหน้าเว็บไซต์',
      },
      include: { vehicle: true },
    });

    return NextResponse.json({ booking: serializeBooking(updated) });
  } catch (error) {
    return serverError('POST /api/bookings/cancel', error);
  }
}
