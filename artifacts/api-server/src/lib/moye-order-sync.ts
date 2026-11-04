import { and, asc, eq, isNull, lte } from "drizzle-orm";
import { crmOrderDeliveriesTable, db, ordersTable } from "@workspace/db";
import {
  buildMoyeOrderPayload,
  moyeOrderRetryDelay,
  parseMoyeOrderConnection,
} from "./moye-order-payload";

type SyncLogger = {
  info: (context: object, message: string) => void;
  error: (context: object, message: string) => void;
};

let wakeWorker: (() => void) | undefined;

export function wakeMoyeOrderSync() {
  wakeWorker?.();
}

export function startMoyeOrderSync(logger: SyncLogger): () => void {
  const connection = parseMoyeOrderConnection({
    baseUrl: process.env.MOYE_CRM_BASE_URL,
    webhookUrl: process.env.MOYE_CRM_WEBHOOK_URL,
    token: process.env.MOYE_CRM_TOKEN,
  });
  if (!connection) {
    logger.error(
      {},
      "Moye order delivery is waiting for a valid inquiry endpoint and site token; orders remain queued",
    );
    return () => undefined;
  }

  let stopped = false;
  let busy = false;

  const drain = async () => {
    if (stopped || busy) return;
    busy = true;
    try {
      for (let i = 0; i < 10 && !stopped; i += 1) {
        const job = await db.transaction(async (tx) => {
          const [pending] = await tx
            .select()
            .from(crmOrderDeliveriesTable)
            .where(
              and(
                isNull(crmOrderDeliveriesTable.deliveredAt),
                lte(crmOrderDeliveriesTable.nextAttemptAt, new Date()),
              ),
            )
            .orderBy(asc(crmOrderDeliveriesTable.nextAttemptAt))
            .limit(1)
            .for("update", { skipLocked: true });
          if (!pending) return null;
          const attempts = pending.attempts + 1;
          await tx
            .update(crmOrderDeliveriesTable)
            .set({
              attempts,
              // Lease the job so parallel server instances cannot send it together.
              nextAttemptAt: new Date(Date.now() + 60_000),
            })
            .where(eq(crmOrderDeliveriesTable.orderId, pending.orderId));
          return { orderId: pending.orderId, attempts };
        });
        if (!job) break;

        const [order] = await db.select().from(ordersTable).where(eq(ordersTable.id, job.orderId));
        if (!order) continue;

        let httpStatus: number | null = null;
        let accepted = false;
        let unexpectedResponse = false;
        try {
          const response = await fetch(connection.url, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${connection.token}`,
              // Stable across retries; the receiver must honor it for exact deduplication.
              "Idempotency-Key": `plandeka-order-${order.orderNumber}`,
            },
            body: JSON.stringify(buildMoyeOrderPayload(order)),
            signal: AbortSignal.timeout(10_000),
            redirect: "error",
          });
          httpStatus = response.status;
          const isApiResponse = response.status === 204 ||
            (response.headers.get("content-type") ?? "").includes("application/json");
          accepted = response.ok && isApiResponse;
          unexpectedResponse = response.ok && !isApiResponse;
          await response.body?.cancel();
        } catch {
          // Never log fetch errors, URLs, request bodies, or customer data.
        }

        await db
          .update(crmOrderDeliveriesTable)
          .set({
            lastHttpStatus: httpStatus,
            deliveredAt: accepted ? new Date() : null,
            nextAttemptAt: new Date(Date.now() + moyeOrderRetryDelay(job.attempts)),
          })
          .where(
            and(
              eq(crmOrderDeliveriesTable.orderId, job.orderId),
              eq(crmOrderDeliveriesTable.attempts, job.attempts),
              isNull(crmOrderDeliveriesTable.deliveredAt),
            ),
          );

        if (accepted) {
          logger.info({ orderId: job.orderId }, "Order delivered to Moye inbox");
        } else if (
          unexpectedResponse ||
          (httpStatus != null &&
            httpStatus >= 400 &&
            httpStatus < 500 &&
            httpStatus !== 429 &&
            httpStatus !== 408)
        ) {
          stopped = true;
          logger.error(
            { status: httpStatus, orderId: job.orderId },
            "Moye order delivery paused: check inquiry endpoint, site token, and request contract; order remains queued",
          );
        } else {
          logger.error(
            { status: httpStatus, orderId: job.orderId },
            "Moye order delivery failed; queued for retry",
          );
        }
      }
    } catch {
      logger.error({}, "Moye order delivery queue could not be processed; will retry");
    } finally {
      busy = false;
    }
  };

  const wake = () => { void drain(); };
  wakeWorker = wake;
  const timer = setInterval(wake, 30_000);
  timer.unref();
  wake();

  return () => {
    stopped = true;
    clearInterval(timer);
    if (wakeWorker === wake) wakeWorker = undefined;
  };
}
