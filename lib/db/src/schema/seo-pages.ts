import { integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

/** Owner-created landing pages for search queries ("тент для сіна"), shown at /tenty/<slug>. */
export const seoPagesTable = pgTable("seo_pages", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  intro: text("intro").notNull().default(""),
  sizeIds: integer("size_ids").array().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
export type SeoPage = typeof seoPagesTable.$inferSelect;
