import type { Metadata } from 'next';
import { VehicleManager } from '@/components/admin/VehicleManager';
import { prisma } from '@/lib/prisma';
import { serializeVehicle } from '@/lib/serializers';

export const metadata: Metadata = { title: 'จัดการรถยนต์' };
export const dynamic = 'force-dynamic';

export default async function AdminCarsPage() {
  const vehicles = await prisma.vehicle.findMany({
    where: { group: 'CAR' },
    orderBy: { code: 'asc' },
  });

  return <VehicleManager group="CAR" initialVehicles={vehicles.map(serializeVehicle)} />;
}
