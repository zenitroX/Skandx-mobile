// Maps the filter sheet's price slider (0..1) to rupees on a log scale, so ₹5 L and ₹5 Cr are
// both easy to reach with a thumb. Pure and worklet-safe: the slider calls it on the UI thread.

export const PRICE_MIN = 100_000; // ₹1 L
export const PRICE_MAX = 100_000_000; // ₹10 Cr

/** Slider position (0..1) to rupees, rounded to a friendly step. */
export function positionToPrice(position: number): number {
  'worklet';
  const p = Math.min(1, Math.max(0, position));
  const raw = PRICE_MIN * Math.pow(PRICE_MAX / PRICE_MIN, p);
  const step = raw >= 10_000_000 ? 1_000_000 : raw >= 1_000_000 ? 100_000 : 10_000;
  return Math.round(raw / step) * step;
}

/** Rupees to slider position (0..1). */
export function priceToPosition(price: number): number {
  'worklet';
  const clamped = Math.min(PRICE_MAX, Math.max(PRICE_MIN, price));
  return Math.log(clamped / PRICE_MIN) / Math.log(PRICE_MAX / PRICE_MIN);
}
