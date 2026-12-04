import { createHmac, timingSafeEqual } from "node:crypto";
export const ADMIN_COOKIE = "cake_admin_session";
export function createAdminToken() {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is not configured.");
  const expires = Date.now() + 12 * 60 * 60 * 1000;
  const payload = String(expires);
  const signature = createHmac("sha256", secret).update(payload).digest("hex");
  return `${payload}.${signature}`;
}
export function verifyAdminToken(token?: string) {
  if (!token || !process.env.AUTH_SECRET) return false;
  const [payload, signature] = token.split(".");
  if (
    !payload ||
    !signature ||
    !/^\d+$/.test(payload) ||
    Number(payload) < Date.now()
  )
    return false;
  const expected = createHmac("sha256", process.env.AUTH_SECRET)
    .update(payload)
    .digest("hex");
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
