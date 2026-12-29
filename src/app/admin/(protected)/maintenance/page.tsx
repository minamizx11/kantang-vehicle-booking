import type { Metadata } from 'next';
import { MaintenanceManager } from '@/components/admin/MaintenanceManager';
import { prisma } from '@/lib/prisma';
import { serializeMaintenance, serializeVehicle } from '@/lib/serializers';

export const metadata: Metadata = { title: 'บันทึกการซ่อมแซม' };
export const dynamic = 'force-dynamic';

export default async function AdminMaintenancePage({
  searchParams,
}: {
  searchParams: Promise<{ vehicleId?: string }>;
}) {
  const [sp, logs, vehicles] = await Promise.all([
    searchParams,
    prisma.maintenanceLog.findMany({
      include: { vehicle: true },
      orderBy: [{ isResolved: 'asc' }, { startedAt: 'desc' }],
    }),
    prisma.vehicle.findMany({
      orderBy: [{ group: 'asc' }, { code: 'asc' }],
    }),
  ]);

  return (
    <MaintenanceManager
      initialLogs={logs.map(serializeMaintenance)}
      vehicles={vehicles.map(serializeVehicle)}
      initialVehicleId={sp.vehicleId}
    />
  );
}
