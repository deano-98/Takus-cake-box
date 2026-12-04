import { z } from "zod";
import { cakes, DELIVERY_FEE, WEEKLY_CAKE_LIMIT } from "@/lib/products";

export const orderSchema = z.object({
  customerName: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(7).max(30),
  email: z.email(),
  deliveryDate: z.iso.date(),
  deliveryAddress: z.string().trim().min(8).max(500),
  paymentMethod: z.enum(["CASH", "ECOCASH"]),
  notes: z.string().trim().max(500).optional().default(""),
  items: z
    .array(
      z.object({
        cakeId: z.string(),
        quantity: z.number().int().min(1).max(WEEKLY_CAKE_LIMIT),
      }),
    )
    .min(1)
    .max(5),
});
export type OrderInput = z.infer<typeof orderSchema>;

export function getOrderPricing(items: OrderInput["items"]) {
  const normalized = items.map((item) => {
    const cake = cakes.find((candidate) => candidate.id === item.cakeId);
    if (!cake)
      throw new Error("One of the selected cakes is no longer available.");
    return {
      cake,
      quantity: item.quantity,
      lineTotal: cake.price * item.quantity,
    };
  });
  const quantity = normalized.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = normalized.reduce((sum, item) => sum + item.lineTotal, 0);
  return {
    normalized,
    quantity,
    subtotal,
    deliveryFee: DELIVERY_FEE,
    total: subtotal + DELIVERY_FEE,
  };
}

export function isFriday(date: Date) {
  return date.getUTCDay() === 5;
}
