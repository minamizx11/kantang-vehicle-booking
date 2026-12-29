import { prisma } from './prisma';
import { serializeBookingPolicy } from './serializers';
import type { BookingPolicyView } from './types';

export const DEFAULT_POLICY_VALUES = {
  studentCanBookCar: false,
  studentRequireAdvisor: true,
  maxAdvanceBookingDays: 30,
  maxBookingDurationHours: 72,
  expiryAlertDays: 30,
} as const;

/** อ่านกฎสิทธิ์การจองปัจจุบัน (สร้างแถวเริ่มต้นให้อัตโนมัติหากยังไม่มี) */
export async function getBookingPolicy(): Promise<BookingPolicyView> {
  const existing = await prisma.bookingPolicy.findUnique({ where: { id: 'default' } });
  if (existing) return serializeBookingPolicy(existing);

  const created = await prisma.bookingPolicy.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      ...DEFAULT_POLICY_VALUES,
    },
  });
  return serializeBookingPolicy(created);
}
