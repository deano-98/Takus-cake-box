"use client";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { WEEKLY_CAKE_LIMIT } from "@/lib/products";
type CartItem = { cakeId: string; quantity: number };
type CartContextValue = {
  items: CartItem[];
  count: number;
  ready: boolean;
  add: (id: string) => void;
  setQuantity: (id: string, quantity: number) => void;
  remove: (id: string) => void;
  clear: () => void;
};
const CartContext = createContext<CartContextValue | null>(null);
export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const stored = localStorage.getItem("cake-studio-cart");
      if (stored) setItems(JSON.parse(stored) as CartItem[]);
    } catch {
      localStorage.removeItem("cake-studio-cart");
    }
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) localStorage.setItem("cake-studio-cart", JSON.stringify(items));
  }, [items, ready]);
  const value = useMemo<CartContextValue>(
    () => ({
      items,
      count: items.reduce((sum, item) => sum + item.quantity, 0),
      ready,
      add: (id) =>
        setItems((current) => {
          const total = current.reduce((sum, item) => sum + item.quantity, 0);
          if (total >= WEEKLY_CAKE_LIMIT) return current;
          const found = current.find((item) => item.cakeId === id);
          return found
            ? current.map((item) =>
                item.cakeId === id
                  ? { ...item, quantity: item.quantity + 1 }
                  : item,
              )
            : [...current, { cakeId: id, quantity: 1 }];
        }),
      setQuantity: (id, quantity) =>
        setItems((current) => {
          if (quantity < 1) return current.filter((item) => item.cakeId !== id);
          const otherTotal = current
            .filter((item) => item.cakeId !== id)
            .reduce((sum, item) => sum + item.quantity, 0);
          return current.map((item) =>
            item.cakeId === id
              ? {
                  ...item,
                  quantity: Math.max(
                    1,
                    Math.min(WEEKLY_CAKE_LIMIT - otherTotal, quantity),
                  ),
                }
              : item,
          );
        }),
      remove: (id) =>
        setItems((current) => current.filter((item) => item.cakeId !== id)),
      clear: () => setItems([]),
    }),
    [items, ready],
  );
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
export function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error("useCart must be used inside CartProvider");
  return value;
}
