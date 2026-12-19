/**
 * Utilitaires SEO : URL du site, slugs produits propres et génération de liens canoniques.
 */

const DEFAULT_SITE_URL = "https://princecfamall.com";

export function getSiteUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.SITE_URL ||
    DEFAULT_SITE_URL;
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (!trimmed) return DEFAULT_SITE_URL;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

/**
 * Transforme un nom de produit en segment d'URL propre pour Google (ex: "iPhone 18 Pro Max" -> "iphone-18-pro-max").
 */
export function slugifyProductName(name: string): string {
  if (!name || typeof name !== "string") return "produit";
  const cleaned = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || "produit";
}

/**
 * Génère un slug unique et lisible pour Google : "<nom-slugifie>--<id>".
 * Exemple : "iphone-duo--pcfa-18duo"
 */
export function getProductSlug(product: { id: string | number; name?: string }): string {
  const safeId = encodeURIComponent(String(product.id));
  const nameSlug = slugifyProductName(product.name || "");
  return `${nameSlug}--${safeId}`;
}

/**
 * Extrait l'identifiant du produit depuis le paramètre d'URL (supporte "<slug>--<id>" ou "<id>" seul).
 */
export function extractProductIdFromSlug(slugParam: string): string {
  if (!slugParam || typeof slugParam !== "string") return "";
  const decoded = decodeURIComponent(slugParam);
  const separatorIdx = decoded.lastIndexOf("--");
  if (separatorIdx !== -1) {
    return decoded.slice(separatorIdx + 2);
  }
  return decoded;
}

/**
 * Retourne le chemin relatif canonique d'une fiche produit (ex: "/produit/iphone-duo--pcfa-18duo").
 */
export function getProductUrl(product: { id: string | number; name?: string }): string {
  return `/produit/${getProductSlug(product)}`;
}

/**
 * Convertit un chemin d'image relatif (ex: "/products/apple/...") en URL absolue pour OpenGraph / Schema.org.
 */
export function toAbsoluteImageUrl(imagePath?: string): string {
  const siteUrl = getSiteUrl();
  if (!imagePath || typeof imagePath !== "string") {
    return `${siteUrl}/icon-512.png`;
  }
  if (imagePath.startsWith("http://") || imagePath.startsWith("https://")) {
    return imagePath;
  }
  if (imagePath.startsWith("data:")) {
    return `${siteUrl}/icon-512.png`;
  }
  const normalized = imagePath.startsWith("/") ? imagePath : `/${imagePath}`;
  return `${siteUrl}${normalized}`;
}
