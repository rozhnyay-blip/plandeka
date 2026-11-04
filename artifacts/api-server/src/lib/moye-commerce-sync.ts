import { and, eq, sql } from "drizzle-orm";
import {
  db,
  densitiesTable,
  inventoryTable,
  ordersTable,
  tentSizesTable,
  type OrderRow,
} from "@workspace/db";

const COMMERCE_STATUSES = [
  "new",
  "confirmed",
  "ordered_from_supplier",
  "shipped",
  "delivered",
  "cancelled",
  "returned",
] as const;

const ORDER_STATUS_MAP = {
  new: "new",
  confirmed: "confirmed",
  shipped: "shipped",
  completed: "delivered",
  cancelled: "cancelled",
} satisfies Record<OrderRow["status"], (typeof COMMERCE_STATUSES)[number]>;

const SYNC_INTERVAL_MS = 60_000;
const REQUEST_TIMEOUT_MS = 10_000;

type SyncLogger = {
  info: (context: object, message: string) => void;
  error: (context: object, message: string) => void;
};

export function startMoyeCommerceSync(logger: SyncLogger): () => void {
  const rawEndpoint = process.env.MOYE_CRM_WEBHOOK_URL?.trim();
  const token = process.env.MOYE_CRM_TOKEN?.trim();

  if (!rawEndpoint || !token) {
    logger.info(
      { endpointConfigured: Boolean(rawEndpoint), tokenConfigured: Boolean(token) },
      "Moye commerce sync is not configured",
    );
    return () => undefined;
  }

  let endpoint: URL;
  try {
    const withProtocol = /^https?:\/\//i.test(rawEndpoint)
      ? rawEndpoint
      : `https://${rawEndpoint}`;
    endpoint = new URL(withProtocol);
  } catch {
    logger.error({}, "Moye commerce sync disabled: invalid endpoint URL");
    return () => undefined;
  }

  if (endpoint.pathname === "/" || endpoint.pathname === "") {
    endpoint.pathname = "/api/webhooks/commerce";
  }

  if (
    endpoint.protocol !== "https:" ||
    endpoint.username ||
    endpoint.password ||
    !endpoint.pathname.endsWith("/api/webhooks/commerce") ||
    endpoint.search ||
    endpoint.hash
  ) {
    logger.error({}, "Moye commerce sync disabled: use the published commerce endpoint");
    return () => undefined;
  }

  let stopped = false;
  let busy = false;

  const sync = async () => {
    if (stopped || busy) return;
    busy = true;

    try {
      const capturedAt = new Date().toISOString();
      const snapshot = await db.transaction(
        async (tx) => {
          const variants = await tx
            .select({
              stockQty: inventoryTable.stockQty,
            })
            .from(tentSizesTable)
            .innerJoin(densitiesTable, sql`true`)
            .leftJoin(
              inventoryTable,
              and(
                eq(inventoryTable.sizeId, tentSizesTable.id),
                eq(inventoryTable.densityGrams, densitiesTable.grams),
              ),
            )
            .where(eq(tentSizesTable.active, true));

          const groupedOrders = await tx
            .select({
              status: ordersTable.status,
              count: sql<number>`count(*)`.mapWith(Number),
              amount: sql<number>`coalesce(sum(${ordersTable.total}), 0)`.mapWith(Number),
              itemsCount: sql<number>`coalesce(sum((
                select coalesce(sum((item.value->>'quantity')::integer), 0)
                from jsonb_array_elements(${ordersTable.items}) as item(value)
              )), 0)`.mapWith(Number),
            })
            .from(ordersTable)
            .groupBy(ordersTable.status);

          type CommerceOrderTotal = {
            status: (typeof COMMERCE_STATUSES)[number];
            count: number;
            amount: number;
            cost: number;
            itemsCount: number;
          };
          const totals = new Map<string, CommerceOrderTotal>(
            groupedOrders.map((row) => [
              ORDER_STATUS_MAP[row.status],
              {
                status: ORDER_STATUS_MAP[row.status],
                count: row.count,
                amount: row.amount,
                // This shop does not store a confirmed order-level purchase cost.
                cost: 0,
                itemsCount: row.itemsCount,
              },
            ]),
          );

          return {
            capturedAt,
            currency: "UAH",
            availableProducts: variants.filter(
              (variant) => variant.stockQty == null || variant.stockQty > 0,
            ).length,
            // Active size/density combinations are shown in the public catalog,
            // including variants that are temporarily out of stock.
            availableOnStorefront: variants.length,
            costBasisConfirmed: false,
            orders: COMMERCE_STATUSES.map(
              (status) =>
                totals.get(status) ?? {
                  status,
                  count: 0,
                  amount: 0,
                  cost: 0,
                  itemsCount: 0,
                },
            ),
          };
        },
        { isolationLevel: "repeatable read" },
      );

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(snapshot),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        redirect: "error",
      });

      if (!response.ok) {
        logger.error(
          { status: response.status },
          "Moye commerce sync rejected; will retry",
        );
        return;
      }

      logger.info({}, "Moye commerce sync completed");
    } catch {
      // Avoid logging errors that may contain the configured URL or token.
      logger.error({}, "Moye commerce sync failed; will retry");
    } finally {
      busy = false;
    }
  };

  void sync();
  const timer = setInterval(() => void sync(), SYNC_INTERVAL_MS);
  timer.unref();

  return () => {
    stopped = true;
    clearInterval(timer);
  };
}
