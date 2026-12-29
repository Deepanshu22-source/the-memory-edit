import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { sendOwnerNotification } from "@/lib/notifications";
import { getSingleOrder, readStore, saveSingleOrder } from "@/lib/store";
import { CustomerUploadedPhoto, OrderInquiry } from "@/types/store";

function checkOrderPin(order: OrderInquiry, pin?: string | null): boolean {
  if (!pin) return false;
  const digits = order.phone.replace(/\D/g, "");
  const expected = digits.slice(-4);
  return expected.length > 0 && pin.replace(/\D/g, "") === expected;
}

function toPublicSummary(order: OrderInquiry, unlocked: boolean) {
  const firstName = order.customerName.split(" ")[0] || order.customerName;
  return {
    id: order.id,
    createdAt: order.createdAt,
    customerFirstName: firstName,
    customerName: unlocked ? order.customerName : firstName,
    email: unlocked ? order.email : undefined,
    addressLine1: unlocked ? order.addressLine1 : undefined,
    addressLine2: unlocked ? order.addressLine2 : undefined,
    city: order.city,
    state: order.state,
    pinCode: order.pinCode,
    occasion: order.occasion,
    occasionDate: order.occasionDate,
    designTitle: order.designTitle,
    packageName: order.packageName,
    totalPages: order.totalPages,
    customCoverTitle: order.customCoverTitle,
    customCoverSubtitle: order.customCoverSubtitle,
    coverColor: order.coverColor,
    keepPrivate: order.keepPrivate,
    finalTotal: order.finalTotal,
    status: order.status,
    paymentOption: order.paymentOption,
    paymentDeclaredAmount: order.paymentDeclaredAmount,
    paymentVerified: Boolean(order.paymentVerified),
    hasPaymentScreenshot: Boolean(order.paymentScreenshotUrl),
    proofStatus: order.proofStatus || "not_uploaded",
    proofPageCount: order.proofPages?.length || 0,
    uploadedPhotoCount: order.uploadedPhotos?.length || 0,
    friendWishCount: order.friendWishes?.length || 0,
    courierName: order.courierName,
    trackingNumber: unlocked ? order.trackingNumber : undefined,
    trackingUrl: unlocked ? order.trackingUrl : undefined,
    unlocked,
    // Protected private vault data (only returned when unlocked by 4-digit phone PIN or Admin session)
    uploadedPhotos: unlocked ? order.uploadedPhotos || [] : [],
    proofPages: unlocked ? order.proofPages || [] : [],
    proofFeedback: unlocked ? order.proofFeedback || [] : [],
    paymentScreenshotUrl: unlocked ? order.paymentScreenshotUrl : undefined,
    paymentUtr: unlocked ? order.paymentUtr : undefined,
    driveLink: unlocked ? order.driveLink : undefined,
    storyNotes: unlocked ? order.storyNotes : undefined,
  };
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const [order, store] = await Promise.all([getSingleOrder(id), readStore()]);

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const adminAuthed = await isAdminAuthenticated();
  const pin = req.nextUrl.searchParams.get("pin");
  const unlocked = adminAuthed || checkOrderPin(order, pin);

  return NextResponse.json(
    {
      order: toPublicSummary(order, unlocked),
      brand: {
        brandName: store.settings.brandName,
        instagramHandle: store.settings.instagramHandle,
        whatsappNumber: store.settings.whatsappNumber,
        upiId: store.settings.upiId,
        upiPayeeName: store.settings.upiPayeeName,
        slotAdvanceAmount: store.settings.slotAdvanceAmount,
      },
    },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = await req.json();
  const [order, store] = await Promise.all([getSingleOrder(id), readStore()]);

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const adminAuthed = await isAdminAuthenticated();
  const pin = String(body.pin || "");
  if (!adminAuthed && !checkOrderPin(order, pin)) {
    return NextResponse.json(
      { error: "Please enter the last 4 digits of your phone number to unlock." },
      { status: 403 }
    );
  }

  const action = String(body.action || "");

  if (action === "add_photos") {
    const incoming: CustomerUploadedPhoto[] = Array.isArray(body.photos)
      ? body.photos
          .filter((p: CustomerUploadedPhoto) => p && typeof p.url === "string")
          .map((p: CustomerUploadedPhoto, i: number) => ({
            id: p.id || `ph-${Date.now()}-${i}`,
            url: String(p.url),
            name: String(p.name || `photo-${i + 1}.jpg`),
            caption: p.caption ? String(p.caption).trim() : undefined,
            uploadedAt: new Date().toISOString(),
          }))
      : [];

    order.uploadedPhotos = [...(order.uploadedPhotos || []), ...incoming].slice(
      0,
      80
    );

    sendOwnerNotification(
      store.settings,
      `New Photos Uploaded on ${order.id}`,
      [
        `👤 *Client:* ${order.customerName}`,
        `📸 *Added:* ${incoming.length} new photos (Total: ${order.uploadedPhotos.length})`,
      ],
      req.nextUrl.origin
    ).catch(() => {});
  } else if (action === "upload_payment") {
    if (body.paymentScreenshotUrl) {
      order.paymentScreenshotUrl = String(body.paymentScreenshotUrl);
    }
    if (body.paymentUtr) {
      order.paymentUtr = String(body.paymentUtr).trim();
    }
    if (body.paymentOption) {
      order.paymentOption = body.paymentOption;
    }

    sendOwnerNotification(
      store.settings,
      `Payment Screenshot Attached on ${order.id}`,
      [
        `👤 *Client:* ${order.customerName} (${order.phone})`,
        `💳 *UTR:* ${order.paymentUtr || "Not entered"}`,
        `📄 *Order Card:* ${req.nextUrl.origin}/order/${order.id}`,
      ],
      req.nextUrl.origin
    ).catch(() => {});
  } else if (action === "proof_feedback") {
    const comment = String(body.comment || "").trim();
    if (!comment) {
      return NextResponse.json(
        { error: "Please write your revision note." },
        { status: 400 }
      );
    }
    const pageNumber = body.pageNumber ? Number(body.pageNumber) : undefined;
    order.proofFeedback = [
      ...(order.proofFeedback || []),
      {
        id: `fb-${Date.now()}`,
        createdAt: new Date().toISOString(),
        author: "client",
        pageNumber,
        comment,
      },
    ];
    order.proofStatus = "changes_requested";

    sendOwnerNotification(
      store.settings,
      `Revision Requested on 3D Proof (${order.id})`,
      [
        `👤 *Client:* ${order.customerName}`,
        `📄 *Page:* ${pageNumber ? `Page ${pageNumber}` : "General"}`,
        `✏️ *Note:* ${comment}`,
      ],
      req.nextUrl.origin
    ).catch(() => {});
  } else if (action === "approve_proof") {
    order.proofStatus = "approved_for_print";
    order.proofFeedback = [
      ...(order.proofFeedback || []),
      {
        id: `fb-${Date.now()}`,
        createdAt: new Date().toISOString(),
        author: "client",
        comment: "✅ Approved 3D proof for final printing!",
      },
    ];

    sendOwnerNotification(
      store.settings,
      `🎉 3D Draft APPROVED for Printing (${order.id})!`,
      [
        `👤 *Client:* ${order.customerName} (${order.phone})`,
        `📖 *Edition:* ${order.designTitle} (${order.totalPages} Pages)`,
        `✅ Client clicked "Approve for Printing"!`,
      ],
      req.nextUrl.origin
    ).catch(() => {});
  } else {
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  }

  await saveSingleOrder(order);
  revalidatePath(`/order/${order.id}`);

  return NextResponse.json({
    success: true,
    order: toPublicSummary(order, true),
  });
}
