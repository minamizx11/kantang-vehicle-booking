// Shared domain constants & DTO types (safe to import from both server and client components)

export const VEHICLE_GROUPS = ['CAR', 'MOTORCYCLE'] as const;
export type VehicleGroup = (typeof VEHICLE_GROUPS)[number];

export const VEHICLE_SUBTYPES = ['VAN', 'SEDAN', 'PICKUP', 'SUV', 'UNDERBONE', 'SCOOTER'] as const;
export type VehicleSubType = (typeof VEHICLE_SUBTYPES)[number];

export const VEHICLE_STATUSES = ['AVAILABLE', 'IN_USE', 'MAINTENANCE'] as const;
export type VehicleStatus = (typeof VEHICLE_STATUSES)[number];

export const BOOKING_STATUSES = [
  'PENDING',
  'APPROVED',
  'IN_PROGRESS',
  'COMPLETED',
  'REJECTED',
  'CANCELLED',
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const FUEL_LEVELS = ['FULL', 'THREE_QUARTERS', 'HALF', 'QUARTER', 'LOW'] as const;
export type FuelLevel = (typeof FUEL_LEVELS)[number];

export const SERVICE_ALERT_STATUSES = ['OK', 'DUE_SOON', 'OVERDUE'] as const;
export type ServiceAlertStatus = (typeof SERVICE_ALERT_STATUSES)[number];

export const DOC_EXPIRY_STATUSES = ['VALID', 'EXPIRING_SOON', 'EXPIRED', 'UNSET'] as const;
export type DocExpiryStatus = (typeof DOC_EXPIRY_STATUSES)[number];

export interface BookingPolicyView {
  id: string;
  studentCanBookCar: boolean;
  studentRequireAdvisor: boolean;
  maxAdvanceBookingDays: number;
  maxBookingDurationHours: number;
  expiryAlertDays: number;
  updatedAt: string;
}

export type VehicleTypeFilter = 'all' | 'van' | 'car' | 'motorcycle';

export interface DriverView {
  id: string;
  code: string;
  fullName: string;
  phone: string;
  licenseNo: string | null;
  licenseType: string | null;
  isActive: boolean;
  note: string | null;
  createdAt: string;
  updatedAt: string;
  bookingCount?: number;
  activeBookingCount?: number;
  /** ใช้เมื่อส่งพารามิเตอร์ availableStart/availableEnd */
  isAvailable?: boolean;
  conflictBookingCode?: string | null;
}

export interface VehicleView {
  id: string;
  code: string;
  name: string;
  brand: string;
  model: string;
  plateNumber: string;
  group: VehicleGroup;
  subType: VehicleSubType;
  seats: number | null;
  transmission: string | null;
  fuelType: string | null;
  cc: number | null;
  helmets: number | null;
  mileage: number;
  serviceIntervalKm: number;
  lastServiceMileage: number;
  taxExpiryDate: string | null;
  actExpiryDate: string | null;
  insuranceExpiryDate: string | null;
  insuranceProvider: string | null;
  status: VehicleStatus;
  imageUrl: string | null;
  note: string | null;
  needDriverAvailable: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BookingView {
  id: string;
  bookingCode: string;
  vehicleId: string;
  userId: string | null;
  driverId: string | null;
  userType: UserType | null;
  requesterName: string;
  department: string;
  phone: string;
  advisorName: string | null;
  destination: string;
  purpose: string;
  needDriver: boolean;
  startTime: string;
  endTime: string;
  status: BookingStatus;
  adminNote: string | null;
  startMileage: number | null;
  endMileage: number | null;
  distanceKm: number | null;
  checkoutFuelLevel: FuelLevel | null;
  checkinFuelLevel: FuelLevel | null;
  fuelCost: number | null;
  checkoutNote: string | null;
  checkinNote: string | null;
  checkoutPhotoUrl: string | null;
  checkinPhotoUrl: string | null;
  checkedOutAt: string | null;
  checkedInAt: string | null;
  createdAt: string;
  updatedAt: string;
  vehicle?: VehicleView;
  driver?: DriverView | null;
}

export interface MaintenanceView {
  id: string;
  vehicleId: string;
  issueTitle: string;
  description: string;
  cost: number | null;
  startedAt: string;
  completedAt: string | null;
  isResolved: boolean;
  createdAt: string;
  updatedAt: string;
  vehicle?: VehicleView;
}

/** รายการจองแบบย่อที่ใช้ในตารางการใช้รถ */
export interface ScheduleBooking {
  id: string;
  bookingCode: string;
  vehicleId: string;
  driverId: string | null;
  driverName: string | null;
  requesterName: string;
  department: string;
  destination: string;
  startTime: string;
  endTime: string;
  status: BookingStatus;
}

export interface ScheduleDriverSummary {
  id: string;
  code: string;
  fullName: string;
  phone: string;
}

export interface ScheduleResponse {
  range: {
    start: string;
    days: number;
    dayKeys: string[];
  };
  vehicles: VehicleView[];
  drivers: ScheduleDriverSummary[];
  bookings: ScheduleBooking[];
}

export const USER_ROLES = ['USER', 'ADMIN'] as const;
export type UserRole = (typeof USER_ROLES)[number];

/** กลุ่มผู้ใช้งานทั้งหมดในระบบ (รวมผู้ดูแลระบบ) */
export const USER_TYPES = ['STUDENT', 'TEACHER', 'EXPERT', 'ADMIN'] as const;
export type UserType = (typeof USER_TYPES)[number];

/** กลุ่มผู้ใช้งานที่สมัครผ่านหน้า /register ได้ (ไม่รวมผู้ดูแลระบบ) */
export const REGISTERABLE_USER_TYPES = ['STUDENT', 'TEACHER', 'EXPERT'] as const;
export type RegisterableUserType = (typeof REGISTERABLE_USER_TYPES)[number];

/** ระดับการศึกษาของนักเรียน/นักศึกษา */
export const EDUCATION_LEVELS = ['ปวช.', 'ปวส.'] as const;
export type EducationLevel = (typeof EDUCATION_LEVELS)[number];

export function isUserType(value: unknown): value is UserType {
  return typeof value === 'string' && (USER_TYPES as readonly string[]).includes(value);
}

export interface SessionUser {
  id: string;
  username: string;
  fullName: string;
  role: UserRole;
  userType: UserType;
}

/** ข้อมูลผู้ใช้ที่ส่งให้ฟอร์มจองรถเพื่อ Auto-fill */
export interface BookingContact {
  fullName: string;
  department: string;
  phone: string;
  userType: UserType;
  email?: string | null;
  studentCode?: string | null;
  educationLevel?: string | null;
  employeeCode?: string | null;
  position?: string | null;
  organization?: string | null;
  expertise?: string | null;
}

/** ข้อมูลผู้ใช้งานสำหรับหน้าจัดการหลังบ้าน (ไม่ส่ง passwordHash ออกไป) */
export interface UserView {
  id: string;
  username: string;
  fullName: string;
  phone: string;
  email: string | null;
  role: UserRole;
  userType: UserType;
  isActive: boolean;
  department: string;
  studentCode: string | null;
  educationLevel: string | null;
  employeeCode: string | null;
  position: string | null;
  organization: string | null;
  expertise: string | null;
  createdAt: string;
  updatedAt: string;
  bookingCount?: number;
}

/** คงชื่อ type เดิมไว้เพื่อความเข้ากันได้กับคอมโพเนนต์ฝั่งผู้ดูแล */
export type AdminSession = SessionUser;

export const VEHICLE_TYPE_TABS: ReadonlyArray<{ value: VehicleTypeFilter; label: string }> = [
  { value: 'all', label: 'ทั้งหมด' },
  { value: 'van', label: 'รถตู้' },
  { value: 'car', label: 'รถยนต์' },
  { value: 'motorcycle', label: 'รถมอเตอร์ไซค์' },
];
