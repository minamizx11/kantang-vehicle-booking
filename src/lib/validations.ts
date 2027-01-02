import { z } from 'zod';
import {
  BOOKING_STATUSES,
  EDUCATION_LEVELS,
  FUEL_LEVELS,
  REGISTERABLE_USER_TYPES,
  USER_TYPES,
  VEHICLE_GROUPS,
  VEHICLE_STATUSES,
  VEHICLE_SUBTYPES,
  type UserType,
  type VehicleGroup,
  type VehicleSubType,
} from './types';
import { isAllowedImageUrl } from './utils';
import { subtypeBelongsToGroup } from './status-config';

const optionalDateField = z
  .string()
  .trim()
  .refine((value) => !value || !Number.isNaN(Date.parse(value)), 'รูปแบบวันที่ไม่ถูกต้อง')
  .nullable()
  .optional();

function validateGroupSubtype(group: VehicleGroup, subType: VehicleSubType) {
  return subtypeBelongsToGroup(subType, group);
}

/** ───────────── บัญชีผู้ใช้งาน (Authentication) ───────────── */
export const loginSchema = z.object({
  username: z.string().trim().min(1, 'กรุณากรอกชื่อผู้ใช้').max(60, 'ชื่อผู้ใช้ยาวเกินไป'),
  password: z.string().min(1, 'กรุณากรอกรหัสผ่าน').max(120, 'รหัสผ่านยาวเกินไป'),
});

const phoneField = z
  .string()
  .trim()
  .regex(/^[0-9+\-\s]{9,15}$/, 'กรุณากรอกเบอร์โทรศัพท์ให้ถูกต้อง (9–10 หลัก)');

const emailField = z
  .string()
  .trim()
  .max(120, 'อีเมลยาวเกินไป')
  .refine(
    (value) => !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
    'กรุณากรอกอีเมลให้ถูกต้อง (เช่น name@example.com)',
  )
  .optional();

const usernameField = z
  .string()
  .trim()
  .min(3, 'ชื่อผู้ใช้ต้องมีอย่างน้อย 3 ตัวอักษร')
  .max(30, 'ชื่อผู้ใช้ยาวเกินไป')
  .regex(/^[A-Za-z0-9._-]+$/, 'ชื่อผู้ใช้ใช้ได้เฉพาะภาษาอังกฤษ ตัวเลข และ . _ - เท่านั้น');

const passwordField = z
  .string()
  .min(8, 'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร')
  .max(72, 'รหัสผ่านยาวเกินไป');

const fullNameField = z
  .string()
  .trim()
  .min(2, 'กรุณากรอกชื่อ-นามสกุล')
  .max(100, 'ชื่อ-นามสกุลยาวเกินไป');

/** ฟิลด์ข้อมูลเฉพาะกลุ่มผู้ใช้งาน (ใช้ร่วมกันทั้งสมัครสมาชิกและหน้าจัดการผู้ใช้) */
export interface UserProfileFields {
  department?: string | null;
  studentCode?: string | null;
  educationLevel?: string | null;
  employeeCode?: string | null;
  position?: string | null;
  organization?: string | null;
  expertise?: string | null;
}

/** ตรวจสอบความครบถ้วนของข้อมูลเฉพาะกลุ่ม แล้วคืน fieldErrors (null = ผ่าน) */
export function profileFieldErrors(
  userType: UserType,
  data: UserProfileFields,
): Record<string, string> | null {
  const errors: Record<string, string> = {};
  const has = (value: string | null | undefined) => Boolean(value && value.trim());

  if (userType === 'STUDENT') {
    if (!has(data.studentCode)) errors.studentCode = 'กรุณากรอกรหัสนักศึกษา';
    if (!has(data.educationLevel)) errors.educationLevel = 'กรุณาเลือกระดับการศึกษา (ปวช. / ปวส.)';
    else if (!(EDUCATION_LEVELS as readonly string[]).includes(data.educationLevel!.trim())) {
      errors.educationLevel = 'ระดับการศึกษาต้องเป็น ปวช. หรือ ปวส. เท่านั้น';
    }
    if (!has(data.department)) errors.department = 'กรุณากรอกแผนกวิชา/สาขา';
  } else if (userType === 'TEACHER') {
    if (!has(data.employeeCode)) errors.employeeCode = 'กรุณากรอกรหัสบุคลากร/ครู';
    if (!has(data.position)) errors.position = 'กรุณากรอกตำแหน่ง';
    if (!has(data.department)) errors.department = 'กรุณากรอกแผนกวิชา/ฝ่าย';
  } else if (userType === 'EXPERT') {
    if (!has(data.organization)) errors.organization = 'กรุณากรอกหน่วยงาน/สังกัด';
    if (!has(data.expertise)) errors.expertise = 'กรุณาระบุด้านความเชี่ยวชาญ';
  }

  return Object.keys(errors).length > 0 ? errors : null;
}

function attachProfileErrors(
  data: UserProfileFields & { userType: UserType },
  ctx: z.RefinementCtx,
) {
  const errors = profileFieldErrors(data.userType, data);
  if (!errors) return;
  for (const [field, message] of Object.entries(errors)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: [field], message });
  }
}

const profileFieldset = {
  department: z.string().trim().max(100, 'ชื่อแผนกยาวเกินไป').optional(),
  studentCode: z.string().trim().max(30, 'รหัสนักศึกษายาวเกินไป').optional(),
  educationLevel: z.string().trim().max(40, 'ระดับการศึกษายาวเกินไป').optional(),
  employeeCode: z.string().trim().max(30, 'รหัสบุคลากรยาวเกินไป').optional(),
  position: z.string().trim().max(100, 'ตำแหน่งยาวเกินไป').optional(),
  organization: z.string().trim().max(150, 'ชื่อหน่วยงานยาวเกินไป').optional(),
  expertise: z.string().trim().max(200, 'ด้านความเชี่ยวชาญยาวเกินไป').optional(),
};

/** สมัครสมาชิก: นักเรียน/นักศึกษา, ครู, ผู้เชี่ยวชาญ (role USER เท่านั้น) */
export const registerSchema = z
  .object({
    userType: z.enum(REGISTERABLE_USER_TYPES, {
      errorMap: () => ({ message: 'กรุณาเลือกประเภทผู้ใช้งาน (นักเรียน/นักศึกษา, ครู หรือผู้เชี่ยวชาญ)' }),
    }),
    fullName: fullNameField,
    phone: phoneField,
    email: emailField,
    username: usernameField,
    password: passwordField,
    confirmPassword: z.string().min(1, 'กรุณายืนยันรหัสผ่านอีกครั้ง'),
    ...profileFieldset,
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'รหัสผ่านและยืนยันรหัสผ่านไม่ตรงกัน',
  })
  .superRefine((data, ctx) => attachProfileErrors(data, ctx));

/** ───────────── จัดการผู้ใช้งานโดยผู้ดูแลระบบ ───────────── */
export const adminUserCreateSchema = z
  .object({
    username: usernameField,
    password: passwordField,
    fullName: fullNameField,
    phone: phoneField,
    email: emailField,
    userType: z.enum(USER_TYPES, { errorMap: () => ({ message: 'ประเภทผู้ใช้งานไม่ถูกต้อง' }) }),
    isActive: z.boolean().optional().default(true),
    ...profileFieldset,
  })
  .superRefine((data, ctx) => attachProfileErrors(data, ctx));

export const adminUserUpdateSchema = z
  .object({
    fullName: fullNameField.optional(),
    phone: phoneField.optional(),
    email: emailField,
    userType: z
      .enum(USER_TYPES, { errorMap: () => ({ message: 'ประเภทผู้ใช้งานไม่ถูกต้อง' }) })
      .optional(),
    isActive: z.boolean().optional(),
    ...profileFieldset,
  })
  .refine((data) => Object.keys(data).length > 0, { message: 'ไม่มีข้อมูลที่ต้องการแก้ไข' });

export const adminUserResetPasswordSchema = z.object({
  newPassword: passwordField,
});

/** ───────────── ยานพาหนะ ───────────── */
export const vehicleFieldsSchema = z.object({
  name: z.string().trim().min(2, 'กรุณาระบุชื่อรถ').max(120, 'ชื่อรถยาวเกินไป'),
  brand: z.string().trim().min(1, 'กรุณาระบุยี่ห้อรถ').max(60, 'ชื่อยี่ห้อยาวเกินไป'),
  model: z.string().trim().min(1, 'กรุณาระบุรุ่นรถ').max(80, 'ชื่อรุ่นยาวเกินไป'),
  plateNumber: z.string().trim().min(2, 'กรุณาระบุทะเบียนรถ').max(30, 'ทะเบียนรถยาวเกินไป'),
  group: z.enum(VEHICLE_GROUPS, { errorMap: () => ({ message: 'หมวดหมู่รถไม่ถูกต้อง' }) }),
  subType: z.enum(VEHICLE_SUBTYPES, { errorMap: () => ({ message: 'ประเภทรถไม่ถูกต้อง' }) }),
  seats: z
    .number({ invalid_type_error: 'จำนวนที่นั่งต้องเป็นตัวเลข' })
    .int('จำนวนที่นั่งต้องเป็นจำนวนเต็ม')
    .min(1, 'จำนวนที่นั่งต้องมีอย่างน้อย 1 ที่นั่ง')
    .max(60, 'จำนวนที่นั่งมากเกินไป')
    .nullable()
    .optional(),
  transmission: z.string().trim().max(40, 'ข้อมูลเกียร์ยาวเกินไป').nullable().optional(),
  fuelType: z.string().trim().max(40, 'ข้อมูลเชื้อเพลิงยาวเกินไป').nullable().optional(),
  cc: z
    .number({ invalid_type_error: 'ขนาดเครื่องยนต์ต้องเป็นตัวเลข' })
    .int('ขนาดเครื่องยนต์ต้องเป็นจำนวนเต็ม')
    .min(1, 'ขนาดเครื่องยนต์ต้องมากกว่า 0 ซีซี')
    .max(3000, 'ขนาดเครื่องยนต์มากเกินไป')
    .nullable()
    .optional(),
  helmets: z
    .number({ invalid_type_error: 'จำนวนหมวกกันน็อกต้องเป็นตัวเลข' })
    .int('จำนวนหมวกกันน็อกต้องเป็นจำนวนเต็ม')
    .min(0, 'จำนวนหมวกกันน็อกต้องไม่ติดลบ')
    .max(20, 'จำนวนหมวกกันน็อกมากเกินไป')
    .nullable()
    .optional(),
  mileage: z
    .number({ invalid_type_error: 'เลขไมล์ต้องเป็นตัวเลข' })
    .int('เลขไมล์ต้องเป็นจำนวนเต็ม')
    .min(0, 'เลขไมล์ต้องไม่ติดลบ')
    .max(9_999_999, 'เลขไมล์มากเกินไป')
    .default(0),
  serviceIntervalKm: z
    .number({ invalid_type_error: 'รอบเช็คระยะต้องเป็นตัวเลข' })
    .int('รอบเช็คระยะต้องเป็นจำนวนเต็ม')
    .min(500, 'รอบเช็คระยะต้องมีอย่างน้อย 500 กม.')
    .max(100_000, 'รอบเช็คระยะมากเกินไป')
    .optional()
    .default(5000),
  lastServiceMileage: z
    .number({ invalid_type_error: 'เลขไมล์เช็คระยะล่าสุดต้องเป็นตัวเลข' })
    .int('เลขไมล์เช็คระยะล่าสุดต้องเป็นจำนวนเต็ม')
    .min(0, 'เลขไมล์เช็คระยะล่าสุดต้องไม่ติดลบ')
    .max(9_999_999, 'เลขไมล์เช็คระยะล่าสุดมากเกินไป')
    .optional()
    .default(0),
  taxExpiryDate: optionalDateField,
  actExpiryDate: optionalDateField,
  insuranceExpiryDate: optionalDateField,
  insuranceProvider: z.string().trim().max(120, 'ชื่อบริษัทประกันยาวเกินไป').nullable().optional(),
  status: z
    .enum(VEHICLE_STATUSES, { errorMap: () => ({ message: 'สถานะรถไม่ถูกต้อง' }) })
    .default('AVAILABLE'),
  imageUrl: z
    .string()
    .trim()
    .max(500, 'URL รูปภาพยาวเกินไป')
    .refine((value) => isAllowedImageUrl(value), 'URL รูปภาพต้องขึ้นต้นด้วย / หรือ http(s)://')
    .nullable()
    .optional(),
  note: z.string().trim().max(500, 'หมายเหตุยาวเกินไป').nullable().optional(),
  needDriverAvailable: z.boolean().optional().default(true),
});

export const vehicleCreateSchema = vehicleFieldsSchema.superRefine((data, ctx) => {
  if (!validateGroupSubtype(data.group, data.subType)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['subType'],
      message: 'ประเภทย่อยไม่ตรงกับหมวดหมู่รถที่เลือก',
    });
  }
});

export const vehicleUpdateSchema = vehicleFieldsSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, { message: 'ไม่มีข้อมูลที่ต้องการแก้ไข' });

export const vehicleStatusOnlySchema = z.object({
  status: z.enum(VEHICLE_STATUSES, { errorMap: () => ({ message: 'สถานะรถไม่ถูกต้อง' }) }),
});

/** ───────────── การจอง ───────────── */
export const bookingCreateSchema = z
  .object({
    vehicleId: z.string().trim().min(1, 'ไม่พบรถที่เลือก'),
    requesterName: z.string().trim().min(2, 'กรุณาระบุชื่อผู้ขอใช้').max(100, 'ชื่อผู้ขอยาวเกินไป'),
    department: z.string().trim().min(2, 'กรุณาระบุแผนก/ฝ่าย').max(100, 'ชื่อแผนกยาวเกินไป'),
    phone: z
      .string()
      .trim()
      .regex(/^[0-9+\-\s]{9,15}$/, 'กรุณากรอกเบอร์โทรศัพท์ให้ถูกต้อง (9–10 หลัก)'),
    advisorName: z.string().trim().max(100, 'ชื่อครูที่ปรึกษา/ผู้รับรองยาวเกินไป').nullable().optional(),
    destination: z.string().trim().min(2, 'กรุณาระบุจุดหมายปลายทาง').max(200, 'จุดหมายปลายทางยาวเกินไป'),
    purpose: z.string().trim().min(2, 'กรุณาระบุวัตถุประสงค์การใช้งาน').max(300, 'วัตถุประสงค์ยาวเกินไป'),
    needDriver: z.boolean().optional().default(false),
    startTime: z.string().refine((value) => !Number.isNaN(Date.parse(value)), 'วันเวลาเริ่มต้นไม่ถูกต้อง'),
    endTime: z.string().refine((value) => !Number.isNaN(Date.parse(value)), 'วันเวลาสิ้นสุดไม่ถูกต้อง'),
    repeatWeeks: z
      .number({ invalid_type_error: 'จำนวนสัปดาห์ต้องเป็นตัวเลข' })
      .int('จำนวนสัปดาห์ต้องเป็นจำนวนเต็ม')
      .min(1, 'จำนวนสัปดาห์ต้องอย่างน้อย 1')
      .max(8, 'จองซ้ำรายสัปดาห์ได้สูงสุด 8 สัปดาห์')
      .optional()
      .default(1),
  })
  .superRefine((data, ctx) => {
    const start = new Date(data.startTime).getTime();
    const end = new Date(data.endTime).getTime();
    const now = Date.now();

    if (Number.isNaN(start) || Number.isNaN(end)) return;
    if (end <= start) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['endTime'],
        message: 'วันและเวลาสิ้นสุดต้องมากกว่าเวลาเริ่มต้น',
      });
      return;
    }
    if (start < now - 5 * 60 * 1000) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['startTime'],
        message: 'ไม่สามารถจองย้อนหลังได้ กรุณาเลือกเวลาเริ่มต้นใหม่',
      });
    }
  });

/** ───────────── กฎสิทธิ์การจองและการแจ้งเตือน (BookingPolicy) ───────────── */
export const bookingPolicyUpdateSchema = z.object({
  studentCanBookCar: z.boolean(),
  studentRequireAdvisor: z.boolean(),
  maxAdvanceBookingDays: z
    .number({ invalid_type_error: 'จำนวนวันจองล่วงหน้าต้องเป็นตัวเลข' })
    .int('จำนวนวันต้องเป็นจำนวนเต็ม')
    .min(1, 'ต้องจองล่วงหน้าได้อย่างน้อย 1 วัน')
    .max(365, 'จองล่วงหน้าได้สูงสุด 365 วัน'),
  maxBookingDurationHours: z
    .number({ invalid_type_error: 'ระยะเวลาจองสูงสุดต้องเป็นตัวเลข' })
    .int('จำนวนชั่วโมงต้องเป็นจำนวนเต็ม')
    .min(1, 'ระยะเวลาจองสูงสุดต้องอย่างน้อย 1 ชั่วโมง')
    .max(720, 'ระยะเวลาจองสูงสุดไม่เกิน 720 ชั่วโมง (30 วัน)'),
  expiryAlertDays: z
    .number({ invalid_type_error: 'จำนวนวันแจ้งเตือนล่วงหน้าต้องเป็นตัวเลข' })
    .int('จำนวนวันต้องเป็นจำนวนเต็ม')
    .min(1, 'ต้องแจ้งเตือนล่วงหน้าอย่างน้อย 1 วัน')
    .max(180, 'แจ้งเตือนล่วงหน้าสูงสุด 180 วัน'),
});

export const bookingActionSchema = z
  .object({
    action: z.enum(['approve', 'reject', 'pickup', 'return', 'cancel', 'note', 'assignDriver']),
    adminNote: z.string().trim().max(500, 'หมายเหตุยาวเกินไป').nullable().optional(),
    driverId: z.string().trim().min(1).nullable().optional(),
    startMileage: z
      .number({ invalid_type_error: 'เลขไมล์ก่อนออกรถต้องเป็นตัวเลข' })
      .int('เลขไมล์ก่อนออกรถต้องเป็นจำนวนเต็ม')
      .min(0, 'เลขไมล์ต้องไม่ติดลบ')
      .max(9_999_999, 'เลขไมล์มากเกินไป')
      .nullable()
      .optional(),
    endMileage: z
      .number({ invalid_type_error: 'เลขไมล์หลังคืนรถต้องเป็นตัวเลข' })
      .int('เลขไมล์หลังคืนรถต้องเป็นจำนวนเต็ม')
      .min(0, 'เลขไมล์ต้องไม่ติดลบ')
      .max(9_999_999, 'เลขไมล์มากเกินไป')
      .nullable()
      .optional(),
    checkoutFuelLevel: z
      .enum(FUEL_LEVELS, { errorMap: () => ({ message: 'ระดับน้ำมันไม่ถูกต้อง' }) })
      .nullable()
      .optional(),
    checkinFuelLevel: z
      .enum(FUEL_LEVELS, { errorMap: () => ({ message: 'ระดับน้ำมันไม่ถูกต้อง' }) })
      .nullable()
      .optional(),
    fuelCost: z
      .number({ invalid_type_error: 'ค่าน้ำมันต้องเป็นตัวเลข' })
      .min(0, 'ค่าน้ำมันต้องไม่ติดลบ')
      .max(1_000_000, 'ค่าน้ำมันสูงเกินไป')
      .nullable()
      .optional(),
    checkoutNote: z.string().trim().max(500, 'หมายเหตุสภาพรถยาวเกินไป').nullable().optional(),
    checkinNote: z.string().trim().max(500, 'หมายเหตุสภาพรถยาวเกินไป').nullable().optional(),
    checkoutPhotoUrl: z
      .string()
      .trim()
      .max(500, 'URL รูปถ่ายสภาพรถยาวเกินไป')
      .refine((value) => isAllowedImageUrl(value), 'URL รูปถ่ายสภาพรถไม่ถูกต้อง')
      .nullable()
      .optional(),
    checkinPhotoUrl: z
      .string()
      .trim()
      .max(500, 'URL รูปถ่ายสภาพรถยาวเกินไป')
      .refine((value) => isAllowedImageUrl(value), 'URL รูปถ่ายสภาพรถไม่ถูกต้อง')
      .nullable()
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (
      data.startMileage !== undefined &&
      data.startMileage !== null &&
      data.endMileage !== undefined &&
      data.endMileage !== null &&
      data.endMileage < data.startMileage
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['endMileage'],
        message: 'เลขไมล์หลังคืนรถต้องมากกว่าหรือเท่ากับเลขไมล์ก่อนออกรถ',
      });
    }
  });

/** ───────────── พนักงานขับรถ (Driver Management) ───────────── */
export const driverCreateSchema = z.object({
  fullName: fullNameField,
  phone: phoneField,
  licenseNo: z.string().trim().max(40, 'เลขที่ใบขับขี่ยาวเกินไป').nullable().optional(),
  licenseType: z.string().trim().max(60, 'ประเภทใบขับขี่ยาวเกินไป').nullable().optional(),
  isActive: z.boolean().optional().default(true),
  note: z.string().trim().max(500, 'หมายเหตุยาวเกินไป').nullable().optional(),
});

export const driverUpdateSchema = driverCreateSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, { message: 'ไม่มีข้อมูลที่ต้องการแก้ไข' });

export const bookingCancelSchema = z.object({
  bookingCode: z.string().trim().min(3, 'ไม่พบรหัสการจอง').max(40),
  phone: z.string().trim().min(9, 'กรุณากรอกเบอร์โทรศัพท์ที่ใช้จองให้ครบถ้วน').max(15),
});

/** ───────────── บันทึกรับ-คืนรถโดยผู้ขอใช้รถ ───────────── */
export const userInspectionSchema = z
  .object({
    action: z.enum(['checkout', 'checkin']),
    startMileage: z
      .number({ invalid_type_error: 'เลขไมล์ก่อนใช้ต้องเป็นตัวเลข' })
      .int('เลขไมล์ก่อนใช้ต้องเป็นจำนวนเต็ม')
      .min(0, 'เลขไมล์ต้องไม่ติดลบ')
      .max(9_999_999, 'เลขไมล์มากเกินไป')
      .nullable()
      .optional(),
    endMileage: z
      .number({ invalid_type_error: 'เลขไมล์หลังใช้ต้องเป็นตัวเลข' })
      .int('เลขไมล์หลังใช้ต้องเป็นจำนวนเต็ม')
      .min(0, 'เลขไมล์ต้องไม่ติดลบ')
      .max(9_999_999, 'เลขไมล์มากเกินไป')
      .nullable()
      .optional(),
    fuelLevel: z
      .enum(FUEL_LEVELS, { errorMap: () => ({ message: 'กรุณาเลือกระดับน้ำมันให้ถูกต้อง' }) })
      .nullable()
      .optional(),
    note: z.string().trim().max(500, 'หมายเหตุสภาพรถยาวเกินไป').nullable().optional(),
    photoUrl: z
      .string()
      .trim()
      .max(500, 'URL รูปถ่ายสภาพรถยาวเกินไป')
      .refine((value) => isAllowedImageUrl(value), 'URL รูปถ่ายสภาพรถไม่ถูกต้อง')
      .nullable()
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (data.action === 'checkout' && (data.startMileage === undefined || data.startMileage === null)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['startMileage'],
        message: 'กรุณากรอกเลขไมล์ก่อนใช้รถ',
      });
    }
    if (data.action === 'checkin' && (data.endMileage === undefined || data.endMileage === null)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['endMileage'],
        message: 'กรุณากรอกเลขไมล์หลังใช้รถ',
      });
    }
    if (
      data.startMileage !== undefined &&
      data.startMileage !== null &&
      data.endMileage !== undefined &&
      data.endMileage !== null &&
      data.endMileage < data.startMileage
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['endMileage'],
        message: 'เลขไมล์หลังใช้ต้องมากกว่าหรือเท่ากับเลขไมล์ก่อนใช้',
      });
    }
  });

/** ───────────── การซ่อมบำรุง ───────────── */
export const maintenanceCreateSchema = z.object({
  vehicleId: z.string().trim().min(1, 'กรุณาเลือกรถที่ต้องการแจ้งซ่อม'),
  issueTitle: z.string().trim().min(2, 'กรุณาระบุหัวข้อการซ่อม').max(150, 'หัวข้อการซ่อมยาวเกินไป'),
  description: z.string().trim().min(5, 'กรุณาอธิบายอาการหรือรายละเอียดการซ่อม').max(1000, 'รายละเอียดยาวเกินไป'),
  cost: z
    .number({ invalid_type_error: 'ค่าใช้จ่ายต้องเป็นตัวเลข' })
    .min(0, 'ค่าใช้จ่ายต้องไม่ติดลบ')
    .max(10_000_000, 'ค่าใช้จ่ายสูงเกินไป')
    .nullable()
    .optional(),
});

export const maintenanceResolveSchema = z.object({
  cost: z
    .number({ invalid_type_error: 'ค่าใช้จ่ายต้องเป็นตัวเลข' })
    .min(0, 'ค่าใช้จ่ายต้องไม่ติดลบ')
    .max(10_000_000, 'ค่าใช้จ่ายสูงเกินไป')
    .nullable()
    .optional(),
  resetServiceMileage: z.boolean().optional().default(false),
});

export { BOOKING_STATUSES };
