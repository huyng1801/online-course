-- Marketplace + NFT certificate v1
DO $$
BEGIN
  CREATE TYPE "PaymentType" AS ENUM ('COURSE_PURCHASE', 'CERTIFICATE_NFT');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END$$;

DO $$
BEGIN
  CREATE TYPE "CertificateTier" AS ENUM ('STANDARD', 'PRO', 'EMPLOYER_VERIFY');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END$$;

ALTER TABLE "Payment"
  ADD COLUMN IF NOT EXISTS "grossAmount" DECIMAL(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "platformFeeAmount" DECIMAL(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "instructorRevenueAmount" DECIMAL(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "paymentType" "PaymentType" NOT NULL DEFAULT 'COURSE_PURCHASE',
  ADD COLUMN IF NOT EXISTS "certificateTier" "CertificateTier",
  ADD COLUMN IF NOT EXISTS "walletAddress" VARCHAR(42),
  ADD COLUMN IF NOT EXISTS "nftTokenId" TEXT,
  ADD COLUMN IF NOT EXISTS "nftContractAddress" VARCHAR(42);

UPDATE "Payment"
SET
  "grossAmount" = "amount",
  "platformFeeAmount" = ROUND(("amount" * 0.20)::numeric, 2),
  "instructorRevenueAmount" = "amount" - ROUND(("amount" * 0.20)::numeric, 2),
  "currency" = 'VND'
WHERE "grossAmount" = 0 OR "platformFeeAmount" = 0 OR "instructorRevenueAmount" = 0 OR "currency" = 'USD';

ALTER TABLE "Certificate"
  ADD COLUMN IF NOT EXISTS "paymentId" TEXT,
  ADD COLUMN IF NOT EXISTS "tier" "CertificateTier",
  ADD COLUMN IF NOT EXISTS "walletAddress" VARCHAR(42),
  ADD COLUMN IF NOT EXISTS "tokenId" TEXT,
  ADD COLUMN IF NOT EXISTS "metadataUri" TEXT,
  ADD COLUMN IF NOT EXISTS "nftContractAddress" VARCHAR(42),
  ADD COLUMN IF NOT EXISTS "employerProofPayload" JSONB,
  ADD COLUMN IF NOT EXISTS "employerProofSignature" TEXT;

DO $$
BEGIN
  ALTER TABLE "Certificate"
    ADD CONSTRAINT "Certificate_paymentId_fkey"
    FOREIGN KEY ("paymentId") REFERENCES "Payment"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END$$;

CREATE UNIQUE INDEX IF NOT EXISTS "Certificate_paymentId_key" ON "Certificate"("paymentId");
CREATE INDEX IF NOT EXISTS "Payment_paymentType_idx" ON "Payment"("paymentType");
CREATE INDEX IF NOT EXISTS "Payment_userId_courseId_paymentType_idx" ON "Payment"("userId", "courseId", "paymentType");
