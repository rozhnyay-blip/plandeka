import { boolean, integer, pgTable, text } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import type { z } from "zod/v4";

// Singleton row id=1. These are public recipient details, never banking credentials.
export const paymentSettingsTable = pgTable("payment_settings", {
  id: integer("id").primaryKey().default(1),
  enabled: boolean("enabled").notNull().default(false),
  recipient: text("recipient").notNull().default(""),
  account: text("account").notNull().default(""),
  bank: text("bank").notNull().default(""),
  instructions: text("instructions").notNull().default(""),
});
export const insertPaymentSettingsSchema = createInsertSchema(paymentSettingsTable).omit({ id: true });
export type InsertPaymentSettings = z.infer<typeof insertPaymentSettingsSchema>;
