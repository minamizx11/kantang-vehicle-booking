-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "checkedInAt" TIMESTAMP(3),
ADD COLUMN     "checkedOutAt" TIMESTAMP(3),
ADD COLUMN     "checkinFuelLevel" TEXT,
ADD COLUMN     "checkinNote" TEXT,
ADD COLUMN     "checkoutFuelLevel" TEXT,
ADD COLUMN     "checkoutNote" TEXT,
ADD COLUMN     "distanceKm" INTEGER,
ADD COLUMN     "driverId" TEXT,
ADD COLUMN     "endMileage" INTEGER,
ADD COLUMN     "fuelCost" DOUBLE PRECISION,
ADD COLUMN     "startMileage" INTEGER;

-- AlterTable
ALTER TABLE "Vehicle" ADD COLUMN     "lastServiceMileage" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "serviceIntervalKm" INTEGER NOT NULL DEFAULT 5000;

-- CreateTable
CREATE TABLE "Driver" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "licenseNo" TEXT,
    "licenseType" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Driver_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Driver_code_key" ON "Driver"("code");

-- CreateIndex
CREATE INDEX "Driver_isActive_idx" ON "Driver"("isActive");

-- CreateIndex
CREATE INDEX "Driver_fullName_idx" ON "Driver"("fullName");

-- CreateIndex
CREATE INDEX "Booking_driverId_startTime_endTime_idx" ON "Booking"("driverId", "startTime", "endTime");

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "Driver"("id") ON DELETE SET NULL ON UPDATE CASCADE;
