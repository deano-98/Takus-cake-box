import assert from "node:assert/strict";
import test from "node:test";
import {
  createOrderStatusMessage,
  createWhatsAppUrl,
  normalizeWhatsAppPhone,
} from "../lib/whatsapp.ts";

const order = {
  customerName: "Jo O'Neil & Co.",
  orderNumber: "CAKE-20261204-A&B",
  deliveryDate: "2026-12-04",
};

const expectedStatusText = {
  PENDING: "pending confirmation",
  CONFIRMED: "has been confirmed",
  BAKING: "now being prepared",
  OUT_FOR_DELIVERY: "now out for delivery",
  COMPLETED: "has been completed",
  CANCELLED: "has been cancelled",
};

for (const [status, expectedText] of Object.entries(expectedStatusText)) {
  test(`generates a ${status} order update`, () => {
    const message = createOrderStatusMessage({ ...order, status });
    assert.match(message, /Hello Jo O'Neil & Co/);
    assert.match(message, /CAKE-20261204-A&B/);
    assert.ok(message.includes(expectedText));
    assert.ok(message.includes("\n\n"));
  });
}

test("normalizes Zimbabwean local and international numbers", () => {
  assert.equal(normalizeWhatsAppPhone("077 (123) 4567"), "263771234567");
  assert.equal(normalizeWhatsAppPhone("+263 77-123-4567"), "263771234567");
  assert.equal(normalizeWhatsAppPhone("+263 (0) 77-123-4567"), "263771234567");
  assert.equal(normalizeWhatsAppPhone("2630771234567"), "263771234567");
  assert.equal(normalizeWhatsAppPhone("00 44 20 7946 0958"), "442079460958");
  assert.equal(normalizeWhatsAppPhone("+1 (202) 555-0123"), "12025550123");
});

test("rejects missing and malformed phone numbers", () => {
  assert.equal(normalizeWhatsAppPhone(""), null);
  assert.equal(normalizeWhatsAppPhone(undefined), null);
  assert.equal(normalizeWhatsAppPhone("not a phone"), null);
  assert.equal(normalizeWhatsAppPhone("077 123"), null);
  assert.equal(normalizeWhatsAppPhone("+263 77 123"), null);
});

test("builds a WhatsApp URL with the complete encoded message", () => {
  const message = createOrderStatusMessage({
    ...order,
    status: "CONFIRMED",
  });
  const url = createWhatsAppUrl("077 123 4567", message);

  assert.ok(url);
  const parsed = new URL(url);
  assert.equal(parsed.origin, "https://wa.me");
  assert.equal(parsed.pathname, "/263771234567");
  assert.equal(parsed.searchParams.get("text"), message);
  assert.equal(createWhatsAppUrl("invalid", message), null);
});
