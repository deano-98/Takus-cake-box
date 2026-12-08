import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ADMIN_COOKIE, verifyAdminToken } from "@/lib/admin";
import { WEEKLY_CAKE_LIMIT } from "@/lib/products";
import { ORDER_STATUSES } from "@/lib/order-status";
const updateSchema = z.object({
  id: z.string().min(1),
  status: z.enum(ORDER_STATUSES),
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
      error.code === "P2025"
    )
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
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
    const message = error instanceof Error ? error.message : "";
    if (message === "Order not found.")
      return NextResponse.json({ error: message }, { status: 404 });
    if (message.includes("cannot be reactivated"))
      return NextResponse.json({ error: message }, { status: 409 });

    const diagnostic = error instanceof Error ? error.message : String(error);
    console.error("Admin order status update failed", {
      orderId: parsed.data.id,
      errorName: error instanceof Error ? error.name : "UnknownError",
      diagnostic: diagnostic.replace(
        /postgres(?:ql)?:\/\/[^\s]+/gi,
        "[database URL redacted]",
      ),
      prismaCode:
        error instanceof Prisma.PrismaClientKnownRequestError
          ? error.code
          : undefined,
    });
    return NextResponse.json(
      { error: "Could not update order status. Please try again." },
      { status: 500 },
    );
  }
}
