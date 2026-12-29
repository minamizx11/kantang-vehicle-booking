import type { Metadata } from 'next';
import { DriverManager } from '@/components/admin/DriverManager';
import { APPROVED_BOOKING_STATUSES } from '@/lib/booking-utils';
import { prisma } from '@/lib/prisma';
import { serializeDriver } from '@/lib/serializers';

export const metadata: Metadata = { title: 'จัดการพนักงานขับรถ' };
export const dynamic = 'force-dynamic';

export default async function AdminDriversPage() {
  const [drivers, activeCounts] = await Promise.all([
    prisma.driver.findMany({
      include: { _count: { select: { bookings: true } } },
      orderBy: [{ isActive: 'desc' }, { code: 'asc' }],
    }),
    prisma.booking.groupBy({
      by: ['driverId'],
      where: {
        driverId: { not: null },
        status: { in: APPROVED_BOOKING_STATUSES },
      },
      _count: { _all: true },
    }),
  ]);

  const activeMap = new Map<string, number>();
  for (const row of activeCounts) {
    if (row.driverId) activeMap.set(row.driverId, row._count._all);
  }

  const initialDrivers = drivers.map((driver) =>
    serializeDriver(driver, { activeBookingCount: activeMap.get(driver.id) ?? 0 }),
  );

  return <DriverManager initialDrivers={initialDrivers} />;
}
