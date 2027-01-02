import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { jsonError, readJson, requireAdminApi, serverError, validationError } from '@/lib/api-helpers';
import { notifyBookingOverdue } from '@/lib/line-notify';
import { serializeBooking } from '@/lib/serializers';

export const dynamic = 'force-dynamic';

const overdueNotifySchema = z.object({
  bookingId: z.string().trim().min(1, 'ไม่พบรหัสรายการจอง'),
});

function formatOverdueThai(endTime: Date, now: Date): string {
  const diffMin = Math.max(1, Math.floor((now.getTime() - endTime.getTime()) / 60_000));
  const days = Math.floor(diffMin / (60 * 24));
  const hours = Math.floor((diffMin % (60 * 24)) / 60);
  const mins = diffMin % 60;
  const parts: string[] = [];
  if (days > 0) parts.push(`${days} วัน`);
  if (hours > 0) parts.push(`${hours} ชม.`);
  if (days === 0 && mins > 0) parts.push(`${mins} นาที`);
  return parts.length > 0 ? parts.join(' ') : '1 นาที';
}

/** POST /api/notifications/line/overdue — ส่ง LINE เตือนรถเลยกำหนดคืน (Admin เท่านั้น) */
export async function POST(request: Request) {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;

  const body = await readJson(request);
  if (!body) return jsonError('รูปแบบข้อมูลไม่ถูกต้อง', 400);

  const parsed = overdueNotifySchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);

  try {
    const booking = await prisma.booking.findUnique({
      where: { id: parsed.data.bookingId },
      include: { vehicle: true, driver: true },
    });

    if (!booking) return jsonError('ไม่พบรายการจองนี้ในระบบ', 404);
    if (booking.status !== 'IN_PROGRESS') {
      return jsonError('รายการจองนี้ไม่ได้อยู่ในสถานะกำลังใช้งาน (IN_PROGRESS)', 409);
    }

    const now = new Date();
    if (booking.endTime.getTime() >= now.getTime()) {
      return jsonError('รายการจองนี้ยังไม่เลยกำหนดคืนรถ', 409);
    }

    const overdueText = formatOverdueThai(booking.endTime, now);
    const result = await notifyBookingOverdue(serializeBooking(booking), overdueText);

    if (result.skipped) {
      return NextResponse.json(
        {
          ok: false,
          skipped: true,
          error: 'ยังไม่ได้ตั้งค่า LINE_CHANNEL_ACCESS_TOKEN หรือ LINE_ADMIN_TARGET_ID ใน .env',
        },
        { status: 200 },
      );
    }

    if (!result.ok) {
      return jsonError(result.error ?? 'ไม่สามารถส่งข้อความแจ้งเตือนไปยัง LINE ได้', 502);
    }

    return NextResponse.json({
      ok: true,
      overdueText,
      message: `ส่ง LINE แจ้งเตือนรายการ ${booking.bookingCode} เรียบร้อยแล้ว`,
    });
  } catch (error) {
    return serverError('POST /api/notifications/line/overdue', error);
  }
}
