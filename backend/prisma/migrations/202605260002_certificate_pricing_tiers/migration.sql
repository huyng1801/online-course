CREATE TABLE IF NOT EXISTS "CertificatePricingTier" (
  "id" TEXT NOT NULL,
  "tier" "CertificateTier" NOT NULL,
  "label" VARCHAR(160) NOT NULL,
  "price" DECIMAL(10,2) NOT NULL,
  "currency" VARCHAR(8) NOT NULL DEFAULT 'VND',
  "features" JSONB NOT NULL,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CertificatePricingTier_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "CertificatePricingTier_tier_key" ON "CertificatePricingTier"("tier");
CREATE INDEX IF NOT EXISTS "CertificatePricingTier_isActive_idx" ON "CertificatePricingTier"("isActive");
CREATE INDEX IF NOT EXISTS "CertificatePricingTier_sortOrder_idx" ON "CertificatePricingTier"("sortOrder");

INSERT INTO "CertificatePricingTier" ("tier", "label", "price", "currency", "features", "sortOrder", "isActive")
VALUES
  ('STANDARD', 'Standard NFT Certificate', 99000, 'VND', '["Soulbound NFT", "Public verification page", "Blockchain hash anchoring"]'::jsonb, 1, true),
  ('PRO', 'Pro NFT Certificate', 199000, 'VND', '["Soulbound NFT", "Public verification page", "Priority metadata + proof package"]'::jsonb, 2, true),
  ('EMPLOYER_VERIFY', 'Employer Verify NFT Certificate', 299000, 'VND', '["Soulbound NFT", "Public verification page", "Employer verification proof (signed)"]'::jsonb, 3, true)
ON CONFLICT ("tier") DO NOTHING;
