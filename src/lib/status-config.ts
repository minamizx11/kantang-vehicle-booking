// ศูนย์รวมสีและข้อความสถานะทั้งหมดของระบบ (Single Source of Truth)
// ทุก Component ต้องดึงสีสถานะรถ/สถานะการจองจากไฟล์นี้เท่านั้น

import type {
  BookingStatus,
  VehicleGroup,
  VehicleStatus,
  VehicleSubType,
  VehicleTypeFilter,
} from './types';

export interface StatusTone {
  /** ชื่อสถานะแบบเต็ม */
  label: string;
  /** ข้อความบน Badge ฝั่งผู้ใช้งาน */
  badgeLabel: string;
  /** ข้อความสั้นสำหรับปุ่ม/ตัวกรอง */
  shortLabel: string;
  /** ข้อความบนปุ่มสลับสถานะฝั่งผู้ดูแล */
  adminLabel: string;
  /** คำอธิบายความหมายของสถานะ */
  description: string;
  /** สีหลัก (dot / เส้นแถบ) */
  color: string;
  /** สีตัวอักษรบนพื้นเทาด้าน */
  text: string;
  /** สีพื้น Badge */
  bg: string;
  /** สีเส้นขอบ Badge */
  border: string;
  /** สีแถบสถานะด้านบนการ์ด */
  bar: string;
  /** ต้องมี pulse หรือไม่ (เฉพาะสถานะมีคนใช้งานอยู่) */
  pulse?: boolean;
}

/** ───────────── สถานะยานพาหนะ: เขียว = ว่าง, ส้ม = มีคนใช้งานอยู่, แดง = ซ่อมแซม ───────────── */
export const VEHICLE_STATUS_CONFIG: Record<VehicleStatus, StatusTone> = {
  AVAILABLE: {
    label: 'ว่าง',
    badgeLabel: 'ว่าง • พร้อมจอง',
    shortLabel: 'ว่าง',
    adminLabel: 'ว่าง',
    description: 'พร้อมให้จองและใช้งานได้ทันที',
    color: '#22C55E',
    text: '#4ADE80',
    bg: 'rgba(34, 197, 94, 0.14)',
    border: 'rgba(34, 197, 94, 0.35)',
    bar: '#22C55E',
  },
  IN_USE: {
    label: 'มีคนใช้งานอยู่',
    badgeLabel: 'มีคนใช้งานอยู่',
    shortLabel: 'ใช้งานอยู่',
    adminLabel: 'ใช้งานอยู่',
    description: 'กำลังใช้งานหรือถูกจองในช่วงเวลานี้',
    color: '#F59E0B',
    text: '#FBBF24',
    bg: 'rgba(245, 158, 11, 0.14)',
    border: 'rgba(245, 158, 11, 0.35)',
    bar: '#F59E0B',
    pulse: true,
  },
  MAINTENANCE: {
    label: 'ซ่อมแซม',
    badgeLabel: 'ซ่อมแซม • งดใช้',
    shortLabel: 'ซ่อมแซม',
    adminLabel: 'ซ่อมแซม',
    description: 'อยู่ระหว่างซ่อมบำรุง งดให้บริการชั่วคราว',
    color: '#EF4444',
    text: '#F87171',
    bg: 'rgba(239, 68, 68, 0.14)',
    border: 'rgba(239, 68, 68, 0.35)',
    bar: '#EF4444',
  },
};

export const VEHICLE_STATUS_ORDER: VehicleStatus[] = ['AVAILABLE', 'IN_USE', 'MAINTENANCE'];

/** ───────────── สถานะคำขอจอง (ใช้ชุดสีที่แยกจากสถานะรถเพื่อไม่ให้สับสน) ───────────── */
export const BOOKING_STATUS_CONFIG: Record<BookingStatus, StatusTone> = {
  PENDING: {
    label: 'รออนุมัติ',
    badgeLabel: 'รออนุมัติ',
    shortLabel: 'รออนุมัติ',
    adminLabel: 'รออนุมัติ',
    description: 'รอเจ้าหน้าที่ตรวจสอบและอนุมัติคำขอ',
    color: '#60A5FA',
    text: '#93C5FD',
    bg: 'rgba(96, 165, 250, 0.14)',
    border: 'rgba(96, 165, 250, 0.35)',
    bar: '#60A5FA',
  },
  APPROVED: {
    label: 'อนุมัติแล้ว',
    badgeLabel: 'อนุมัติแล้ว',
    shortLabel: 'อนุมัติแล้ว',
    adminLabel: 'อนุมัติแล้ว',
    description: 'ได้รับอนุมัติแล้ว พร้อมรับรถตามวันและเวลาที่กำหนด',
    color: '#818CF8',
    text: '#A5B4FC',
    bg: 'rgba(129, 140, 248, 0.14)',
    border: 'rgba(129, 140, 248, 0.35)',
    bar: '#818CF8',
  },
  IN_PROGRESS: {
    label: 'กำลังใช้งาน',
    badgeLabel: 'กำลังใช้งาน',
    shortLabel: 'กำลังใช้งาน',
    adminLabel: 'กำลังใช้งาน',
    description: 'ผู้ขอใช้รับรถและกำลังใช้งานอยู่',
    color: '#F59E0B',
    text: '#FBBF24',
    bg: 'rgba(245, 158, 11, 0.14)',
    border: 'rgba(245, 158, 11, 0.35)',
    bar: '#F59E0B',
  },
  COMPLETED: {
    label: 'คืนรถแล้ว',
    badgeLabel: 'คืนรถแล้ว',
    shortLabel: 'คืนรถแล้ว',
    adminLabel: 'คืนรถแล้ว',
    description: 'เสร็จสิ้นภารกิจและบันทึกการคืนรถเรียบร้อยแล้ว',
    color: '#9CA3AF',
    text: '#D1D5DB',
    bg: 'rgba(156, 163, 175, 0.14)',
    border: 'rgba(156, 163, 175, 0.32)',
    bar: '#9CA3AF',
  },
  REJECTED: {
    label: 'ไม่อนุมัติ',
    badgeLabel: 'ไม่อนุมัติ',
    shortLabel: 'ไม่อนุมัติ',
    adminLabel: 'ไม่อนุมัติ',
    description: 'คำขอไม่ได้รับอนุมัติ กรุณาตรวจสอบหมายเหตุจากเจ้าหน้าที่',
    color: '#EF4444',
    text: '#F87171',
    bg: 'rgba(239, 68, 68, 0.14)',
    border: 'rgba(239, 68, 68, 0.35)',
    bar: '#EF4444',
  },
  CANCELLED: {
    label: 'ยกเลิกแล้ว',
    badgeLabel: 'ยกเลิกแล้ว',
    shortLabel: 'ยกเลิกแล้ว',
    adminLabel: 'ยกเลิกแล้ว',
    description: 'คำขอถูกยกเลิกแล้ว',
    color: '#6E7681',
    text: '#A1A8B3',
    bg: 'rgba(110, 118, 129, 0.16)',
    border: 'rgba(110, 118, 129, 0.4)',
    bar: '#6E7681',
  },
};

export const BOOKING_STATUS_ORDER: BookingStatus[] = [
  'PENDING',
  'APPROVED',
  'IN_PROGRESS',
  'COMPLETED',
  'REJECTED',
  'CANCELLED',
];

/** ───────────── หมวดหมู่และประเภทย่อยของยานพาหนะ ───────────── */
export const VEHICLE_GROUP_LABELS: Record<VehicleGroup, string> = {
  CAR: 'รถยนต์',
  MOTORCYCLE: 'รถมอเตอร์ไซค์',
};

export const VEHICLE_SUBTYPE_CONFIG: Record<
  VehicleSubType,
  { label: string; shortLabel: string; group: VehicleGroup }
> = {
  VAN: { label: 'รถตู้', shortLabel: 'รถตู้', group: 'CAR' },
  SEDAN: { label: 'รถเก๋ง', shortLabel: 'รถเก๋ง', group: 'CAR' },
  PICKUP: { label: 'รถกระบะ', shortLabel: 'รถกระบะ', group: 'CAR' },
  SUV: { label: 'รถอเนกประสงค์ (SUV)', shortLabel: 'SUV', group: 'CAR' },
  UNDERBONE: { label: 'รถจักรยานยนต์แบบครอบครัว', shortLabel: 'ครอบครัว', group: 'MOTORCYCLE' },
  SCOOTER: { label: 'รถจักรยานยนต์ออโตเมติก', shortLabel: 'ออโตเมติก', group: 'MOTORCYCLE' },
};

export const VEHICLE_TYPE_FILTER_LABELS: Record<VehicleTypeFilter, string> = {
  all: 'รถทั้งหมด',
  van: 'รถตู้',
  car: 'รถยนต์',
  motorcycle: 'รถมอเตอร์ไซค์',
};

export function subtypeBelongsToGroup(subType: VehicleSubType, group: VehicleGroup): boolean {
  return VEHICLE_SUBTYPE_CONFIG[subType]?.group === group;
}

/** แปลงรถหนึ่งคันเป็นค่าตัวกรองประเภท (`van` / `car` / `motorcycle`) */
export function getVehicleTypeOf(vehicle: { group: string; subType: string }): Exclude<VehicleTypeFilter, 'all'> {
  if (vehicle.group === 'MOTORCYCLE') return 'motorcycle';
  if (vehicle.subType === 'VAN') return 'van';
  return 'car';
}
