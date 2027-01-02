import { NextResponse } from 'next/server';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { serverError } from '@/lib/api-helpers';
import { addDaysKey, bangkokDayStart, todayKey } from '@/lib/date';
import { serializeVehicle } from '@/lib/serializers';
import { BLOCKING_BOOKING_STATUSES } from '@/lib/booking-utils';
import type { BookingStatus, ScheduleBooking, ScheduleResponse, VehicleGroup } from '@/lib/types';

export const dynamic = 'force-dynamic';

const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

/** GET /api/schedule?start=YYYY-MM-DD&days=7&group=CAR|MOTORCYCLE — ตารางการใช้รถ (สาธารณะ) */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const startParam = searchParams.get('start');
    const start = startParam && DATE_KEY_RE.test(startParam) ? startParam : todayKey();
    const daysRaw = Number.parseInt(searchParams.get('days') ?? '7', 10);
    const days = Number.isFinite(daysRaw) ? Math.min(Math.max(daysRaw, 1), 14) : 7;
    const group = searchParams.get('group');

    const startDate = bangkokDayStart(start);
    const endDate = bangkokDayStart(addDaysKey(start, days));
    const dayKeys = Array.from({ length: days }, (_, i) => addDaysKey(start, i));

    const vehicleWhere: Prisma.VehicleWhereInput = {};
    if (group === 'CAR' || group === 'MOTORCYCLE') {
      vehicleWhere.group = group as VehicleGroup;
    }

    const [vehicles, drivers] = await Promise.all([
      prisma.vehicle.findMany({
        where: vehicleWhere,
        orderBy: [{ group: 'asc' }, { code: 'asc' }],
      }),
      prisma.driver.findMany({
        where: { isActive: true },
        orderBy: { code: 'asc' },
        select: { id: true, code: true, fullName: true, phone: true },
      }),
    ]);
    const vehicleIds = vehicles.map((v) => v.id);

    const bookings = vehicleIds.length
      ? await prisma.booking.findMany({
          where: {
            vehicleId: { in: vehicleIds },
            status: { in: BLOCKING_BOOKING_STATUSES },
            startTime: { lt: endDate },
            endTime: { gt: startDate },
          },
          orderBy: { startTime: 'asc' },
          select: {
            id: true,
            bookingCode: true,
            vehicleId: true,
            driverId: true,
            driver: { select: { fullName: true } },
            requesterName: true,
            department: true,
            destination: true,
            startTime: true,
            endTime: true,
            status: true,
          },
        })
      : [];

    const payload: ScheduleResponse = {
      range: { start, days, dayKeys },
      vehicles: vehicles.map(serializeVehicle),
      drivers,
      bookings: bookings.map<ScheduleBooking>((b) => ({
        id: b.id,
        bookingCode: b.bookingCode,
        vehicleId: b.vehicleId,
        driverId: b.driverId,
        driverName: b.driver?.fullName ?? null,
        requesterName: b.requesterName,
        department: b.department,
        destination: b.destination,
        startTime: b.startTime.toISOString(),
        endTime: b.endTime.toISOString(),
        status: b.status as BookingStatus,
      })),
    };

    return NextResponse.json(payload);
  } catch (error) {
    return serverError('GET /api/schedule', error);
  }
}
