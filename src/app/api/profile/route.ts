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
  upsertCustomerProfileInNeon,
} from "@/lib/db";
import { readStore } from "@/lib/store";

export const dynamic = "force-dynamic";

function setSessionCookie(res: NextResponse, phoneDigits: string) {
  const token = createCustomerSessionToken(phoneDigits);
  res.cookies.set(CUSTOMER_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 30 * 24 * 60 * 60,
  });
}

async function formatOrdersForProfile(phoneDigits: string) {
  const [orders, store] = await Promise.all([
    findOrdersByMobileOrEmail(phoneDigits),
    readStore(),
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
  try {
    const phoneDigits = await getAuthenticatedCustomerPhone();
    if (!phoneDigits) {
      return NextResponse.json(
        { authenticated: false },
        { headers: { "Cache-Control": "no-store, max-age=0" } }
      );
    }

    const row = await getCustomerRowByPhone(phoneDigits);
    if (!row) {
      return NextResponse.json(
        { authenticated: false },
        { headers: { "Cache-Control": "no-store, max-age=0" } }
      );
    }

    const profile = mapRowToCustomerProfile(row);
    const orders = await formatOrdersForProfile(phoneDigits);

    return NextResponse.json(
      { authenticated: true, profile, orders },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err) {
    console.error("GET /api/profile error:", err);
    return NextResponse.json({ authenticated: false });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const action = String(body.action || "login");
    const rawPhone = String(body.phone || "").trim();
    const phoneDigits = normalizePhoneDigits(rawPhone);
    const pin = String(body.pin || "")
      .replace(/\D/g, "")
      .slice(0, 4);

    if (phoneDigits.length !== 10) {
      return NextResponse.json(
        { error: "Please enter a valid 10-digit mobile number." },
        { status: 400 }
      );
    }
    if (pin.length !== 4) {
      return NextResponse.json(
        { error: "Please enter a 4-digit security PIN." },
        { status: 400 }
      );
    }

    const existing = await getCustomerRowByPhone(phoneDigits);

    if (action === "login") {
      if (!existing) {
        return NextResponse.json(
          {
            error:
              "No profile found for this mobile number yet — tap 'Create Profile' to set yours up!",
          },
          { status: 404 }
        );
      }

      if (existing.pin_hash) {
        if (!verifyCustomerPinHash(phoneDigits, pin, existing.pin_hash)) {
          return NextResponse.json(
            { error: "Incorrect 4-digit PIN. Please try again." },
            { status: 401 }
          );
        }
      } else {
        // Legacy guest order profile without custom PIN yet: accept last 4 digits of phone
        if (pin !== phoneDigits.slice(-4)) {
          return NextResponse.json(
            {
              error:
                "For your first login after a guest order, enter the last 4 digits of your phone number as your PIN.",
            },
            { status: 401 }
          );
        }
        await upsertCustomerProfileInNeon({
          phoneDigits,
          customerName: existing.customer_name,
          phoneRaw: existing.phone_raw,
          pinHash: hashCustomerPin(phoneDigits, pin),
        });
      }

      const freshRow = (await getCustomerRowByPhone(phoneDigits)) || existing;
      const profile = mapRowToCustomerProfile(freshRow);
      const orders = await formatOrdersForProfile(phoneDigits);

      const res = NextResponse.json({
        authenticated: true,
        profile,
        orders,
      });
      setSessionCookie(res, phoneDigits);
      return res;
    }

    // action === "register"
    const customerName = String(body.customerName || "").trim();
    if (!customerName) {
      return NextResponse.json(
        { error: "Please enter your full name." },
        { status: 400 }
      );
    }

    if (existing?.pin_hash) {
      // If profile already has a PIN, verify PIN before allowing overwrite
      if (!verifyCustomerPinHash(phoneDigits, pin, existing.pin_hash)) {
        return NextResponse.json(
          {
            error:
              "An account already exists for this mobile number. Switch to 'Sign In' and enter your 4-digit PIN.",
          },
          { status: 409 }
        );
      }
    } else if (existing && !existing.pin_hash) {
      // Prevent hijacking an existing guest-order profile without matching email or last-4 phone digits
      const incomingEmail = String(body.email || "")
        .trim()
        .toLowerCase();
      const emailMatches =
        existing.email && incomingEmail === existing.email.toLowerCase();
      const last4Matches = pin === phoneDigits.slice(-4);
      if (!emailMatches && !last4Matches) {
        return NextResponse.json(
          {
            error:
              "This mobile number already placed an order — use the last 4 digits of your phone as your initial PIN or enter the same email ID.",
          },
          { status: 401 }
        );
      }
    }

    const profile = await upsertCustomerProfileInNeon({
      phoneDigits,
      customerName,
      phoneRaw: rawPhone,
      email: body.email ? String(body.email) : undefined,
      addressLine1: body.addressLine1 ? String(body.addressLine1) : undefined,
      addressLine2: body.addressLine2 ? String(body.addressLine2) : undefined,
      city: body.city ? String(body.city) : undefined,
      state: body.state ? String(body.state) : undefined,
      pinCode: body.pinCode
        ? String(body.pinCode).replace(/\D/g, "").slice(0, 6)
        : undefined,
      pinHash: hashCustomerPin(phoneDigits, pin),
      wishlist: Array.isArray(body.wishlist)
        ? body.wishlist.map(String)
        : undefined,
    });

    const orders = await formatOrdersForProfile(phoneDigits);
    const res = NextResponse.json({
      authenticated: true,
      profile,
      orders,
    });
    setSessionCookie(res, phoneDigits);
    return res;
  } catch (err) {
    console.error("POST /api/profile error:", err);
    return NextResponse.json(
      { error: "Could not save profile right now." },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const phoneDigits = await getAuthenticatedCustomerPhone();
    if (!phoneDigits) {
      return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    }

    const existing = await getCustomerRowByPhone(phoneDigits);
    if (!existing) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    const body = await req.json();
    const sqlProfile = await upsertCustomerProfileInNeon({
      phoneDigits,
      customerName:
        body.customerName !== undefined
          ? String(body.customerName).trim() || existing.customer_name
          : existing.customer_name,
      phoneRaw: existing.phone_raw,
      email:
        body.email !== undefined
          ? String(body.email).trim().toLowerCase()
          : existing.email || undefined,
      addressLine1:
        body.addressLine1 !== undefined
          ? String(body.addressLine1).trim()
          : existing.address_line1 || undefined,
      addressLine2:
        body.addressLine2 !== undefined
          ? String(body.addressLine2).trim()
          : existing.address_line2 || undefined,
      city:
        body.city !== undefined
          ? String(body.city).trim()
          : existing.city || undefined,
      state:
        body.state !== undefined
          ? String(body.state).trim()
          : existing.state || undefined,
      pinCode:
        body.pinCode !== undefined
          ? String(body.pinCode).replace(/\D/g, "").slice(0, 6)
          : existing.pin_code || undefined,
      pinHash:
        body.newPin && String(body.newPin).replace(/\D/g, "").length === 4
          ? hashCustomerPin(
              phoneDigits,
              String(body.newPin).replace(/\D/g, "")
            )
          : undefined,
      wishlist: Array.isArray(body.wishlist)
        ? body.wishlist.map(String)
        : undefined,
    });

    return NextResponse.json({
      success: true,
      profile: sqlProfile,
    });
  } catch (err) {
    console.error("PUT /api/profile error:", err);
    return NextResponse.json(
      { error: "Unable to update profile." },
      { status: 500 }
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
