import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { appendProofFeedbackAtomic } from "@/lib/db";
import { sendOwnerNotification } from "@/lib/notifications";
import {
  apiErrorResponse,
  checkRateLimit,
  clearRateLimit,
  extractClientIp,
  generateRequestId,
  sanitizeText,
  validateHttpUrl,
  writeAuditLog,
} from "@/lib/security";
import { getSingleOrder, readStore, saveSingleOrder } from "@/lib/store";
import {
  CustomerUploadedPhoto,
  OrderInquiry,
  ProofFeedbackItem,
} from "@/types/store";

function checkOrderPin(order: OrderInquiry, pin?: string | null): boolean {
  if (!pin) return false;
  const digits = order.phone.replace(/\D/g, "");
  const expected = digits.slice(-4);
  const candidate = pin.replace(/\D/g, "");
  return expected.length === 4 && candidate === expected;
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
  const requestId = generateRequestId();
  const ip = extractClientIp(req);
  const { id } = await context.params;
  const [order, store] = await Promise.all([
    getSingleOrder(id),
    readStore({ includeOrders: false }),
  ]);

  if (!order) {
    return apiErrorResponse("Order not found", 404, "NOT_FOUND", requestId);
  }

  const adminAuthed = await isAdminAuthenticated();
  const pin = req.nextUrl.searchParams.get("pin");

  let unlocked = adminAuthed;
  if (!unlocked && pin) {
    const bucketId = `${ip}:${order.id}`;
    const rl = await checkRateLimit({
      bucket: "order_pin_unlock",
      identifier: bucketId,
      maxHits: 8,
      windowSeconds: 900,
    });
    if (!rl.allowed) {
      return apiErrorResponse(
        "Too many incorrect PIN attempts. Please wait 15 minutes and try again.",
        429,
        "RATE_LIMITED",
        requestId,
        rl.retryAfterSeconds
      );
    }
    if (checkOrderPin(order, pin)) {
      unlocked = true;
      await clearRateLimit("order_pin_unlock", bucketId);
    }
  }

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
      requestId,
    },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
        "X-Request-Id": requestId,
      },
    }
  );
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const requestId = generateRequestId();
  const ip = extractClientIp(req);
  const { id } = await context.params;
  const body = await req.json();
  const [order, store] = await Promise.all([
    getSingleOrder(id),
    readStore({ includeOrders: false }),
  ]);

  if (!order) {
    return apiErrorResponse("Order not found", 404, "NOT_FOUND", requestId);
  }

  const adminAuthed = await isAdminAuthenticated();
  const pin = String(body.pin || "");

  if (!adminAuthed) {
    const bucketId = `${ip}:${order.id}`;
    const rl = await checkRateLimit({
      bucket: "order_pin_unlock",
      identifier: bucketId,
      maxHits: 8,
      windowSeconds: 900,
    });
    if (!rl.allowed) {
      return apiErrorResponse(
        "Too many incorrect PIN attempts. Please wait 15 minutes and try again.",
        429,
        "RATE_LIMITED",
        requestId,
        rl.retryAfterSeconds
      );
    }
    if (!checkOrderPin(order, pin)) {
      return apiErrorResponse(
        "Please enter the last 4 digits of your phone number to unlock.",
        403,
        "FORBIDDEN",
        requestId
      );
    }
    await clearRateLimit("order_pin_unlock", bucketId);
  }

  const action = sanitizeText(body.action, 40);
  let updatedOrder: OrderInquiry = order;

  if (action === "add_photos") {
    const incoming: CustomerUploadedPhoto[] = Array.isArray(body.photos)
      ? body.photos
          .filter((p: CustomerUploadedPhoto) => p && typeof p.url === "string")
          .map((p: CustomerUploadedPhoto, i: number) => ({
            id: sanitizeText(p.id, 64) || `ph-${Date.now()}-${i}`,
            url: validateHttpUrl(p.url) || "",
            name: sanitizeText(p.name, 120) || `photo-${i + 1}.jpg`,
            caption: sanitizeText(p.caption, 240) || undefined,
            uploadedAt: new Date().toISOString(),
          }))
          .filter((p: CustomerUploadedPhoto) => Boolean(p.url))
      : [];

    order.uploadedPhotos = [...(order.uploadedPhotos || []), ...incoming].slice(
      0,
      80
    );
    await saveSingleOrder(order);
    updatedOrder = order;

    await writeAuditLog({
      actorType: adminAuthed ? "admin" : "customer",
      actorId: order.id,
      action: "order.photos_added",
      entityType: "order",
      entityId: order.id,
      ipAddress: ip,
      metadata: { addedCount: incoming.length },
    });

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
    const validShot = validateHttpUrl(body.paymentScreenshotUrl);
    if (validShot) {
      order.paymentScreenshotUrl = validShot;
    }
    if (body.paymentUtr) {
      order.paymentUtr = sanitizeText(body.paymentUtr, 64);
    }
    if (
      body.paymentOption === "slot_advance" ||
      body.paymentOption === "full_upi"
    ) {
      order.paymentOption = body.paymentOption;
    }
    await saveSingleOrder(order);
    updatedOrder = order;

    await writeAuditLog({
      actorType: adminAuthed ? "admin" : "customer",
      actorId: order.id,
      action: "order.payment_submitted",
      entityType: "order",
      entityId: order.id,
      ipAddress: ip,
      metadata: { paymentUtr: order.paymentUtr },
    });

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
    const comment = sanitizeText(body.comment, 1200, true);
    if (!comment) {
      return apiErrorResponse(
        "Please write your revision note.",
        400,
        "VALIDATION_ERROR",
        requestId
      );
    }
    const pageNumber = body.pageNumber
      ? Math.max(1, Math.min(200, Math.floor(Number(body.pageNumber))))
      : undefined;
    const fbItem: ProofFeedbackItem = {
      id: `fb-${Date.now()}`,
      createdAt: new Date().toISOString(),
      author: "client",
      pageNumber,
      comment,
    };

    const atomicResult = await appendProofFeedbackAtomic(
      order.id,
      order.customerName,
      fbItem,
      "changes_requested"
    );
    if (atomicResult) {
      updatedOrder = atomicResult;
    } else {
      order.proofFeedback = [...(order.proofFeedback || []), fbItem];
      order.proofStatus = "changes_requested";
      await saveSingleOrder(order);
      updatedOrder = order;
    }

    await writeAuditLog({
      actorType: "customer",
      actorId: order.id,
      action: "order.proof_revision_requested",
      entityType: "order",
      entityId: order.id,
      ipAddress: ip,
      metadata: { pageNumber },
    });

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
    const fbItem: ProofFeedbackItem = {
      id: `fb-${Date.now()}`,
      createdAt: new Date().toISOString(),
      author: "client",
      comment: "✅ Approved 3D proof for final printing!",
    };

    const atomicResult = await appendProofFeedbackAtomic(
      order.id,
      order.customerName,
      fbItem,
      "approved_for_print"
    );
    if (atomicResult) {
      updatedOrder = atomicResult;
    } else {
      order.proofStatus = "approved_for_print";
      order.proofFeedback = [...(order.proofFeedback || []), fbItem];
      await saveSingleOrder(order);
      updatedOrder = order;
    }

    await writeAuditLog({
      actorType: "customer",
      actorId: order.id,
      action: "order.proof_approved",
      entityType: "order",
      entityId: order.id,
      ipAddress: ip,
    });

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
    return apiErrorResponse("Unknown action", 400, "BAD_ACTION", requestId);
  }

  revalidatePath(`/order/${order.id}`);

  return NextResponse.json(
    {
      success: true,
      order: toPublicSummary(updatedOrder, true),
      requestId,
    },
    { headers: { "X-Request-Id": requestId } }
  );
}
