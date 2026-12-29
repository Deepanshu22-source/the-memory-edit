import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { sendOwnerNotification } from "@/lib/notifications";
import { getSingleOrder, readStore, saveSingleOrder } from "@/lib/store";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const [order, store] = await Promise.all([getSingleOrder(id), readStore()]);

  if (!order) {
    return NextResponse.json({ error: "Magazine project not found" }, { status: 404 });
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
    return NextResponse.json({ error: "Magazine project not found" }, { status: 404 });
  }

  const senderName = String(body.senderName || "").trim();
  const relation = String(body.relation || "").trim();
  const message = String(body.message || "").trim();

  if (!senderName || !message) {
    return NextResponse.json(
      { error: "Please enter your name and heartfelt message." },
      { status: 400 }
    );
  }

  const newWish = {
    id: `fw-${Date.now()}`,
    createdAt: new Date().toISOString(),
    senderName,
    relation: relation || "Loved One",
    message,
    photoUrl: body.photoUrl ? String(body.photoUrl) : undefined,
  };

  order.friendWishes = [...(order.friendWishes || []), newWish];
  await saveSingleOrder(order);
  revalidatePath(`/wish/${order.id}`);
  revalidatePath(`/order/${order.id}`);

  sendOwnerNotification(
    store.settings,
    `New Secret Wish Submitted for ${order.id}!`,
    [
      `💌 *From:* ${senderName} (${newWish.relation})`,
      `🎉 *For:* ${order.customerName}'s ${order.occasion}`,
      `📝 *Total Wishes Collected:* ${order.friendWishes.length}`,
    ],
    req.nextUrl.origin
  ).catch(() => {});

  return NextResponse.json({
    success: true,
    wishCount: order.friendWishes.length,
  });
}
