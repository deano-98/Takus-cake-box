import type { Metadata } from "next";
import { OrderForm } from "@/components/order-form";
export const metadata: Metadata = { title: "Build your order" };
export default function OrderPage() {
  return (
    <main className="order-page">
      <div className="order-heading">
        <span className="eyebrow">YOUR LITTLE CELEBRATION</span>
        <h1>
          Build your <em>order.</em>
        </h1>
        <p>
          Choose your cakes, tell us where to bring them, and we’ll take care of
          the rest.
        </p>
      </div>
      <OrderForm />
    </main>
  );
}
