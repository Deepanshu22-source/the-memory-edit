import type { MetadataRoute } from "next";
import { readStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://the-memory-edit.vercel.app";
  const store = await readStore({ includeOrders: false });

  const editionEntries: MetadataRoute.Sitemap = store.designs
    .filter((d) => d.active && d.seoSlug)
    .map((d) => ({
      url: `${baseUrl}/editions/${d.seoSlug}`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.85,
    }));

  const policyPages: MetadataRoute.Sitemap = [
    "/terms",
    "/privacy",
    "/refund-policy",
    "/shipping-policy",
    "/contact",
  ].map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified: new Date(),
    changeFrequency: "monthly",
    priority: 0.6,
  }));

  return [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1,
    },
    ...editionEntries,
    ...policyPages,
  ];
}
