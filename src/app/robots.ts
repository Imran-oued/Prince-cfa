import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/produit/"],
        disallow: ["/admin", "/admin/", "/api/", "/suivi"],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
