import { and, eq, isNotNull, sql } from "drizzle-orm";
import { db, inventoryTable, type StockMove, type StoredOrderItem } from "@workspace/db";

export const LOW_STOCK_THRESHOLD = 5;

export const stockKey = (sizeId: number, grams: number) => `${sizeId}:${grams}`;

/** Map of "sizeId:grams" → stock quantity (only tracked rows). */
export async function loadStockMap(): Promise<Map<string, number>> {
  const rows = await db
    .select()
    .from(inventoryTable)
    .where(isNotNull(inventoryTable.stockQty));
  return new Map(rows.map((r) => [stockKey(r.sizeId, r.densityGrams), r.stockQty!]));
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export class OutOfStockError extends Error {
  constructor(
    public item: StoredOrderItem,
    public left: number,
  ) {
    super("out of stock");
  }
}

/**
 * Deduct tracked stock for an order; throws OutOfStockError if not enough
 * (strict). Returns what was actually taken so a cancel can return exactly that.
 */
export async function deductStock(
  tx: Tx,
  items: StoredOrderItem[],
  strict: boolean,
): Promise<StockMove[]> {
  const moves: StockMove[] = [];
  for (const item of items) {
    const where = and(
      eq(inventoryTable.sizeId, item.sizeId),
      eq(inventoryTable.densityGrams, item.densityGrams),
      isNotNull(inventoryTable.stockQty),
    );
    const [row] = await tx.select().from(inventoryTable).where(where).for("update");
    if (!row || row.stockQty == null) continue;
    if (strict && row.stockQty < item.quantity) {
      throw new OutOfStockError(item, row.stockQty);
    }
    const taken = Math.min(row.stockQty, item.quantity);
    if (taken <= 0) continue;
    await tx
      .update(inventoryTable)
      .set({ stockQty: sql`${inventoryTable.stockQty} - ${taken}` })
      .where(where);
    moves.push({ sizeId: item.sizeId, densityGrams: item.densityGrams, quantity: taken });
  }
  return moves;
}

/** Return stock taken by an order (only rows that are still tracked). */
export async function restoreStock(tx: Tx, moves: StockMove[]) {
  for (const item of moves) {
    await tx
      .update(inventoryTable)
      .set({ stockQty: sql`${inventoryTable.stockQty} + ${item.quantity}` })
      .where(
        and(
          eq(inventoryTable.sizeId, item.sizeId),
          eq(inventoryTable.densityGrams, item.densityGrams),
          isNotNull(inventoryTable.stockQty),
        ),
      );
  }
}
