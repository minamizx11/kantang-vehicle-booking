import type { Metadata } from 'next';
import { BookingManager } from '@/components/admin/BookingManager';
import { prisma } from '@/lib/prisma';
import { serializeBooking } from '@/lib/serializers';

export const metadata: Metadata = { title: 'อนุมัติคำขอจอง' };
export const dynamic = 'force-dynamic';

export default async function AdminBookingsPage() {
  const bookings = await prisma.booking.findMany({
    include: { vehicle: true, driver: true },
    orderBy: [{ createdAt: 'desc' }],
    take: 300,
  });

  return <BookingManager initialBookings={bookings.map(serializeBooking)} />;
}
