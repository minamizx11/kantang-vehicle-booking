import { NextResponse } from 'next/server';
import type { ZodError } from 'zod';
import { getSession } from './auth';
import type { SessionUser } from './types';

export function jsonError(
  error: string,
  status = 400,
  extra: Record<string, unknown> = {},
): NextResponse {
  return NextResponse.json({ error, ...extra }, { status });
}

export function validationError(error: ZodError): NextResponse {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join('.') : '_form';
    if (!fieldErrors[key]) fieldErrors[key] = [];
    fieldErrors[key].push(issue.message);
  }
  return NextResponse.json(
    {
      error: error.issues[0]?.message ?? 'ข้อมูลที่ส่งมาไม่ถูกต้อง',
      fieldErrors,
    },
    { status: 422 },
  );
}

/** คืนค่า 401 หากยังไม่ล็อกอิน / 403 หากไม่ใช่ ADMIN / null เมื่อผ่านสิทธิ์ผู้ดูแลแล้ว */
export async function requireAdminApi(): Promise<NextResponse | null> {
  const session = await getSession();
  if (!session) {
    return jsonError('กรุณาเข้าสู่ระบบก่อนดำเนินการ', 401);
  }
  if (session.role !== 'ADMIN') {
    return jsonError('ไม่มีสิทธิ์เข้าถึงข้อมูลส่วนนี้ (สำหรับผู้ดูแลระบบเท่านั้น)', 403);
  }
  return null;
}

/** ตรวจสอบว่าเข้าสู่ระบบแล้วหรือไม่ (คืนทั้ง session หรือ response 401) */
export async function requireUserApi(): Promise<
  { session: SessionUser; response: null } | { session: null; response: NextResponse }
> {
  const session = await getSession();
  if (!session) {
    return { session: null, response: jsonError('กรุณาเข้าสู่ระบบก่อนดำเนินการ', 401) };
  }
  return { session, response: null };
}

export function serverError(context: string, error: unknown): NextResponse {
  console.error(`[API] ${context}:`, error);
  return jsonError('เกิดข้อผิดพลาดภายในระบบ กรุณาลองใหม่อีกครั้ง', 500);
}

/** อ่าน JSON body แบบปลอดภัย (คืนค่า null หากรูปแบบไม่ถูกต้อง) */
export async function readJson(request: Request): Promise<unknown | null> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}
