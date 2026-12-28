import type { MetadataRoute } from "next";
import { readStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://the-memory-edit.vercel.app";
  const store = await readStore();

  const editionEntries: MetadataRoute.Sitemap = store.designs
    .filter((d) => d.active && d.seoSlug)
    .map((d) => ({
      url: `${baseUrl}/editions/${d.seoSlug}`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.85,
    }));

  return [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1,
    },
    ...editionEntries,
  ];
}
