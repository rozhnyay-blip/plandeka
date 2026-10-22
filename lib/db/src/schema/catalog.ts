import {
  boolean,
  doublePrecision,
  integer,
  pgTable,
  serial,
  text,
  unique,
} from "drizzle-orm/pg-core";

export const densitiesTable = pgTable("densities", {
  grams: integer("grams").primaryKey(),
  pricePerM2: doublePrecision("price_per_m2").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const tentSizesTable = pgTable(
  "tent_sizes",
  {
    id: serial("id").primaryKey(),
    width: doublePrecision("width").notNull(),
    length: doublePrecision("length").notNull(),
    popular: boolean("popular").notNull().default(false),
    active: boolean("active").notNull().default(true),
  },
  (t) => [unique("tent_sizes_width_length_unique").on(t.width, t.length)],
);

export type Density = typeof densitiesTable.$inferSelect;
export type TentSize = typeof tentSizesTable.$inferSelect;
