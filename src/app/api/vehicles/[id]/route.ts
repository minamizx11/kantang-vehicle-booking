import { NextResponse } from 'next/server';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { jsonError, readJson, requireAdminApi, serverError, validationError } from '@/lib/api-helpers';
import { serializeVehicle } from '@/lib/serializers';
import { subtypeBelongsToGroup } from '@/lib/status-config';
import { vehicleStatusOnlySchema, vehicleUpdateSchema } from '@/lib/validations';
import type { VehicleGroup, VehicleSubType } from '@/lib/types';

export const dynamic = 'force-dynamic';

type RouteContext = { params: Promise<{ id: string }> };

/** GET /api/vehicles/[id] — รายละเอียดรถหนึ่งคัน */
export async function GET(_request: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const vehicle = await prisma.vehicle.findUnique({ where: { id } });
    if (!vehicle) return jsonError('ไม่พบข้อมูลรถคันนี้', 404);
    return NextResponse.json({ vehicle: serializeVehicle(vehicle) });
  } catch (error) {
    return serverError('GET /api/vehicles/[id]', error);
  }
}

/** PATCH /api/vehicles/[id] — แก้ไขข้อมูลรถ หรือเปลี่ยนสถานะสี (ผู้ดูแลระบบเท่านั้น) */
export async function PATCH(request: Request, { params }: RouteContext) {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  const body = await readJson(request);
  if (!body || typeof body !== 'object') return jsonError('รูปแบบข้อมูลไม่ถูกต้อง', 400);

  try {
    const existing = await prisma.vehicle.findUnique({ where: { id } });
    if (!existing) return jsonError('ไม่พบข้อมูลรถคันนี้', 404);

    // รองรับการเปลี่ยนสถานะสีแบบ 1 คลิก (ส่งเฉพาะ status)
    const statusOnly = vehicleStatusOnlySchema.safeParse(body);
    if (statusOnly.success && Object.keys(body as object).length === 1) {
      const updated = await prisma.vehicle.update({
        where: { id },
        data: { status: statusOnly.data.status },
      });
      return NextResponse.json({ vehicle: serializeVehicle(updated) });
    }

    const parsed = vehicleUpdateSchema.safeParse(body);
    if (!parsed.success) return validationError(parsed.error);
    const d = parsed.data;

    const mergedGroup = (d.group ?? existing.group) as VehicleGroup;
    const mergedSubType = (d.subType ?? existing.subType) as VehicleSubType;

    if (!subtypeBelongsToGroup(mergedSubType, mergedGroup)) {
      return NextResponse.json(
        {
          error: 'ประเภทย่อยไม่ตรงกับหมวดหมู่รถที่เลือก',
          fieldErrors: { subType: ['ประเภทย่อยไม่ตรงกับหมวดหมู่รถที่เลือก'] },
        },
        { status: 422 },
      );
    }

    if (d.plateNumber !== undefined && d.plateNumber !== existing.plateNumber) {
      const duplicate = await prisma.vehicle.findFirst({
        where: { plateNumber: d.plateNumber, id: { not: id } },
        select: { id: true },
      });
      if (duplicate) {
        return jsonError('ทะเบียนรถนี้มีอยู่ในระบบแล้ว', 409, {
          fieldErrors: { plateNumber: ['ทะเบียนรถนี้มีอยู่ในระบบแล้ว'] },
        });
      }
    }

    const data: Prisma.VehicleUpdateInput = {};
    if (d.name !== undefined) data.name = d.name;
    if (d.brand !== undefined) data.brand = d.brand;
    if (d.model !== undefined) data.model = d.model;
    if (d.plateNumber !== undefined) data.plateNumber = d.plateNumber;
    if (d.group !== undefined) data.group = d.group;
    if (d.subType !== undefined) data.subType = d.subType;
    if (d.seats !== undefined) data.seats = d.seats;
    if (d.transmission !== undefined) data.transmission = d.transmission?.trim() || null;
    if (d.fuelType !== undefined) data.fuelType = d.fuelType?.trim() || null;
    if (d.cc !== undefined) data.cc = d.cc;
    if (d.helmets !== undefined) data.helmets = d.helmets;
    if (d.mileage !== undefined) data.mileage = d.mileage;
    if (d.serviceIntervalKm !== undefined) data.serviceIntervalKm = d.serviceIntervalKm;
    if (d.lastServiceMileage !== undefined) data.lastServiceMileage = d.lastServiceMileage;
    if (d.taxExpiryDate !== undefined) {
      data.taxExpiryDate = d.taxExpiryDate ? new Date(d.taxExpiryDate) : null;
    }
    if (d.actExpiryDate !== undefined) {
      data.actExpiryDate = d.actExpiryDate ? new Date(d.actExpiryDate) : null;
    }
    if (d.insuranceExpiryDate !== undefined) {
      data.insuranceExpiryDate = d.insuranceExpiryDate ? new Date(d.insuranceExpiryDate) : null;
    }
    if (d.insuranceProvider !== undefined) {
      data.insuranceProvider = d.insuranceProvider?.trim() || null;
    }
    if (d.status !== undefined) data.status = d.status;
    if (d.imageUrl !== undefined) data.imageUrl = d.imageUrl?.trim() || null;
    if (d.note !== undefined) data.note = d.note?.trim() || null;
    if (d.needDriverAvailable !== undefined) data.needDriverAvailable = d.needDriverAvailable;

    // ทำให้ข้อมูลเฉพาะประเภทสอดคล้องกันเมื่อมีการเปลี่ยนกลุ่ม
    if (mergedGroup === 'MOTORCYCLE') {
      data.seats = null;
      data.transmission = null;
      data.needDriverAvailable = false;
      if (d.helmets === undefined && existing.helmets === null) data.helmets = 0;
    } else {
      data.cc = null;
      data.helmets = null;
      if (d.group !== undefined && d.needDriverAvailable === undefined) {
        data.needDriverAvailable = true;
      }
    }

    const updated = await prisma.vehicle.update({ where: { id }, data });
    return NextResponse.json({ vehicle: serializeVehicle(updated) });
  } catch (error) {
    return serverError('PATCH /api/vehicles/[id]', error);
  }
}

/** DELETE /api/vehicles/[id] — ลบรถ (เฉพาะคันที่ไม่มีประวัติการจอง/ซ่อม) */
export async function DELETE(_request: Request, { params }: RouteContext) {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;

  const { id } = await params;
  try {
    const existing = await prisma.vehicle.findUnique({
      where: { id },
      include: {
        _count: { select: { bookings: true, maintenanceLogs: true } },
      },
    });
    if (!existing) return jsonError('ไม่พบข้อมูลรถคันนี้', 404);

    if (existing._count.bookings > 0 || existing._count.maintenanceLogs > 0) {
      return jsonError(
        'ไม่สามารถลบรถคันนี้ได้ เนื่องจากมีประวัติการจองหรือการซ่อมบำรุงอยู่ในระบบ',
        409,
      );
    }

    await prisma.vehicle.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return serverError('DELETE /api/vehicles/[id]', error);
  }
}
