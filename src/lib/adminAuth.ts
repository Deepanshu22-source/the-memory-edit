import crypto from "crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "tme_admin_session";

export function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD || "memoryedit";
}

function getSecret(): string {
  return process.env.ADMIN_SESSION_SECRET || "tme-studio-secret-key-2026";
}

export function createSessionToken(): string {
  const payload = "tme-admin-authorized";
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(`${payload}:${getAdminPassword()}`)
    .digest("hex");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token?: string): boolean {
  if (!token) return false;
  const expected = createSessionToken();
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const jar = await cookies();
  const token = jar.get(ADMIN_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}
