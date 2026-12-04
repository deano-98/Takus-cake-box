import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ADMIN_COOKIE, verifyAdminToken } from "@/lib/admin";
import { WEEKLY_CAKE_LIMIT } from "@/lib/products";
const updateSchema = z.object({
  id: z.string().min(1),
  status: z.enum([
    "PENDING",
    "CONFIRMED",
    "BAKING",
    "OUT_FOR_DELIVERY",
    "COMPLETED",
    "CANCELLED",
  ]),
});
export async function PATCH(request: NextRequest) {
  if (!verifyAdminToken(request.cookies.get(ADMIN_COOKIE)?.value))
    return NextResponse.json({ error: "Unauthorised." }, { status: 401 });
  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json(
      { error: "Invalid order update." },
      { status: 400 },
    );
  try {
    const updated = await prisma.$transaction(
      async (tx) => {
        const current = await tx.order.findUnique({
          where: { id: parsed.data.id },
          include: { items: true },
        });
        if (!current) throw new Error("Order not found.");
        if (
          current.status === "CANCELLED" &&
          parsed.data.status !== "CANCELLED"
        ) {
          const booked = await tx.orderItem.aggregate({
            _sum: { quantity: true },
            where: {
              order: {
                deliveryDate: current.deliveryDate,
                status: { not: "CANCELLED" },
                id: { not: current.id },
              },
            },
          });
          const restoring = current.items.reduce(
            (sum, item) => sum + item.quantity,
            0,
          );
          const remaining = WEEKLY_CAKE_LIMIT - (booked._sum.quantity ?? 0);
          if (restoring > remaining)
            throw new Error(
              `This order cannot be reactivated: only ${Math.max(0, remaining)} cakes remain for that Friday.`,
            );
        }
        return tx.order.update({
          where: { id: current.id },
          data: { status: parsed.data.status },
        });
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        timeout: 10000,
      },
    );
    return NextResponse.json({ id: updated.id, status: updated.status });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2034"
    )
      return NextResponse.json(
        {
          error:
            "A concurrent order changed Friday capacity. Refresh and try again.",
        },
        { status: 409 },
      );
    const message =
      error instanceof Error ? error.message : "Could not update the order.";
    return NextResponse.json(
      { error: message },
      {
        status: message.includes("only")
          ? 409
          : message === "Order not found."
            ? 404
            : 500,
      },
    );
  }
}
