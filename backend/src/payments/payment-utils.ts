import { Prisma } from '@prisma/client';

export const PLATFORM_COMMISSION_RATE = 0.2;

export function toDecimal(value: Prisma.Decimal | number | string): Prisma.Decimal {
  if (value instanceof Prisma.Decimal) return value;
  return new Prisma.Decimal(value);
}

export function calculateRevenueSplit(value: Prisma.Decimal | number | string) {
  const gross = toDecimal(value);
  const grossNumber = Number(gross.toString());
  const platformFeeNumber = Math.round(grossNumber * PLATFORM_COMMISSION_RATE);
  const instructorRevenueNumber = grossNumber - platformFeeNumber;

  return {
    grossAmount: gross,
    platformFeeAmount: new Prisma.Decimal(platformFeeNumber),
    instructorRevenueAmount: new Prisma.Decimal(instructorRevenueNumber),
  };
}
