import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { jsonError, requireAdminApi, serverError } from '@/lib/api-helpers';
import { getBangkokParts } from '@/lib/date';
import { USER_TYPE_CONFIG } from '@/lib/user-config';
import type { UserType } from '@/lib/types';

export const dynamic = 'force-dynamic';

const MONTH_LABELS = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
] as const;

export interface AnalyticsPayload {
  year: number;
  kpi: {
    totalTrips: number;
    completedTrips: number;
    approvalRate: number;
    totalDistanceKm: number;
    totalFuelCost: number;
    totalMaintenanceCost: number;
  };
  monthly: Array<{
    month: number;
    label: string;
    trips: number;
    distanceKm: number;
    fuelCost: number;
    maintenanceCost: number;
  }>;
  byUserType: Array<{
    userType: string;
    label: string;
    color: string;
    trips: number;
    distanceKm: number;
  }>;
  topDepartments: Array<{
    department: string;
    trips: number;
    distanceKm: number;
    fuelCost: number;
  }>;
  topVehicles: Array<{
    vehicleId: string;
    code: string;
    name: string;
    plateNumber: string;
    trips: number;
    distanceKm: number;
    maintenanceCost: number;
  }>;
}

/** GET /api/analytics?year=YYYY — สถิติและรายงานประจำปี (Admin เท่านั้น) */
export async function GET(request: Request) {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;

  try {
    const { searchParams } = new URL(request.url);
    const nowParts = getBangkokParts(new Date());
    const yearRaw = searchParams.get('year');
    const year = yearRaw ? Number.parseInt(yearRaw, 10) : nowParts.year;

    if (!Number.isInteger(year) || year < 2000 || year > 2100) {
      return jsonError('พารามิเตอร์ปี (year) ไม่ถูกต้อง', 400);
    }

    const rangeStart = new Date(`${year}-01-01T00:00:00.000+07:00`);
    const rangeEnd = new Date(`${year + 1}-01-01T00:00:00.000+07:00`);

    const [bookings, maintenanceLogs] = await Promise.all([
      prisma.booking.findMany({
        where: { startTime: { gte: rangeStart, lt: rangeEnd } },
        include: { vehicle: true },
      }),
      prisma.maintenanceLog.findMany({
        where: { startedAt: { gte: rangeStart, lt: rangeEnd } },
        include: { vehicle: true },
      }),
    ]);

    const monthly = MONTH_LABELS.map((label, index) => ({
      month: index + 1,
      label,
      trips: 0,
      distanceKm: 0,
      fuelCost: 0,
      maintenanceCost: 0,
    }));

    let approvedOrDone = 0;
    let decidedTotal = 0;
    let completedTrips = 0;
    let totalDistanceKm = 0;
    let totalFuelCost = 0;
    let totalMaintenanceCost = 0;

    const userTypeMap = new Map<string, { trips: number; distanceKm: number }>();
    const deptMap = new Map<string, { trips: number; distanceKm: number; fuelCost: number }>();
    const vehicleMap = new Map<
      string,
      {
        vehicleId: string;
        code: string;
        name: string;
        plateNumber: string;
        trips: number;
        distanceKm: number;
        maintenanceCost: number;
      }
    >();

    for (const b of bookings) {
      const mIdx = getBangkokParts(b.startTime).month - 1;
      const dist = b.distanceKm ?? 0;
      const fuel = b.fuelCost ?? 0;

      if (mIdx >= 0 && mIdx < 12) {
        monthly[mIdx].trips += 1;
        monthly[mIdx].distanceKm += dist;
        monthly[mIdx].fuelCost += fuel;
      }

      if (b.status === 'COMPLETED') completedTrips += 1;
      if (['APPROVED', 'IN_PROGRESS', 'COMPLETED'].includes(b.status)) {
        approvedOrDone += 1;
        decidedTotal += 1;
      } else if (b.status === 'REJECTED') {
        decidedTotal += 1;
      }

      totalDistanceKm += dist;
      totalFuelCost += fuel;

      const uType = b.userType ?? 'OTHER';
      const uEntry = userTypeMap.get(uType) ?? { trips: 0, distanceKm: 0 };
      uEntry.trips += 1;
      uEntry.distanceKm += dist;
      userTypeMap.set(uType, uEntry);

      const dept = b.department?.trim() || 'ไม่ระบุแผนก/ฝ่าย';
      const dEntry = deptMap.get(dept) ?? { trips: 0, distanceKm: 0, fuelCost: 0 };
      dEntry.trips += 1;
      dEntry.distanceKm += dist;
      dEntry.fuelCost += fuel;
      deptMap.set(dept, dEntry);

      const vEntry = vehicleMap.get(b.vehicleId) ?? {
        vehicleId: b.vehicleId,
        code: b.vehicle.code,
        name: b.vehicle.name,
        plateNumber: b.vehicle.plateNumber,
        trips: 0,
        distanceKm: 0,
        maintenanceCost: 0,
      };
      vEntry.trips += 1;
      vEntry.distanceKm += dist;
      vehicleMap.set(b.vehicleId, vEntry);
    }

    for (const log of maintenanceLogs) {
      const cost = log.cost ?? 0;
      totalMaintenanceCost += cost;
      const mIdx = getBangkokParts(log.startedAt).month - 1;
      if (mIdx >= 0 && mIdx < 12) {
        monthly[mIdx].maintenanceCost += cost;
      }

      const vEntry = vehicleMap.get(log.vehicleId) ?? {
        vehicleId: log.vehicleId,
        code: log.vehicle.code,
        name: log.vehicle.name,
        plateNumber: log.vehicle.plateNumber,
        trips: 0,
        distanceKm: 0,
        maintenanceCost: 0,
      };
      vEntry.maintenanceCost += cost;
      vehicleMap.set(log.vehicleId, vEntry);
    }

    const approvalRate =
      decidedTotal > 0 ? Math.round((approvedOrDone / decidedTotal) * 1000) / 10 : 0;

    const byUserType = (['STUDENT', 'TEACHER', 'EXPERT', 'ADMIN'] as UserType[])
      .map((type) => {
        const stat = userTypeMap.get(type) ?? { trips: 0, distanceKm: 0 };
        return {
          userType: type,
          label: USER_TYPE_CONFIG[type].shortLabel,
          color: USER_TYPE_CONFIG[type].color,
          trips: stat.trips,
          distanceKm: stat.distanceKm,
        };
      })
      .filter((item) => item.trips > 0);

    const topDepartments = Array.from(deptMap.entries())
      .map(([department, stat]) => ({ department, ...stat }))
      .sort((a, b) => b.trips - a.trips || b.distanceKm - a.distanceKm)
      .slice(0, 5);

    const topVehicles = Array.from(vehicleMap.values())
      .sort((a, b) => b.trips - a.trips || b.distanceKm - a.distanceKm)
      .slice(0, 5);

    const payload: AnalyticsPayload = {
      year,
      kpi: {
        totalTrips: bookings.length,
        completedTrips,
        approvalRate,
        totalDistanceKm,
        totalFuelCost,
        totalMaintenanceCost,
      },
      monthly,
      byUserType,
      topDepartments,
      topVehicles,
    };

    return NextResponse.json(payload);
  } catch (error) {
    return serverError('GET /api/analytics', error);
  }
}
