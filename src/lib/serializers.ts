import type { Booking, BookingPolicy, Driver, MaintenanceLog, User, Vehicle } from '@prisma/client';
import type {
  BookingPolicyView,
  BookingStatus,
  BookingView,
  DriverView,
  FuelLevel,
  MaintenanceView,
  UserRole,
  UserType,
  UserView,
  VehicleGroup,
  VehicleStatus,
  VehicleSubType,
  VehicleView,
} from './types';

export function serializeBookingPolicy(policy: BookingPolicy): BookingPolicyView {
  return {
    id: policy.id,
    studentCanBookCar: policy.studentCanBookCar,
    studentRequireAdvisor: policy.studentRequireAdvisor,
    maxAdvanceBookingDays: policy.maxAdvanceBookingDays,
    maxBookingDurationHours: policy.maxBookingDurationHours,
    expiryAlertDays: policy.expiryAlertDays,
    updatedAt: policy.updatedAt.toISOString(),
  };
}

export function serializeDriver(
  driver: Driver & { _count?: { bookings?: number } },
  extra?: {
    bookingCount?: number;
    activeBookingCount?: number;
    isAvailable?: boolean;
    conflictBookingCode?: string | null;
  },
): DriverView {
  return {
    id: driver.id,
    code: driver.code,
    fullName: driver.fullName,
    phone: driver.phone,
    licenseNo: driver.licenseNo,
    licenseType: driver.licenseType,
    isActive: driver.isActive,
    note: driver.note,
    createdAt: driver.createdAt.toISOString(),
    updatedAt: driver.updatedAt.toISOString(),
    bookingCount: extra?.bookingCount ?? driver._count?.bookings,
    activeBookingCount: extra?.activeBookingCount,
    isAvailable: extra?.isAvailable,
    conflictBookingCode: extra?.conflictBookingCode,
  };
}

export function serializeVehicle(vehicle: Vehicle): VehicleView {
  return {
    id: vehicle.id,
    code: vehicle.code,
    name: vehicle.name,
    brand: vehicle.brand,
    model: vehicle.model,
    plateNumber: vehicle.plateNumber,
    group: vehicle.group as VehicleGroup,
    subType: vehicle.subType as VehicleSubType,
    seats: vehicle.seats,
    transmission: vehicle.transmission,
    fuelType: vehicle.fuelType,
    cc: vehicle.cc,
    helmets: vehicle.helmets,
    mileage: vehicle.mileage,
    serviceIntervalKm: vehicle.serviceIntervalKm,
    lastServiceMileage: vehicle.lastServiceMileage,
    taxExpiryDate: vehicle.taxExpiryDate ? vehicle.taxExpiryDate.toISOString() : null,
    actExpiryDate: vehicle.actExpiryDate ? vehicle.actExpiryDate.toISOString() : null,
    insuranceExpiryDate: vehicle.insuranceExpiryDate
      ? vehicle.insuranceExpiryDate.toISOString()
      : null,
    insuranceProvider: vehicle.insuranceProvider,
    status: vehicle.status as VehicleStatus,
    imageUrl: vehicle.imageUrl,
    note: vehicle.note,
    needDriverAvailable: vehicle.needDriverAvailable,
    createdAt: vehicle.createdAt.toISOString(),
    updatedAt: vehicle.updatedAt.toISOString(),
  };
}

export function serializeBooking(
  booking: Booking & { vehicle?: Vehicle | null; driver?: Driver | null },
): BookingView {
  return {
    id: booking.id,
    bookingCode: booking.bookingCode,
    vehicleId: booking.vehicleId,
    userId: booking.userId,
    driverId: booking.driverId,
    userType: (booking.userType as UserType | null) ?? null,
    requesterName: booking.requesterName,
    department: booking.department,
    phone: booking.phone,
    advisorName: booking.advisorName,
    destination: booking.destination,
    purpose: booking.purpose,
    needDriver: booking.needDriver,
    startTime: booking.startTime.toISOString(),
    endTime: booking.endTime.toISOString(),
    status: booking.status as BookingStatus,
    adminNote: booking.adminNote,
    startMileage: booking.startMileage,
    endMileage: booking.endMileage,
    distanceKm: booking.distanceKm,
    checkoutFuelLevel: (booking.checkoutFuelLevel as FuelLevel | null) ?? null,
    checkinFuelLevel: (booking.checkinFuelLevel as FuelLevel | null) ?? null,
    fuelCost: booking.fuelCost,
    checkoutNote: booking.checkoutNote,
    checkinNote: booking.checkinNote,
    checkoutPhotoUrl: booking.checkoutPhotoUrl,
    checkinPhotoUrl: booking.checkinPhotoUrl,
    checkedOutAt: booking.checkedOutAt ? booking.checkedOutAt.toISOString() : null,
    checkedInAt: booking.checkedInAt ? booking.checkedInAt.toISOString() : null,
    createdAt: booking.createdAt.toISOString(),
    updatedAt: booking.updatedAt.toISOString(),
    vehicle: booking.vehicle ? serializeVehicle(booking.vehicle) : undefined,
    driver: booking.driver ? serializeDriver(booking.driver) : booking.driver === null ? null : undefined,
  };
}

/** แปลงข้อมูลผู้ใช้สำหรับหน้าจัดการหลังบ้าน (ตัด passwordHash ออกเสมอ) */
export function serializeUser(
  user: User & { _count?: { bookings?: number } },
  bookingCount?: number,
): UserView {
  return {
    id: user.id,
    username: user.username,
    fullName: user.fullName,
    phone: user.phone,
    email: user.email,
    role: user.role as UserRole,
    userType: user.userType as UserType,
    isActive: user.isActive,
    department: user.department,
    studentCode: user.studentCode,
    educationLevel: user.educationLevel,
    employeeCode: user.employeeCode,
    position: user.position,
    organization: user.organization,
    expertise: user.expertise,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
    bookingCount: bookingCount ?? user._count?.bookings,
  };
}

export function serializeMaintenance(
  log: MaintenanceLog & { vehicle?: Vehicle | null },
): MaintenanceView {
  return {
    id: log.id,
    vehicleId: log.vehicleId,
    issueTitle: log.issueTitle,
    description: log.description,
    cost: log.cost,
    startedAt: log.startedAt.toISOString(),
    completedAt: log.completedAt ? log.completedAt.toISOString() : null,
    isResolved: log.isResolved,
    createdAt: log.createdAt.toISOString(),
    updatedAt: log.updatedAt.toISOString(),
    vehicle: log.vehicle ? serializeVehicle(log.vehicle) : undefined,
  };
}
