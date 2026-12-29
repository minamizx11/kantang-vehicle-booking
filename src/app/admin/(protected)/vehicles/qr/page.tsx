import type { Metadata } from 'next';
import { VehicleQrSheet } from '@/components/admin/VehicleQrSheet';
import { prisma } from '@/lib/prisma';
import { serializeVehicle } from '@/lib/serializers';

export const metadata: Metadata = { title: 'ป้าย QR ประจำรถ' };
export const dynamic = 'force-dynamic';

export default async function AdminVehiclesQrPage({
  searchParams,
}: {
  searchParams: Promise<{ vehicleId?: string }>;
}) {
  const [sp, vehicles] = await Promise.all([
    searchParams,
    prisma.vehicle.findMany({
      orderBy: [{ group: 'asc' }, { code: 'asc' }],
    }),
  ]);

  return (
    <VehicleQrSheet
      vehicles={vehicles.map(serializeVehicle)}
      initialVehicleId={sp.vehicleId}
    />
  );
}
