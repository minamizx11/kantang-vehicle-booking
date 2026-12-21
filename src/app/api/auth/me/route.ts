import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { jsonError } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

/** GET /api/auth/me — ข้อมูลบัญชีที่กำลังเข้าสู่ระบบอยู่ */
export async function GET() {
  const session = await getSession();
  if (!session) return jsonError('ยังไม่ได้เข้าสู่ระบบ', 401);
  return NextResponse.json({ user: session });
}
