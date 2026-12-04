import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { ADMIN_COOKIE, verifyAdminToken } from "@/lib/admin";
import { AdminDashboard } from "@/components/admin-dashboard";
import { WEEKLY_CAKE_LIMIT } from "@/lib/products";
export const dynamic = "force-dynamic";
function upcomingFridays() {
  const dates: string[] = [];
  const today = new Date();
  const local = new Date(
    today.toLocaleString("en-US", { timeZone: "Africa/Harare" }),
  );
  const day = local.getDay();
  const delta = (5 - day + 7) % 7;
  const first = new Date(local);
  first.setDate(local.getDate() + delta);
  first.setHours(0, 0, 0, 0);
  for (let i = 0; i < 6; i++) {
    const d = new Date(first);
    d.setDate(first.getDate() + i * 7);
    dates.push(
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`,
    );
  }
  return dates;
}
export default async function AdminPage() {
  const cookieStore = await cookies();
  if (!verifyAdminToken(cookieStore.get(ADMIN_COOKIE)?.value))
    return (
      <main className="admin-page">
        <AdminDashboard />
      </main>
    );
  const [orders, capacityRows] = await Promise.all([
    prisma.order.findMany({
      include: { items: true },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    Promise.all(
      upcomingFridays().map(async (date) => {
        const start = new Date(`${date}T00:00:00.000Z`);
        const used = await prisma.orderItem.aggregate({
          _sum: { quantity: true },
          where: {
            order: { deliveryDate: start, status: { not: "CANCELLED" } },
          },
        });
        return {
          date,
          booked: Math.min(WEEKLY_CAKE_LIMIT, used._sum.quantity ?? 0),
        };
      }),
    ),
  ]);
  const serialized = orders.map((order) => ({
    id: order.id,
    orderNumber: order.orderNumber,
    customerName: order.customerName,
    phone: order.phone,
    email: order.email,
    deliveryDate: order.deliveryDate.toISOString().slice(0, 10),
    deliveryAddress: order.deliveryAddress,
    paymentMethod: order.paymentMethod,
    notes: order.notes,
    subtotal: Number(order.subtotal),
    deliveryFee: Number(order.deliveryFee),
    total: Number(order.total),
    status: order.status,
    createdAt: order.createdAt.toISOString(),
    items: order.items.map((item) => ({
      cakeName: item.cakeName,
      quantity: item.quantity,
      lineTotal: Number(item.lineTotal),
    })),
  }));
  return (
    <main className="admin-page">
      <AdminDashboard initialOrders={serialized} capacity={capacityRows} />
    </main>
  );
}
