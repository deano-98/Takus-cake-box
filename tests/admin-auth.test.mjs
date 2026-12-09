import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";
import { hash } from "bcryptjs";
import { NextResponse } from "next/server.js";
import {
  ADMIN_COOKIE,
  adminLoginSchema,
  clearAdminSessionCookie,
  createAdminToken,
  setAdminSessionCookie,
  verifyAdminCredentials,
  verifyAdminToken,
} from "../lib/admin.ts";

const email = "owner@example.test";
const password = randomBytes(18).toString("hex");
const passwordHash = await hash(password, 4);
const authSecret = randomBytes(48).toString("base64url");
const authEnvKeys = ["ADMIN_EMAIL", "ADMIN_PASSWORD_HASH", "AUTH_SECRET"];

function setValidAuthEnvironment() {
  const previous = Object.fromEntries(
    authEnvKeys.map((key) => [key, process.env[key]]),
  );
  const previousNodeEnv = process.env.NODE_ENV;

  process.env.ADMIN_EMAIL = ` ${email.toUpperCase()} `;
  process.env.ADMIN_PASSWORD_HASH = ` ${passwordHash} `;
  process.env.AUTH_SECRET = authSecret;

  return () => {
    for (const key of authEnvKeys) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
    if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousNodeEnv;
  };
}

test("validates the submitted email and bcrypt password", async () => {
  const restore = setValidAuthEnvironment();
  try {
    assert.equal(
      adminLoginSchema.safeParse({
        email: ` ${email.toUpperCase()} `,
        password,
      }).success,
      true,
    );
    assert.equal(
      await verifyAdminCredentials(` ${email.toUpperCase()} `, password),
      "authenticated",
    );
    assert.equal(
      await verifyAdminCredentials(email, `${password}-wrong`),
      "invalid_credentials",
    );
    assert.equal(
      await verifyAdminCredentials("other@example.test", password),
      "invalid_credentials",
    );
  } finally {
    restore();
  }
});

test("reports missing or malformed server credentials as misconfiguration", async () => {
  for (const key of authEnvKeys) {
    const restore = setValidAuthEnvironment();
    try {
      delete process.env[key];
      assert.equal(
        await verifyAdminCredentials(email, password),
        "misconfigured",
        `expected missing ${key} to be detected`,
      );
    } finally {
      restore();
    }
  }

  const restore = setValidAuthEnvironment();
  try {
    process.env.ADMIN_PASSWORD_HASH = "not-a-bcrypt-hash";
    assert.equal(
      await verifyAdminCredentials(email, password),
      "misconfigured",
    );
  } finally {
    restore();
  }
});

test("creates a signed session cookie that persists across requests on HTTPS", () => {
  const restore = setValidAuthEnvironment();
  process.env.NODE_ENV = "production";

  try {
    const token = createAdminToken();
    const response = new NextResponse(null);
    setAdminSessionCookie(response, token);

    const cookie = response.cookies.get(ADMIN_COOKIE);
    assert.ok(cookie);
    assert.equal(cookie.httpOnly, true);
    assert.equal(cookie.secure, true);
    assert.equal(cookie.sameSite, "strict");
    assert.equal(cookie.path, "/");
    assert.equal(cookie.maxAge, 60 * 60 * 12);
    assert.equal(verifyAdminToken(cookie.value), true);
    assert.equal(verifyAdminToken(cookie.value), true);

    const clearResponse = new NextResponse(null);
    clearAdminSessionCookie(clearResponse);
    const clearedCookie = clearResponse.cookies.get(ADMIN_COOKIE);
    assert.ok(clearedCookie);
    assert.equal(clearedCookie.httpOnly, true);
    assert.equal(clearedCookie.secure, true);
    assert.equal(clearedCookie.maxAge, 0);
  } finally {
    restore();
  }
});

test("rejects malformed, tampered, and expired session tokens", () => {
  const restore = setValidAuthEnvironment();
  try {
    const token = createAdminToken();
    const [expiry, signature] = token.split(".");
    assert.equal(verifyAdminToken("malformed"), false);
    assert.equal(verifyAdminToken(`${expiry}.${"0".repeat(64)}`), false);
    assert.equal(verifyAdminToken(`${Date.now() - 1}.${signature}`), false);
  } finally {
    restore();
  }
});
