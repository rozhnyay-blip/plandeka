import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { eq } from "drizzle-orm";
import { crmOrderDeliveriesTable, db, ordersTable, pool } from "@workspace/db";

test("order and CRM queue are atomic, and queued work can be locked safely", async () => {
  assert.notEqual(process.env.NODE_ENV, "production", "Run only against the workspace database");
  const number = `CRM-TEST-${randomUUID()}`;
  const rollback = new Error("ROLLBACK_CRM_TEST");
  try {
    await assert.rejects(
      db.transaction(async (tx) => {
        const [order] = await tx.insert(ordersTable).values({
          orderNumber: number,
          customerName: "Тест без збереження",
          phone: "+380000000000",
          city: "Тест",
          novaPoshtaBranch: "Тест",
          paymentMethod: "cod",
          items: [],
          total: 0,
        }).returning();
        await tx.insert(crmOrderDeliveriesTable).values({ orderId: order.id });
        const [job] = await tx.select().from(crmOrderDeliveriesTable)
          .where(eq(crmOrderDeliveriesTable.orderId, order.id))
          .for("update", { skipLocked: true });
        assert.equal(job.orderId, order.id);
        assert.equal(job.attempts, 0);
        assert.equal(job.deliveredAt, null);
        await tx.update(crmOrderDeliveriesTable).set({ attempts: 1 })
          .where(eq(crmOrderDeliveriesTable.orderId, order.id));
        throw rollback;
      }),
      (error) => error === rollback,
    );
    const orders = await db.select({ id: ordersTable.id }).from(ordersTable)
      .where(eq(ordersTable.orderNumber, number));
    assert.equal(orders.length, 0, "The synthetic order must not remain in the database");
  } finally {
    await pool.end();
  }
});
