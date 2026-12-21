import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { jsonError, readJson, requireAdminApi, serverError, validationError } from '@/lib/api-helpers';
import { serializeMaintenance } from '@/lib/serializers';
import { maintenanceCreateSchema } from '@/lib/validations';

export const dynamic = 'force-dynamic';

/** GET /api/maintenance — ประวัติการซ่อมบำรุงทั้งหมด (ผู้ดูแลระบบ) */
export async function GET() {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;

  try {
    const logs = await prisma.maintenanceLog.findMany({
      include: { vehicle: true },
      orderBy: [{ isResolved: 'asc' }, { startedAt: 'desc' }],
    });
    return NextResponse.json({ logs: logs.map(serializeMaintenance) });
  } catch (error) {
    return serverError('GET /api/maintenance', error);
  }
}

/** POST /api/maintenance — แจ้งซ่อมรถ และเปลี่ยนสถานะรถเป็น MAINTENANCE อัตโนมัติ */
export async function POST(request: Request) {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;

  const body = await readJson(request);
  if (!body) return jsonError('รูปแบบข้อมูลไม่ถูกต้อง', 400);

  const parsed = maintenanceCreateSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);
  const data = parsed.data;

  try {
    const vehicle = await prisma.vehicle.findUnique({ where: { id: data.vehicleId } });
    if (!vehicle) return jsonError('ไม่พบข้อมูลรถที่เลือก', 404);

    const log = await prisma.$transaction(async (tx) => {
      await tx.vehicle.update({
        where: { id: data.vehicleId },
        data: { status: 'MAINTENANCE' },
      });
      return tx.maintenanceLog.create({
        data: {
          vehicleId: data.vehicleId,
          issueTitle: data.issueTitle,
          description: data.description,
          cost: data.cost ?? null,
          startedAt: new Date(),
          isResolved: false,
        },
        include: { vehicle: true },
      });
    });

    return NextResponse.json({ log: serializeMaintenance(log) }, { status: 201 });
  } catch (error) {
    return serverError('POST /api/maintenance', error);
  }
}
