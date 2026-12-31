import React from "react";
import { unstable_noStore as noStore } from "next/cache";
import { sanitizePublicSettings } from "@/lib/security";
import { readStore } from "@/lib/store";
import StorefrontClient from "@/components/StorefrontClient";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function HomePage() {
  noStore();
  const store = await readStore({ includeOrders: false });

  return (
    <StorefrontClient
      settings={sanitizePublicSettings(store.settings)}
      promoBanner={store.promoBanner}
      designs={store.designs.filter((d) => d.active)}
      packages={store.packages.filter((p) => p.active)}
      addons={store.addons.filter((a) => a.active)}
      coupons={store.coupons.filter((c) => c.active)}
      testimonials={store.testimonials.filter((t) => t.active)}
    />
  );
}
