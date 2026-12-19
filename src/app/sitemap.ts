import type { MetadataRoute } from "next";
import { getCachedProducts } from "@/lib/serverCache";
import { getProductSlug, getSiteUrl } from "@/lib/seo";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: siteUrl,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${siteUrl}/a-propos`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${siteUrl}/mentions-legales`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${siteUrl}/politique-de-confidentialite`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];

  let productRoutes: MetadataRoute.Sitemap = [];
  try {
    const products = await getCachedProducts();
    productRoutes = products
      .filter((p: any) => p && p.id && p.name && !p.isDeleted)
      .map((p: any) => ({
        url: `${siteUrl}/produit/${getProductSlug(p)}`,
        lastModified: p.updatedAt ? new Date(p.updatedAt) : now,
        changeFrequency: "weekly" as const,
        priority: 0.9,
      }));
  } catch (error) {
    console.warn("[sitemap] Erreur chargement produits:", error);
  }

  return [...staticRoutes, ...productRoutes];
}
