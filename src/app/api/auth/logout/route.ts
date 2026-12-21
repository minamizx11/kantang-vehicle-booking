import { NextResponse } from 'next/server';
import { SESSION_COOKIE_NAME } from '@/lib/auth';

export const dynamic = 'force-dynamic';

/** POST /api/auth/logout — ลบ Session Cookie แล้วให้ฝั่ง Client กลับไปหน้า /login */
export async function POST() {
  const response = NextResponse.json({ ok: true });
  const expired = {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  };
  response.cookies.set(SESSION_COOKIE_NAME, '', expired);
  // ล้างคุกกี้ผู้ดูแลรูปแบบเดิม (ถ้ามีตกค้าง)
  response.cookies.set('kice_admin_session', '', expired);
  return response;
}
