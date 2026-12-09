import assert from "node:assert/strict";
import test from "node:test";
import {
  setAnalyticsConsent,
  toAnalyticsItem,
  trackContentClick,
  trackWhatsAppClick,
} from "../lib/analytics.ts";

test("maps a cake to stable GA4 item fields", () => {
  const cake = {
    id: "cake-123",
    name: "Chocolate Cake",
    flavour: "Chocolate",
    price: 12,
  };

  assert.deepEqual(toAnalyticsItem(cake, 2, 3), {
    item_id: "cake-123",
    item_name: "Chocolate Cake",
    item_variant: "Chocolate",
    price: 12,
    quantity: 2,
    index: 3,
  });
});

test("only sends interaction events after analytics consent", () => {
  const previousWindow = globalThis.window;
  const calls = [];
  globalThis.window = {
    location: { pathname: "/menu" },
    gtag: (...args) => calls.push(args),
  };

  try {
    setAnalyticsConsent(false);
    trackContentClick("order_now", "home_hero");
    assert.equal(
      calls.some(([command]) => command === "event"),
      false,
    );

    setAnalyticsConsent(true);
    trackContentClick("order_now", "home_hero");
    trackWhatsAppClick("contact_whatsapp", "footer");

    const events = calls.filter(([command]) => command === "event");
    assert.deepEqual(
      events.map(([, eventName]) => eventName),
      ["select_content", "whatsapp_click"],
    );
    assert.deepEqual(events[0][2], {
      content_type: "cta",
      element_name: "order_now",
      element_location: "home_hero",
      page_path: "/menu",
    });
    assert.equal(JSON.stringify(events).includes("phone"), false);
  } finally {
    if (previousWindow === undefined) {
      delete globalThis.window;
    } else {
      globalThis.window = previousWindow;
    }
    setAnalyticsConsent(false);
  }
});
