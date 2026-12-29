-- AlterTable
ALTER TABLE "bookings" ADD COLUMN     "policyAcceptedAt" TIMESTAMP(3),
ADD COLUMN     "policyVersion" TEXT;
