"use client";
import { CartProvider } from "@/components/store";
export function Providers({ children }: { children: React.ReactNode }) {
  return <CartProvider>{children}</CartProvider>;
}
