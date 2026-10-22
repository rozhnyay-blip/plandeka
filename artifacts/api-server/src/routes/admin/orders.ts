import { Router, type IRouter } from "express";
import { desc, eq } from "drizzle-orm";
import { db, ordersTable } from "@workspace/db";
import {
  ListAdminOrdersQueryParams,
  ListAdminOrdersResponse,
  UpdateAdminOrderBody,
  UpdateAdminOrderParams,
  UpdateAdminOrderResponse,
} from "@workspace/api-zod";
import { deductStock, restoreStock } from "../../lib/stock";
import { enrichOrders } from "./shared";

const router: IRouter = Router();

router.get("/admin/orders", async (req, res): Promise<void> => {
  const parsed = ListAdminOrdersQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Некоректні параметри." });
    return;
  }
  const { status, q } = parsed.data;
  const all = await db.select().from(ordersTable).orderBy(desc(ordersTable.createdAt));
  const needle = q?.trim().toLowerCase();
  const needleDigits = needle?.replace(/\D/g, "");
  const filtered = all.filter((o) => {
    if (status && o.status !== status) return false;
    if (!needle) return true;
    return (
      o.orderNumber.toLowerCase().includes(needle) ||
      o.customerName.toLowerCase().includes(needle) ||
      o.city.toLowerCase().includes(needle) ||
      (!!needleDigits && needleDigits.length >= 3 && o.phone.replace(/\D/g, "").includes(needleDigits))
    );
  });
  res.json(ListAdminOrdersResponse.parse(await enrichOrders(filtered, all)));
});

router.patch("/admin/orders/:orderNumber", async (req, res): Promise<void> => {
  const params = UpdateAdminOrderParams.safeParse(req.params);
  const body = UpdateAdminOrderBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: "Некоректні дані." });
    return;
  }
  const orderNumber = params.data.orderNumber.toUpperCase();
  const { status, ownerNote, isPaid } = body.data;

  const updated = await db.transaction(async (tx) => {
    const [current] = await tx
      .select()
      .from(ordersTable)
      .where(eq(ordersTable.orderNumber, orderNumber))
      .for("update");
    if (!current) return null;

    let stockMoves = current.stockMoves;
    if (status === "cancelled" && current.status !== "cancelled") {
      await restoreStock(tx, current.stockMoves);
      stockMoves = [];
    } else if (status && status !== "cancelled" && current.status === "cancelled") {
      stockMoves = await deductStock(tx, current.items, false);
    }

    const [row] = await tx
      .update(ordersTable)
      .set({
        ...(status ? { status } : {}),
        ...(isPaid !== undefined ? { paidAt: isPaid ? current.paidAt ?? new Date() : null } : {}),
        ...(ownerNote !== undefined
          ? { ownerNote: ownerNote?.trim() ? ownerNote.trim() : null }
          : {}),
        stockMoves,
        updatedAt: new Date(),
      })
      .where(eq(ordersTable.orderNumber, orderNumber))
      .returning();
    return row;
  });

  if (!updated) {
    res.status(404).json({ error: "Замовлення не знайдено." });
    return;
  }
  req.log.info({ orderNumber, status }, "Order updated by owner");
  const all = await db.select().from(ordersTable);
  const [dto] = await enrichOrders([updated], all);
  res.json(UpdateAdminOrderResponse.parse(dto));
});

export default router;
