// ศูนย์รวมสีและข้อความสถานะทั้งหมดของระบบ (Single Source of Truth)
// ทุก Component ต้องดึงสีสถานะรถ/สถานะการจองจากไฟล์นี้เท่านั้น

import type {
  BookingStatus,
  DocExpiryStatus,
  FuelLevel,
  ServiceAlertStatus,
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

/** ───────────── ระดับน้ำมันเชื้อเพลิง (Check-out / Check-in) ───────────── */
export const FUEL_LEVEL_CONFIG: Record<
  FuelLevel,
  { label: string; shortLabel: string; percent: number }
> = {
  FULL: { label: 'เต็มถัง (100%)', shortLabel: 'เต็มถัง', percent: 100 },
  THREE_QUARTERS: { label: '3/4 ถัง (75%)', shortLabel: '3/4 ถัง', percent: 75 },
  HALF: { label: 'ครึ่งถัง (50%)', shortLabel: 'ครึ่งถัง', percent: 50 },
  QUARTER: { label: '1/4 ถัง (25%)', shortLabel: '1/4 ถัง', percent: 25 },
  LOW: { label: 'ใกล้หมด (< 15%)', shortLabel: 'ใกล้หมด', percent: 10 },
};

/** ───────────── สถานะแจ้งเตือนรอบเช็คระยะยานพาหนะ ───────────── */
export const SERVICE_ALERT_CONFIG: Record<ServiceAlertStatus, StatusTone> = {
  OK: {
    label: 'ปกติ',
    badgeLabel: 'ยังไม่ถึงรอบเช็คระยะ',
    shortLabel: 'ปกติ',
    adminLabel: 'ปกติ',
    description: 'ระยะทางยังไม่ถึงกำหนดเช็คระยะรอบถัดไป',
    color: '#22C55E',
    text: '#4ADE80',
    bg: 'rgba(34, 197, 94, 0.14)',
    border: 'rgba(34, 197, 94, 0.35)',
    bar: '#22C55E',
  },
  DUE_SOON: {
    label: 'ใกล้ถึงรอบเช็คระยะ',
    badgeLabel: 'ใกล้ถึงรอบเช็คระยะ',
    shortLabel: 'ใกล้ถึงรอบ',
    adminLabel: 'ใกล้ถึงรอบ',
    description: 'เหลือระยะทางไม่เกิน 500 กม. ควรวางแผนเข้าศูนย์ตรวจเช็ก',
    color: '#F59E0B',
    text: '#FBBF24',
    bg: 'rgba(245, 158, 11, 0.14)',
    border: 'rgba(245, 158, 11, 0.35)',
    bar: '#F59E0B',
  },
  OVERDUE: {
    label: 'เลยรอบเช็คระยะ',
    badgeLabel: 'เลยรอบเช็คระยะ',
    shortLabel: 'เลยรอบแล้ว',
    adminLabel: 'เลยรอบแล้ว',
    description: 'วิ่งเกินกำหนดรอบเช็คระยะแล้ว ควรเปิดใบแจ้งซ่อมเพื่อตรวจเช็กทันที',
    color: '#EF4444',
    text: '#F87171',
    bg: 'rgba(239, 68, 68, 0.14)',
    border: 'rgba(239, 68, 68, 0.35)',
    bar: '#EF4444',
  },
};

export interface VehicleServiceStatusInfo {
  kmSinceService: number;
  kmRemaining: number;
  nextServiceMileage: number;
  status: ServiceAlertStatus;
}

/** คำนวณสถานะรอบเช็คระยะของรถแต่ละคัน */
export function getVehicleServiceStatus(vehicle: {
  mileage: number;
  serviceIntervalKm: number;
  lastServiceMileage: number;
}): VehicleServiceStatusInfo {
  const interval = Math.max(1, vehicle.serviceIntervalKm || 5000);
  const kmSinceService = Math.max(0, vehicle.mileage - vehicle.lastServiceMileage);
  const kmRemaining = interval - kmSinceService;
  const nextServiceMileage = vehicle.lastServiceMileage + interval;
  const status: ServiceAlertStatus =
    kmRemaining <= 0 ? 'OVERDUE' : kmRemaining <= 500 ? 'DUE_SOON' : 'OK';
  return { kmSinceService, kmRemaining, nextServiceMileage, status };
}

/** ประเภทใบขับขี่ที่ใช้บ่อยสำหรับพนักงานขับรถราชการ */
export const DRIVER_LICENSE_TYPES = [
  'ท.2',
  'ท.3',
  'บ.2',
  'รถยนต์ส่วนบุคคล',
  'รถจักรยานยนต์ส่วนบุคคล',
] as const;

/** ───────────── สถานะวันหมดอายุเอกสารรถ (ภาษี / พ.ร.บ. / ประกันภัย) ───────────── */
export const DOC_EXPIRY_CONFIG: Record<Exclude<DocExpiryStatus, 'UNSET'>, StatusTone> = {
  VALID: {
    label: 'ปกติ',
    badgeLabel: 'ยังไม่หมดอายุ',
    shortLabel: 'ปกติ',
    adminLabel: 'ปกติ',
    description: 'เอกสารรถยังมีอายุใช้งานตามปกติ',
    color: '#22C55E',
    text: '#4ADE80',
    bg: 'rgba(34, 197, 94, 0.14)',
    border: 'rgba(34, 197, 94, 0.35)',
    bar: '#22C55E',
  },
  EXPIRING_SOON: {
    label: 'ใกล้หมดอายุ',
    badgeLabel: 'ใกล้หมดอายุ',
    shortLabel: 'ใกล้หมดอายุ',
    adminLabel: 'ใกล้หมดอายุ',
    description: 'เอกสารรถใกล้ครบกำหนดต่ออายุ ควรดำเนินการล่วงหน้า',
    color: '#F59E0B',
    text: '#FBBF24',
    bg: 'rgba(245, 158, 11, 0.14)',
    border: 'rgba(245, 158, 11, 0.35)',
    bar: '#F59E0B',
  },
  EXPIRED: {
    label: 'หมดอายุแล้ว',
    badgeLabel: 'หมดอายุแล้ว',
    shortLabel: 'หมดอายุแล้ว',
    adminLabel: 'หมดอายุแล้ว',
    description: 'เอกสารรถขาดอายุแล้ว กรุณาดำเนินการต่ออายุทันที',
    color: '#EF4444',
    text: '#F87171',
    bg: 'rgba(239, 68, 68, 0.14)',
    border: 'rgba(239, 68, 68, 0.35)',
    bar: '#EF4444',
  },
};

export interface DocumentExpiryCheck {
  key: 'tax' | 'act' | 'insurance';
  label: string;
  expiryDate: string | null;
  status: DocExpiryStatus;
  daysRemaining: number | null;
}

export function getDocumentExpiryStatus(
  expiryDate: string | Date | null | undefined,
  alertDays = 30,
  now: Date = new Date(),
): { status: DocExpiryStatus; daysRemaining: number | null } {
  if (!expiryDate) return { status: 'UNSET', daysRemaining: null };
  const target = expiryDate instanceof Date ? expiryDate : new Date(expiryDate);
  if (Number.isNaN(target.getTime())) return { status: 'UNSET', daysRemaining: null };

  const diffMs = target.getTime() - now.getTime();
  const daysRemaining = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
  if (daysRemaining <= 0) return { status: 'EXPIRED', daysRemaining };
  if (daysRemaining <= alertDays) return { status: 'EXPIRING_SOON', daysRemaining };
  return { status: 'VALID', daysRemaining };
}

export function getVehicleDocumentChecks(
  vehicle: {
    taxExpiryDate?: string | Date | null;
    actExpiryDate?: string | Date | null;
    insuranceExpiryDate?: string | Date | null;
  },
  alertDays = 30,
  now: Date = new Date(),
): {
  items: DocumentExpiryCheck[];
  worstStatus: DocExpiryStatus;
} {
  const toIso = (val: string | Date | null | undefined) =>
    val ? (val instanceof Date ? val.toISOString() : val) : null;

  const entries: Array<{ key: 'tax' | 'act' | 'insurance'; label: string; raw: string | Date | null | undefined }> = [
    { key: 'tax', label: 'ภาษีประจำปี', raw: vehicle.taxExpiryDate },
    { key: 'act', label: 'พ.ร.บ.', raw: vehicle.actExpiryDate },
    { key: 'insurance', label: 'ประกันภัย', raw: vehicle.insuranceExpiryDate },
  ];

  const items: DocumentExpiryCheck[] = entries.map((e) => {
    const res = getDocumentExpiryStatus(e.raw, alertDays, now);
    return {
      key: e.key,
      label: e.label,
      expiryDate: toIso(e.raw),
      status: res.status,
      daysRemaining: res.daysRemaining,
    };
  });

  const worstStatus: DocExpiryStatus = items.some((i) => i.status === 'EXPIRED')
    ? 'EXPIRED'
    : items.some((i) => i.status === 'EXPIRING_SOON')
      ? 'EXPIRING_SOON'
      : items.some((i) => i.status === 'VALID')
        ? 'VALID'
        : 'UNSET';

  return { items, worstStatus };
}
