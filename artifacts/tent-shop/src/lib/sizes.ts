import { fmtM } from './cart';

// URL rules are shared with the API server (sitemap, server-rendered tags),
// so a size page can never be linked under one slug and served under another.
export { densityPath, sizePath, sizeSlug } from '@workspace/seo-content';

export const dims = (w: number, l: number) => `${fmtM(w)}×${fmtM(l)} м`;

/** Approximate weight from nominal density, kg. */
export const weightKg = (area: number, grams: number) => Math.round(((area * grams) / 1000) * 10) / 10;
