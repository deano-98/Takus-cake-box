import { createHmac, timingSafeEqual } from "node:crypto";
import { compare } from "bcryptjs";
import { z } from "zod";
import type { NextResponse } from "next/server";

export const ADMIN_COOKIE = "cake_admin_session";
const ADMIN_SESSION_TTL_SECONDS = 60 * 60 * 12;

const adminEmailSchema = z.string().trim().email().max(254);
export const adminLoginSchema = z.object({
  email: adminEmailSchema,
  password: z.string().min(1).max(200),
});

export type AdminCredentialResult =
  "authenticated" | "invalid_credentials" | "misconfigured";

function isBcryptHash(hash: string) {
  return /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(hash);
}

export async function verifyAdminCredentials(
  email: string,
  password: string,
): Promise<AdminCredentialResult> {
  const configuredEmail = process.env.ADMIN_EMAIL?.trim() ?? "";
  const hash = process.env.ADMIN_PASSWORD_HASH?.trim() ?? "";
  const secret = process.env.AUTH_SECRET;
  const parsedEmail = adminEmailSchema.safeParse(configuredEmail);

  if (!parsedEmail.success || !isBcryptHash(hash) || !secret?.trim())
    return "misconfigured";

  let passwordMatches: boolean;
  try {
    passwordMatches = await compare(password, hash);
  } catch {
    return "misconfigured";
  }

  const submittedEmail = adminEmailSchema.safeParse(email);
  const emailMatches =
    submittedEmail.success &&
    submittedEmail.data.toLowerCase() === parsedEmail.data.toLowerCase();

  return emailMatches && passwordMatches
    ? "authenticated"
    : "invalid_credentials";
}

export function createAdminToken() {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET is not configured.");
  const expires = Date.now() + ADMIN_SESSION_TTL_SECONDS * 1000;
  const payload = String(expires);
  const signature = createHmac("sha256", secret).update(payload).digest("hex");
  return `${payload}.${signature}`;
}
export function verifyAdminToken(token?: string) {
  if (!token || !process.env.AUTH_SECRET) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, signature] = parts;
  const expires = Number(payload);
  if (
    !payload ||
    !signature ||
    !/^\d+$/.test(payload) ||
    !Number.isSafeInteger(expires) ||
    expires <= Date.now() ||
    !/^[a-f0-9]{64}$/.test(signature)
  )
    return false;
  const expected = createHmac("sha256", process.env.AUTH_SECRET)
    .update(payload)
    .digest("hex");
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function setAdminSessionCookie(response: NextResponse, token: string) {
  response.cookies.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: ADMIN_SESSION_TTL_SECONDS,
  });
}

export function clearAdminSessionCookie(response: NextResponse) {
  response.cookies.set(ADMIN_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
}
