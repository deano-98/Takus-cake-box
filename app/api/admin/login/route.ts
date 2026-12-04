import { NextRequest, NextResponse } from "next/server";
import { compare } from "bcryptjs";
import { createAdminToken, ADMIN_COOKIE } from "@/lib/admin";
import { z } from "zod";
const schema = z.object({
  email: z.email().max(254),
  password: z.string().min(1).max(200),
});
// Lightweight per-instance throttling. Use an edge/WAF rate limit for multi-instance production deployments.
const attempts = new Map<string, { count: number; until: number }>();
export async function POST(request: NextRequest) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  const current = attempts.get(ip);
  if (current && current.until > now && current.count >= 6)
    return NextResponse.json(
      { error: "Too many attempts. Please wait 15 minutes." },
      { status: 429 },
    );
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json(
      { error: "Enter a valid email and password." },
      { status: 400 },
    );
  const emailMatches =
    parsed.data.email.toLowerCase() ===
    (process.env.ADMIN_EMAIL || "").toLowerCase();
  const hash = process.env.ADMIN_PASSWORD_HASH || "";
  let passwordMatches = false;
  try {
    if (hash) passwordMatches = await compare(parsed.data.password, hash);
  } catch {
    /* Invalid or missing hash is treated as failed authentication. */
  }
  if (!emailMatches || !passwordMatches) {
    const count = current && current.until > now ? current.count + 1 : 1;
    attempts.set(ip, { count, until: now + 15 * 60 * 1000 });
    return NextResponse.json(
      { error: "Email or password is incorrect." },
      { status: 401 },
    );
  }
  attempts.delete(ip);
  let token: string;
  try {
    token = createAdminToken();
  } catch {
    return NextResponse.json(
      { error: "Admin authentication is not configured." },
      { status: 503 },
    );
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
  return response;
}
