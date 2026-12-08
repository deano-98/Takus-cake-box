"use client";
import { useRef, useState } from "react";
import { LockKeyhole, LogOut, RefreshCw } from "lucide-react";
import { currency, WEEKLY_CAKE_LIMIT } from "@/lib/products";
import {
  ORDER_STATUSES,
  isOrderStatus,
  type OrderStatus,
} from "@/lib/order-status";
import { createOrderStatusMessage, createWhatsAppUrl } from "@/lib/whatsapp";
type Order = {
  id: string;
  orderNumber: string;
  customerName: string;
  phone: string;
  email: string;
  deliveryDate: string;
  deliveryAddress: string;
  paymentMethod: string;
  notes: string | null;
  subtotal: number;
  deliveryFee: number;
  total: number;
  status: OrderStatus;
  createdAt: string;
  items: { cakeName: string; quantity: number; lineTotal: number }[];
};
export function AdminDashboard({
  initialOrders,
  capacity = [],
}: {
  initialOrders?: Order[];
  capacity?: { date: string; booked: number }[];
}) {
  const [orders, setOrders] = useState(initialOrders ?? []);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [savingOrderIds, setSavingOrderIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [statusNotices, setStatusNotices] = useState<
    Record<string, { kind: "success" | "error"; message: string }>
  >({});
  const inFlightStatusUpdates = useRef(new Set<string>());
  const loggedIn = Boolean(initialOrders);
  async function login(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const response = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await response.json();
    setLoading(false);
    if (!response.ok) {
      setError(data.error);
      return;
    }
    window.location.reload();
  }
  async function updateStatus(id: string, status: OrderStatus) {
    if (inFlightStatusUpdates.current.has(id)) return;
    const previousOrder = orders.find((order) => order.id === id);
    if (!previousOrder || previousOrder.status === status) return;

    inFlightStatusUpdates.current.add(id);
    setSavingOrderIds((current) => new Set(current).add(id));
    setStatusNotices((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
    setOrders((current) =>
      current.map((order) => (order.id === id ? { ...order, status } : order)),
    );

    try {
      const response = await fetch("/api/admin/status", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      const data = (await response.json().catch(() => null)) as {
        id?: unknown;
        status?: unknown;
        error?: unknown;
      } | null;
      if (!response.ok)
        throw new Error(
          typeof data?.error === "string"
            ? data.error
            : "Could not update order status. Please try again.",
        );
      if (!data || data.id !== id || !isOrderStatus(data.status))
        throw new Error("The server returned an invalid status update.");
      const updatedStatus = data.status;

      setOrders((current) =>
        current.map((order) =>
          order.id === id ? { ...order, status: updatedStatus } : order,
        ),
      );
      setStatusNotices((current) => ({
        ...current,
        [id]: { kind: "success", message: "Status saved." },
      }));
    } catch (caught) {
      setOrders((current) =>
        current.map((order) =>
          order.id === id ? { ...order, status: previousOrder.status } : order,
        ),
      );
      setStatusNotices((current) => ({
        ...current,
        [id]: {
          kind: "error",
          message:
            caught instanceof Error
              ? caught.message
              : "Could not update order status. Please try again.",
        },
      }));
    } finally {
      inFlightStatusUpdates.current.delete(id);
      setSavingOrderIds((current) => {
        const next = new Set(current);
        next.delete(id);
        return next;
      });
    }
  }

  function reportMissingCustomerPhone(order: Order) {
    setStatusNotices((current) => ({
      ...current,
      [order.id]: {
        kind: "error",
        message:
          "This order has no valid phone number. Update the customer's number before opening WhatsApp.",
      },
    }));
  }
  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    window.location.reload();
  }
  if (!loggedIn)
    return (
      <div className="admin-login">
        <span className="admin-lock">
          <LockKeyhole />
        </span>
        <span className="eyebrow">PRIVATE AREA</span>
        <h1>
          Kitchen <em>desk.</em>
        </h1>
        <p>Sign in to manage incoming cake orders.</p>
        <form onSubmit={login}>
          <label className="field">
            <span>Admin email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="username"
              placeholder="admin@example.com"
            />
          </label>
          <label className="field">
            <span>Admin password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
          </label>
          {error && <p className="error-text">{error}</p>}
          <button className="button button-dark" disabled={loading}>
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>
    );
  const active = orders.filter(
    (order) => !["COMPLETED", "CANCELLED"].includes(order.status),
  );
  return (
    <div className="admin-dashboard">
      <div className="admin-top">
        <div>
          <span className="eyebrow">THE CAKE STUDIO · OPERATIONS</span>
          <h1>
            Kitchen <em>desk.</em>
          </h1>
        </div>
        <button className="admin-logout" onClick={logout}>
          <LogOut size={16} /> Sign out
        </button>
      </div>
      <div className="admin-stats">
        <div>
          <span>ORDERS LOADED</span>
          <strong>{orders.length}</strong>
        </div>
        <div>
          <span>ACTIVE ORDERS</span>
          <strong>{active.length}</strong>
        </div>
        <div>
          <span>COMPLETED</span>
          <strong>
            {orders.filter((o) => o.status === "COMPLETED").length}
          </strong>
        </div>
      </div>
      <section className="admin-capacity-section">
        <div className="admin-list-heading">
          <h2>Friday production capacity</h2>
          <span>
            {WEEKLY_CAKE_LIMIT} cakes total across all flavours per Friday
          </span>
        </div>
        <div className="admin-capacity-grid">
          {capacity.map((slot) => (
            <div className="admin-capacity-card" key={slot.date}>
              <span>
                {new Date(`${slot.date}T00:00:00`).toLocaleDateString(
                  undefined,
                  { weekday: "long", day: "numeric", month: "short" },
                )}
              </span>
              <strong>
                {slot.booked} <small>/ {WEEKLY_CAKE_LIMIT}</small>
              </strong>
              <div className="capacity-track">
                <i
                  style={{
                    width: `${Math.min(100, (slot.booked / WEEKLY_CAKE_LIMIT) * 100)}%`,
                  }}
                />
              </div>
              <small>
                {Math.max(0, WEEKLY_CAKE_LIMIT - slot.booked)} remaining
              </small>
            </div>
          ))}
        </div>
      </section>
      <div className="admin-list-heading">
        <h2>Recent orders</h2>
        <button
          className="admin-logout"
          onClick={() => window.location.reload()}
        >
          <RefreshCw size={15} /> Refresh
        </button>
      </div>
      {error && <p className="error-text">{error}</p>}
      {orders.length === 0 ? (
        <p className="admin-empty">
          No orders yet. New customer orders will appear here.
        </p>
      ) : (
        <div className="admin-orders">
          {orders.map((order) => {
            const isSaving = savingOrderIds.has(order.id);
            const notice = statusNotices[order.id];
            const whatsappUrl = createWhatsAppUrl(
              order.phone,
              createOrderStatusMessage(order),
            );
            return (
              <article className="admin-order" key={order.id}>
                <div className="admin-order-head">
                  <div>
                    <span className="order-ref">{order.orderNumber}</span>
                    <h3>{order.customerName}</h3>
                    <span className="muted">
                      {new Date(order.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <strong>{currency(order.total)}</strong>
                </div>
                <div className="admin-order-grid">
                  <div>
                    <span>DELIVERY</span>
                    <strong>{order.deliveryDate}</strong>
                    <p>{order.deliveryAddress}</p>
                  </div>
                  <div>
                    <span>CONTACT</span>
                    <strong>{order.phone}</strong>
                    <p>{order.email}</p>
                  </div>
                  <div>
                    <span>PAYMENT</span>
                    <strong>{order.paymentMethod}</strong>
                    <p>
                      {order.items.reduce((n, item) => n + item.quantity, 0)}{" "}
                      cakes total
                    </p>
                  </div>
                </div>
                <ul className="admin-item-list">
                  {order.items.map((item, i) => (
                    <li key={i}>
                      {item.quantity} × {item.cakeName}{" "}
                      <span>{currency(item.lineTotal)}</span>
                    </li>
                  ))}
                </ul>
                {order.notes && (
                  <p className="admin-note">Note: {order.notes}</p>
                )}
                <div className="admin-order-bottom">
                  {isSaving ? (
                    <button
                      type="button"
                      className="admin-message-action"
                      disabled
                    >
                      Wait for status save…
                    </button>
                  ) : whatsappUrl ? (
                    <a
                      className="admin-message-action"
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Message customer ↗
                    </a>
                  ) : (
                    <button
                      type="button"
                      className="admin-message-action"
                      onClick={() => reportMissingCustomerPhone(order)}
                    >
                      Message customer ↗
                    </button>
                  )}
                  <label>
                    Status{" "}
                    <select
                      aria-label={`Status for order ${order.orderNumber}`}
                      value={order.status}
                      disabled={isSaving}
                      onChange={(e) => {
                        if (isOrderStatus(e.target.value))
                          void updateStatus(order.id, e.target.value);
                      }}
                    >
                      {ORDER_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {status.replaceAll("_", " ")}
                        </option>
                      ))}
                    </select>
                    {isSaving && (
                      <span className="admin-status-saving" aria-live="polite">
                        Saving…
                      </span>
                    )}
                  </label>
                </div>
                {notice && (
                  <p
                    className={`admin-status-feedback ${notice.kind}`}
                    role={notice.kind === "error" ? "alert" : "status"}
                    aria-live="polite"
                  >
                    {notice.message}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
