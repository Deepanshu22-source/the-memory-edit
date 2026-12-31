import { NextRequest, NextResponse } from "next/server";
import {
  createCustomerSessionToken,
  CUSTOMER_COOKIE_NAME,
  getAuthenticatedCustomerPhone,
  hashCustomerPin,
  verifyCustomerPinHash,
} from "@/lib/customerAuth";
import {
  findOrdersByMobileOrEmail,
  getCustomerRowByPhone,
  mapRowToCustomerProfile,
  normalizePhoneDigits,
  recordCustomerLoginTimestamp,
  upsertCustomerProfileInNeon,
} from "@/lib/db";
import {
  apiErrorResponse,
  checkRateLimit,
  clearRateLimit,
  extractClientIp,
  generateRequestId,
  sanitizeText,
  validateEmail,
  validatePinCode,
  writeAuditLog,
} from "@/lib/security";
import { readStore } from "@/lib/store";

export const dynamic = "force-dynamic";

function setSessionCookie(res: NextResponse, phoneDigits: string): boolean {
  const token = createCustomerSessionToken(phoneDigits);
  if (!token) return false;
  res.cookies.set(CUSTOMER_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 30 * 24 * 60 * 60,
  });
  return true;
}

async function formatOrdersForProfile(phoneDigits: string) {
  const [orders, store] = await Promise.all([
    findOrdersByMobileOrEmail(phoneDigits),
    readStore({ includeOrders: false }),
  ]);
  return orders.map((ord) => {
    const matchedDesign = store.designs.find((d) => d.id === ord.designId);
    return {
      id: ord.id,
      createdAt: ord.createdAt,
      designTitle: ord.designTitle,
      packageName: ord.packageName,
      totalPages: ord.totalPages,
      finalTotal: ord.finalTotal,
      status: ord.status,
      proofStatus: ord.proofStatus || "not_uploaded",
      city: ord.city,
      pinCode: ord.pinCode,
      courierName: ord.courierName,
      trackingNumber: ord.trackingNumber,
      trackingUrl: ord.trackingUrl,
      coverImage: matchedDesign?.coverImage,
    };
  });
}

export async function GET() {
  const requestId = generateRequestId();
  try {
    const phoneDigits = await getAuthenticatedCustomerPhone();
    if (!phoneDigits) {
      return NextResponse.json(
        { authenticated: false, requestId },
        {
          headers: {
            "Cache-Control": "no-store, max-age=0",
            "X-Request-Id": requestId,
          },
        }
      );
    }

    const row = await getCustomerRowByPhone(phoneDigits);
    if (!row) {
      return NextResponse.json(
        { authenticated: false, requestId },
        {
          headers: {
            "Cache-Control": "no-store, max-age=0",
            "X-Request-Id": requestId,
          },
        }
      );
    }

    const profile = mapRowToCustomerProfile(row);
    const orders = await formatOrdersForProfile(phoneDigits);

    return NextResponse.json(
      { authenticated: true, profile, orders, requestId },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
          "X-Request-Id": requestId,
        },
      }
    );
  } catch (err) {
    console.error("GET /api/profile error:", err);
    return NextResponse.json({ authenticated: false, requestId });
  }
}

export async function POST(req: NextRequest) {
  const requestId = generateRequestId();
  const ip = extractClientIp(req);

  try {
    const body = await req.json();
    const action = sanitizeText(body.action, 20) || "login";
    const rawPhone = sanitizeText(body.phone, 24);
    const phoneDigits = normalizePhoneDigits(rawPhone);
    const pin = String(body.pin || "")
      .replace(/\D/g, "")
      .slice(0, 4);

    if (phoneDigits.length !== 10) {
      return apiErrorResponse(
        "Please enter a valid 10-digit mobile number.",
        400,
        "VALIDATION_ERROR",
        requestId
      );
    }
    if (pin.length !== 4) {
      return apiErrorResponse(
        "Please enter a 4-digit security PIN.",
        400,
        "VALIDATION_ERROR",
        requestId
      );
    }

    // Distributed brute-force protection on 4-digit customer PINs
    const rateKey = `${ip}:${phoneDigits}`;
    const rl = await checkRateLimit({
      bucket: "profile_pin",
      identifier: rateKey,
      maxHits: 8,
      windowSeconds: 900, // 15 minutes
    });

    if (!rl.allowed) {
      await writeAuditLog({
        actorType: "system",
        actorId: phoneDigits,
        action: "customer.pin_rate_limited",
        entityType: "customer",
        entityId: phoneDigits,
        ipAddress: ip,
      });
      return apiErrorResponse(
        "Too many failed PIN attempts. Please wait 15 minutes before trying again.",
        429,
        "RATE_LIMITED",
        requestId,
        rl.retryAfterSeconds
      );
    }

    const existing = await getCustomerRowByPhone(phoneDigits);

    if (action === "login") {
      if (!existing) {
        return apiErrorResponse(
          "No profile found for this mobile number yet — tap 'Create Profile' to set yours up!",
          404,
          "NOT_FOUND",
          requestId
        );
      }

      if (existing.pin_hash) {
        if (!verifyCustomerPinHash(phoneDigits, pin, existing.pin_hash)) {
          await writeAuditLog({
            actorType: "customer",
            actorId: phoneDigits,
            action: "customer.login_failed",
            entityType: "customer",
            entityId: phoneDigits,
            ipAddress: ip,
          });
          return apiErrorResponse(
            "Incorrect 4-digit PIN. Please try again.",
            401,
            "INVALID_PIN",
            requestId
          );
        }
        await recordCustomerLoginTimestamp(phoneDigits);
      } else {
        if (pin !== phoneDigits.slice(-4)) {
          return apiErrorResponse(
            "For your first login after a guest order, enter the last 4 digits of your phone number as your PIN.",
            401,
            "INVALID_PIN",
            requestId
          );
        }
        await upsertCustomerProfileInNeon({
          phoneDigits,
          customerName: existing.customer_name,
          phoneRaw: existing.phone_raw,
          pinHash: hashCustomerPin(phoneDigits, pin),
          markLogin: true,
        });
      }

      await clearRateLimit("profile_pin", rateKey);
      await writeAuditLog({
        actorType: "customer",
        actorId: phoneDigits,
        action: "customer.login_succeeded",
        entityType: "customer",
        entityId: phoneDigits,
        ipAddress: ip,
      });

      const freshRow = (await getCustomerRowByPhone(phoneDigits)) || existing;
      const profile = mapRowToCustomerProfile(freshRow);
      const orders = await formatOrdersForProfile(phoneDigits);

      const res = NextResponse.json(
        {
          authenticated: true,
          profile,
          orders,
          requestId,
        },
        { headers: { "X-Request-Id": requestId } }
      );
      setSessionCookie(res, phoneDigits);
      return res;
    }

    // action === "register"
    const customerName = sanitizeText(body.customerName, 120);
    if (!customerName) {
      return apiErrorResponse(
        "Please enter your full name.",
        400,
        "VALIDATION_ERROR",
        requestId
      );
    }

    if (existing?.pin_hash) {
      if (!verifyCustomerPinHash(phoneDigits, pin, existing.pin_hash)) {
        return apiErrorResponse(
          "An account already exists for this mobile number. Switch to 'Sign In' and enter your 4-digit PIN.",
          409,
          "ACCOUNT_EXISTS",
          requestId
        );
      }
    } else if (existing && !existing.pin_hash) {
      const incomingEmail = validateEmail(body.email) || "";
      const emailMatches =
        existing.email && incomingEmail === existing.email.toLowerCase();
      const last4Matches = pin === phoneDigits.slice(-4);
      if (!emailMatches && !last4Matches) {
        return apiErrorResponse(
          "This mobile number already placed an order — use the last 4 digits of your phone as your initial PIN or enter the same email ID.",
          401,
          "CLAIM_VERIFICATION_REQUIRED",
          requestId
        );
      }
    }

    const profile = await upsertCustomerProfileInNeon({
      phoneDigits,
      customerName,
      phoneRaw: rawPhone,
      email: validateEmail(body.email),
      addressLine1: sanitizeText(body.addressLine1, 200) || undefined,
      addressLine2: sanitizeText(body.addressLine2, 200) || undefined,
      city: sanitizeText(body.city, 100) || undefined,
      state: sanitizeText(body.state, 100) || undefined,
      pinCode: validatePinCode(body.pinCode),
      pinHash: hashCustomerPin(phoneDigits, pin),
      wishlist: Array.isArray(body.wishlist)
        ? body.wishlist.slice(0, 50).map((x: unknown) => sanitizeText(x, 64))
        : undefined,
      markLogin: true,
    });

    await clearRateLimit("profile_pin", rateKey);
    await writeAuditLog({
      actorType: "customer",
      actorId: phoneDigits,
      action: "customer.profile_registered",
      entityType: "customer",
      entityId: phoneDigits,
      ipAddress: ip,
    });

    const orders = await formatOrdersForProfile(phoneDigits);
    const res = NextResponse.json(
      {
        authenticated: true,
        profile,
        orders,
        requestId,
      },
      { headers: { "X-Request-Id": requestId } }
    );
    setSessionCookie(res, phoneDigits);
    return res;
  } catch (err) {
    console.error("POST /api/profile error:", err);
    return apiErrorResponse(
      "Could not save profile right now.",
      500,
      "INTERNAL_ERROR",
      requestId
    );
  }
}

export async function PUT(req: NextRequest) {
  const requestId = generateRequestId();
  try {
    const phoneDigits = await getAuthenticatedCustomerPhone();
    if (!phoneDigits) {
      return apiErrorResponse("Not signed in", 401, "UNAUTHORIZED", requestId);
    }

    const existing = await getCustomerRowByPhone(phoneDigits);
    if (!existing) {
      return apiErrorResponse(
        "Profile not found",
        404,
        "NOT_FOUND",
        requestId
      );
    }

    const body = await req.json();
    const sqlProfile = await upsertCustomerProfileInNeon({
      phoneDigits,
      customerName:
        body.customerName !== undefined
          ? sanitizeText(body.customerName, 120) || existing.customer_name
          : existing.customer_name,
      phoneRaw: existing.phone_raw,
      email:
        body.email !== undefined
          ? validateEmail(body.email)
          : existing.email || undefined,
      addressLine1:
        body.addressLine1 !== undefined
          ? sanitizeText(body.addressLine1, 200)
          : existing.address_line1 || undefined,
      addressLine2:
        body.addressLine2 !== undefined
          ? sanitizeText(body.addressLine2, 200)
          : existing.address_line2 || undefined,
      city:
        body.city !== undefined
          ? sanitizeText(body.city, 100)
          : existing.city || undefined,
      state:
        body.state !== undefined
          ? sanitizeText(body.state, 100)
          : existing.state || undefined,
      pinCode:
        body.pinCode !== undefined
          ? validatePinCode(body.pinCode)
          : existing.pin_code || undefined,
      pinHash:
        body.newPin && String(body.newPin).replace(/\D/g, "").length === 4
          ? hashCustomerPin(
              phoneDigits,
              String(body.newPin).replace(/\D/g, "")
            )
          : undefined,
      wishlist: Array.isArray(body.wishlist)
        ? body.wishlist.slice(0, 50).map((x: unknown) => sanitizeText(x, 64))
        : undefined,
    });

    return NextResponse.json(
      {
        success: true,
        profile: sqlProfile,
        requestId,
      },
      { headers: { "X-Request-Id": requestId } }
    );
  } catch (err) {
    console.error("PUT /api/profile error:", err);
    return apiErrorResponse(
      "Unable to update profile.",
      500,
      "INTERNAL_ERROR",
      requestId
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ success: true });
  res.cookies.set(CUSTOMER_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
