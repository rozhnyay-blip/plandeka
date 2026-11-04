import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeMoyeToken } from "./moye-token";

const token = "TEST_ACCESS_CODE-123";

test("normalizes bare, prefixed, and quoted tokens", () => {
  for (const input of [token, ` Bearer ${token} `, `"${token}"`, `'${token}'`]) {
    assert.equal(normalizeMoyeToken(input), token);
  }
});

test("recognizes an explicit credential copied from the CRM setup example", () => {
  for (const input of [
    `"Authorization": "Bearer ${token}"`,
    `headers: {\n "Authorization": "Bearer ${token}",\n "Content-Type": "application/json"\n}`,
    `curl -H 'Authorization: Bearer ${token}'`,
    `MOYE_CRM_TOKEN="${token}"`,
  ]) {
    assert.equal(normalizeMoyeToken(input), token);
  }
});

test("rejects missing, ambiguous, URL, placeholder, and unexplained whitespace input", () => {
  for (const input of [
    undefined,
    "",
    "https://crm.example/api/webhooks/example-site",
    "some unexplained words",
    "YOUR_TOKEN",
    '"Authorization": "Bearer YOUR_TOKEN"',
    `"Authorization": "Bearer ${token}"\n"Authorization": "Bearer OTHER_ACCESS_CODE"`,
  ]) {
    assert.equal(normalizeMoyeToken(input), null);
  }
});
