import { Router, type IRouter } from "express";
import { and, count, countDistinct, eq, gte, inArray, isNotNull, or, sql } from "drizzle-orm";
import { db, ordersTable, visitEventsTable, visitSessionsTable } from "@workspace/db";
import {
  GetAdminAnalyticsQueryParams,
  GetAdminAnalyticsResponse,
} from "@workspace/api-zod";
import { kyivParts, pageName } from "../../lib/visitors";
import { dailySeries } from "./overview";
import { isActive, loadSizes, periodStart } from "./shared";

const router: IRouter = Router();

function tally(values: string[], limit = 8) {
  const m = new Map<string, number>();
  for (const v of values) m.set(v, (m.get(v) ?? 0) + 1);
  return [...m.entries()]
    .map(([name, c]) => ({ name, count: c }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

router.get("/admin/analytics", async (req, res): Promise<void> => {
  const parsed = GetAdminAnalyticsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Некоректний період." });
    return;
  }
  const days = parsed.data.days ?? 30;
  const now = new Date();
  const since = periodStart(days, now);

  const sessions = await db
    .select()
    .from(visitSessionsTable)
    .where(gte(visitSessionsTable.startedAt, since));
  const orders = await db.select().from(ordersTable).where(gte(ordersTable.createdAt, since));
  const orderByNumber = new Map(orders.map((o) => [o.orderNumber, o]));

  const visitorIds = new Set(sessions.map((s) => s.visitorId));
  const newVisitorIds = new Set(sessions.filter((s) => s.visitNumber === 1).map((s) => s.visitorId));
  const durations = sessions.map((s) => (s.lastSeenAt.getTime() - s.startedAt.getTime()) / 1000);

  // Traffic sources with orders and revenue.
  const sourceMap = new Map<string, { visitors: Set<string>; orders: number; revenue: number }>();
  for (const s of sessions) {
    const e = sourceMap.get(s.source) ?? { visitors: new Set(), orders: 0, revenue: 0 };
    e.visitors.add(s.visitorId);
    const o = s.orderNumber ? orderByNumber.get(s.orderNumber) : undefined;
    if (o && isActive(o)) {
      e.orders += 1;
      e.revenue += o.total;
    }
    sourceMap.set(s.source, e);
  }
  const sources = [...sourceMap.entries()]
    .map(([source, e]) => ({ source, visitors: e.visitors.size, orders: e.orders, revenue: Math.round(e.revenue) }))
    .sort((a, b) => b.visitors - a.visitors);

  // Funnel: distinct sessions that reached each step.
  const stepCounts = await db
    .select({ type: visitEventsTable.type, sessions: countDistinct(visitEventsTable.sessionId) })
    .from(visitEventsTable)
    .where(and(gte(visitEventsTable.createdAt, since), inArray(visitEventsTable.type, ["size_select", "add_to_cart", "order_placed"])))
    .groupBy(visitEventsTable.type);
  const [{ value: checkoutSessions }] = await db
    .select({ value: countDistinct(visitEventsTable.sessionId) })
    .from(visitEventsTable)
    .where(
      and(
        gte(visitEventsTable.createdAt, since),
        or(
          eq(visitEventsTable.type, "checkout_start"),
          and(eq(visitEventsTable.type, "pageview"), sql`${visitEventsTable.path} like '/checkout%'`),
        ),
      ),
    );
  const step = (t: string) => stepCounts.find((s) => s.type === t)?.sessions ?? 0;
  const funnel = [
    { key: "visit", label: "Зайшли на сайт", sessions: sessions.length },
    { key: "size_select", label: "Обрали розмір", sessions: step("size_select") },
    { key: "add_to_cart", label: "Додали в кошик", sessions: step("add_to_cart") },
    { key: "checkout", label: "Перейшли до оформлення", sessions: checkoutSessions },
    { key: "order", label: "Оформили замовлення", sessions: step("order_placed") },
  ];

  // Interest per size.
  const sizes = await loadSizes();
  const interestRows = await db
    .select({ type: visitEventsTable.type, sizeId: visitEventsTable.sizeId, c: count() })
    .from(visitEventsTable)
    .where(
      and(
        gte(visitEventsTable.createdAt, since),
        isNotNull(visitEventsTable.sizeId),
        inArray(visitEventsTable.type, ["size_select", "add_to_cart"]),
      ),
    )
    .groupBy(visitEventsTable.type, visitEventsTable.sizeId);
  const interest = new Map<number, { selects: number; addsToCart: number; ordered: number }>();
  const bump = (id: number) => {
    const e = interest.get(id) ?? { selects: 0, addsToCart: 0, ordered: 0 };
    interest.set(id, e);
    return e;
  };
  for (const r of interestRows) {
    if (r.type === "size_select") bump(r.sizeId!).selects += r.c;
    else bump(r.sizeId!).addsToCart += r.c;
  }
  for (const o of orders.filter(isActive)) for (const i of o.items) bump(i.sizeId).ordered += i.quantity;
  const sizeInterest = [...interest.entries()]
    .filter(([id]) => sizes.has(id))
    .map(([id, e]) => ({ sizeId: id, width: sizes.get(id)!.width, length: sizes.get(id)!.length, ...e }))
    .sort((a, b) => b.selects + b.addsToCart * 3 + b.ordered * 5 - (a.selects + a.addsToCart * 3 + a.ordered * 5));

  // Activity by hour / weekday (Kyiv time).
  const hours = Array.from({ length: 24 }, (_, h) => ({ hour: h, visitors: 0 }));
  const weekdays = Array.from({ length: 7 }, (_, i) => ({ weekday: i + 1, visitors: 0 }));
  for (const s of sessions) {
    const p = kyivParts(s.startedAt);
    hours[p.hour].visitors += 1;
    weekdays[p.weekday - 1].visitors += 1;
  }

  const [{ value: phoneClicks }] = await db
    .select({ value: count() })
    .from(visitEventsTable)
    .where(and(eq(visitEventsTable.type, "phone_click"), gte(visitEventsTable.createdAt, since)));
  const [{ value: liveNow }] = await db
    .select({ value: count() })
    .from(visitSessionsTable)
    .where(gte(visitSessionsTable.lastSeenAt, new Date(now.getTime() - 5 * 60_000)));

  const analytics = {
    days,
    visitors: visitorIds.size,
    newVisitors: newVisitorIds.size,
    returningVisitors: visitorIds.size - newVisitorIds.size,
    sessions: sessions.length,
    pageviews: sessions.reduce((a, s) => a + s.pageviews, 0),
    avgSessionSeconds: durations.length ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length) : 0,
    bounceRate: sessions.length
      ? Math.round((sessions.filter((s) => s.eventCount <= 1).length / sessions.length) * 1000) / 10
      : 0,
    phoneClicks,
    liveNow,
    daily: await dailySeries(days, orders, now),
    sources,
    devices: tally(sessions.map((s) => s.device)),
    browsers: tally(sessions.map((s) => s.browser)),
    landingPages: tally(sessions.map((s) => pageName(s.landingPath))),
    funnel,
    sizeInterest,
    hours,
    weekdays,
  };
  res.json(GetAdminAnalyticsResponse.parse(analytics));
});

export default router;
