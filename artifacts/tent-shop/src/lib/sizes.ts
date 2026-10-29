import { fmtM } from './cart';

/** URL slug for a size page. Must match sizeSlug() in the API (routes/seo.ts). */
export const sizeSlug = (w: number, l: number) => `${String(w).replace('.', '-')}x${String(l).replace('.', '-')}`;
export const sizePath = (w: number, l: number) => `/tent/${sizeSlug(w, l)}`;
export const dims = (w: number, l: number) => `${fmtM(w)}×${fmtM(l)} м`;

/** Approximate weight from nominal density, kg. */
export const weightKg = (area: number, grams: number) => Math.round(((area * grams) / 1000) * 10) / 10;

/** Typical jobs for a tarp of this area — used for page copy. */
export function usesFor(area: number): string[] {
  if (area < 15) return ['Садові меблі на зиму', 'Мотоблок, генератор, квадроцикл', 'Невелика поленниця дров', 'Легковий причіп', 'Пісок, щебінь, цемент'];
  if (area < 40) return ['Кузов пікапа чи причіп', 'Поленниця дров на зиму', 'Будматеріали на майданчику', 'Човен або мотоцикл', 'Навіс над столом чи мангалом'];
  if (area < 100) return ['Тюки сіна й соломи', 'Дах під час ремонту покрівлі', 'Трактор і сільгосптехніка', 'Тимчасовий навіс над авто', 'Пиломатеріали та утеплювач'];
  return ['Скирти сіна й соломи', 'Покрівля будинку чи складу під час ремонту', 'Будмайданчик і великі штабелі', 'Зерно, урожай, корми', 'Великі навіси та укриття'];
}

type SizeLike = { width: number; length: number; area: number; prices: { densityGrams: number; price: number; available: boolean }[] };

/** Search title + description for a size page (also used by the SEO+ snippet preview). */
export function sizeSeo(s: SizeLike) {
  const d = dims(s.width, s.length);
  const inStock = s.prices.filter((p) => p.available);
  const minPrice = Math.min(...(inStock.length ? inStock : s.prices).map((p) => p.price));
  const priceList = s.prices.map((p) => `${p.densityGrams} г/м² — ${p.price.toLocaleString('uk-UA')} грн`).join(', ');
  return {
    title: `Тент ${d} купити — брезент від ${minPrice} грн | PLANDEKA`,
    description: `Тент (брезент, тентове полотно) ${d}, ${fmtM(s.area)} м², з люверсами — для накриття або навісу. ${priceList}. Доставка Новою Поштою по Україні.`,
  };
}
