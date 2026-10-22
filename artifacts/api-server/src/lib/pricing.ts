/** Price of a tarp in UAH: area × price per m², rounded to whole hryvnias. */
export function tarpPrice(width: number, length: number, pricePerM2: number): number {
  return Math.round(width * length * pricePerM2);
}

export function tarpArea(width: number, length: number): number {
  return Math.round(width * length * 100) / 100;
}
