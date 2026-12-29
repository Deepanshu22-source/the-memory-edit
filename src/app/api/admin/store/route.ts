import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { DEFAULT_STORE_DATA } from "@/lib/defaultData";
import { readStore, writeStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const store = await readStore();
  return NextResponse.json(store, {
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}

export async function PUT(req: NextRequest) {
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();

    if (body.resetToDefaults === true) {
      const fresh = await writeStore(structuredClone(DEFAULT_STORE_DATA), {
        pruneDeletedOrders: true,
      });
      revalidatePath("/");
      return NextResponse.json({ success: true, store: fresh });
    }

    const current = await readStore();
    const updated = await writeStore(
      {
        settings: body.settings ?? current.settings,
        promoBanner: body.promoBanner ?? current.promoBanner,
        designs: body.designs ?? current.designs,
        packages: body.packages ?? current.packages,
        addons: body.addons ?? current.addons,
        coupons: body.coupons ?? current.coupons,
        testimonials: body.testimonials ?? current.testimonials,
        orders: body.orders ?? current.orders,
      },
      { pruneDeletedOrders: Array.isArray(body.orders) }
    );

    revalidatePath("/");
    return NextResponse.json({ success: true, store: updated });
  } catch (err) {
    console.error("Failed to update admin store:", err);
    return NextResponse.json(
      { error: "Failed to save changes" },
      { status: 500 }
    );
  }
}
