"use client";
import { useState } from "react";
import { LockKeyhole, LogOut, RefreshCw } from "lucide-react";
import { currency, WEEKLY_CAKE_LIMIT } from "@/lib/products";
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
  status: string;
  createdAt: string;
  items: { cakeName: string; quantity: number; lineTotal: number }[];
};
const statuses = [
  "PENDING",
  "CONFIRMED",
  "BAKING",
  "OUT_FOR_DELIVERY",
  "COMPLETED",
  "CANCELLED",
];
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
  async function updateStatus(id: string, status: string) {
    const response = await fetch("/api/admin/status", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (!response.ok) {
      setError("Could not update this order.");
      return;
    }
    setOrders((current) =>
      current.map((order) => (order.id === id ? { ...order, status } : order)),
    );
    window.location.reload();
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
          {orders.map((order) => (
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
              {order.notes && <p className="admin-note">Note: {order.notes}</p>}
              <div className="admin-order-bottom">
                <a
                  href={`https://wa.me/${order.phone.replace(/\D/g, "")}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Message customer ↗
                </a>
                <label>
                  Status{" "}
                  <select
                    value={order.status}
                    onChange={(e) => updateStatus(order.id, e.target.value)}
                  >
                    {statuses.map((status) => (
                      <option key={status} value={status}>
                        {status.replaceAll("_", " ")}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
