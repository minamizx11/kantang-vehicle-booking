import { SignJWT, jwtVerify } from 'jose';
import { isUserType, type SessionUser, type UserRole } from './types';

/** คุกกี้เซสชันกลาง (HttpOnly) ใช้ร่วมกันทั้งฝั่ง USER และ ADMIN */
export const SESSION_COOKIE_NAME = 'kice_session';
export const SESSION_HOURS = 12;

function getSecret(): Uint8Array {
  const secret =
    process.env.AUTH_SECRET && process.env.AUTH_SECRET.length >= 16
      ? process.env.AUTH_SECRET
      : 'kice-vehicle-booking-local-secret-change-me-2569';
  return new TextEncoder().encode(secret);
}

export function isUserRole(value: unknown): value is UserRole {
  return value === 'USER' || value === 'ADMIN';
}

export async function createSessionToken(user: SessionUser): Promise<string> {
  return new SignJWT({
    username: user.username,
    fullName: user.fullName,
    role: user.role,
    userType: user.userType,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_HOURS}h`)
    .sign(getSecret());
}

export async function verifySessionToken(token: string | undefined | null): Promise<SessionUser | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecret());
    if (!payload.sub || typeof payload.username !== 'string' || !isUserRole(payload.role)) {
      return null;
    }
    return {
      id: payload.sub,
      username: payload.username,
      fullName: typeof payload.fullName === 'string' ? payload.fullName : payload.username,
      role: payload.role,
      // เซสชันรุ่นเก่าที่ไม่มี userType: ADMIN ถือเป็น ADMIN, ผู้ใช้อื่นถือเป็น STUDENT ชั่วคราว
      userType: isUserType(payload.userType)
        ? payload.userType
        : payload.role === 'ADMIN'
          ? 'ADMIN'
          : 'STUDENT',
    };
  } catch {
    return null;
  }
}

export function homePathForRole(role: UserRole): string {
  return role === 'ADMIN' ? '/admin' : '/';
}

/**
 * ตรวจว่า request นี้มาจาก HTTPS จริงหรือไม่
 * ใช้สำหรับตั้งค่า secure บน cookie ให้ถูกต้องทั้งบน HTTP localhost และ HTTPS production
 */
export function isHttps(request?: Request): boolean {
  if (process.env.COOKIE_SECURE === 'true') return true;
  if (process.env.COOKIE_SECURE === 'false') return false;
  if (request) {
    const proto = (request.headers.get('x-forwarded-proto') ?? '').split(',')[0].trim();
    if (proto === 'https') return true;
    if (request.url.startsWith('https://')) return true;
    // localhost / 127.0.0.1 บน HTTP ไม่บังคับ secure
    if (request.url.startsWith('http://localhost') || request.url.startsWith('http://127.0.0.1')) {
      return false;
    }
  }
  return process.env.NODE_ENV === 'production';
}

/** ค่าเริ่มต้นของ cookie option — ใช้กับ Route Handler ที่มี Request object แทน */
export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: 'lax' as const,
  // false บน localhost/HTTP, true บน HTTPS production หรือเมื่อ COOKIE_SECURE=true
  secure:
    process.env.COOKIE_SECURE === 'true'
      ? true
      : process.env.COOKIE_SECURE === 'false'
        ? false
        : process.env.NODE_ENV === 'production',
  path: '/',
  maxAge: SESSION_HOURS * 60 * 60,
};
