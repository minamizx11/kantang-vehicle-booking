import type { Metadata } from 'next';
import { MaintenanceManager } from '@/components/admin/MaintenanceManager';
import { prisma } from '@/lib/prisma';
import { serializeMaintenance, serializeVehicle } from '@/lib/serializers';

export const metadata: Metadata = { title: 'บันทึกการซ่อมแซม' };
export const dynamic = 'force-dynamic';

export default async function AdminMaintenancePage() {
  const [logs, vehicles] = await Promise.all([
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
    />
  );
}
