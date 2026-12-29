import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  jsonError,
  readJson,
  requireAdminApi,
  requireUserApi,
  serverError,
  validationError,
} from '@/lib/api-helpers';
import { getBookingPolicy } from '@/lib/policy';
import { serializeBookingPolicy } from '@/lib/serializers';
import { bookingPolicyUpdateSchema } from '@/lib/validations';

export const dynamic = 'force-dynamic';

/** GET /api/settings/policy — อ่านกฎสิทธิ์การจองปัจจุบัน (ผู้ใช้งานที่ล็อกอินแล้วอ่านได้) */
export async function GET() {
  const auth = await requireUserApi();
  if (auth.response) return auth.response;

  try {
    const policy = await getBookingPolicy();
    return NextResponse.json({ policy });
  } catch (error) {
    return serverError('GET /api/settings/policy', error);
  }
}

/** PATCH /api/settings/policy — แก้ไขกฎสิทธิ์การจองและการแจ้งเตือน (Admin เท่านั้น) */
export async function PATCH(request: Request) {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;

  const body = await readJson(request);
  if (!body) return jsonError('รูปแบบข้อมูลไม่ถูกต้อง', 400);

  const parsed = bookingPolicyUpdateSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);
  const d = parsed.data;

  try {
    const updated = await prisma.bookingPolicy.upsert({
      where: { id: 'default' },
      update: {
        studentCanBookCar: d.studentCanBookCar,
        studentRequireAdvisor: d.studentRequireAdvisor,
        maxAdvanceBookingDays: d.maxAdvanceBookingDays,
        maxBookingDurationHours: d.maxBookingDurationHours,
        expiryAlertDays: d.expiryAlertDays,
      },
      create: {
        id: 'default',
        studentCanBookCar: d.studentCanBookCar,
        studentRequireAdvisor: d.studentRequireAdvisor,
        maxAdvanceBookingDays: d.maxAdvanceBookingDays,
        maxBookingDurationHours: d.maxBookingDurationHours,
        expiryAlertDays: d.expiryAlertDays,
      },
    });
    return NextResponse.json({ policy: serializeBookingPolicy(updated) });
  } catch (error) {
    return serverError('PATCH /api/settings/policy', error);
  }
}
