import { NextRequest, NextResponse } from "next/server";
import {
  adminLoginSchema,
  createAdminToken,
  setAdminSessionCookie,
  verifyAdminCredentials,
} from "@/lib/admin";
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
  const parsed = adminLoginSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success)
    return NextResponse.json(
      { error: "Enter a valid email and password." },
      { status: 400 },
    );
  const credentials = await verifyAdminCredentials(
    parsed.data.email,
    parsed.data.password,
  );
  if (credentials === "misconfigured")
    return NextResponse.json(
      { error: "Admin sign-in is temporarily unavailable." },
      { status: 503 },
    );
  if (credentials !== "authenticated") {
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
      { error: "Admin sign-in is temporarily unavailable." },
      { status: 503 },
    );
  }
  const response = NextResponse.json({ ok: true });
  setAdminSessionCookie(response, token);
  return response;
}
