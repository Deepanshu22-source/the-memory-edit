import crypto from "crypto";
import { cookies } from "next/headers";

export const CUSTOMER_COOKIE_NAME = "tme_customer_session";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

function getSigningSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    "tme-customer-profile-fallback-secret-2026"
  );
}

export function hashCustomerPin(phoneDigits: string, pin: string): string {
  const cleanPin = pin.replace(/\D/g, "").slice(0, 6);
  return crypto
    .createHmac("sha256", getSigningSecret())
    .update(`tme-customer-pin:${phoneDigits}:${cleanPin}`)
    .digest("hex");
}

export function verifyCustomerPinHash(
  phoneDigits: string,
  pin: string,
  expectedHash: string
): boolean {
  const candidate = hashCustomerPin(phoneDigits, pin);
  const a = Buffer.from(candidate, "utf8");
  const b = Buffer.from(expectedHash, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function createCustomerSessionToken(phoneDigits: string): string {
  const exp = Date.now() + SESSION_TTL_MS;
  const payload = `${phoneDigits}.${exp}`;
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(`tme-customer-session:${payload}`)
    .digest("hex");
  return `${payload}.${sig}`;
}

export function verifyCustomerSessionToken(token?: string): string | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [phoneDigits, expStr, sig] = parts;
  const exp = Number(expStr);
  if (!phoneDigits || !Number.isFinite(exp) || Date.now() > exp) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(`tme-customer-session:${phoneDigits}.${expStr}`)
    .digest("hex");

  const a = Buffer.from(sig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length) return null;
  if (!crypto.timingSafeEqual(a, b)) return null;
  return phoneDigits;
}

export async function getAuthenticatedCustomerPhone(): Promise<string | null> {
  const store = await cookies();
  const token = store.get(CUSTOMER_COOKIE_NAME)?.value;
  return verifyCustomerSessionToken(token);
}
