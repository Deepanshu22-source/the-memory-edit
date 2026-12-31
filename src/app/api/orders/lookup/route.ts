import { NextRequest, NextResponse } from "next/server";
import {
  apiErrorResponse,
  checkRateLimit,
  extractClientIp,
  generateRequestId,
  sanitizeText,
} from "@/lib/security";
import { lookupOrdersByContact, readStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const requestId = generateRequestId();
  const ip = extractClientIp(req);

  const rl = await checkRateLimit({
    bucket: "order_lookup",
    identifier: ip,
    maxHits: 18,
    windowSeconds: 600, // max 18 lookups per 10 mins per IP to prevent contact enumeration
  });

  if (!rl.allowed) {
    return apiErrorResponse(
      "Too many order searches right now. Please wait a few minutes and try again.",
      429,
      "RATE_LIMITED",
      requestId,
      rl.retryAfterSeconds
    );
  }

  try {
    const body = await req.json();
    const contact = sanitizeText(body.contact, 160);

    if (!contact) {
      return apiErrorResponse(
        "Please enter your 10-digit mobile number or email ID.",
        400,
        "VALIDATION_ERROR",
        requestId
      );
    }

    const isEmail = contact.includes("@");
    const digits = contact.replace(/\D/g, "");
    if (!isEmail && digits.length < 10) {
      return apiErrorResponse(
        "Enter a valid 10-digit mobile number or email address.",
        400,
        "VALIDATION_ERROR",
        requestId
      );
    }

    const [orders, store] = await Promise.all([
      lookupOrdersByContact(contact),
      readStore({ includeOrders: false }),
    ]);

    const results = orders.map((ord) => {
      const matchedDesign = store.designs.find((d) => d.id === ord.designId);
      const firstName = ord.customerName.split(" ")[0] || ord.customerName;
      return {
        id: ord.id,
        createdAt: ord.createdAt,
        customerFirstName: firstName,
        designTitle: ord.designTitle,
        packageName: ord.packageName,
        totalPages: ord.totalPages,
        finalTotal: ord.finalTotal,
        status: ord.status,
        proofStatus: ord.proofStatus || "not_uploaded",
        city: ord.city,
        state: ord.state,
        pinCode: ord.pinCode,
        courierName: ord.courierName,
        hasTracking: Boolean(ord.trackingNumber),
        coverImage: matchedDesign?.coverImage,
      };
    });

    return NextResponse.json(
      { orders: results, requestId },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
          "X-Request-Id": requestId,
        },
      }
    );
  } catch (err) {
    console.error("Order lookup failed:", err);
    return apiErrorResponse(
      "Unable to search orders right now.",
      500,
      "INTERNAL_ERROR",
      requestId
    );
  }
}
