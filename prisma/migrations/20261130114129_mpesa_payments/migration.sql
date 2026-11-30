-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "adminNote" TEXT,
ADD COLUMN     "deliveryPaid" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "reservedUntil" TIMESTAMP(3),
ALTER COLUMN "deliveryFee" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Payment" ADD COLUMN     "isTest" BOOLEAN NOT NULL DEFAULT false,
ALTER COLUMN "orderId" DROP NOT NULL;

