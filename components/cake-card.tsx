"use client";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import type { Cake } from "@/lib/products";
import { currency } from "@/lib/products";
import { trackAnalyticsEvent, toAnalyticsItem } from "@/lib/analytics";
export function CakeCard({ cake, index }: { cake: Cake; index: number }) {
  function selectCake() {
    trackAnalyticsEvent({
      name: "select_item",
      params: {
        item_list_name: "cake_menu",
        items: [toAnalyticsItem(cake, 1, index + 1)],
      },
    });
  }

  return (
    <article
      className="menu-cake-card"
      style={{ animationDelay: `${index * 70}ms` }}
    >
      <Link
        href={`/menu/${cake.id}`}
        className="menu-cake-image"
        onClick={selectCake}
      >
        <Image
          src={cake.image}
          alt={cake.name}
          fill
          sizes="(max-width: 640px) 48vw, (max-width: 1000px) 45vw, 30vw"
          unoptimized
          loading={index < 2 ? "eager" : "lazy"}
        />
        {cake.tag && <span className="menu-cake-tag">{cake.tag}</span>}
        <span className="menu-image-arrow">
          <ArrowUpRight size={18} />
        </span>
      </Link>
      <div className="menu-cake-meta">
        <span>{cake.flavour}</span>
        <span>{cake.size}</span>
      </div>
      <div className="menu-cake-title">
        <h2>{cake.name}</h2>
        <strong>{currency(cake.price)}</strong>
      </div>
      <p>{cake.description}</p>
      <Link
        href={`/menu/${cake.id}`}
        className="view-cake-link"
        onClick={selectCake}
      >
        View cake <ArrowUpRight size={15} />
      </Link>
    </article>
  );
}
