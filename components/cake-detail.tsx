"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Minus, Plus, ShoppingBag, Check } from "lucide-react";
import type { Cake } from "@/lib/products";
import { currency, WEEKLY_CAKE_LIMIT } from "@/lib/products";
import { useCart } from "@/components/store";
import {
  trackAnalyticsEvent,
  trackContentClick,
  toAnalyticsItem,
} from "@/lib/analytics";
import { useAnalyticsConsent } from "@/components/analytics/analytics-context";
export function CakeDetail({ cake }: { cake: Cake }) {
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const { add, count } = useCart();
  const consent = useAnalyticsConsent();
  const viewTracked = useRef(false);
  const remaining = Math.max(0, WEEKLY_CAKE_LIMIT - count);
  const selectedQuantity = Math.min(quantity, remaining);

  useEffect(() => {
    if (!consent || viewTracked.current) return;
    viewTracked.current = true;
    trackAnalyticsEvent({
      name: "view_item",
      params: {
        currency: "USD",
        value: cake.price,
        items: [toAnalyticsItem(cake)],
      },
    });
  }, [cake, consent]);

  function addToBasket() {
    if (remaining === 0) return;
    for (let i = 0; i < selectedQuantity; i++) add(cake.id);
    trackAnalyticsEvent({
      name: "add_to_cart",
      params: {
        currency: "USD",
        value: cake.price * selectedQuantity,
        items: [toAnalyticsItem(cake, selectedQuantity)],
      },
    });
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1600);
  }

  return (
    <section className="detail-copy">
      <span className="eyebrow">
        {cake.flavour.toUpperCase()} · SIGNATURE CAKE
      </span>
      <h1>
        {cake.name}
        <em>.</em>
      </h1>
      <p className="detail-description">{cake.description}</p>
      <div className="detail-size">
        <span>SIZE</span>
        <strong>{cake.size}</strong>
      </div>
      <div className="detail-price-row">
        <span>FROM</span>
        <strong>{currency(cake.price)}</strong>
      </div>
      <div className="detail-quantity">
        <span>QUANTITY</span>
        <div className="quantity-control">
          <button
            type="button"
            aria-label="Decrease quantity"
            disabled={remaining === 0}
            onClick={() => setQuantity((value) => Math.max(1, value - 1))}
          >
            <Minus size={14} />
          </button>
          <strong>{selectedQuantity}</strong>
          <button
            type="button"
            aria-label="Increase quantity"
            disabled={selectedQuantity >= remaining}
            onClick={() =>
              setQuantity((value) => Math.min(remaining, value + 1))
            }
          >
            <Plus size={14} />
          </button>
        </div>
      </div>
      <button
        className="detail-add-button"
        onClick={addToBasket}
        disabled={remaining === 0}
      >
        {remaining === 0 ? (
          "Basket limit reached"
        ) : added ? (
          <>
            <Check size={17} /> Added to basket
          </>
        ) : (
          <>
            Add to basket <ShoppingBag size={17} />
          </>
        )}
      </button>
      <div className="detail-order-note">
        <span>✳</span>
        <p>
          Freshly baked for Friday delivery. A flat $5 delivery fee is added to
          your order request.
        </p>
      </div>
      <Link
        href="/order"
        className="detail-basket-link"
        onClick={() => trackContentClick("view_basket", "cake_detail")}
      >
        View your basket <ArrowUpRight size={15} />
      </Link>
    </section>
  );
}
