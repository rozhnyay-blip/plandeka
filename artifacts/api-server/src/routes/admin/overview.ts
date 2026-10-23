import { Router, type IRouter } from "express";
import { and, count, countDistinct, eq, gte, lt } from "drizzle-orm";
import {
  db,
  ordersTable,
  visitEventsTable,
  visitSessionsTable,
  type OrderRow,
} from "@workspace/db";
import {
  GetAdminOverviewQueryParams,
  GetAdminOverviewResponse,
} from "@workspace/api-zod";
import { kyivDateRange, kyivParts } from "../../lib/visitors";
import { buildInventory } from "./inventory";
import { DAY_MS, estimateProfit, isActive, loadDensities, periodStart } from "./shared";

const router: IRouter = Router();

const STATUSES = ["new", "confirmed", "shipped", "completed", "cancelled"] as const;

async function distinctVisitors(from: Date, to: Date): Promise<number> {
  const [{ value }] = await db
    .select({ value: countDistinct(visitSessionsTable.visitorId) })
    .from(visitSessionsTable)
    .where(and(gte(visitSessionsTable.startedAt, from), lt(visitSessionsTable.startedAt, to)));
  return value;
}

export async function dailySeries(days: number, orders: OrderRow[], now: Date) {
  const since = periodStart(days, now);
  const sessions = await db
    .select({ visitorId: visitSessionsTable.visitorId, startedAt: visitSessionsTable.startedAt })
    .from(visitSessionsTable)
    .where(gte(visitSessionsTable.startedAt, since));
  // For all-time charts, start with the earliest recorded activity, not 1970.
  const firstOrder = orders.reduce((first, o) => Math.min(first, o.createdAt.getTime()), now.getTime());
  const firstActivity = sessions.reduce((first, s) => Math.min(first, s.startedAt.getTime()), firstOrder);
  const chartDays = days === 0 ? Math.floor((now.getTime() - firstActivity) / DAY_MS) + 1 : days;
  const range = kyivDateRange(chartDays, now);
  const byDate = new Map(
    range.map((d) => [d, { date: d, revenue: 0, orders: 0, visitors: new Set<string>() }]),
  );
  for (const o of orders) {
    const b = byDate.get(kyivParts(o.createdAt).date);
    if (b && isActive(o)) {
      b.revenue += o.total;
      b.orders += 1;
    }
  }
  for (const s of sessions) byDate.get(kyivParts(s.startedAt).date)?.visitors.add(s.visitorId);
  return [...byDate.values()].map((b) => ({
    date: b.date,
    revenue: Math.round(b.revenue),
    orders: b.orders,
    visitors: b.visitors.size,
  }));
}

router.get("/admin/overview", async (req, res): Promise<void> => {
  const parsed = GetAdminOverviewQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Некоректний період." });
    return;
  }
  const days = parsed.data.days ?? 30;
  const now = new Date();
  const since = periodStart(days, now);
  const prevSince = periodStart(days * 2, now);

  const recentOrders = await db.select().from(ordersTable).where(gte(ordersTable.createdAt, prevSince));
  const current = recentOrders.filter((o) => o.createdAt >= since);
  const previous = recentOrders.filter((o) => o.createdAt < since);
  const currentActive = current.filter(isActive);
  const previousActive = previous.filter(isActive);

  const revenue = currentActive.reduce((a, o) => a + o.total, 0);
  const revenuePrev = previousActive.reduce((a, o) => a + o.total, 0);

  const [visitors, visitorsPrev] = await Promise.all([
    distinctVisitors(since, now),
    distinctVisitors(prevSince, since),
  ]);

  const densities = await loadDensities();
  const costByGrams = new Map(densities.map((d) => [d.grams, d.costPerM2]));
  const estimatedProfit = currentActive.length ? estimateProfit(currentActive, costByGrams) : densities.every((d) => d.costPerM2 != null) ? 0 : null;

  const inventory = await buildInventory();

  const [{ value: newOrders }] = await db
    .select({ value: count() })
    .from(ordersTable)
    .where(eq(ordersTable.status, "new"));
  const [{ value: liveNow }] = await db
    .select({ value: count() })
    .from(visitSessionsTable)
    .where(gte(visitSessionsTable.lastSeenAt, new Date(now.getTime() - 5 * 60_000)));
  const [{ value: phoneClicks }] = await db
    .select({ value: count() })
    .from(visitEventsTable)
    .where(and(eq(visitEventsTable.type, "phone_click"), gte(visitEventsTable.createdAt, since)));

  const top = new Map<string, { sizeId: number; width: number; length: number; densityGrams: number; quantity: number; revenue: number }>();
  for (const o of currentActive) {
    for (const i of o.items) {
      const k = `${i.sizeId}:${i.densityGrams}`;
      const t = top.get(k) ?? { sizeId: i.sizeId, width: i.width, length: i.length, densityGrams: i.densityGrams, quantity: 0, revenue: 0 };
      t.quantity += i.quantity;
      t.revenue += i.lineTotal;
      top.set(k, t);
    }
  }

  const overview = {
    days,
    revenue: Math.round(revenue),
    revenuePrev: Math.round(revenuePrev),
    orders: currentActive.length,
    ordersPrev: previousActive.length,
    avgOrder: currentActive.length ? Math.round(revenue / currentActive.length) : 0,
    visitors,
    visitorsPrev,
    conversionRate: visitors ? Math.round((Math.min(currentActive.length, visitors) / visitors) * 1000) / 10 : 0,
    newOrders,
    estimatedProfit,
    stockValue: inventory.totals.valueSale,
    stockValueCost: inventory.totals.valueCost,
    liveNow,
    phoneClicks,
    daily: await dailySeries(days, current, now),
    topSizes: [...top.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 6),
    statusCounts: STATUSES.map((s) => ({ status: s, count: current.filter((o) => o.status === s).length })),
  };
  res.json(GetAdminOverviewResponse.parse(overview));
});

export default router;
