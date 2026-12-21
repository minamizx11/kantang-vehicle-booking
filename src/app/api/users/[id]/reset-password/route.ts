import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { jsonError, readJson, requireAdminApi, serverError, validationError } from '@/lib/api-helpers';
import { hashPassword } from '@/lib/password';
import { adminUserResetPasswordSchema } from '@/lib/validations';

export const dynamic = 'force-dynamic';

type RouteContext = { params: Promise<{ id: string }> };

/** POST /api/users/[id]/reset-password — รีเซ็ตรหัสผ่านผู้ใช้ (ผู้ดูแลระบบ) */
export async function POST(request: Request, { params }: RouteContext) {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  const body = await readJson(request);
  if (!body) return jsonError('รูปแบบข้อมูลไม่ถูกต้อง', 400);

  const parsed = adminUserResetPasswordSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);

  try {
    const existing = await prisma.user.findUnique({ where: { id }, select: { id: true } });
    if (!existing) return jsonError('ไม่พบข้อมูลผู้ใช้นี้', 404);

    await prisma.user.update({
      where: { id },
      data: { passwordHash: hashPassword(parsed.data.newPassword) },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return serverError('POST /api/users/[id]/reset-password', error);
  }
}
