import { integer, pgTable, primaryKey } from "drizzle-orm/pg-core";

/** Stock per size × density. stockQty null = not tracked (always on sale). */
export const inventoryTable = pgTable(
  "inventory",
  {
    sizeId: integer("size_id").notNull(),
    densityGrams: integer("density_grams").notNull(),
    stockQty: integer("stock_qty"),
  },
  (t) => [primaryKey({ columns: [t.sizeId, t.densityGrams] })],
);

export type InventoryRow = typeof inventoryTable.$inferSelect;
