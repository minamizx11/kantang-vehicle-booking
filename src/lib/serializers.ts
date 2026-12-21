import type { Booking, MaintenanceLog, User, Vehicle } from '@prisma/client';
import type {
  BookingStatus,
  BookingView,
  MaintenanceView,
  UserRole,
  UserType,
  UserView,
  VehicleGroup,
  VehicleStatus,
  VehicleSubType,
  VehicleView,
} from './types';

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
    status: vehicle.status as VehicleStatus,
    imageUrl: vehicle.imageUrl,
    note: vehicle.note,
    needDriverAvailable: vehicle.needDriverAvailable,
    createdAt: vehicle.createdAt.toISOString(),
    updatedAt: vehicle.updatedAt.toISOString(),
  };
}

export function serializeBooking(booking: Booking & { vehicle?: Vehicle | null }): BookingView {
  return {
    id: booking.id,
    bookingCode: booking.bookingCode,
    vehicleId: booking.vehicleId,
    userId: booking.userId,
    userType: (booking.userType as UserType | null) ?? null,
    requesterName: booking.requesterName,
    department: booking.department,
    phone: booking.phone,
    destination: booking.destination,
    purpose: booking.purpose,
    needDriver: booking.needDriver,
    startTime: booking.startTime.toISOString(),
    endTime: booking.endTime.toISOString(),
    status: booking.status as BookingStatus,
    adminNote: booking.adminNote,
    createdAt: booking.createdAt.toISOString(),
    updatedAt: booking.updatedAt.toISOString(),
    vehicle: booking.vehicle ? serializeVehicle(booking.vehicle) : undefined,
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
