import Image from "next/image";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cakes } from "@/lib/products";
import { TrackedLink } from "@/components/analytics/tracked-link";

export default function HomePage() {
  const hero = cakes[0];
  return (
    <main className="hero-home" aria-label="The Cake Studio home">
      <Image
        src={hero.image}
        alt="A beautifully finished celebration cake"
        fill
        priority
        sizes="100vw"
        unoptimized
        className="hero-home-image"
      />
      <div className="hero-home-shade" />
      <div className="hero-home-top">
        <span className="hero-kicker">SMALL BATCH · MADE WITH CARE</span>
        <span className="hero-edition">HARARE / $5 Delivery</span>
      </div>
      <div className="hero-home-copy">
        <p className="hero-overline">OUR VISION</p>
        <h1>
          A little sweetness.
          <br />
          <em>A lasting memory.</em>
        </h1>
        <p className="hero-subtitle">
          Thoughtfully baked cakes for the moments worth gathering for.
        </p>
      </div>
      <div className="hero-home-bottom">
        <span className="hero-bottom-caption">
          FRESHLY MADE · FRIDAY DELIVERY
        </span>
        <TrackedLink
          href="/menu"
          className="hero-order-link"
          elementName="order_now"
          elementLocation="home_hero"
        >
          Order now <ArrowUpRight size={18} />
        </TrackedLink>
        <span className="hero-scroll-note">
          <ArrowDownRight size={15} /> FIVE SIGNATURE FLAVOURS
        </span>
      </div>
    </main>
  );
}
