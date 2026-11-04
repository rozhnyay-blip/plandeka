import { index, integer, pgTable, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { ordersTable } from "./orders";

/** Delivery metadata only; customer data remains in the existing order. */
export const crmOrderDeliveriesTable = pgTable(
  "crm_order_deliveries",
  {
    orderId: integer("order_id")
      .primaryKey()
      .references(() => ordersTable.id, { onDelete: "cascade" }),
    attempts: integer("attempts").notNull().default(0),
    nextAttemptAt: timestamp("next_attempt_at", { withTimezone: true }).notNull().defaultNow(),
    deliveredAt: timestamp("delivered_at", { withTimezone: true }),
    lastHttpStatus: integer("last_http_status"),
  },
  (table) => [
    index("crm_order_deliveries_due_idx").on(table.deliveredAt, table.nextAttemptAt),
  ],
);

export const insertCrmOrderDeliverySchema = createInsertSchema(crmOrderDeliveriesTable).pick({
  orderId: true,
});
export type CrmOrderDelivery = typeof crmOrderDeliveriesTable.$inferSelect;
export type InsertCrmOrderDelivery = typeof crmOrderDeliveriesTable.$inferInsert;
