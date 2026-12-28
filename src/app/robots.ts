import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/editions/"],
        disallow: ["/admin", "/api/", "/order/", "/wish/"],
      },
    ],
    sitemap: "https://the-memory-edit.vercel.app/sitemap.xml",
  };
}
