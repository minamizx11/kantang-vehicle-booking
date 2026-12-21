import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import {
  SESSION_COOKIE_NAME,
  SESSION_COOKIE_OPTIONS,
  createSessionToken,
} from '@/lib/auth';
import { jsonError, readJson, validationError } from '@/lib/api-helpers';
import { hashPassword } from '@/lib/password';
import { prisma } from '@/lib/prisma';
import type { SessionUser } from '@/lib/types';
import { registerSchema } from '@/lib/validations';

export const dynamic = 'force-dynamic';

/** POST /api/auth/register — สมัครสมาชิกสำหรับนักเรียน/นักศึกษา, ครู, ผู้เชี่ยวชาญ (role USER เท่านั้น) */
export async function POST(request: Request) {
  const body = await readJson(request);
  if (!body) return jsonError('รูปแบบข้อมูลไม่ถูกต้อง', 400);

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);

  const d = parsed.data;

  try {
    const existing = await prisma.user.findUnique({
      where: { username: d.username },
      select: { id: true },
    });
    if (existing) {
      return NextResponse.json(
        {
          error: 'ชื่อผู้ใช้นี้ถูกใช้งานแล้ว กรุณาเลือกชื่อผู้ใช้อื่น',
          fieldErrors: { username: ['ชื่อผู้ใช้นี้ถูกใช้งานแล้ว'] },
        },
        { status: 409 },
      );
    }

    const created = await prisma.user.create({
      data: {
        username: d.username,
        passwordHash: hashPassword(d.password),
        fullName: d.fullName,
        phone: d.phone,
        email: d.email?.trim() || null,
        role: 'USER',
        userType: d.userType,
        isActive: true,
        // ── ข้อมูลเฉพาะกลุ่ม (บันทึกเฉพาะฟิลด์ของกลุ่มที่เลือก)
        department: d.userType === 'EXPERT' ? '' : (d.department?.trim() ?? ''),
        studentCode: d.userType === 'STUDENT' ? (d.studentCode?.trim() ?? null) : null,
        educationLevel: d.userType === 'STUDENT' ? (d.educationLevel?.trim() ?? null) : null,
        employeeCode: d.userType === 'TEACHER' ? (d.employeeCode?.trim() ?? null) : null,
        position: d.userType === 'TEACHER' ? (d.position?.trim() ?? null) : null,
        organization: d.userType === 'EXPERT' ? (d.organization?.trim() ?? null) : null,
        expertise: d.userType === 'EXPERT' ? (d.expertise?.trim() ?? null) : null,
      },
    });

    const session: SessionUser = {
      id: created.id,
      username: created.username,
      fullName: created.fullName,
      role: 'USER',
      userType: created.userType,
    };
    const token = await createSessionToken(session);
    const response = NextResponse.json(
      { ok: true, user: session, redirectTo: '/' },
      { status: 201 },
    );
    response.cookies.set(SESSION_COOKIE_NAME, token, SESSION_COOKIE_OPTIONS);
    return response;
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return NextResponse.json(
        {
          error: 'ชื่อผู้ใช้นี้ถูกใช้งานแล้ว กรุณาเลือกชื่อผู้ใช้อื่น',
          fieldErrors: { username: ['ชื่อผู้ใช้นี้ถูกใช้งานแล้ว'] },
        },
        { status: 409 },
      );
    }
    console.error('[API] POST /api/auth/register:', error);
    return jsonError('ไม่สามารถสมัครสมาชิกได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง', 500);
  }
}
