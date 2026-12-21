import type { Metadata } from 'next';
import { VehicleManager } from '@/components/admin/VehicleManager';
import { prisma } from '@/lib/prisma';
import { serializeVehicle } from '@/lib/serializers';

export const metadata: Metadata = { title: 'จัดการรถมอเตอร์ไซค์' };
export const dynamic = 'force-dynamic';

export default async function AdminMotorcyclesPage() {
  const vehicles = await prisma.vehicle.findMany({
    where: { group: 'MOTORCYCLE' },
    orderBy: { code: 'asc' },
  });

  return <VehicleManager group="MOTORCYCLE" initialVehicles={vehicles.map(serializeVehicle)} />;
}
