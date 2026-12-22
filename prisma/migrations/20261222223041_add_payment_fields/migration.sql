-- AlterTable
ALTER TABLE "Payment" ADD COLUMN     "currency" TEXT NOT NULL DEFAULT 'NGN',
ADD COLUMN     "transactionId" TEXT;

-- CreateIndex
CREATE INDEX "Payment_orderId_idx" ON "Payment"("orderId");
