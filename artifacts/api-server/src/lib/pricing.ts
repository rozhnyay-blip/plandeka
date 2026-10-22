/**
 * Approved small-size pricing: add a 144 UAH handling premium at 6 m²,
 * tapering linearly to zero at 15 m². The same premium applies to both
 * densities; from 15 m² onward the regular per-m² price is used.
 */
const SMALL_SIZE_PREMIUM_UAH = 144;
const MIN_SIZE_PREMIUM_AREA_M2 = 6;
const FULL_PRICE_AREA_M2 = 15;

export function tarpPrice(width: number, length: number, pricePerM2: number): number {
  const area = width * length;
  const basePrice = area * pricePerM2;
  const taper = Math.max(
    0,
    Math.min(
      1,
      (FULL_PRICE_AREA_M2 - area) /
        (FULL_PRICE_AREA_M2 - MIN_SIZE_PREMIUM_AREA_M2),
    ),
  );
  return Math.round(basePrice + SMALL_SIZE_PREMIUM_UAH * taper);
}

export function tarpArea(width: number, length: number): number {
  return Math.round(width * length * 100) / 100;
}
