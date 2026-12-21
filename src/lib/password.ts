import bcrypt from 'bcryptjs';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const BCRYPT_ROUNDS = 10;
const KEY_LENGTH = 64;
const SCRYPT_PARAMS = { N: 16384, r: 8, p: 1 } as const;

/**
 * แฮชรหัสผ่านด้วย bcryptjs (รูปแบบ $2b$10$...)
 * ใช้ได้ทั้งใน seed script, Route Handler และ Server Component
 */
export function hashPassword(password: string): string {
  return bcrypt.hashSync(password.normalize('NFKC'), BCRYPT_ROUNDS);
}

/**
 * ตรวจสอบรหัสผ่านกับค่าแฮชที่บันทึกไว้
 * - ค่าแฮช bcrypt ($2a$ / $2b$ / $2y$) ใช้ bcryptjs.compareSync
 * - รองรับค่าแฮช legacy scrypt (scrypt$salt$hash) จากฐานข้อมูลเดิมเพื่อการย้ายข้อมูล
 */
export function verifyPassword(password: string, storedHash: string | null | undefined): boolean {
  if (!storedHash) return false;
  const normalized = password.normalize('NFKC');

  if (/^\$2[aby]\$/.test(storedHash)) {
    try {
      return bcrypt.compareSync(normalized, storedHash);
    } catch {
      return false;
    }
  }

  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const saltHex = parts[1];
  const hashHex = parts[2];
  if (!saltHex || !hashHex) return false;
  try {
    const salt = Buffer.from(saltHex, 'hex');
    const expected = Buffer.from(hashHex, 'hex');
    const derived = scryptSync(normalized, salt, expected.length, SCRYPT_PARAMS);
    return expected.length === derived.length && timingSafeEqual(expected, derived);
  } catch {
    return false;
  }
}

/** ค่าแฮชหลอกสำหรับเทียบเวลา เมื่อไม่พบชื่อผู้ใช้ (ป้องกัน timing leak) */
export const DUMMY_PASSWORD_HASH = bcrypt.hashSync('kice-dummy-password', BCRYPT_ROUNDS);
