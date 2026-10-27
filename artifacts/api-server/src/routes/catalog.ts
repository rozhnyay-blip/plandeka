import { Router, type IRouter } from "express";
import { asc, count, eq } from "drizzle-orm";
import { db, densitiesTable, ordersTable, tentSizesTable } from "@workspace/db";
import {
  GetCatalogResponse,
  GetCatalogSummaryResponse,
} from "@workspace/api-zod";
import { tarpArea, tarpPrice } from "../lib/pricing";
import { LOW_STOCK_THRESHOLD, loadStockMap, stockKey } from "../lib/stock";

const router: IRouter = Router();

export async function loadCatalog() {
  const densities = await db
    .select()
    .from(densitiesTable)
    .orderBy(asc(densitiesTable.sortOrder), asc(densitiesTable.grams));
  const sizes = await db
    .select()
    .from(tentSizesTable)
    .where(eq(tentSizesTable.active, true));

  sizes.sort((a, b) => a.width * a.length - b.width * b.length);
  const stock = await loadStockMap();

  return {
    densities: densities.map((d) => ({
      grams: d.grams,
      pricePerM2: d.pricePerM2,
      title: d.title,
      description: d.description,
    })),
    sizes: sizes.map((s) => ({
      id: s.id,
      width: s.width,
      length: s.length,
      area: tarpArea(s.width, s.length),
      popular: s.popular,
      prices: densities.map((d) => {
        const qty = stock.get(stockKey(s.id, d.grams));
        return {
          densityGrams: d.grams,
          price: tarpPrice(s.width, s.length, d.pricePerM2),
          available: qty === undefined || qty > 0,
          stockLeft:
            qty !== undefined && qty > 0 && qty <= LOW_STOCK_THRESHOLD ? qty : null,
        };
      }),
    })),
  };
}

router.get("/catalog", async (_req, res): Promise<void> => {
  const catalog = await loadCatalog();
  res.json(GetCatalogResponse.parse(catalog));
});

router.get("/catalog/summary", async (_req, res): Promise<void> => {
  const catalog = await loadCatalog();
  const [{ value: ordersCount }] = await db
    .select({ value: count() })
    .from(ordersTable);

  const allPrices = catalog.sizes.flatMap((s) => s.prices.map((p) => p.price));
  const summary = {
    sizesCount: catalog.sizes.length,
    minPrice: allPrices.length ? Math.min(...allPrices) : 0,
    maxArea: catalog.sizes.length
      ? Math.max(...catalog.sizes.map((s) => s.area))
      : 0,
    minPricePerM2: catalog.densities.length
      ? Math.min(...catalog.densities.map((d) => d.pricePerM2))
      : 0,
    ordersCount,
  };
  res.json(GetCatalogSummaryResponse.parse(summary));
});

export default router;
