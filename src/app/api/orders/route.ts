import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { getSql, hasNeonDatabase, normalizePhoneDigits } from "@/lib/db";
import {
  buildNewOrderAlertLines,
  sendOwnerNotification,
} from "@/lib/notifications";
import {
  apiErrorResponse,
  checkRateLimit,
  extractClientIp,
  generateRequestId,
  sanitizeText,
  validateEmail,
  validateHttpUrl,
  validatePinCode,
  writeAuditLog,
} from "@/lib/security";
import { createSingleOrder, readStore } from "@/lib/store";
import { CustomerUploadedPhoto, OrderInquiry } from "@/types/store";

export async function POST(req: NextRequest) {
  const requestId = generateRequestId();
  const ip = extractClientIp(req);

  const rl = await checkRateLimit({
    bucket: "order_create",
    identifier: ip,
    maxHits: 12,
    windowSeconds: 600, // max 12 new orders per 10 mins per IP
  });

  if (!rl.allowed) {
    return apiErrorResponse(
      "Too many order requests from this connection. Please wait a few minutes and try again.",
      429,
      "RATE_LIMITED",
      requestId,
      rl.retryAfterSeconds
    );
  }

  try {
    const body = await req.json();
    const store = await readStore({ includeOrders: false });

    const customerName = sanitizeText(body.customerName, 120);
    const phone = sanitizeText(body.phone, 24);
    const phoneDigits = normalizePhoneDigits(phone);
    const email = validateEmail(body.email);
    const addressLine1 = sanitizeText(body.addressLine1, 200) || undefined;
    const addressLine2 = sanitizeText(body.addressLine2, 200) || undefined;
    const city = sanitizeText(body.city, 100) || undefined;
    const state = sanitizeText(body.state, 100) || undefined;
    const pinCode = validatePinCode(body.pinCode);

    if (!customerName || phoneDigits.length < 10) {
      return apiErrorResponse(
        "Please enter your full name and a valid 10-digit mobile / WhatsApp number.",
        400,
        "VALIDATION_ERROR",
        requestId
      );
    }

    const pkg =
      store.packages.find((p) => p.id === body.packageId) ||
      store.packages.find((p) => p.active) ||
      store.packages[0];

    const design =
      store.designs.find((d) => d.id === body.designId) ||
      store.designs.find((d) => d.active) ||
      store.designs[0];

    const extraPages = Math.max(0, Math.min(40, Math.floor(Number(body.extraPages || 0))));
    const copies = Math.max(1, Math.min(100, Math.floor(Number(body.copies || 1))));
    const extraCost = extraPages * store.settings.extraSpreadPrice * copies;

    const requestedAddonIds: string[] = Array.isArray(body.addonIds)
      ? body.addonIds.map((x: unknown) => sanitizeText(x, 64))
      : [];
    const selectedAddons = store.addons
      .filter((a) => a.active && requestedAddonIds.includes(a.id))
      .map((a) => ({ id: a.id, name: a.name, price: a.price }));

    const addonsTotal = selectedAddons.reduce((sum, a) => sum + a.price, 0);
    const itemsSubtotal = (pkg?.price || 0) * copies + extraCost + addonsTotal;

    const stdShipping = store.settings.shippingCharge ?? 79;
    const bulkMin = store.settings.freeShippingBulkQty ?? 3;
    const shippingCost = copies >= bulkMin ? 0 : stdShipping;

    const rawCode = sanitizeText(body.couponCode, 40).toUpperCase();
    let discountAmount = 0;
    let appliedCode: string | undefined;

    if (rawCode) {
      const matched = store.coupons.find(
        (c) => c.active && c.code.toUpperCase() === rawCode
      );
      if (matched && itemsSubtotal >= matched.minOrderAmount) {
        let couponAllowed = true;
        if (hasNeonDatabase()) {
          try {
            const sql = getSql();
            const dbCoupon = await sql`
              SELECT max_uses, used_count, expires_at
              FROM tme_coupons
              WHERE UPPER(code) = ${rawCode}
              LIMIT 1
            `;
            if (dbCoupon.length > 0) {
              const row = dbCoupon[0];
              if (
                row.max_uses !== null &&
                Number(row.used_count) >= Number(row.max_uses)
              ) {
                couponAllowed = false;
              }
              if (
                row.expires_at &&
                new Date(String(row.expires_at)).getTime() < Date.now()
              ) {
                couponAllowed = false;
              }
            }
          } catch {
            // Non-blocking coupon metadata check
          }
        }

        if (couponAllowed) {
          appliedCode = matched.code.toUpperCase();
          discountAmount =
            matched.type === "percentage"
              ? Math.round((itemsSubtotal * matched.value) / 100)
              : matched.value;
          discountAmount = Math.min(discountAmount, itemsSubtotal);
        }
      }
    }

    const subtotal = itemsSubtotal + shippingCost;
    const finalTotal = Math.max(0, itemsSubtotal - discountAmount + shippingCost);

    const requestedId = sanitizeText(body.orderId, 20).toUpperCase();
    const candidateId = /^TME-\d{4,8}$/.test(requestedId)
      ? requestedId
      : `TME-${Math.floor(1000 + Math.random() * 9000)}`;

    const idempotencyKey =
      sanitizeText(
        req.headers.get("x-idempotency-key") || body.idempotencyKey,
        120
      ) || undefined;

    const uploadedPhotos: CustomerUploadedPhoto[] = Array.isArray(
      body.uploadedPhotos
    )
      ? body.uploadedPhotos
          .filter((p: CustomerUploadedPhoto) => p && typeof p.url === "string")
          .slice(0, 60)
          .map((p: CustomerUploadedPhoto, idx: number) => ({
            id: sanitizeText(p.id, 64) || `ph-${Date.now()}-${idx}`,
            url: validateHttpUrl(p.url) || "",
            name: sanitizeText(p.name, 120) || `photo-${idx + 1}.jpg`,
            caption: sanitizeText(p.caption, 240) || undefined,
            uploadedAt: p.uploadedAt || new Date().toISOString(),
          }))
          .filter((p: CustomerUploadedPhoto) => Boolean(p.url))
      : [];

    const rawPaymentOption = sanitizeText(body.paymentOption, 32) || "pay_after_dm";
    const paymentOption: OrderInquiry["paymentOption"] =
      rawPaymentOption === "slot_advance" || rawPaymentOption === "full_upi"
        ? rawPaymentOption
        : "pay_after_dm";

    const paymentDeclaredAmount =
      paymentOption === "slot_advance"
        ? store.settings.slotAdvanceAmount
        : paymentOption === "full_upi"
        ? finalTotal
        : 0;

    const coverColorRaw = sanitizeText(body.coverColor, 20);
    const validCoverColor = /^#[0-9a-fA-F]{3,8}$/.test(coverColorRaw)
      ? coverColorRaw
      : design?.coverBg || "#8D2A32";

    const draftOrder: OrderInquiry = {
      id: candidateId,
      createdAt: new Date().toISOString(),
      customerName,
      phone,
      email,
      addressLine1,
      addressLine2,
      city,
      state,
      pinCode,
      occasion:
        sanitizeText(body.occasion, 80) ||
        design?.category ||
        "Custom Keepsake",
      occasionDate: sanitizeText(body.occasionDate, 40) || undefined,
      designId: design?.id || "custom",
      designTitle: design?.title || "Custom Edition",
      packageId: pkg?.id || "pkg-8p",
      packageName: pkg?.name || "8 Pages (16 Sides)",
      totalPages: (pkg?.pages || 8) + extraPages,
      extraPages,
      copies,
      shippingCost,
      customCoverTitle:
        sanitizeText(body.customCoverTitle, 100) ||
        design?.title.toUpperCase() ||
        "THE MEMORY EDIT",
      customCoverSubtitle:
        sanitizeText(body.customCoverSubtitle, 140) ||
        "VOL. 01 • A LIFETIME OF MEMORIES",
      coverColor: validCoverColor,
      selectedAddons,
      keepPrivate:
        Boolean(body.keepPrivate) ||
        selectedAddons.some((a) => a.id === "addon-privacy"),
      driveLink: validateHttpUrl(body.driveLink) || sanitizeText(body.driveLink, 500) || undefined,
      storyNotes: sanitizeText(body.storyNotes, 3000, true) || undefined,
      couponCode: appliedCode,
      subtotal,
      discountAmount,
      finalTotal,
      status: "new",
      uploadedPhotos,
      paymentOption,
      paymentDeclaredAmount,
      paymentUtr: sanitizeText(body.paymentUtr, 64) || undefined,
      paymentScreenshotUrl:
        validateHttpUrl(body.paymentScreenshotUrl) || undefined,
      paymentVerified: false,
      proofStatus: "not_uploaded",
      proofPages: [],
      proofFeedback: [],
      friendWishes: [],
    };

    // Strict relational INSERT (idempotent & collision-proof; never overwrites an existing order)
    const { order: savedOrder, deduplicated } = await createSingleOrder(
      draftOrder,
      idempotencyKey
    );

    if (!deduplicated) {
      revalidatePath("/");
      revalidatePath(`/order/${savedOrder.id}`);

      await writeAuditLog({
        actorType: "customer",
        actorId: phoneDigits,
        action: "order.created",
        entityType: "order",
        entityId: savedOrder.id,
        ipAddress: ip,
        metadata: {
          packageName: savedOrder.packageName,
          finalTotal: savedOrder.finalTotal,
          copies: savedOrder.copies,
          paymentOption: savedOrder.paymentOption,
          photoCount: savedOrder.uploadedPhotos?.length || 0,
        },
      });

      sendOwnerNotification(
        store.settings,
        `New Order ${savedOrder.id} — ₹${savedOrder.finalTotal.toLocaleString("en-IN")}`,
        buildNewOrderAlertLines(savedOrder, req.nextUrl.origin),
        req.nextUrl.origin
      ).catch(() => {});
    }

    return NextResponse.json(
      {
        success: true,
        deduplicated,
        order: savedOrder,
        requestId,
      },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
          "X-Request-Id": requestId,
        },
      }
    );
  } catch (err) {
    console.error("Failed to create order:", err);
    return apiErrorResponse(
      "Could not save your order. Please try again.",
      500,
      "INTERNAL_ERROR",
      requestId
    );
  }
}
