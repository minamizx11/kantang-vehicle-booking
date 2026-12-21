import { NextResponse } from 'next/server';
import {
  SESSION_COOKIE_NAME,
  SESSION_COOKIE_OPTIONS,
  authenticateUser,
  createSessionToken,
  homePathForRole,
} from '@/lib/auth';
import { isHttps } from '@/lib/session';
import { jsonError, readJson, validationError } from '@/lib/api-helpers';
import { loginSchema } from '@/lib/validations';

export const dynamic = 'force-dynamic';

/** POST /api/auth/login — เข้าสู่ระบบกลาง (รองรับทั้ง USER และ ADMIN) */
export async function POST(request: Request) {
  const body = await readJson(request);
  if (!body) return jsonError('รูปแบบข้อมูลไม่ถูกต้อง', 400);

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);

  const { username, password } = parsed.data;

  try {
    const user = await authenticateUser(username, password);
    if (!user) {
      return jsonError('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง', 401);
    }

    const token = await createSessionToken(user);
    const redirectTo = homePathForRole(user.role);
    const response = NextResponse.json({ ok: true, user, redirectTo });
    response.cookies.set(SESSION_COOKIE_NAME, token, {
      ...SESSION_COOKIE_OPTIONS,
      secure: isHttps(request),
    });
    return response;
  } catch (error) {
    console.error('[API] POST /api/auth/login:', error);
    return jsonError('ไม่สามารถเข้าสู่ระบบได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง', 500);
  }
}
