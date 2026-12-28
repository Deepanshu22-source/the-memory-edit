import { NextRequest, NextResponse } from "next/server";
import { readStore, writeStore } from "@/lib/store";
import { OrderInquiry } from "@/types/store";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const store = await readStore();

    const customerName = String(body.customerName || "").trim();
    const phone = String(body.phone || "").trim();
    if (!customerName || !phone) {
      return NextResponse.json(
        { error: "Please enter your name and WhatsApp / phone number." },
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
    const extraSpreads = Math.ceil(extraPages / 2);
    const extraCost = extraSpreads * store.settings.extraSpreadPrice;

    const requestedAddonIds: string[] = Array.isArray(body.addonIds)
      ? body.addonIds
      : [];
    const selectedAddons = store.addons
      .filter((a) => a.active && requestedAddonIds.includes(a.id))
      .map((a) => ({ id: a.id, name: a.name, price: a.price }));

    const addonsTotal = selectedAddons.reduce((sum, a) => sum + a.price, 0);
    const subtotal = (pkg?.price || 0) + extraCost + addonsTotal;

    const rawCode = String(body.couponCode || "")
      .trim()
      .toUpperCase();
    let discountAmount = 0;
    let appliedCode: string | undefined;

    if (rawCode) {
      const matched = store.coupons.find(
        (c) => c.active && c.code.toUpperCase() === rawCode
      );
      if (matched && subtotal >= matched.minOrderAmount) {
        appliedCode = matched.code.toUpperCase();
        discountAmount =
          matched.type === "percentage"
            ? Math.round((subtotal * matched.value) / 100)
            : matched.value;
        discountAmount = Math.min(discountAmount, subtotal);
      }
    }

    const finalTotal = Math.max(0, subtotal - discountAmount);
    const nextNumber = 1001 + store.orders.length;
    const requestedId = String(body.orderId || "").trim();
    const validCustomId = /^TME-\d{4,6}$/.test(requestedId)
      ? requestedId
      : `TME-${nextNumber}`;

    const newOrder: OrderInquiry = {
      id: validCustomId,
      createdAt: new Date().toISOString(),
      customerName,
      phone,
      email: body.email ? String(body.email).trim() : undefined,
      occasion: String(body.occasion || design?.category || "Custom Keepsake"),
      occasionDate: body.occasionDate ? String(body.occasionDate) : undefined,
      designId: design?.id || "custom",
      designTitle: design?.title || "Custom Edition",
      packageId: pkg?.id || "pkg-classic",
      packageName: pkg?.name || "Classic Keepsake",
      totalPages: (pkg?.pages || 20) + extraPages,
      extraPages,
      customCoverTitle:
        String(body.customCoverTitle || "").trim() ||
        design?.title.toUpperCase() ||
        "THE MEMORY EDIT",
      customCoverSubtitle:
        String(body.customCoverSubtitle || "").trim() ||
        "VOL. 01 • A LIFETIME OF MEMORIES",
      coverColor: String(body.coverColor || design?.coverBg || "#5B1924"),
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
    };

    store.orders = [newOrder, ...store.orders];
    await writeStore(store);

    return NextResponse.json({ success: true, order: newOrder });
  } catch (err) {
    console.error("Failed to create order inquiry:", err);
    return NextResponse.json(
      { error: "Unable to save your inquiry right now." },
      { status: 500 }
    );
  }
}
