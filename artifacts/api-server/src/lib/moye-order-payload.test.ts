import assert from "node:assert/strict";
import { test } from "node:test";
import type { OrderRow } from "@workspace/db";
import {
  buildMoyeOrderPayload,
  moyeOrderRetryDelay,
  parseMoyeOrderConnection,
} from "./moye-order-payload";

const order: OrderRow = {
  id: 1,
  orderNumber: "PL-TEST2345",
  customerName: "Тестовий покупець",
  phone: "+380000000000",
  city: "Тестове місто",
  novaPoshtaBranch: "Тестове відділення №1",
  paymentMethod: "prepay",
  paidAt: null,
  comment: "Тестовий коментар",
  status: "new",
  items: [{
    sizeId: 1, width: 2, length: 3, area: 6, densityGrams: 160,
    quantity: 2, unitPrice: 360, lineTotal: 720,
  }],
  total: 720,
  ownerNote: "PRIVATE_OWNER_NOTE",
  sessionId: "PRIVATE_SESSION",
  stockMoves: [],
  createdAt: new Date("2026-11-04T00:00:00Z"),
  updatedAt: new Date("2026-11-04T00:00:00Z"),
};

test("order message includes purchase details but excludes private operational fields", () => {
  const payload = buildMoyeOrderPayload(order);
  assert.equal(payload.customerName, order.customerName);
  assert.equal(payload.phone, order.phone);
  assert.match(payload.subject, /PL-TEST2345/);
  for (const text of ["2×3", "160 г/м²", "2 шт.", "720", order.city, order.novaPoshtaBranch, order.comment!]) {
    assert.ok(payload.message.includes(text));
  }
  assert.match(payload.message, /Оплату підтверджено власником: Ні/);
  assert.doesNotMatch(JSON.stringify(payload), /PRIVATE_OWNER_NOTE|PRIVATE_SESSION|stockMoves/);
  assert.deepEqual(Object.keys(payload).sort(), ["customerName", "message", "phone", "subject"]);
});

test("payment is reported confirmed only when paidAt exists", () => {
  assert.match(buildMoyeOrderPayload({ ...order, paidAt: new Date() }).message, /власником: Так/);
});

const baseUrl = "https://crm.example";
test("accepts inquiry URLs only at the approved HTTPS origin", () => {
  const parsed = parseMoyeOrderConnection({
    baseUrl, webhookUrl: "/api/webhooks/example-site", token: "Bearer TEST_TOKEN",
  });
  assert.equal(parsed?.url.href, `${baseUrl}/api/webhooks/example-site`);
  assert.equal(parsed?.token, "TEST_TOKEN");
  for (const webhookUrl of [
    "https://other.example/api/webhooks/example-site",
    "http://crm.example/api/webhooks/example-site",
    `${baseUrl}/`,
    `${baseUrl}/sign-in`,
    `${baseUrl}/api/webhooks/commerce`,
    `${baseUrl}/api/webhooks/example-site?token=EXAMPLE`,
    "not a url",
  ]) {
    assert.equal(parseMoyeOrderConnection({ baseUrl, webhookUrl, token: "TEST_TOKEN" }), null);
  }
});

test("retry delay grows but is capped at one hour", () => {
  assert.equal(moyeOrderRetryDelay(1), 30_000);
  assert.equal(moyeOrderRetryDelay(2), 60_000);
  assert.equal(moyeOrderRetryDelay(100), 3_600_000);
});

test("recognizes a single endpoint copied with CRM setup instructions", () => {
  const url = `${baseUrl}/api/webhooks/example-site`;
  for (const webhookUrl of [
    `Endpoint URL: ${url}`,
    `await fetch("${url}", {\n method: "POST"\n});`,
    `"${url}"`,
  ]) {
    assert.equal(
      parseMoyeOrderConnection({ baseUrl, webhookUrl, token: "TEST_TOKEN" })?.url.href,
      url,
    );
  }
  for (const webhookUrl of [
    `Endpoint: ${url}\nAnother: ${baseUrl}/api/webhooks/another-site`,
    `Endpoint: https://other.example/api/webhooks/example-site`,
    `Endpoint: ${baseUrl}/api/webhooks/commerce`,
  ]) {
    assert.equal(parseMoyeOrderConnection({ baseUrl, webhookUrl, token: "TEST_TOKEN" }), null);
  }
});

test("uses only the credential inside a copied authorization header", () => {
  const connection = parseMoyeOrderConnection({
    baseUrl,
    webhookUrl: `${baseUrl}/api/webhooks/example-site`,
    token: '"Authorization": "Bearer TEST_ACCESS_CODE"',
  });
  assert.equal(connection?.token, "TEST_ACCESS_CODE");
  assert.equal(parseMoyeOrderConnection({
    baseUrl,
    webhookUrl: `${baseUrl}/api/webhooks/example-site`,
    token: `${baseUrl}/api/webhooks/example-site`,
  }), null);
});
