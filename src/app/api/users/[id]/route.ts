import { NextResponse } from 'next/server';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { jsonError, readJson, requireAdminApi, serverError, validationError } from '@/lib/api-helpers';
import { serializeUser } from '@/lib/serializers';
import { adminUserUpdateSchema, profileFieldErrors } from '@/lib/validations';

export const dynamic = 'force-dynamic';

type RouteContext = { params: Promise<{ id: string }> };

const PROFILE_KEYS = [
  'userType',
  'department',
  'studentCode',
  'educationLevel',
  'employeeCode',
  'position',
  'organization',
  'expertise',
] as const;

function trimOrNull(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

/** PATCH /api/users/[id] — แก้ไขข้อมูล / เปิด-ปิดการใช้งาน / เปลี่ยนกลุ่มผู้ใช้ (ผู้ดูแลระบบ) */
export async function PATCH(request: Request, { params }: RouteContext) {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  const body = await readJson(request);
  if (!body || typeof body !== 'object') return jsonError('รูปแบบข้อมูลไม่ถูกต้อง', 400);

  const parsed = adminUserUpdateSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);
  const d = parsed.data;

  try {
    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) return jsonError('ไม่พบข้อมูลผู้ใช้นี้', 404);

    const mergedType = d.userType ?? existing.userType;
    const mergedActive = d.isActive ?? existing.isActive;
    const profileTouched = PROFILE_KEYS.some((key) => key in (body as Record<string, unknown>));

    // ตรวจความครบถ้วนของข้อมูลเฉพาะกลุ่มเมื่อมีการแก้ไขโปรไฟล์หรือเปลี่ยนกลุ่ม
    if (profileTouched) {
      const mergedProfile = {
        department: d.department ?? existing.department,
        studentCode: d.studentCode ?? existing.studentCode,
        educationLevel: d.educationLevel ?? existing.educationLevel,
        employeeCode: d.employeeCode ?? existing.employeeCode,
        position: d.position ?? existing.position,
        organization: d.organization ?? existing.organization,
        expertise: d.expertise ?? existing.expertise,
      };
      const errors = profileFieldErrors(mergedType, mergedProfile);
      if (errors) {
        return NextResponse.json(
          { error: Object.values(errors)[0], fieldErrors: Object.fromEntries(Object.entries(errors).map(([k, v]) => [k, [v]])) },
          { status: 422 },
        );
      }
    }

    // ป้องกันการปิด/ลดสิทธิ์ผู้ดูแลระบบคนสุดท้ายที่ยังใช้งานอยู่
    const removesAdmin =
      existing.role === 'ADMIN' && (mergedType !== 'ADMIN' || mergedActive === false);
    if (removesAdmin) {
      const otherActiveAdmins = await prisma.user.count({
        where: { role: 'ADMIN', isActive: true, id: { not: id } },
      });
      if (otherActiveAdmins === 0) {
        return jsonError('ไม่สามารถปิดการใช้งานหรือเปลี่ยนกลุ่มผู้ดูแลระบบคนสุดท้ายได้', 409);
      }
    }

    const data: Prisma.UserUpdateInput = {};
    if (d.fullName !== undefined) data.fullName = d.fullName;
    if (d.phone !== undefined) data.phone = d.phone;
    if (d.email !== undefined) data.email = trimOrNull(d.email);
    if (d.isActive !== undefined) data.isActive = d.isActive;
    if (d.userType !== undefined) {
      data.userType = d.userType;
      data.role = d.userType === 'ADMIN' ? 'ADMIN' : 'USER';
    }

    if (profileTouched) {
      const m = {
        department: d.department ?? existing.department,
        studentCode: d.studentCode ?? existing.studentCode,
        educationLevel: d.educationLevel ?? existing.educationLevel,
        employeeCode: d.employeeCode ?? existing.employeeCode,
        position: d.position ?? existing.position,
        organization: d.organization ?? existing.organization,
        expertise: d.expertise ?? existing.expertise,
      };
      data.department = m.department.trim();
      data.studentCode = mergedType === 'STUDENT' ? trimOrNull(m.studentCode) : null;
      data.educationLevel = mergedType === 'STUDENT' ? trimOrNull(m.educationLevel) : null;
      data.employeeCode = mergedType === 'TEACHER' ? trimOrNull(m.employeeCode) : null;
      data.position = mergedType === 'TEACHER' ? trimOrNull(m.position) : null;
      data.organization = mergedType === 'EXPERT' ? trimOrNull(m.organization) : null;
      data.expertise = mergedType === 'EXPERT' ? trimOrNull(m.expertise) : null;
    }

    const updated = await prisma.user.update({
      where: { id },
      data,
      include: { _count: { select: { bookings: true } } },
    });

    return NextResponse.json({ user: serializeUser(updated) });
  } catch (error) {
    return serverError('PATCH /api/users/[id]', error);
  }
}
