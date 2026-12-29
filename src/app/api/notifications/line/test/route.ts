import { NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth';
import { jsonError, requireAdminApi } from '@/lib/api-helpers';
import { getLineConfigStatus, sendLineTestNotification } from '@/lib/line-notify';

export const dynamic = 'force-dynamic';

/** GET /api/notifications/line/test — ตรวจสอบสถานะการตั้งค่า LINE (ห้ามส่ง Token กลับไปที่ Client) */
export async function GET() {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;

  const status = getLineConfigStatus();
  return NextResponse.json({
    configured: status.configured,
    hasToken: status.hasToken,
    hasTargetId: status.hasTargetId,
  });
}

/** POST /api/notifications/line/test — ส่งข้อความ Flex ทดสอบไปยัง LINE_ADMIN_TARGET_ID */
export async function POST() {
  const session = await getAdminSession();
  if (!session) {
    return jsonError('ไม่มีสิทธิ์เข้าถึงข้อมูลส่วนนี้ (สำหรับผู้ดูแลระบบเท่านั้น)', 403);
  }

  const status = getLineConfigStatus();
  if (!status.configured) {
    return NextResponse.json(
      {
        configured: false,
        sent: false,
        error:
          'ยังไม่ได้ตั้งค่า LINE_CHANNEL_ACCESS_TOKEN หรือ LINE_ADMIN_TARGET_ID ในไฟล์ .env',
      },
      { status: 400 },
    );
  }

  const result = await sendLineTestNotification(session.fullName || session.username);
  if (!result.ok) {
    return NextResponse.json(
      {
        configured: true,
        sent: false,
        error: result.error ?? 'ส่งข้อความทดสอบไปยัง LINE ไม่สำเร็จ กรุณาตรวจสอบ Token และ Target ID',
      },
      { status: 502 },
    );
  }

  return NextResponse.json({
    configured: true,
    sent: true,
    message: 'ส่งข้อความ Flex ทดสอบไปยัง LINE เรียบร้อยแล้ว',
  });
}
