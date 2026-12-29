import { NextResponse } from 'next/server';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { jsonError, readJson, requireAdminApi, serverError, validationError } from '@/lib/api-helpers';
import { APPROVED_BOOKING_STATUSES } from '@/lib/booking-utils';
import { serializeDriver } from '@/lib/serializers';
import { driverUpdateSchema } from '@/lib/validations';

export const dynamic = 'force-dynamic';

type RouteContext = { params: Promise<{ id: string }> };

/** PATCH /api/drivers/[id] — แก้ไขข้อมูล หรือเปิด-ปิดการใช้งานพนักงานขับรถ */
export async function PATCH(request: Request, { params }: RouteContext) {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  const body = await readJson(request);
  if (!body) return jsonError('รูปแบบข้อมูลไม่ถูกต้อง', 400);

  const parsed = driverUpdateSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);
  const d = parsed.data;

  try {
    const existing = await prisma.driver.findUnique({ where: { id } });
    if (!existing) return jsonError('ไม่พบข้อมูลพนักงานขับรถคนนี้', 404);

    const data: Prisma.DriverUpdateInput = {};
    if (d.fullName !== undefined) data.fullName = d.fullName;
    if (d.phone !== undefined) data.phone = d.phone;
    if (d.licenseNo !== undefined) data.licenseNo = d.licenseNo?.trim() || null;
    if (d.licenseType !== undefined) data.licenseType = d.licenseType?.trim() || null;
    if (d.isActive !== undefined) data.isActive = d.isActive;
    if (d.note !== undefined) data.note = d.note?.trim() || null;

    const [updated, activeBookingCount] = await Promise.all([
      prisma.driver.update({
        where: { id },
        data,
        include: { _count: { select: { bookings: true } } },
      }),
      prisma.booking.count({
        where: { driverId: id, status: { in: APPROVED_BOOKING_STATUSES } },
      }),
    ]);

    return NextResponse.json({
      driver: serializeDriver(updated, { activeBookingCount }),
    });
  } catch (error) {
    return serverError('PATCH /api/drivers/[id]', error);
  }
}

/** DELETE /api/drivers/[id] — ลบได้เฉพาะคนที่ไม่มีรายการจองค้าง (APPROVED / IN_PROGRESS) */
export async function DELETE(_request: Request, { params }: RouteContext) {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  try {
    const existing = await prisma.driver.findUnique({ where: { id } });
    if (!existing) return jsonError('ไม่พบข้อมูลพนักงานขับรถคนนี้', 404);

    const activeCount = await prisma.booking.count({
      where: { driverId: id, status: { in: APPROVED_BOOKING_STATUSES } },
    });
    if (activeCount > 0) {
      return jsonError(
        `ไม่สามารถลบ ${existing.fullName} ได้ เนื่องจากมีคิวงานที่อนุมัติแล้วหรือกำลังปฏิบัติงานค้างอยู่ ${activeCount} รายการ แนะนำให้ปิดการใช้งาน (พักงาน) แทน`,
        409,
        { code: 'DRIVER_HAS_ACTIVE_BOOKINGS' },
      );
    }

    await prisma.driver.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return serverError('DELETE /api/drivers/[id]', error);
  }
}
