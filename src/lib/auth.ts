import { cookies } from 'next/headers';
import { prisma } from './prisma';
import { DUMMY_PASSWORD_HASH, verifyPassword } from './password';
import {
  SESSION_COOKIE_NAME,
  createSessionToken,
  homePathForRole,
  verifySessionToken,
} from './session';
import type { SessionUser, UserRole } from './types';

export {
  SESSION_COOKIE_NAME,
  SESSION_COOKIE_OPTIONS,
  SESSION_HOURS,
  createSessionToken,
  homePathForRole,
  isHttps,
  verifySessionToken,
} from './session';

/** ตรวจสอบชื่อผู้ใช้/รหัสผ่านจากฐานข้อมูล (รองรับทั้ง USER และ ADMIN) */
export async function authenticateUser(
  username: string,
  password: string,
): Promise<SessionUser | null> {
  const normalized = username.trim();
  const user = await prisma.user.findUnique({ where: { username: normalized } });
  // ตรวจกับค่าแฮชหลอกเมื่อไม่พบผู้ใช้ เพื่อให้เวลาตอบสนองใกล้เคียงกัน
  const passwordOk = verifyPassword(password, user?.passwordHash ?? DUMMY_PASSWORD_HASH);
  if (!user || !passwordOk) return null;
  if (!user.isActive) return null;
  if (user.role !== 'USER' && user.role !== 'ADMIN') return null;
  return {
    id: user.id,
    username: user.username,
    fullName: user.fullName,
    role: user.role as UserRole,
    userType: user.userType,
  };
}

/** อ่านเซสชันปัจจุบันจาก HttpOnly Cookie (ใช้ได้ใน Server Component / Route Handler) */
export async function getSession(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

/** คืนเซสชันเฉพาะเมื่อเป็นผู้ดูแลระบบ (ADMIN) เท่านั้น */
export async function getAdminSession(): Promise<SessionUser | null> {
  const session = await getSession();
  if (!session || session.role !== 'ADMIN') return null;
  return session;
}

export async function isAdminAuthenticated(): Promise<boolean> {
  return (await getAdminSession()) !== null;
}
