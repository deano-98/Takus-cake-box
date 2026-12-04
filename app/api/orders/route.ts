import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { orderSchema, getOrderPricing, isFriday } from "@/lib/order";
import { WEEKLY_CAKE_LIMIT } from "@/lib/products";

export async function GET(request: NextRequest) {
  const dateValue = request.nextUrl.searchParams.get("date");
  if (!dateValue || !/^\d{4}-\d{2}-\d{2}$/.test(dateValue))
    return NextResponse.json(
      { error: "Choose a valid Friday." },
      { status: 400 },
    );
  const date = new Date(`${dateValue}T00:00:00.000Z`);
  if (!isFriday(date))
    return NextResponse.json(
      { error: "Delivery is available on Fridays only." },
      { status: 400 },
    );
  const used = await prisma.orderItem.aggregate({
    _sum: { quantity: true },
    where: { order: { deliveryDate: date, status: { not: "CANCELLED" } } },
  });
  return NextResponse.json({
    remaining: Math.max(0, WEEKLY_CAKE_LIMIT - (used._sum.quantity ?? 0)),
  });
}

export async function POST(request: NextRequest) {
  const parsed = orderSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json(
      { error: "Please check the information in your order form." },
      { status: 400 },
    );
  const input = parsed.data;
  const deliveryDate = new Date(`${input.deliveryDate}T00:00:00.000Z`);
  if (!isFriday(deliveryDate))
    return NextResponse.json(
      { error: "We deliver on Fridays only. Please choose a Friday." },
      { status: 400 },
    );
  const harareToday = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Harare",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  if (input.deliveryDate < harareToday)
    return NextResponse.json(
      { error: "Please choose a date that is not in the past." },
      { status: 400 },
    );
  let pricing;
  try {
    pricing = getOrderPricing(input.items);
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Invalid cake selection.",
      },
      { status: 400 },
    );
  }
  if (pricing.quantity > WEEKLY_CAKE_LIMIT)
    return NextResponse.json(
      {
        error: `A maximum of ${WEEKLY_CAKE_LIMIT} cakes total across all flavours can be ordered for each Friday.`,
      },
      { status: 400 },
    );
  const orderNumber = `CAKE-${input.deliveryDate.replaceAll("-", "")}-${randomBytes(4).toString("hex").toUpperCase()}`;
  try {
    // Serializable isolation prevents two simultaneous requests from overselling the same Friday's batch.
    const order = await prisma.$transaction(
      async (tx) => {
        const used = await tx.orderItem.aggregate({
          _sum: { quantity: true },
          where: { order: { deliveryDate, status: { not: "CANCELLED" } } },
        });
        const remaining = WEEKLY_CAKE_LIMIT - (used._sum.quantity ?? 0);
        if (pricing.quantity > remaining)
          throw new Error(
            `Only ${Math.max(remaining, 0)} cakes remain for this Friday. Please adjust your basket or choose another Friday.`,
          );
        return tx.order.create({
          data: {
            orderNumber,
            customerName: input.customerName,
            phone: input.phone,
            email: input.email,
            deliveryDate,
            deliveryAddress: input.deliveryAddress,
            paymentMethod: input.paymentMethod,
            notes: input.notes || null,
            subtotal: pricing.subtotal,
            deliveryFee: pricing.deliveryFee,
            total: pricing.total,
            items: {
              create: pricing.normalized.map(
                ({ cake, quantity, lineTotal }) => ({
                  cakeId: cake.id,
                  cakeName: cake.name,
                  unitPrice: cake.price,
                  quantity,
                  lineTotal,
                }),
              ),
            },
          },
        });
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        timeout: 10000,
      },
    );
    const itemLines = pricing.normalized
      .map(
        ({ cake, quantity, lineTotal }) =>
          `${quantity} × ${cake.name} — $${lineTotal.toFixed(2)}`,
      )
      .join("\n");
    const message = `NEW CAKE ORDER\nReference: ${order.orderNumber}\n\nCustomer: ${input.customerName}\nPhone: ${input.phone}\nEmail: ${input.email}\nDelivery: ${input.deliveryDate}\nAddress: ${input.deliveryAddress}\nPayment: ${input.paymentMethod}\n\n${itemLines}\n\nCakes: ${pricing.quantity}\nSubtotal: $${pricing.subtotal.toFixed(2)}\nDelivery: $${pricing.deliveryFee.toFixed(2)}\nTOTAL: $${pricing.total.toFixed(2)}\n\nNotes: ${input.notes || "None"}`;
    const phone = (process.env.NEXT_PUBLIC_WHATSAPP_PHONE || "").replace(
      /\D/g,
      "",
    );
    const whatsappUrl = phone
      ? `https://wa.me/${phone}?text=${encodeURIComponent(message)}`
      : "";
    // Email is optional; database persistence succeeds even if email credentials are not configured.
    if (process.env.RESEND_API_KEY && process.env.ORDER_FROM_EMAIL) {
      try {
        await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: process.env.ORDER_FROM_EMAIL,
            to: [input.email],
            subject: `Your cake order ${order.orderNumber}`,
            text: `Thank you for your order, ${input.customerName}.\n\nYour order reference is ${order.orderNumber}.\nDelivery date: ${input.deliveryDate}.\nTotal: $${pricing.total.toFixed(2)}.\n\nOur team will confirm your order shortly.`,
          }),
        });
      } catch (emailError) {
        // Email is a secondary notification; never turn a saved order into a failed customer submission.
        console.error("Order confirmation email failed", emailError);
      }
    }
    return NextResponse.json(
      { orderNumber: order.orderNumber, whatsappUrl },
      { status: 201 },
    );
  } catch (error) {
    const serializationConflict =
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2034";
    const message = serializationConflict
      ? "Several orders arrived at once. Please try submitting again so we can recheck Friday availability."
      : error instanceof Error
        ? error.message
        : "We couldn't save your order. Please try again.";
    const status =
      message.includes("Only") || serializationConflict ? 409 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
