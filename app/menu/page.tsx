import type { Metadata } from "next";
import { CakeCard } from "@/components/cake-card";
import { CakeListTracker } from "@/components/analytics/tracking";
import { cakes } from "@/lib/products";
export const metadata: Metadata = {
  title: "The Cake Menu",
  description:
    "Explore five signature cakes, thoughtfully baked for your celebrations.",
};
export default function MenuPage() {
  return (
    <main className="menu-page">
      <header className="menu-intro">
        <span className="eyebrow">THE CAKE COLLECTION · 01—05</span>
        <h1>
          Made to be <em>shared.</em>
        </h1>
        <p>
          Five signature flavours, each made with care. Find the one that feels
          like your kind of celebration.
        </p>
        <div className="menu-intro-meta">
          <span>FRESHLY BAKED TO ORDER</span>
          <span>FRIDAY DELIVERY · $5 FLAT FEE</span>
        </div>
      </header>
      <CakeListTracker cakes={cakes} />
      <section className="menu-grid" aria-label="Available cakes">
        {cakes.map((cake, index) => (
          <CakeCard key={cake.id} cake={cake} index={index} />
        ))}
      </section>
      <div className="menu-bottom-note">
        <span>01 — 05 / SIGNATURE FLAVOURS</span>
        <span>Made for your moments.</span>
      </div>
    </main>
  );
}
