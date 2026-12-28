import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  createSessionToken,
  isAdminAuthenticated,
  verifyAdminLogin,
} from "@/lib/adminAuth";

// Simple per-instance brute-force rate limiter (max 5 failed attempts per 10 mins per IP)
const failedAttempts = new Map<string, { count: number; resetAt: number }>();

function getClientIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

export async function GET() {
  const authenticated = await isAdminAuthenticated();
  return NextResponse.json(
    { authenticated },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const now = Date.now();
  const entry = failedAttempts.get(ip);

  if (entry && now < entry.resetAt && entry.count >= 5) {
    return NextResponse.json(
      {
        error:
          "Too many failed login attempts. Please wait 10 minutes before trying again.",
      },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const username = String(body.username || "");
    const password = String(body.password || "");

    if (!verifyAdminLogin(username, password)) {
      const nextCount = entry && now < entry.resetAt ? entry.count + 1 : 1;
      failedAttempts.set(ip, {
        count: nextCount,
        resetAt: now + 10 * 60 * 1000,
      });
      // Slow down automated brute-force guessing
      await new Promise((r) => setTimeout(r, 700));
      return NextResponse.json(
        { error: "Invalid studio username or password." },
        { status: 401 }
      );
    }

    failedAttempts.delete(ip);
    const token = createSessionToken();
    if (!token) {
      return NextResponse.json(
        { error: "Admin credentials are not configured on this server." },
        { status: 503 }
      );
    }

    const res = NextResponse.json({ authenticated: true });
    res.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ authenticated: false });
  res.cookies.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
  return res;
}
