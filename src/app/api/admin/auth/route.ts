import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  createSessionToken,
  isAdminAuthenticated,
  verifyAdminLogin,
} from "@/lib/adminAuth";
import {
  apiErrorResponse,
  checkRateLimit,
  clearRateLimit,
  extractClientIp,
  generateRequestId,
  sanitizeText,
  writeAuditLog,
} from "@/lib/security";

export async function GET() {
  const authenticated = await isAdminAuthenticated();
  return NextResponse.json(
    { authenticated },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

export async function POST(req: NextRequest) {
  const requestId = generateRequestId();
  const ip = extractClientIp(req);

  const rl = await checkRateLimit({
    bucket: "admin_login",
    identifier: ip,
    maxHits: 5,
    windowSeconds: 900, // 15 minutes distributed lockout across all Vercel instances
  });

  if (!rl.allowed) {
    await writeAuditLog({
      actorType: "system",
      actorId: ip,
      action: "admin.login_rate_limited",
      entityType: "admin_session",
      ipAddress: ip,
    });
    return apiErrorResponse(
      "Too many failed login attempts. Please wait 15 minutes before trying again.",
      429,
      "RATE_LIMITED",
      requestId,
      rl.retryAfterSeconds
    );
  }

  try {
    const body = await req.json();
    const username = sanitizeText(body.username, 80);
    const password = String(body.password || "").slice(0, 200);

    if (!verifyAdminLogin(username, password)) {
      await writeAuditLog({
        actorType: "admin",
        actorId: username || "unknown",
        action: "admin.login_failed",
        entityType: "admin_session",
        ipAddress: ip,
      });
      await new Promise((r) => setTimeout(r, 650));
      return apiErrorResponse(
        "Invalid studio username or password.",
        401,
        "INVALID_CREDENTIALS",
        requestId
      );
    }

    await clearRateLimit("admin_login", ip);
    const token = createSessionToken();
    if (!token) {
      return apiErrorResponse(
        "Admin credentials are not configured on this server.",
        503,
        "SERVER_MISCONFIGURED",
        requestId
      );
    }

    await writeAuditLog({
      actorType: "admin",
      actorId: username,
      action: "admin.login_succeeded",
      entityType: "admin_session",
      ipAddress: ip,
    });

    const res = NextResponse.json(
      { authenticated: true, requestId },
      { headers: { "X-Request-Id": requestId } }
    );
    res.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });
    return res;
  } catch {
    return apiErrorResponse(
      "Invalid request payload.",
      400,
      "BAD_REQUEST",
      requestId
    );
  }
}

export async function DELETE(req: NextRequest) {
  const ip = extractClientIp(req);
  await writeAuditLog({
    actorType: "admin",
    actorId: "studio_admin",
    action: "admin.logout",
    entityType: "admin_session",
    ipAddress: ip,
  });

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
