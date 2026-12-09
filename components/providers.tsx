"use client";
import { AnalyticsProvider } from "@/components/analytics/analytics-provider";
import { CartProvider } from "@/components/store";
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <CartProvider>
      <AnalyticsProvider>{children}</AnalyticsProvider>
    </CartProvider>
  );
}
