import { NextResponse } from 'next/server';
import { Prisma, type UserType } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { jsonError, readJson, requireAdminApi, serverError, validationError } from '@/lib/api-helpers';
import { hashPassword } from '@/lib/password';
import { serializeUser } from '@/lib/serializers';
import { adminUserCreateSchema } from '@/lib/validations';

export const dynamic = 'force-dynamic';

function trimOrNull(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

/** สร้างข้อมูลโปรไฟล์เฉพาะกลุ่ม (ล้างฟิลด์ของกลุ่มอื่นให้เป็น null) */
function buildProfileData(
  userType: UserType,
  d: {
    department?: string | null;
    studentCode?: string | null;
    educationLevel?: string | null;
    employeeCode?: string | null;
    position?: string | null;
    organization?: string | null;
    expertise?: string | null;
  },
) {
  return {
    department: d.department?.trim() ?? '',
    studentCode: userType === 'STUDENT' ? trimOrNull(d.studentCode) : null,
    educationLevel: userType === 'STUDENT' ? trimOrNull(d.educationLevel) : null,
    employeeCode: userType === 'TEACHER' ? trimOrNull(d.employeeCode) : null,
    position: userType === 'TEACHER' ? trimOrNull(d.position) : null,
    organization: userType === 'EXPERT' ? trimOrNull(d.organization) : null,
    expertise: userType === 'EXPERT' ? trimOrNull(d.expertise) : null,
  };
}

/** GET /api/users — รายชื่อผู้ใช้งานทั้งหมด (ผู้ดูแลระบบเท่านั้น) */
export async function GET(request: Request) {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;

  try {
    const { searchParams } = new URL(request.url);
    const userType = searchParams.get('userType');
    const q = searchParams.get('q')?.trim();

    const where: Prisma.UserWhereInput = {};
    if (userType && ['STUDENT', 'TEACHER', 'EXPERT', 'ADMIN'].includes(userType)) {
      where.userType = userType as UserType;
    }
    if (q) {
      where.OR = [
        { username: { contains: q, mode: 'insensitive' } },
        { fullName: { contains: q, mode: 'insensitive' } },
        { phone: { contains: q } },
        { department: { contains: q, mode: 'insensitive' } },
        { studentCode: { contains: q, mode: 'insensitive' } },
        { employeeCode: { contains: q, mode: 'insensitive' } },
        { organization: { contains: q, mode: 'insensitive' } },
      ];
    }

    const users = await prisma.user.findMany({
      where,
      include: { _count: { select: { bookings: true } } },
      orderBy: [{ userType: 'asc' }, { createdAt: 'desc' }],
      take: 500,
    });

    return NextResponse.json({ users: users.map((user) => serializeUser(user)) });
  } catch (error) {
    return serverError('GET /api/users', error);
  }
}

/** POST /api/users — เพิ่มผู้ใช้งานใหม่ (ผู้ดูแลระบบเท่านั้น) */
export async function POST(request: Request) {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;

  const body = await readJson(request);
  if (!body) return jsonError('รูปแบบข้อมูลไม่ถูกต้อง', 400);

  const parsed = adminUserCreateSchema.safeParse(body);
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
        email: trimOrNull(d.email),
        role: d.userType === 'ADMIN' ? 'ADMIN' : 'USER',
        userType: d.userType,
        isActive: d.isActive ?? true,
        ...buildProfileData(d.userType, d),
      },
      include: { _count: { select: { bookings: true } } },
    });

    return NextResponse.json({ user: serializeUser(created) }, { status: 201 });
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
    return serverError('POST /api/users', error);
  }
}
