import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { appendFriendWishAtomic } from "@/lib/db";
import { sendOwnerNotification } from "@/lib/notifications";
import {
  apiErrorResponse,
  checkRateLimit,
  extractClientIp,
  generateRequestId,
  sanitizeText,
  validateHttpUrl,
  writeAuditLog,
} from "@/lib/security";
import { getSingleOrder, readStore, saveSingleOrder } from "@/lib/store";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const requestId = generateRequestId();
  const { id } = await context.params;
  const [order, store] = await Promise.all([
    getSingleOrder(id),
    readStore({ includeOrders: false }),
  ]);

  if (!order) {
    return apiErrorResponse(
      "Magazine project not found",
      404,
      "NOT_FOUND",
      requestId
    );
  }

  const firstName = order.customerName.split(" ")[0] || order.customerName;
  return NextResponse.json(
    {
      project: {
        orderId: order.id,
        organizerFirstName: firstName,
        occasion: order.occasion,
        occasionDate: order.occasionDate,
        designTitle: order.designTitle,
        wishCount: order.friendWishes?.length || 0,
      },
      brandName: store.settings.brandName,
      instagramHandle: store.settings.instagramHandle,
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

  const rl = await checkRateLimit({
    bucket: "friend_wish",
    identifier: ip,
    maxHits: 20,
    windowSeconds: 600,
  });

  if (!rl.allowed) {
    return apiErrorResponse(
      "Too many wishes submitted right now. Please wait a few minutes.",
      429,
      "RATE_LIMITED",
      requestId,
      rl.retryAfterSeconds
    );
  }

  const { id } = await context.params;
  const body = await req.json();
  const [order, store] = await Promise.all([
    getSingleOrder(id),
    readStore({ includeOrders: false }),
  ]);

  if (!order) {
    return apiErrorResponse(
      "Magazine project not found",
      404,
      "NOT_FOUND",
      requestId
    );
  }

  const senderName = sanitizeText(body.senderName, 80);
  const relation = sanitizeText(body.relation, 60) || "Loved One";
  const message = sanitizeText(body.message, 1500, true);

  if (!senderName || !message) {
    return apiErrorResponse(
      "Please enter your name and heartfelt message.",
      400,
      "VALIDATION_ERROR",
      requestId
    );
  }

  const newWish = {
    id: `fw-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
    senderName,
    relation,
    message,
    photoUrl: validateHttpUrl(body.photoUrl),
  };

  // Atomic SQL insert into tme_order_wishes + atomic JSONB append (zero lost wishes under concurrent submissions!)
  const atomicCount = await appendFriendWishAtomic(order.id, newWish);
  let wishCount = atomicCount;

  if (wishCount === null) {
    order.friendWishes = [...(order.friendWishes || []), newWish];
    await saveSingleOrder(order);
    wishCount = order.friendWishes.length;
  }

  await writeAuditLog({
    actorType: "customer",
    actorId: senderName,
    action: "order.friend_wish_added",
    entityType: "order",
    entityId: order.id,
    ipAddress: ip,
  });

  revalidatePath(`/wish/${order.id}`);
  revalidatePath(`/order/${order.id}`);

  sendOwnerNotification(
    store.settings,
    `New Secret Wish Submitted for ${order.id}!`,
    [
      `💌 *From:* ${senderName} (${newWish.relation})`,
      `🎉 *For:* ${order.customerName}'s ${order.occasion}`,
      `📝 *Total Wishes Collected:* ${wishCount}`,
    ],
    req.nextUrl.origin
  ).catch(() => {});

  return NextResponse.json(
    {
      success: true,
      wishCount,
      requestId,
    },
    { headers: { "X-Request-Id": requestId } }
  );
}
