import { Router, type IRouter } from "express";
import { and, eq, gte, ne } from "drizzle-orm";
import {
  db,
  densitiesTable,
  inventoryTable,
  ordersTable,
  tentSizesTable,
} from "@workspace/db";
import {
  GetAdminInventoryResponse,
  UpdateAdminDensityBody,
  UpdateAdminDensityParams,
  UpdateAdminDensityResponse,
  UpdateAdminInventoryBody,
  UpdateAdminInventoryResponse,
} from "@workspace/api-zod";
import { tarpArea, tarpPrice } from "../../lib/pricing";
import { LOW_STOCK_THRESHOLD, stockKey } from "../../lib/stock";
import { loadDensities, periodStart } from "./shared";

const router: IRouter = Router();

export async function buildInventory() {
  const densities = await loadDensities();
  const sizes = (
    await db.select().from(tentSizesTable).where(eq(tentSizesTable.active, true))
  ).sort((a, b) => a.width * a.length - b.width * b.length);
  const stockRows = await db.select().from(inventoryTable);
  const stock = new Map(stockRows.map((r) => [stockKey(r.sizeId, r.densityGrams), r.stockQty]));

  const recent = await db
    .select({ items: ordersTable.items })
    .from(ordersTable)
    .where(and(gte(ordersTable.createdAt, periodStart(30)), ne(ordersTable.status, "cancelled")));
  const sold = new Map<string, number>();
  for (const o of recent) {
    for (const i of o.items) {
      const k = stockKey(i.sizeId, i.densityGrams);
      sold.set(k, (sold.get(k) ?? 0) + i.quantity);
    }
  }

  const items = sizes.flatMap((s) =>
    densities.map((d) => {
      const area = tarpArea(s.width, s.length);
      const qty = stock.get(stockKey(s.id, d.grams)) ?? null;
      return {
        sizeId: s.id,
        width: s.width,
        length: s.length,
        area,
        densityGrams: d.grams,
        stockQty: qty,
        salePrice: tarpPrice(s.width, s.length, d.pricePerM2),
        costPrice: d.costPerM2 != null ? Math.round(d.costPerM2 * area) : null,
        soldLast30: sold.get(stockKey(s.id, d.grams)) ?? 0,
      };
    }),
  );

  const tracked = items.filter((i) => i.stockQty != null);
  const units = tracked.reduce((a, i) => a + i.stockQty!, 0);
  const valueSale = tracked.reduce((a, i) => a + i.stockQty! * i.salePrice, 0);
  const costKnown = tracked.every((i) => i.costPrice != null);
  const valueCost = costKnown
    ? tracked.reduce((a, i) => a + i.stockQty! * i.costPrice!, 0)
    : null;

  return {
    items,
    totals: {
      units,
      valueSale: Math.round(valueSale),
      valueCost: valueCost != null ? Math.round(valueCost) : null,
      potentialProfit: valueCost != null ? Math.round(valueSale - valueCost) : null,
      trackedCount: tracked.length,
      lowStockCount: tracked.filter((i) => i.stockQty! > 0 && i.stockQty! <= LOW_STOCK_THRESHOLD).length,
      outOfStockCount: tracked.filter((i) => i.stockQty === 0).length,
      areaM2: Math.round(tracked.reduce((a, i) => a + i.stockQty! * i.area, 0) * 10) / 10,
    },
    densities: densities.map((d) => ({
      grams: d.grams,
      title: d.title,
      pricePerM2: d.pricePerM2,
      costPerM2: d.costPerM2,
    })),
  };
}

router.get("/admin/inventory", async (_req, res): Promise<void> => {
  res.json(GetAdminInventoryResponse.parse(await buildInventory()));
});

router.put("/admin/inventory", async (req, res): Promise<void> => {
  const parsed = UpdateAdminInventoryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Некоректні дані складу." });
    return;
  }
  const sizeIds = new Set((await db.select({ id: tentSizesTable.id }).from(tentSizesTable)).map((s) => s.id));
  const grams = new Set((await db.select({ g: densitiesTable.grams }).from(densitiesTable)).map((d) => d.g));
  const rows = parsed.data.items.filter((i) => sizeIds.has(i.sizeId) && grams.has(i.densityGrams));

  await db.transaction(async (tx) => {
    for (const r of rows) {
      await tx
        .insert(inventoryTable)
        .values({ sizeId: r.sizeId, densityGrams: r.densityGrams, stockQty: r.stockQty })
        .onConflictDoUpdate({
          target: [inventoryTable.sizeId, inventoryTable.densityGrams],
          set: { stockQty: r.stockQty },
        });
    }
  });
  req.log.info({ rows: rows.length }, "Inventory updated by owner");
  res.json(UpdateAdminInventoryResponse.parse(await buildInventory()));
});

router.patch("/admin/densities/:grams", async (req, res): Promise<void> => {
  const params = UpdateAdminDensityParams.safeParse(req.params);
  const body = UpdateAdminDensityBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: "Некоректні дані." });
    return;
  }
  const { pricePerM2, costPerM2 } = body.data;
  if (pricePerM2 === undefined && costPerM2 === undefined) {
    res.status(400).json({ error: "Немає змін для збереження." });
    return;
  }
  const [row] = await db
    .update(densitiesTable)
    .set({
      ...(pricePerM2 !== undefined ? { pricePerM2 } : {}),
      ...(costPerM2 !== undefined ? { costPerM2 } : {}),
    })
    .where(eq(densitiesTable.grams, params.data.grams))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Щільність не знайдено." });
    return;
  }
  req.log.info({ grams: row.grams, pricePerM2, costPerM2 }, "Density updated by owner");
  res.json(
    UpdateAdminDensityResponse.parse({
      grams: row.grams,
      title: row.title,
      pricePerM2: row.pricePerM2,
      costPerM2: row.costPerM2,
    }),
  );
});

export default router;
