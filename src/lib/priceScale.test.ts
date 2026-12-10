import { PRICE_MAX, PRICE_MIN, positionToPrice, priceToPosition } from './priceScale';

describe('price slider scale', () => {
  it('maps the ends to the range limits', () => {
    expect(positionToPrice(0)).toBe(PRICE_MIN);
    expect(positionToPrice(1)).toBe(PRICE_MAX);
  });

  it('clamps out-of-range positions', () => {
    expect(positionToPrice(-0.5)).toBe(PRICE_MIN);
    expect(positionToPrice(2)).toBe(PRICE_MAX);
  });

  it('round-trips a price within one rounding step', () => {
    for (const price of [250_000, 4_500_000, 32_000_000]) {
      const back = positionToPrice(priceToPosition(price));
      expect(Math.abs(back - price) / price).toBeLessThan(0.05);
    }
  });

  it('is monotonic', () => {
    let last = 0;
    for (let i = 0; i <= 100; i++) {
      const v = positionToPrice(i / 100);
      expect(v).toBeGreaterThanOrEqual(last);
      last = v;
    }
  });
});
