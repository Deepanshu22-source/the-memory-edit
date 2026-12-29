import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import {
  buildNewOrderAlertLines,
  sendOwnerNotification,
} from "@/lib/notifications";
import { readStore, saveSingleOrder } from "@/lib/store";
import { CustomerUploadedPhoto, OrderInquiry } from "@/types/store";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const store = await readStore();

    const customerName = String(body.customerName || "").trim();
    const phone = String(body.phone || "").trim();
    const email = body.email ? String(body.email).trim().toLowerCase() : undefined;
    const addressLine1 = body.addressLine1
      ? String(body.addressLine1).trim()
      : undefined;
    const addressLine2 = body.addressLine2
      ? String(body.addressLine2).trim()
      : undefined;
    const city = body.city ? String(body.city).trim() : undefined;
    const state = body.state ? String(body.state).trim() : undefined;
    const pinCode = body.pinCode
      ? String(body.pinCode).replace(/\D/g, "").slice(0, 6)
      : undefined;

    if (!customerName || !phone) {
      return NextResponse.json(
        { error: "Please enter your full name and mobile / WhatsApp number." },
        { status: 400 }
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

    const extraPages = Math.max(0, Number(body.extraPages || 0));
    const copies = Math.max(1, Math.min(100, Number(body.copies || 1)));
    const extraCost = extraPages * store.settings.extraSpreadPrice * copies;

    const requestedAddonIds: string[] = Array.isArray(body.addonIds)
      ? body.addonIds
      : [];
    const selectedAddons = store.addons
      .filter((a) => a.active && requestedAddonIds.includes(a.id))
      .map((a) => ({ id: a.id, name: a.name, price: a.price }));

    const addonsTotal = selectedAddons.reduce((sum, a) => sum + a.price, 0);
    const itemsSubtotal = (pkg?.price || 0) * copies + extraCost + addonsTotal;

    const stdShipping = store.settings.shippingCharge ?? 79;
    const bulkMin = store.settings.freeShippingBulkQty ?? 3;
    const shippingCost = copies >= bulkMin ? 0 : stdShipping;

    const rawCode = String(body.couponCode || "")
      .trim()
      .toUpperCase();
    let discountAmount = 0;
    let appliedCode: string | undefined;

    if (rawCode) {
      const matched = store.coupons.find(
        (c) => c.active && c.code.toUpperCase() === rawCode
      );
      if (matched && itemsSubtotal >= matched.minOrderAmount) {
        appliedCode = matched.code.toUpperCase();
        discountAmount =
          matched.type === "percentage"
            ? Math.round((itemsSubtotal * matched.value) / 100)
            : matched.value;
        discountAmount = Math.min(discountAmount, itemsSubtotal);
      }
    }

    const subtotal = itemsSubtotal + shippingCost;
    const finalTotal = Math.max(0, itemsSubtotal - discountAmount + shippingCost);
    const nextNumber = 1001 + store.orders.length;
    const requestedId = String(body.orderId || "").trim();
    const validCustomId = /^TME-\d{4,6}$/.test(requestedId)
      ? requestedId
      : `TME-${nextNumber}`;

    const uploadedPhotos: CustomerUploadedPhoto[] = Array.isArray(
      body.uploadedPhotos
    )
      ? body.uploadedPhotos
          .filter((p: CustomerUploadedPhoto) => p && typeof p.url === "string")
          .slice(0, 50)
          .map((p: CustomerUploadedPhoto, idx: number) => ({
            id: p.id || `ph-${Date.now()}-${idx}`,
            url: String(p.url),
            name: String(p.name || `photo-${idx + 1}.jpg`),
            caption: p.caption ? String(p.caption).trim() : undefined,
            uploadedAt: p.uploadedAt || new Date().toISOString(),
          }))
      : [];

    const rawPaymentOption = String(body.paymentOption || "pay_after_dm");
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

    const newOrder: OrderInquiry = {
      id: validCustomId,
      createdAt: new Date().toISOString(),
      customerName,
      phone,
      email,
      addressLine1,
      addressLine2,
      city,
      state,
      pinCode,
      occasion: String(body.occasion || design?.category || "Custom Keepsake"),
      occasionDate: body.occasionDate ? String(body.occasionDate) : undefined,
      designId: design?.id || "custom",
      designTitle: design?.title || "Custom Edition",
      packageId: pkg?.id || "pkg-8p",
      packageName: pkg?.name || "8 Pages (16 Sides)",
      totalPages: (pkg?.pages || 8) + extraPages,
      extraPages,
      copies,
      shippingCost,
      customCoverTitle:
        String(body.customCoverTitle || "").trim() ||
        design?.title.toUpperCase() ||
        "THE MEMORY EDIT",
      customCoverSubtitle:
        String(body.customCoverSubtitle || "").trim() ||
        "VOL. 01 • A LIFETIME OF MEMORIES",
      coverColor: String(body.coverColor || design?.coverBg || "#8D2A32"),
      selectedAddons,
      keepPrivate:
        Boolean(body.keepPrivate) ||
        selectedAddons.some((a) => a.id === "addon-privacy"),
      driveLink: body.driveLink ? String(body.driveLink).trim() : undefined,
      storyNotes: body.storyNotes ? String(body.storyNotes).trim() : undefined,
      couponCode: appliedCode,
      subtotal,
      discountAmount,
      finalTotal,
      status: "new",
      uploadedPhotos,
      paymentOption,
      paymentDeclaredAmount,
      paymentUtr: body.paymentUtr ? String(body.paymentUtr).trim() : undefined,
      paymentScreenshotUrl: body.paymentScreenshotUrl
        ? String(body.paymentScreenshotUrl).trim()
        : undefined,
      paymentVerified: false,
      proofStatus: "not_uploaded",
      proofPages: [],
      proofFeedback: [],
      friendWishes: [],
    };

    // Atomic SQL insert/upsert into Neon PostgreSQL (tme_orders + tme_customers)
    await saveSingleOrder(newOrder);
    revalidatePath("/");
    revalidatePath(`/order/${newOrder.id}`);

    // Trigger non-blocking instant notification to owner (Telegram / Webhook)
    sendOwnerNotification(
      store.settings,
      `New Custom Magazine Order (${newOrder.id})`,
      buildNewOrderAlertLines(newOrder, req.nextUrl.origin),
      req.nextUrl.origin
    ).catch(() => {});

    return NextResponse.json({ success: true, order: newOrder });
  } catch (err) {
    console.error("Failed to create order inquiry:", err);
    return NextResponse.json(
      { error: "Unable to save your order right now." },
      { status: 500 }
    );
  }
}
