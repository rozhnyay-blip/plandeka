import { Router, type IRouter } from "express";
import { and, asc, desc, eq, gt, gte, inArray, isNotNull, type SQL } from "drizzle-orm";
import { db, ordersTable, visitEventsTable, visitSessionsTable } from "@workspace/db";
import {
  GetAdminLiveResponse,
  ListAdminSessionsQueryParams,
  ListAdminSessionsResponse,
} from "@workspace/api-zod";
import { pageName, stepLabel, visitorLabel } from "../../lib/visitors";
import { loadSizes } from "./shared";

const router: IRouter = Router();

router.get("/admin/sessions", async (req, res): Promise<void> => {
  const parsed = ListAdminSessionsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Некоректні параметри." });
    return;
  }
  const limit = parsed.data.limit ?? 50;
  const filter = parsed.data.filter ?? "all";
  const where: SQL | undefined =
    filter === "ordered"
      ? isNotNull(visitSessionsTable.orderNumber)
      : filter === "cart"
        ? gt(visitSessionsTable.cartAdds, 0)
        : filter === "returning"
          ? eq(visitSessionsTable.isReturning, true)
          : undefined;

  const sessions = await db
    .select()
    .from(visitSessionsTable)
    .where(where)
    .orderBy(desc(visitSessionsTable.lastSeenAt))
    .limit(limit);
  const ids = sessions.map((s) => s.id);
  const events = ids.length
    ? await db
        .select()
        .from(visitEventsTable)
        .where(inArray(visitEventsTable.sessionId, ids))
        .orderBy(asc(visitEventsTable.createdAt), asc(visitEventsTable.id))
    : [];
  const orderNumbers = sessions.map((s) => s.orderNumber).filter((v): v is string => !!v);
  const orders = orderNumbers.length
    ? await db.select().from(ordersTable).where(inArray(ordersTable.orderNumber, orderNumbers))
    : [];
  const orderBy = new Map(orders.map((o) => [o.orderNumber, o]));
  const sizes = await loadSizes();

  const eventsBySession = new Map<string, typeof events>();
  for (const e of events) {
    const list = eventsBySession.get(e.sessionId) ?? [];
    list.push(e);
    eventsBySession.set(e.sessionId, list);
  }

  const result = sessions.map((s) => {
    const order = s.orderNumber ? orderBy.get(s.orderNumber) : undefined;
    return {
      sessionId: s.id,
      visitorLabel: visitorLabel(s.visitorId),
      startedAt: s.startedAt.toISOString(),
      lastSeenAt: s.lastSeenAt.toISOString(),
      durationSeconds: Math.round((s.lastSeenAt.getTime() - s.startedAt.getTime()) / 1000),
      source: s.source,
      referrerHost: s.referrerHost,
      device: s.device,
      browser: s.browser,
      os: s.os,
      landingPath: s.landingPath,
      language: s.language,
      timezone: s.timezone,
      isReturning: s.isReturning,
      visitNumber: s.visitNumber,
      addedToCart: s.cartAdds > 0,
      orderNumber: s.orderNumber,
      orderTotal: order?.total ?? null,
      customerName: order?.customerName ?? null,
      steps: (eventsBySession.get(s.id) ?? []).slice(0, 300).map((e) => ({
        type: e.type,
        path: e.path,
        label: stepLabel(e, sizes),
        at: e.createdAt.toISOString(),
      })),
    };
  });
  res.json(ListAdminSessionsResponse.parse(result));
});

router.get("/admin/live", async (_req, res): Promise<void> => {
  const since = new Date(Date.now() - 5 * 60_000);
  const sessions = await db
    .select()
    .from(visitSessionsTable)
    .where(and(gte(visitSessionsTable.lastSeenAt, since)))
    .orderBy(desc(visitSessionsTable.lastSeenAt))
    .limit(100);
  res.json(
    GetAdminLiveResponse.parse(
      sessions.map((s) => ({
        sessionId: s.id,
        visitorLabel: visitorLabel(s.visitorId),
        currentPath: s.currentPath,
        currentLabel: pageName(s.currentPath),
        source: s.source,
        device: s.device,
        lastSeenAt: s.lastSeenAt.toISOString(),
        startedAt: s.startedAt.toISOString(),
        cartAdds: s.cartAdds,
        pageviews: s.pageviews,
      })),
    ),
  );
});

export default router;
