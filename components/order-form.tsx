"use client";
import { FormEvent, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowUpRight, Minus, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import {
  cakes,
  currency,
  DELIVERY_FEE,
  WEEKLY_CAKE_LIMIT,
} from "@/lib/products";
import { useCart } from "@/components/store";
import { useAnalyticsConsent } from "@/components/analytics/analytics-context";
import {
  trackAnalyticsEvent,
  trackContentClick,
  trackWhatsAppClick,
  toAnalyticsItem,
} from "@/lib/analytics";

type Availability = { date: string; remaining: number };
function nextFriday() {
  const date = new Date();
  const days = (5 - date.getDay() + 7) % 7;
  date.setDate(date.getDate() + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
export function OrderForm() {
  const { items, setQuantity, remove, clear, ready } = useCart();
  const analyticsConsent = useAnalyticsConsent();
  const cartViewTracked = useRef(false);
  const checkoutTracked = useRef(false);
  const [form, setForm] = useState({
    customerName: "",
    phone: "",
    email: "",
    deliveryDate: nextFriday(),
    deliveryAddress: "",
    paymentMethod: "CASH",
    notes: "",
  });
  const [availability, setAvailability] = useState<Availability | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState<{
    orderNumber: string;
    whatsappUrl: string;
  } | null>(null);
  const selected = items
    .map((item) => ({
      ...item,
      cake: cakes.find((cake) => cake.id === item.cakeId)!,
    }))
    .filter((item) => item.cake);
  const count = selected.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = selected.reduce(
    (sum, item) => sum + item.quantity * item.cake.price,
    0,
  );
  const analyticsItems = selected.map((item) =>
    toAnalyticsItem(item.cake, item.quantity),
  );
  const orderValue = subtotal + (count > 0 ? DELIVERY_FEE : 0);

  useEffect(() => {
    if (!ready || !analyticsConsent || cartViewTracked.current) return;
    cartViewTracked.current = true;
    trackAnalyticsEvent({
      name: "view_cart",
      params: {
        currency: "USD",
        value: orderValue,
        items: analyticsItems,
      },
    });
    if (count > 0 && !checkoutTracked.current) {
      checkoutTracked.current = true;
      trackAnalyticsEvent({
        name: "begin_checkout",
        params: {
          currency: "USD",
          value: orderValue,
          items: analyticsItems,
        },
      });
    }
  }, [analyticsConsent, analyticsItems, count, orderValue, ready]);

  const update = (key: keyof typeof form, value: string) =>
    setForm((current) => ({ ...current, [key]: value }));
  async function checkAvailability(date: string) {
    update("deliveryDate", date);
    setAvailability(null);
    if (!date) return;
    try {
      const response = await fetch(`/api/orders?date=${date}`);
      const data = await response.json();
      if (response.ok) setAvailability({ date, remaining: data.remaining });
    } catch {
      /* Availability is checked again securely when submitting. */
    }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    trackContentClick("submit_order", "order_summary");
    setBusy(true);
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          items: selected.map((item) => ({
            cakeId: item.cakeId,
            quantity: item.quantity,
          })),
        }),
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(
          data.error || "We couldn't submit your order. Please try again.",
        );
      trackAnalyticsEvent({
        name: "generate_lead",
        params: {
          currency: "USD",
          value: orderValue,
          items: analyticsItems,
        },
      });
      setSuccess({
        orderNumber: data.orderNumber,
        whatsappUrl: data.whatsappUrl,
      });
      clear();
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Something went wrong.",
      );
    } finally {
      setBusy(false);
    }
  }
  if (success)
    return (
      <section className="success-panel">
        <span className="eyebrow">ORDER RECEIVED</span>
        <h2>
          Thank you. <em>That’s the sweet part.</em>
        </h2>
        <p>
          Your order reference is <strong>{success.orderNumber}</strong>. We’ve
          saved your request. Send the details to our team on WhatsApp to
          confirm the arrangement.
        </p>
        {success.whatsappUrl ? (
          <a
            className="button button-dark"
            href={success.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() =>
              trackWhatsAppClick("order_confirmation_whatsapp", "order_success")
            }
          >
            Continue to WhatsApp <ArrowUpRight size={17} />
          </a>
        ) : (
          <p className="small-muted">
            Your order is saved. The business WhatsApp number still needs to be
            configured.
          </p>
        )}
        <p className="small-muted">Keep your order reference handy.</p>
      </section>
    );
  return (
    <form className="order-layout" onSubmit={submit}>
      <div className="order-main">
        <section className="form-section">
          <div className="form-section-heading">
            <span>01</span>
            <div>
              <h2>Your cakes</h2>
              <p>
                A maximum of {WEEKLY_CAKE_LIMIT} cakes total across all flavours
                are available each Friday.
              </p>
            </div>
          </div>
          {selected.length === 0 ? (
            <div className="empty-cart">
              <p>Your basket is waiting for something lovely.</p>
              <Link href="/menu" className="text-link">
                <ArrowLeft size={15} /> Browse the cakes
              </Link>
            </div>
          ) : (
            <div className="order-items">
              {selected.map((item) => (
                <div className="order-item" key={item.cakeId}>
                  <img src={item.cake.image} alt="" />
                  <div className="order-item-copy">
                    <strong>{item.cake.name}</strong>
                    <span>{currency(item.cake.price)} each</span>
                    <div className="quantity-control">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => {
                          trackAnalyticsEvent({
                            name: "remove_from_cart",
                            params: {
                              currency: "USD",
                              value: item.cake.price,
                              items: [toAnalyticsItem(item.cake)],
                            },
                          });
                          setQuantity(item.cakeId, item.quantity - 1);
                        }}
                      >
                        <Minus size={13} />
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        disabled={count >= WEEKLY_CAKE_LIMIT}
                        onClick={() =>
                          setQuantity(item.cakeId, item.quantity + 1)
                        }
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                  </div>
                  <strong className="line-total">
                    {currency(item.cake.price * item.quantity)}
                  </strong>
                  <button
                    type="button"
                    className="remove-item"
                    onClick={() => {
                      trackAnalyticsEvent({
                        name: "remove_from_cart",
                        params: {
                          currency: "USD",
                          value: item.cake.price * item.quantity,
                          items: [toAnalyticsItem(item.cake, item.quantity)],
                        },
                      });
                      remove(item.cakeId);
                    }}
                    aria-label={`Remove ${item.cake.name}`}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
        <section className="form-section">
          <div className="form-section-heading">
            <span>02</span>
            <div>
              <h2>Delivery details</h2>
              <p>We deliver on Fridays only. Select your preferred Friday.</p>
            </div>
          </div>
          <div className="form-grid">
            <label className="field">
              <span>Full name</span>
              <input
                required
                minLength={2}
                maxLength={100}
                value={form.customerName}
                onChange={(e) => update("customerName", e.target.value)}
                placeholder="Your name"
              />
            </label>
            <label className="field">
              <span>Phone number</span>
              <input
                required
                value={form.phone}
                onChange={(e) => update("phone", e.target.value)}
                placeholder="e.g. 077 123 4567"
              />
            </label>
            <label className="field field-wide">
              <span>Email address</span>
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => update("email", e.target.value)}
                placeholder="you@example.com"
              />
            </label>
            <label className="field">
              <span>Delivery Friday</span>
              <input
                required
                type="date"
                min={nextFriday()}
                step={7}
                value={form.deliveryDate}
                onChange={(e) => checkAvailability(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Delivery address</span>
              <input
                required
                minLength={8}
                value={form.deliveryAddress}
                onChange={(e) => update("deliveryAddress", e.target.value)}
                placeholder="Suburb, street and house details"
              />
            </label>
            <label className="field field-wide">
              <span>
                Anything we should know? <small>Optional</small>
              </span>
              <textarea
                rows={3}
                maxLength={500}
                value={form.notes}
                onChange={(e) => update("notes", e.target.value)}
                placeholder="A message on the cake, delivery notes, or a special request…"
              />
            </label>
          </div>
          {availability && (
            <p
              className={`availability-note ${availability.remaining === 0 ? "sold-out" : ""}`}
            >
              {availability.remaining === 0
                ? "This Friday's cake allocation is full."
                : `${availability.remaining} of ${WEEKLY_CAKE_LIMIT} cakes remain for this Friday.`}
            </p>
          )}
        </section>
        <section className="form-section">
          <div className="form-section-heading">
            <span>03</span>
            <div>
              <h2>Payment preference</h2>
              <p>Payment is arranged directly with our team.</p>
            </div>
          </div>
          <div className="payment-options">
            <label className={form.paymentMethod === "CASH" ? "selected" : ""}>
              <input
                type="radio"
                name="payment"
                value="CASH"
                checked={form.paymentMethod === "CASH"}
                onChange={(e) => update("paymentMethod", e.target.value)}
              />
              <span>
                <strong>Cash</strong>
                <small>Pay on delivery</small>
              </span>
            </label>
            <label
              className={form.paymentMethod === "ECOCASH" ? "selected" : ""}
            >
              <input
                type="radio"
                name="payment"
                value="ECOCASH"
                checked={form.paymentMethod === "ECOCASH"}
                onChange={(e) => update("paymentMethod", e.target.value)}
              />
              <span>
                <strong>EcoCash</strong>
                <small>Arrange payment with us</small>
              </span>
            </label>
          </div>
        </section>
      </div>
      <aside className="order-summary">
        <span className="eyebrow">YOUR SUMMARY</span>
        <h2>A sweet little total.</h2>
        <div className="summary-row">
          <span>Cakes ({count})</span>
          <strong>{currency(subtotal)}</strong>
        </div>
        <div className="summary-row">
          <span>Friday delivery</span>
          <strong>{currency(count > 0 ? DELIVERY_FEE : 0)}</strong>
        </div>
        <div className="summary-total">
          <span>Total</span>
          <strong>{currency(subtotal + (count > 0 ? DELIVERY_FEE : 0))}</strong>
        </div>
        {count > WEEKLY_CAKE_LIMIT && (
          <p className="error-text">
            Your basket exceeds the 20-cake weekly limit.
          </p>
        )}
        {error && <p className="error-text">{error}</p>}
        <button
          className="button button-dark submit-order"
          type="submit"
          disabled={busy || selected.length === 0 || count > WEEKLY_CAKE_LIMIT}
        >
          {busy ? "Sending your order…" : "Place order request"}
          <ArrowUpRight size={17} />
        </button>
        <p className="summary-disclaimer">
          No online payment is taken. Your order is subject to availability and
          confirmation by our team.
        </p>
        <div className="summary-capacity">
          ✳{" "}
          <span>
            Only {WEEKLY_CAKE_LIMIT} cakes are baked each Friday. Order early to
            secure yours.
          </span>
        </div>
      </aside>
    </form>
  );
}
