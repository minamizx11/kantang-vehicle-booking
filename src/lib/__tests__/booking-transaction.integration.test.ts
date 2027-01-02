import { after, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { prisma } from '../prisma';
import { bangkokDateTime } from '../date';
import { BookingConflictError, createBookingWithOverlapCheck } from '../booking-utils';

const TEST_PREFIX = `TEST-OVL-${Date.now().toString().slice(-5)}`;
const TEST_DAY = '2035-06-15';

describe('createBookingWithOverlapCheck (Prisma Serializable Transaction)', () => {
  const createdIds: string[] = [];

  after(async () => {
    if (createdIds.length > 0) {
      await prisma.booking.deleteMany({ where: { id: { in: createdIds } } });
    }
    await prisma.$disconnect();
  });

  it('enforces 409 conflict on PENDING/APPROVED overlaps and allows exact boundary touch & non-blocking statuses', async (t) => {
    const [vehicle, user] = await Promise.all([
      prisma.vehicle.findFirst({ where: { status: { not: 'MAINTENANCE' } } }),
      prisma.user.findFirst({ where: { isActive: true } }),
    ]);

    if (!vehicle || !user) {
      t.skip('Database has no seeded vehicle/user for integration test');
      return;
    }

    const makeInput = (codeSuffix: string, startHHmm: string, endHHmm: string) => ({
      bookingCode: `${TEST_PREFIX}-${codeSuffix}`,
      vehicleId: vehicle.id,
      userId: user.id,
      userType: user.userType as 'STUDENT' | 'TEACHER' | 'EXPERT' | 'ADMIN',
      requesterName: 'ทดสอบระบบจองรถ',
      department: 'ฝ่ายทดสอบ',
      phone: '0812345678',
      advisorName: null,
      destination: 'จุดหมายทดสอบ',
      purpose: 'ทดสอบการตรวจช่วงเวลาทับซ้อน',
      needDriver: false,
      startTime: bangkokDateTime(TEST_DAY, startHHmm),
      endTime: bangkokDateTime(TEST_DAY, endHHmm),
    });

    // 1. สร้างรายการจองตั้งต้น (PENDING) 09:00–11:00
    const base = await createBookingWithOverlapCheck(makeInput('01', '09:00', '11:00'));
    createdIds.push(base.id);
    assert.equal(base.status, 'PENDING');

    // 2. จองทับซ้อนกับ PENDING (10:30–12:00) → ต้องคืน 409 พร้อมข้อความภาษาไทยระบุช่วงเวลา
    await assert.rejects(
      () => createBookingWithOverlapCheck(makeInput('02', '10:30', '12:00')),
      (err: unknown) => {
        assert.ok(err instanceof BookingConflictError);
        assert.equal(err.status, 409);
        assert.equal(err.payload.code, 'BOOKING_CONFLICT');
        assert.match(String(err.payload.error), new RegExp(base.bookingCode));
        assert.match(String(err.payload.error), /09:00–11:00 น\./);
        return true;
      },
    );

    // 3. ขอบเขตเวลาชิดกันพอดีหลังจบ (11:00–13:00) → ต้องจองได้
    const afterBoundary = await createBookingWithOverlapCheck(makeInput('03', '11:00', '13:00'));
    createdIds.push(afterBoundary.id);
    assert.equal(afterBoundary.status, 'PENDING');

    // 4. ขอบเขตเวลาชิดกันพอดีก่อนเริ่ม (07:00–09:00) → ต้องจองได้
    const beforeBoundary = await createBookingWithOverlapCheck(makeInput('04', '07:00', '09:00'));
    createdIds.push(beforeBoundary.id);
    assert.equal(beforeBoundary.status, 'PENDING');

    // 5. เปลี่ยนรายการตั้งต้นเป็น APPROVED → จองทับซ้อน (09:15–09:45) ต้องคืน 409
    await prisma.booking.update({ where: { id: base.id }, data: { status: 'APPROVED' } });
    await assert.rejects(
      () => createBookingWithOverlapCheck(makeInput('05', '09:15', '09:45')),
      (err: unknown) => {
        assert.ok(err instanceof BookingConflictError);
        assert.equal(err.status, 409);
        assert.match(String(err.payload.error), /09:00–11:00 น\./);
        return true;
      },
    );

    // 6. เปลี่ยนรายการตั้งต้นเป็น REJECTED → จองช่วง 09:00–11:00 ใหม่ได้ไม่ติดขัด
    await prisma.booking.update({ where: { id: base.id }, data: { status: 'REJECTED' } });
    const afterRejected = await createBookingWithOverlapCheck(makeInput('06', '09:00', '11:00'));
    createdIds.push(afterRejected.id);
    assert.equal(afterRejected.status, 'PENDING');
  });
});
