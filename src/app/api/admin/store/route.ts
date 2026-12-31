import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { DEFAULT_STORE_DATA } from "@/lib/defaultData";
import {
  apiErrorResponse,
  extractClientIp,
  generateRequestId,
  writeAuditLog,
} from "@/lib/security";
import { readStore, writeStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const requestId = generateRequestId();
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return apiErrorResponse("Unauthorized", 401, "UNAUTHORIZED", requestId);
  }
  const store = await readStore();
  return NextResponse.json(store, {
    headers: {
      "Cache-Control": "no-store, max-age=0",
      "X-Request-Id": requestId,
    },
  });
}

export async function PUT(req: NextRequest) {
  const requestId = generateRequestId();
  const ip = extractClientIp(req);
  const authed = await isAdminAuthenticated();
  if (!authed) {
    return apiErrorResponse("Unauthorized", 401, "UNAUTHORIZED", requestId);
  }

  try {
    const body = await req.json();

    if (body.resetToDefaults === true) {
      const fresh = await writeStore(structuredClone(DEFAULT_STORE_DATA), {
        pruneDeletedOrders: true,
      });
      await writeAuditLog({
        actorType: "admin",
        actorId: "studio_admin",
        action: "admin.store_reset_defaults",
        entityType: "catalog",
        ipAddress: ip,
      });
      revalidatePath("/");
      return NextResponse.json(
        { success: true, store: fresh, requestId },
        { headers: { "X-Request-Id": requestId } }
      );
    }

    const hasOrdersUpdate = Array.isArray(body.orders);
    const current = await readStore({ includeOrders: hasOrdersUpdate });
    const updated = await writeStore(
      {
        settings: body.settings ?? current.settings,
        promoBanner: body.promoBanner ?? current.promoBanner,
        designs: body.designs ?? current.designs,
        packages: body.packages ?? current.packages,
        addons: body.addons ?? current.addons,
        coupons: body.coupons ?? current.coupons,
        testimonials: body.testimonials ?? current.testimonials,
        orders: hasOrdersUpdate ? body.orders : current.orders,
      },
      {
        pruneDeletedOrders: hasOrdersUpdate,
        skipOrders: !hasOrdersUpdate,
      }
    );

    const changedSections = [
      body.settings ? "settings" : null,
      body.promoBanner ? "promoBanner" : null,
      body.designs ? "products" : null,
      body.packages ? "packages" : null,
      body.addons ? "addons" : null,
      body.coupons ? "coupons" : null,
      body.testimonials ? "testimonials" : null,
      hasOrdersUpdate ? "orders" : null,
    ].filter(Boolean);

    await writeAuditLog({
      actorType: "admin",
      actorId: "studio_admin",
      action: "admin.store_updated",
      entityType: "catalog",
      ipAddress: ip,
      metadata: {
        sections: changedSections,
        productCount: updated.designs.length,
        packageCount: updated.packages.length,
        orderCount: hasOrdersUpdate ? updated.orders.length : undefined,
      },
    });

    revalidatePath("/");
    const fullStore = hasOrdersUpdate ? updated : await readStore();
    return NextResponse.json(
      { success: true, store: fullStore, requestId },
      { headers: { "X-Request-Id": requestId } }
    );
  } catch (err) {
    console.error("Failed to update admin store:", err);
    return apiErrorResponse(
      "Failed to save changes",
      500,
      "INTERNAL_ERROR",
      requestId
    );
  }
}
