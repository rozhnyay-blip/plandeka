import { and, eq, sql } from "drizzle-orm";
import {
  db,
  densitiesTable,
  inventoryTable,
  ordersTable,
  tentSizesTable,
  type OrderRow,
} from "@workspace/db";
import { normalizeMoyeToken } from "./moye-token";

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
  const rawBaseUrl = process.env.MOYE_CRM_BASE_URL?.trim();
  const token = normalizeMoyeToken(process.env.MOYE_CRM_TOKEN);

  if (!rawBaseUrl || !token) {
    logger.info(
      { endpointConfigured: Boolean(rawBaseUrl), tokenConfigured: Boolean(token) },
      "Moye commerce sync is not configured",
    );
    return () => undefined;
  }

  let endpoint: URL;
  try {
    const baseUrl = new URL(rawBaseUrl);
    if (
      baseUrl.protocol !== "https:" ||
      baseUrl.username ||
      baseUrl.password ||
      baseUrl.search ||
      baseUrl.hash
    ) {
      throw new Error("Invalid CRM base URL");
    }
    endpoint = new URL("/api/webhooks/commerce", baseUrl);
  } catch {
    logger.error({}, "Moye commerce sync disabled: invalid endpoint URL");
    return () => undefined;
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
              active: tentSizesTable.active,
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
            );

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
            availableOnStorefront: variants.filter(
              (variant) =>
                variant.active && (variant.stockQty == null || variant.stockQty > 0),
            ).length,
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
        if (response.status === 401 || response.status === 403) {
          stopped = true;
          logger.error(
            { status: response.status },
            "Moye commerce sync paused: CRM did not authorize the site token",
          );
          return;
        }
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
