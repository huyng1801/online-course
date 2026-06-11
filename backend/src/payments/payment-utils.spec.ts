import { calculateRevenueSplit } from './payment-utils';

describe('calculateRevenueSplit', () => {
  it('calculates 20/80 split for marketplace payments', () => {
    const split = calculateRevenueSplit(299000);

    expect(split.grossAmount.toString()).toBe('299000');
    expect(split.platformFeeAmount.toString()).toBe('59800');
    expect(split.instructorRevenueAmount.toString()).toBe('239200');
  });

  it('handles free amounts without precision issues', () => {
    const split = calculateRevenueSplit(0);

    expect(split.grossAmount.toString()).toBe('0');
    expect(split.platformFeeAmount.toString()).toBe('0');
    expect(split.instructorRevenueAmount.toString()).toBe('0');
  });
});
