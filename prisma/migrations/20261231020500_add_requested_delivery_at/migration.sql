ALTER TABLE "Order"
ADD COLUMN "requestedDeliveryAt" TIMESTAMP(3);

UPDATE "Order"
SET "requestedDeliveryAt" = "createdAt" + INTERVAL '30 minutes'
WHERE "requestedDeliveryAt" IS NULL;

ALTER TABLE "Order"
ALTER COLUMN "requestedDeliveryAt" SET NOT NULL;
