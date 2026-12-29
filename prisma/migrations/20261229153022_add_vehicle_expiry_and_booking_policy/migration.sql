-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "advisorName" TEXT;

-- AlterTable
ALTER TABLE "Vehicle" ADD COLUMN     "actExpiryDate" TIMESTAMP(3),
ADD COLUMN     "insuranceExpiryDate" TIMESTAMP(3),
ADD COLUMN     "insuranceProvider" TEXT,
ADD COLUMN     "taxExpiryDate" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "BookingPolicy" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "studentCanBookCar" BOOLEAN NOT NULL DEFAULT false,
    "studentRequireAdvisor" BOOLEAN NOT NULL DEFAULT true,
    "maxAdvanceBookingDays" INTEGER NOT NULL DEFAULT 30,
    "maxBookingDurationHours" INTEGER NOT NULL DEFAULT 72,
    "expiryAlertDays" INTEGER NOT NULL DEFAULT 30,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BookingPolicy_pkey" PRIMARY KEY ("id")
);
