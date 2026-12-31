import crypto from "crypto";
import { cookies } from "next/headers";

export const CUSTOMER_COOKIE_NAME = "tme_customer_session";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

function getDerivedSecret(purpose: "pin-hash" | "session-token"): Buffer | null {
  const master = process.env.ADMIN_SESSION_SECRET;
  if (!master) {
    if (process.env.NODE_ENV === "production") {
      return null;
    }
    return crypto
      .createHmac("sha256", "local-dev-only-master-secret")
      .update(`tme-derived:${purpose}`)
      .digest();
  }
  return crypto
    .createHmac("sha256", master)
    .update(`tme-derived:${purpose}`)
    .digest();
}

export function hashCustomerPin(phoneDigits: string, pin: string): string {
  const secret = getDerivedSecret("pin-hash");
  if (!secret) {
    throw new Error("Server signing secret is not configured");
  }
  const cleanPin = pin.replace(/\D/g, "").slice(0, 6);
  return crypto
    .createHmac("sha256", secret)
    .update(`tme-customer-pin:${phoneDigits}:${cleanPin}`)
    .digest("hex");
}

export function verifyCustomerPinHash(
  phoneDigits: string,
  pin: string,
  expectedHash: string
): boolean {
  try {
    const candidate = hashCustomerPin(phoneDigits, pin);
    const a = Buffer.from(candidate, "utf8");
    const b = Buffer.from(expectedHash, "utf8");
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function createCustomerSessionToken(phoneDigits: string): string | null {
  const secret = getDerivedSecret("session-token");
  if (!secret) return null;
  const exp = Date.now() + SESSION_TTL_MS;
  const payload = `${phoneDigits}.${exp}`;
  const sig = crypto
    .createHmac("sha256", secret)
    .update(`tme-customer-session:${payload}`)
    .digest("hex");
  return `${payload}.${sig}`;
}

export function verifyCustomerSessionToken(token?: string): string | null {
  if (!token) return null;
  const secret = getDerivedSecret("session-token");
  if (!secret) return null;

  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [phoneDigits, expStr, sig] = parts;
  const exp = Number(expStr);
  if (!phoneDigits || !Number.isFinite(exp) || Date.now() > exp) return null;

  const expectedSig = crypto
    .createHmac("sha256", secret)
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
