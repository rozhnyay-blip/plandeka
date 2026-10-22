import {
  boolean,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

/** One anonymous visit (session). No IP addresses or personal data are stored. */
export const visitSessionsTable = pgTable(
  "visit_sessions",
  {
    id: text("id").primaryKey(),
    visitorId: text("visitor_id").notNull(),
    startedAt: timestamp("started_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    source: text("source").notNull(),
    referrerHost: text("referrer_host"),
    utmSource: text("utm_source"),
    utmMedium: text("utm_medium"),
    utmCampaign: text("utm_campaign"),
    device: text("device").notNull(),
    browser: text("browser").notNull(),
    os: text("os").notNull(),
    landingPath: text("landing_path").notNull(),
    language: text("language"),
    timezone: text("timezone"),
    screenWidth: integer("screen_width"),
    visitNumber: integer("visit_number").notNull().default(1),
    isReturning: boolean("is_returning").notNull().default(false),
    eventCount: integer("event_count").notNull().default(0),
    pageviews: integer("pageviews").notNull().default(0),
    cartAdds: integer("cart_adds").notNull().default(0),
    currentPath: text("current_path").notNull(),
    orderNumber: text("order_number"),
  },
  (t) => [
    index("visit_sessions_started_idx").on(t.startedAt),
    index("visit_sessions_last_seen_idx").on(t.lastSeenAt),
    index("visit_sessions_visitor_idx").on(t.visitorId),
  ],
);

export const visitEventsTable = pgTable(
  "visit_events",
  {
    id: serial("id").primaryKey(),
    sessionId: text("session_id").notNull(),
    visitorId: text("visitor_id").notNull(),
    type: text("type").notNull(),
    path: text("path").notNull(),
    sizeId: integer("size_id"),
    densityGrams: integer("density_grams"),
    label: text("label"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("visit_events_session_idx").on(t.sessionId),
    index("visit_events_created_idx").on(t.createdAt),
  ],
);

export type VisitSessionRow = typeof visitSessionsTable.$inferSelect;
export type VisitEventRow = typeof visitEventsTable.$inferSelect;
