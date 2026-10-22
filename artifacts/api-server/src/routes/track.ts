import { Router, type IRouter } from "express";
import { count, eq, sql } from "drizzle-orm";
import { db, visitEventsTable, visitSessionsTable } from "@workspace/db";
import { TrackEventsBody } from "@workspace/api-zod";
import {
  classifySource,
  isBot,
  parseUserAgent,
  referrerHost,
} from "../lib/visitors";

const router: IRouter = Router();

const MAX_EVENTS_PER_SESSION = 2000;
const PRIVATE_PATH = /^\/(admin|sign-in|sign-up)/;

router.post("/track", async (req, res): Promise<void> => {
  const parsed = TrackEventsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "invalid" });
    return;
  }
  const ua = String(req.headers["user-agent"] ?? "");
  if (isBot(ua)) {
    res.status(204).end();
    return;
  }

  const input = parsed.data;
  const events = input.events.filter((e) => !PRIVATE_PATH.test(e.path));
  if (!events.length) {
    res.status(204).end();
    return;
  }

  const now = new Date();
  const lastPath =
    [...events].reverse().find((e) => e.type === "pageview")?.path ??
    events[events.length - 1].path;
  const pageviews = events.filter((e) => e.type === "pageview").length;
  const cartAdds = events.filter((e) => e.type === "add_to_cart").length;

  const [existing] = await db
    .select({ eventCount: visitSessionsTable.eventCount, visitorId: visitSessionsTable.visitorId })
    .from(visitSessionsTable)
    .where(eq(visitSessionsTable.id, input.sessionId));

  if (existing) {
    if (existing.eventCount >= MAX_EVENTS_PER_SESSION || existing.visitorId !== input.visitorId) {
      res.status(204).end();
      return;
    }
    await db
      .update(visitSessionsTable)
      .set({
        lastSeenAt: now,
        currentPath: lastPath,
        eventCount: sql`${visitSessionsTable.eventCount} + ${events.length}`,
        pageviews: sql`${visitSessionsTable.pageviews} + ${pageviews}`,
        cartAdds: sql`${visitSessionsTable.cartAdds} + ${cartAdds}`,
      })
      .where(eq(visitSessionsTable.id, input.sessionId));
  } else {
    const host = referrerHost(input.referrer);
    const selfHost = String(req.headers["x-forwarded-host"] ?? req.headers.host ?? "")
      .split(",")[0]
      .replace(/^www\./, "")
      .split(":")[0]
      .toLowerCase();
    const extHost = host && host !== selfHost ? host : null;
    const { device, browser, os } = parseUserAgent(ua, input.screenWidth);
    const [{ value: prior }] = await db
      .select({ value: count() })
      .from(visitSessionsTable)
      .where(eq(visitSessionsTable.visitorId, input.visitorId));
    await db
      .insert(visitSessionsTable)
      .values({
        id: input.sessionId,
        visitorId: input.visitorId,
        startedAt: now,
        lastSeenAt: now,
        source: classifySource(input.utmSource, extHost),
        referrerHost: extHost,
        utmSource: input.utmSource ?? null,
        utmMedium: input.utmMedium ?? null,
        utmCampaign: input.utmCampaign ?? null,
        device,
        browser,
        os,
        landingPath: events[0].path,
        language: input.language ?? null,
        timezone: input.timezone ?? null,
        screenWidth: input.screenWidth ?? null,
        visitNumber: prior + 1,
        isReturning: prior > 0,
        eventCount: events.length,
        pageviews,
        cartAdds,
        currentPath: lastPath,
      })
      .onConflictDoNothing();
  }

  await db.insert(visitEventsTable).values(
    events.map((e) => ({
      sessionId: input.sessionId,
      visitorId: input.visitorId,
      type: e.type,
      path: e.path,
      sizeId: e.sizeId ?? null,
      densityGrams: e.densityGrams ?? null,
      label: e.label ?? null,
      createdAt: now,
    })),
  );

  res.status(204).end();
});

export default router;
