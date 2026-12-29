import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { jsonError, readJson, requireAdminApi, serverError, validationError } from '@/lib/api-helpers';
import { generateVehicleCode } from '@/lib/booking-utils';
import { serializeVehicle } from '@/lib/serializers';
import { vehicleCreateSchema } from '@/lib/validations';
import { VEHICLE_GROUPS, VEHICLE_STATUSES } from '@/lib/types';
import type { Prisma } from '@prisma/client';

export const dynamic = 'force-dynamic';

/** GET /api/vehicles — รายการรถทั้งหมด (สาธารณะ) รองรับ ?group= &status= */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const group = searchParams.get('group');
    const status = searchParams.get('status');

    const where: Prisma.VehicleWhereInput = {};
    if (group && (VEHICLE_GROUPS as readonly string[]).includes(group)) {
      where.group = group;
    }
    if (status && (VEHICLE_STATUSES as readonly string[]).includes(status)) {
      where.status = status;
    }

    const vehicles = await prisma.vehicle.findMany({
      where,
      orderBy: [{ group: 'asc' }, { code: 'asc' }],
    });
    return NextResponse.json({ vehicles: vehicles.map(serializeVehicle) });
  } catch (error) {
    return serverError('GET /api/vehicles', error);
  }
}

/** POST /api/vehicles — เพิ่มรถใหม่ (ผู้ดูแลระบบเท่านั้น) */
export async function POST(request: Request) {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;

  const body = await readJson(request);
  if (!body) return jsonError('รูปแบบข้อมูลไม่ถูกต้อง', 400);

  const parsed = vehicleCreateSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);

  const data = parsed.data;

  try {
    const duplicate = await prisma.vehicle.findFirst({
      where: { plateNumber: { equals: data.plateNumber } },
      select: { id: true },
    });
    if (duplicate) {
      return jsonError('ทะเบียนรถนี้มีอยู่ในระบบแล้ว', 409, {
        fieldErrors: { plateNumber: ['ทะเบียนรถนี้มีอยู่ในระบบแล้ว'] },
      });
    }

    const code = await generateVehicleCode(data.group);
    const isCar = data.group === 'CAR';

    const created = await prisma.vehicle.create({
      data: {
        code,
        name: data.name,
        brand: data.brand,
        model: data.model,
        plateNumber: data.plateNumber,
        group: data.group,
        subType: data.subType,
        seats: isCar ? (data.seats ?? null) : null,
        transmission: isCar ? data.transmission?.trim() || null : null,
        fuelType: data.fuelType?.trim() || null,
        cc: isCar ? null : (data.cc ?? null),
        helmets: isCar ? null : (data.helmets ?? 0),
        mileage: data.mileage,
        serviceIntervalKm: data.serviceIntervalKm ?? (isCar ? 10000 : 4000),
        lastServiceMileage: data.lastServiceMileage ?? 0,
        taxExpiryDate: data.taxExpiryDate ? new Date(data.taxExpiryDate) : null,
        actExpiryDate: data.actExpiryDate ? new Date(data.actExpiryDate) : null,
        insuranceExpiryDate: data.insuranceExpiryDate ? new Date(data.insuranceExpiryDate) : null,
        insuranceProvider: data.insuranceProvider?.trim() || null,
        status: data.status,
        imageUrl: data.imageUrl?.trim() || null,
        note: data.note?.trim() || null,
        needDriverAvailable: isCar ? data.needDriverAvailable : false,
      },
    });

    return NextResponse.json({ vehicle: serializeVehicle(created) }, { status: 201 });
  } catch (error) {
    return serverError('POST /api/vehicles', error);
  }
}
