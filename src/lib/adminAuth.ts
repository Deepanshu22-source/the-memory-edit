import crypto from "crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "tme_admin_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

function safeCompare(input: string, expected: string): boolean {
  const a = crypto.createHash("sha256").update(input).digest();
  const b = crypto.createHash("sha256").update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

function getExpectedCredentials(): {
  username: string;
  password: string;
  secret: string;
} | null {
  const username = process.env.ADMIN_USERNAME;
  const password = process.env.ADMIN_PASSWORD;
  const secret = process.env.ADMIN_SESSION_SECRET;

  if (process.env.NODE_ENV === "production") {
    // Fail closed in production if encrypted Vercel env vars are not configured
    if (!username || !password || !secret) return null;
    return { username, password, secret };
  }

  return {
    username: username || "thememoryedit",
    password: password || "local-dev-only",
    secret: secret || "local-dev-session-secret",
  };
}

export function verifyAdminLogin(
  inputUsername: string,
  inputPassword: string
): boolean {
  const creds = getExpectedCredentials();
  if (!creds) return false;
  const userOk = safeCompare(inputUsername.trim(), creds.username.trim());
  const passOk = safeCompare(inputPassword, creds.password);
  return userOk && passOk;
}

export function createSessionToken(): string | null {
  const creds = getExpectedCredentials();
  if (!creds) return null;
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const payload = `tme-v2:${expiresAt}`;
  const sig = crypto
    .createHmac("sha256", creds.secret)
    .update(`${payload}:${creds.username}:${creds.password}`)
    .digest("hex");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token?: string): boolean {
  if (!token) return false;
  const creds = getExpectedCredentials();
  if (!creds) return false;

  const dotIdx = token.lastIndexOf(".");
  if (dotIdx <= 0) return false;

  const payload = token.slice(0, dotIdx);
  const providedSig = token.slice(dotIdx + 1);
  const parts = payload.split(":");
  if (parts.length !== 2 || parts[0] !== "tme-v2") return false;

  const expiresAt = Number(parts[1]);
  if (!Number.isFinite(expiresAt) || Date.now() > expiresAt) return false;

  const expectedSig = crypto
    .createHmac("sha256", creds.secret)
    .update(`${payload}:${creds.username}:${creds.password}`)
    .digest("hex");

  return safeCompare(providedSig, expectedSig);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const jar = await cookies();
  const token = jar.get(ADMIN_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}
