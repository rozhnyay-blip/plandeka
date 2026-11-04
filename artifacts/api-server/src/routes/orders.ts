import { randomBytes } from "node:crypto";
import { Router, type IRouter } from "express";
import { eq, inArray } from "drizzle-orm";
import {
  db,
  crmOrderDeliveriesTable,
  densitiesTable,
  ordersTable,
  tentSizesTable,
  visitEventsTable,
  visitSessionsTable,
  type OrderRow,
  type StoredOrderItem,
} from "@workspace/db";
import {
  CreateOrderBody,
  CreateOrderResponse,
  GetOrderParams,
  GetOrderResponse,
} from "@workspace/api-zod";
import { tarpArea, tarpPrice } from "../lib/pricing";
import { deductStock, OutOfStockError } from "../lib/stock";
import { wakeMoyeOrderSync } from "../lib/moye-order-sync";

const router: IRouter = Router();

// Unambiguous characters only (no 0/O, 1/I) so the number is easy to dictate by phone.
const ORDER_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

function generateOrderNumber(): string {
  const bytes = randomBytes(8);
  let code = "";
  for (const b of bytes) code += ORDER_ALPHABET[b % ORDER_ALPHABET.length];
  return `PL-${code}`;
}

function toOrderDto(row: OrderRow) {
  return {
    orderNumber: row.orderNumber,
    customerName: row.customerName,
    phone: row.phone,
    city: row.city,
    novaPoshtaBranch: row.novaPoshtaBranch,
    paymentMethod: row.paymentMethod,
    paidAt: row.paidAt?.toISOString() ?? null,
    comment: row.comment,
    status: row.status,
    items: row.items,
    total: row.total,
    createdAt: row.createdAt.toISOString(),
  };
}

router.post("/orders", async (req, res): Promise<void> => {
  const parsed = CreateOrderBody.safeParse(req.body);
  if (!parsed.success) {
    req.log.warn({ errors: parsed.error.message }, "Invalid order body");
    res
      .status(400)
      .json({ error: "Перевірте, будь ласка, правильність заповнення форми." });
    return;
  }
  const input = parsed.data;

  const phoneDigits = input.phone.replace(/\D/g, "");
  if (phoneDigits.length < 10 || phoneDigits.length > 13) {
    res.status(400).json({ error: "Вкажіть коректний номер телефону." });
    return;
  }

  const sizeIds = [...new Set(input.items.map((i) => i.sizeId))];
  const sizes = await db
    .select()
    .from(tentSizesTable)
    .where(inArray(tentSizesTable.id, sizeIds));
  const densities = await db.select().from(densitiesTable);

  const sizeById = new Map(sizes.filter((s) => s.active).map((s) => [s.id, s]));
  const densityByGrams = new Map(densities.map((d) => [d.grams, d]));

  const items: StoredOrderItem[] = [];
  for (const item of input.items) {
    const size = sizeById.get(item.sizeId);
    const density = densityByGrams.get(item.densityGrams);
    if (!size || !density) {
      res
        .status(400)
        .json({ error: "Один із товарів у кошику більше недоступний. Оновіть кошик." });
      return;
    }
    const unitPrice = tarpPrice(size.width, size.length, density.pricePerM2);
    items.push({
      sizeId: size.id,
      width: size.width,
      length: size.length,
      area: tarpArea(size.width, size.length),
      densityGrams: density.grams,
      quantity: item.quantity,
      unitPrice,
      lineTotal: unitPrice * item.quantity,
    });
  }

  const total = items.reduce((sum, i) => sum + i.lineTotal, 0);
  const comment = input.comment?.trim() ? input.comment.trim() : null;

  const sessionId = input.sessionId?.trim().slice(0, 64) || null;

  let row: OrderRow;
  try {
    row = await db.transaction(async (tx) => {
      const stockMoves = await deductStock(tx, items, true);
      const [inserted] = await tx
        .insert(ordersTable)
        .values({
          orderNumber: generateOrderNumber(),
          customerName: input.customerName.trim(),
          phone: input.phone.trim(),
          city: input.city.trim(),
          novaPoshtaBranch: input.novaPoshtaBranch.trim(),
          paymentMethod: input.paymentMethod,
          comment,
          items,
          total,
          sessionId,
          stockMoves,
        })
        .returning();
      await tx.insert(crmOrderDeliveriesTable).values({ orderId: inserted.id });
      return inserted;
    });
  } catch (err) {
    if (err instanceof OutOfStockError) {
      const { item, left } = err;
      const name = `${String(item.width).replace(".", ",")}×${String(item.length).replace(".", ",")} м, ${item.densityGrams} г/м²`;
      res.status(400).json({
        error:
          left > 0
            ? `Тенту ${name} залишилось лише ${left} шт. Зменште кількість у кошику.`
            : `Тент ${name} закінчився. Приберіть його з кошика або зателефонуйте нам.`,
      });
      return;
    }
    throw err;
  }

  if (sessionId) {
    try {
      const linked = await db
        .update(visitSessionsTable)
        .set({ orderNumber: row.orderNumber, lastSeenAt: new Date() })
        .where(eq(visitSessionsTable.id, sessionId))
        .returning({ visitorId: visitSessionsTable.visitorId });
      if (linked[0]) {
        await db.insert(visitEventsTable).values({
          sessionId,
          visitorId: linked[0].visitorId,
          type: "order_placed",
          path: "/checkout",
          label: row.orderNumber,
        });
      }
    } catch (err) {
      req.log.warn({ err }, "Could not link order to visit");
    }
  }

  req.log.info({ orderNumber: row.orderNumber, total }, "Order created");
  res.status(201).json(CreateOrderResponse.parse(toOrderDto(row)));
  wakeMoyeOrderSync();
});

router.get("/orders/:orderNumber", async (req, res): Promise<void> => {
  const params = GetOrderParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Некоректний номер замовлення." });
    return;
  }

  const [row] = await db
    .select()
    .from(ordersTable)
    .where(eq(ordersTable.orderNumber, params.data.orderNumber.toUpperCase()));

  if (!row) {
    res.status(404).json({ error: "Замовлення не знайдено." });
    return;
  }

  res.json(GetOrderResponse.parse(toOrderDto(row)));
});

export default router;
