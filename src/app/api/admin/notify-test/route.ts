import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { sendOwnerNotification } from "@/lib/notifications";
import { readStore } from "@/lib/store";

export async function POST(req: NextRequest) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const store = await readStore();
    const settingsToTest = {
      ...store.settings,
      ...(body.settings || {}),
    };

    const result = await sendOwnerNotification(
      settingsToTest,
      "Test Notification — The Memory Edit",
      [
        "✅ Instant alerts are connected and working!",
        "You will receive real-time messages whenever a new order, payment screenshot, 3D proof approval, or friend wish is submitted.",
      ],
      req.nextUrl.origin
    );

    return NextResponse.json({ success: true, ...result });
  } catch {
    return NextResponse.json(
      { error: "Failed to trigger test notification" },
      { status: 500 }
    );
  }
}
