import type { OrderRow } from "@workspace/db";

const STATUS_LABELS: Record<OrderRow["status"], string> = {
  new: "Нове",
  confirmed: "Підтверджене",
  shipped: "Відправлене",
  completed: "Завершене",
  cancelled: "Скасоване",
};

const money = (value: number) =>
  `${new Intl.NumberFormat("uk-UA", { maximumFractionDigits: 2 }).format(value)} грн`;
const dimension = (value: number) => String(value).replace(".", ",");

/** Only the fields documented by the CRM inquiry integration are sent. */
export function buildMoyeOrderPayload(order: OrderRow) {
  const lines = order.items.map(
    (item, index) =>
      `${index + 1}. Тент ${dimension(item.width)}×${dimension(item.length)} м, ` +
      `${item.densityGrams} г/м² — ${item.quantity} шт. × ${money(item.unitPrice)} = ${money(item.lineTotal)}`,
  );

  return {
    customerName: order.customerName,
    phone: order.phone,
    subject: `Замовлення PLANDEKA №${order.orderNumber}`,
    message: [
      `Замовлення №${order.orderNumber}`,
      `Оформлено: ${order.createdAt.toISOString()}`,
      `Статус: ${STATUS_LABELS[order.status]}`,
      "",
      "Товари:",
      ...lines,
      "",
      `Разом: ${money(order.total)}`,
      `Доставка: Нова Пошта, ${order.city}, ${order.novaPoshtaBranch}`,
      `Спосіб оплати: ${order.paymentMethod === "cod" ? "Накладений платіж" : "Передоплата"}`,
      `Оплату підтверджено власником: ${order.paidAt ? "Так" : "Ні"}`,
      ...(order.comment ? ["", `Коментар покупця: ${order.comment}`] : []),
    ].join("\n"),
  };
}

export function parseMoyeOrderConnection(input: {
  baseUrl?: string;
  webhookUrl?: string;
  token?: string;
}) {
  const token = input.token?.trim().replace(/^Bearer\s+/i, "");
  const raw = input.webhookUrl?.trim();
  if (!raw || !token || !input.baseUrl) return null;

  try {
    const base = new URL(input.baseUrl);
    const url = raw.startsWith("/")
      ? new URL(raw, base)
      : new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    // Do not forward credentials or customer data to another origin.
    if (
      base.protocol !== "https:" ||
      url.protocol !== "https:" ||
      url.origin !== base.origin ||
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      !url.pathname.startsWith("/api/") ||
      url.pathname.replace(/\/+$/, "").endsWith("/api/webhooks/commerce")
    ) {
      return null;
    }
    return { url, token };
  } catch {
    return null;
  }
}

export function moyeOrderRetryDelay(attempts: number): number {
  return Math.min(60 * 60_000, 30_000 * 2 ** Math.min(Math.max(attempts - 1, 0), 7));
}
