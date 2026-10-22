import {
  doublePrecision,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export type StoredOrderItem = {
  sizeId: number;
  width: number;
  length: number;
  area: number;
  densityGrams: number;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
};

export type StockMove = { sizeId: number; densityGrams: number; quantity: number };

export const ordersTable = pgTable("orders", {
  id: serial("id").primaryKey(),
  orderNumber: text("order_number").notNull().unique(),
  customerName: text("customer_name").notNull(),
  phone: text("phone").notNull(),
  city: text("city").notNull(),
  novaPoshtaBranch: text("nova_poshta_branch").notNull(),
  paymentMethod: text("payment_method", { enum: ["cod", "prepay"] }).notNull(),
  paidAt: timestamp("paid_at", { withTimezone: true }),
  comment: text("comment"),
  status: text("status", {
    enum: ["new", "confirmed", "shipped", "completed", "cancelled"],
  })
    .notNull()
    .default("new"),
  items: jsonb("items").$type<StoredOrderItem[]>().notNull(),
  total: doublePrecision("total").notNull(),
  ownerNote: text("owner_note"),
  sessionId: text("session_id"),
  /** Exactly what this order took from tracked stock (returned on cancel). */
  stockMoves: jsonb("stock_moves").$type<StockMove[]>().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export type OrderRow = typeof ordersTable.$inferSelect;
