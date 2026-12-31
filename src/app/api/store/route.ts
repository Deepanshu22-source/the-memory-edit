import { NextResponse } from "next/server";
import { generateRequestId, sanitizePublicSettings } from "@/lib/security";
import { readStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const requestId = generateRequestId();
  const store = await readStore({ includeOrders: false });
  return NextResponse.json(
    {
      settings: sanitizePublicSettings(store.settings),
      promoBanner: store.promoBanner,
      designs: store.designs.filter((d) => d.active),
      packages: store.packages.filter((p) => p.active),
      addons: store.addons.filter((a) => a.active),
      coupons: store.coupons.filter((c) => c.active),
      testimonials: store.testimonials.filter((t) => t.active),
    },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
        "X-Request-Id": requestId,
      },
    }
  );
}
