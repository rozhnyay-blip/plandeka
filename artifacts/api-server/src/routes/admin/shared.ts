import { asc, inArray } from "drizzle-orm";
import {
  db,
  densitiesTable,
  tentSizesTable,
  visitSessionsTable,
  type OrderRow,
  type StoredOrderItem,
} from "@workspace/db";
import type { SizeLookup } from "../../lib/visitors";

export const DAY_MS = 86_400_000;

export function periodStart(days: number, now = new Date()): Date {
  if (days === 0) return new Date(0);
  return new Date(now.getTime() - days * DAY_MS);
}

export async function loadSizes(): Promise<SizeLookup> {
  const rows = await db.select().from(tentSizesTable);
  return new Map(rows.map((r) => [r.id, { width: r.width, length: r.length }]));
}

export async function loadDensities() {
  return db
    .select()
    .from(densitiesTable)
    .orderBy(asc(densitiesTable.sortOrder), asc(densitiesTable.grams));
}

export const isActive = (o: Pick<OrderRow, "status">) => o.status !== "cancelled";

/** Revenue minus purchase cost; null if a density in the orders has no cost set. */
export function estimateProfit(
  orders: OrderRow[],
  costByGrams: Map<number, number | null>,
): number | null {
  let profit = 0;
  for (const o of orders) {
    for (const item of o.items as StoredOrderItem[]) {
      const cost = costByGrams.get(item.densityGrams);
      if (cost == null) return null;
      profit += item.lineTotal - cost * item.area * item.quantity;
    }
  }
  return Math.round(profit);
}

export function toAdminOrderDto(
  row: OrderRow,
  extra: { source: string | null; customerOrdersCount: number },
) {
  return {
    orderNumber: row.orderNumber,
    customerName: row.customerName,
    phone: row.phone,
    city: row.city,
    novaPoshtaBranch: row.novaPoshtaBranch,
    paymentMethod: row.paymentMethod,
    paidAt: row.paidAt?.toISOString() ?? null,
    comment: row.comment,
    status: row.status,
    items: row.items,
    total: row.total,
    createdAt: row.createdAt.toISOString(),
    ownerNote: row.ownerNote,
    updatedAt: row.updatedAt.toISOString(),
    source: extra.source,
    customerOrdersCount: extra.customerOrdersCount,
  };
}

export const phoneKey = (phone: string) => phone.replace(/\D/g, "").slice(-9);

/** Attach traffic source + repeat-customer count to a list of orders. */
export async function enrichOrders(rows: OrderRow[], allOrders: OrderRow[]) {
  const sessionIds = rows.map((r) => r.sessionId).filter((v): v is string => !!v);
  const sessions = sessionIds.length
    ? await db
        .select({ id: visitSessionsTable.id, source: visitSessionsTable.source })
        .from(visitSessionsTable)
        .where(inArray(visitSessionsTable.id, sessionIds))
    : [];
  const sourceById = new Map(sessions.map((s) => [s.id, s.source]));
  const perPhone = new Map<string, number>();
  for (const o of allOrders) {
    const k = phoneKey(o.phone);
    perPhone.set(k, (perPhone.get(k) ?? 0) + 1);
  }
  return rows.map((r) =>
    toAdminOrderDto(r, {
      source: r.sessionId ? (sourceById.get(r.sessionId) ?? null) : null,
      customerOrdersCount: perPhone.get(phoneKey(r.phone)) ?? 1,
    }),
  );
}
