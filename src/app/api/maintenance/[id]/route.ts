import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { jsonError, readJson, requireAdminApi, serverError, validationError } from '@/lib/api-helpers';
import { serializeMaintenance } from '@/lib/serializers';
import { maintenanceResolveSchema } from '@/lib/validations';

export const dynamic = 'force-dynamic';

type RouteContext = { params: Promise<{ id: string }> };

/** PATCH /api/maintenance/[id] — ปิดงานซ่อม และคืนสถานะรถเป็นว่าง (สีเขียว) อัตโนมัติ */
export async function PATCH(request: Request, { params }: RouteContext) {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  const body = await readJson(request);
  if (!body) return jsonError('รูปแบบข้อมูลไม่ถูกต้อง', 400);

  const parsed = maintenanceResolveSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);

  try {
    const log = await prisma.maintenanceLog.findUnique({
      where: { id },
      include: { vehicle: true },
    });
    if (!log) return jsonError('ไม่พบรายการแจ้งซ่อมนี้', 404);
    if (log.isResolved) return jsonError('รายการซ่อมนี้ปิดงานไปแล้ว', 409);

    // หากยังมีรายการจองที่กำลังใช้งานอยู่ให้คงสถานะใช้งานไว้ ไม่เช่นนั้นคืนเป็นว่าง (เขียว)
    const activeBookings = await prisma.booking.count({
      where: { vehicleId: log.vehicleId, status: 'IN_PROGRESS' },
    });
    const nextVehicleStatus = activeBookings > 0 ? 'IN_USE' : 'AVAILABLE';
    const resetServiceMileage = Boolean(parsed.data.resetServiceMileage);

    const updated = await prisma.$transaction(async (tx) => {
      await tx.vehicle.update({
        where: { id: log.vehicleId },
        data: {
          status: nextVehicleStatus,
          ...(resetServiceMileage ? { lastServiceMileage: log.vehicle.mileage } : {}),
        },
      });
      return tx.maintenanceLog.update({
        where: { id },
        data: {
          isResolved: true,
          completedAt: new Date(),
          ...(parsed.data.cost !== undefined ? { cost: parsed.data.cost ?? null } : {}),
        },
        include: { vehicle: true },
      });
    });

    return NextResponse.json({ log: serializeMaintenance(updated) });
  } catch (error) {
    return serverError('PATCH /api/maintenance/[id]', error);
  }
}
