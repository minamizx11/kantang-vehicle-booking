import { NextResponse } from 'next/server';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { jsonError, readJson, requireAdminApi, serverError, validationError } from '@/lib/api-helpers';
import { APPROVED_BOOKING_STATUSES, generateDriverCode } from '@/lib/booking-utils';
import { serializeDriver } from '@/lib/serializers';
import { driverCreateSchema } from '@/lib/validations';

export const dynamic = 'force-dynamic';

/** GET /api/drivers — ดึงรายชื่อพนักงานขับรถทั้งหมด (รองรับ ?activeOnly=true และ ?availableStart=...&availableEnd=...&excludeBookingId=...) */
export async function GET(request: Request) {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;

  try {
    const { searchParams } = new URL(request.url);
    const activeOnly = searchParams.get('activeOnly') === 'true';
    const q = searchParams.get('q')?.trim();
    const availableStartRaw = searchParams.get('availableStart');
    const availableEndRaw = searchParams.get('availableEnd');
    const excludeBookingId = searchParams.get('excludeBookingId') || undefined;

    const where: Prisma.DriverWhereInput = {};
    if (activeOnly) where.isActive = true;
    if (q) {
      where.OR = [
        { code: { contains: q, mode: 'insensitive' } },
        { fullName: { contains: q, mode: 'insensitive' } },
        { phone: { contains: q } },
        { licenseNo: { contains: q, mode: 'insensitive' } },
        { licenseType: { contains: q, mode: 'insensitive' } },
      ];
    }

    const drivers = await prisma.driver.findMany({
      where,
      include: {
        _count: { select: { bookings: true } },
      },
      orderBy: [{ isActive: 'desc' }, { code: 'asc' }],
    });

    const driverIds = drivers.map((d) => d.id);

    // นับจำนวนงานที่กำลังรับผิดชอบอยู่ (APPROVED / IN_PROGRESS)
    const activeCounts =
      driverIds.length > 0
        ? await prisma.booking.groupBy({
            by: ['driverId'],
            where: {
              driverId: { in: driverIds },
              status: { in: APPROVED_BOOKING_STATUSES },
            },
            _count: { _all: true },
          })
        : [];
    const activeCountMap = new Map<string, number>();
    for (const row of activeCounts) {
      if (row.driverId) activeCountMap.set(row.driverId, row._count._all);
    }

    // ตรวจสอบคิวชนในช่วงเวลาที่ร้องขอ (ถ้าส่ง availableStart และ availableEnd มาครบ)
    let conflictMap: Map<string, string> | null = null;
    if (availableStartRaw && availableEndRaw) {
      const startTime = new Date(availableStartRaw);
      const endTime = new Date(availableEndRaw);
      if (!Number.isNaN(startTime.getTime()) && !Number.isNaN(endTime.getTime()) && endTime > startTime) {
        const conflicts =
          driverIds.length > 0
            ? await prisma.booking.findMany({
                where: {
                  driverId: { in: driverIds },
                  status: { in: APPROVED_BOOKING_STATUSES },
                  ...(excludeBookingId ? { id: { not: excludeBookingId } } : {}),
                  startTime: { lt: endTime },
                  endTime: { gt: startTime },
                },
                select: { driverId: true, bookingCode: true },
              })
            : [];
        conflictMap = new Map<string, string>();
        for (const c of conflicts) {
          if (c.driverId && !conflictMap.has(c.driverId)) {
            conflictMap.set(c.driverId, c.bookingCode);
          }
        }
      }
    }

    const serialized = drivers.map((driver) => {
      const conflictCode = conflictMap ? conflictMap.get(driver.id) ?? null : undefined;
      return serializeDriver(driver, {
        activeBookingCount: activeCountMap.get(driver.id) ?? 0,
        ...(conflictMap !== null
          ? {
              isAvailable: driver.isActive && !conflictCode,
              conflictBookingCode: conflictCode ?? null,
            }
          : {}),
      });
    });

    return NextResponse.json({ drivers: serialized });
  } catch (error) {
    return serverError('GET /api/drivers', error);
  }
}

/** POST /api/drivers — เพิ่มพนักงานขับรถใหม่ (ผู้ดูแลระบบเท่านั้น) */
export async function POST(request: Request) {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;

  const body = await readJson(request);
  if (!body) return jsonError('รูปแบบข้อมูลไม่ถูกต้อง', 400);

  const parsed = driverCreateSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);
  const d = parsed.data;

  try {
    const code = await generateDriverCode();
    const created = await prisma.driver.create({
      data: {
        code,
        fullName: d.fullName,
        phone: d.phone,
        licenseNo: d.licenseNo?.trim() || null,
        licenseType: d.licenseType?.trim() || null,
        isActive: d.isActive ?? true,
        note: d.note?.trim() || null,
      },
      include: { _count: { select: { bookings: true } } },
    });

    return NextResponse.json(
      { driver: serializeDriver(created, { activeBookingCount: 0 }) },
      { status: 201 },
    );
  } catch (error) {
    return serverError('POST /api/drivers', error);
  }
}
