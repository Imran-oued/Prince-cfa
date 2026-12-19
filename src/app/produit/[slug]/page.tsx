import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCachedProducts } from "@/lib/serverCache";
import { formatPrice } from "@/lib/formatPrice";
import {
  extractProductIdFromSlug,
  getProductSlug,
  getSiteUrl,
  slugifyProductName,
  toAbsoluteImageUrl,
} from "@/lib/seo";
import ProductPageClient from "./ProductPageClient";

export const instant = false;

async function findProductBySlugParam(slugParam: string) {
  const allProducts = await getCachedProducts();
  const extractedId = extractProductIdFromSlug(slugParam);

  let product = allProducts.find(
    (p: any) => String(p.id) === String(extractedId)
  );

  // Fallback : recherche par nom slugifié si quelqu'un tape /produit/iphone-duo
  if (!product) {
    const normalizedParam = slugifyProductName(slugParam);
    product = allProducts.find(
      (p: any) => slugifyProductName(p.name || "") === normalizedParam
    );
  }

  return { product: product || null, allProducts };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { product } = await findProductBySlugParam(slug);

  if (!product) {
    return {
      title: "Produit introuvable | Mall des iPhones - Prince CFA",
      robots: { index: false, follow: true },
    };
  }

  const siteUrl = getSiteUrl();
  const canonicalSlug = getProductSlug(product);
  const canonicalUrl = `${siteUrl}/produit/${canonicalSlug}`;
  const displayPrice = Number(product.salePrice || product.price || 0);
  const formattedPrice = formatPrice(displayPrice);
  const imageUrl = toAbsoluteImageUrl(product.image);

  const title = `${product.name} — ${formattedPrice} | Mall des iPhones (Prince CFA Ouagadougou)`;
  const description = `${product.shortDesc || product.desc || product.name} Disponible chez Mall des iPhones (Prince CFA) à Ouagadougou, Burkina Faso au prix de ${formattedPrice}. Paiement Orange Money, Wave ou retrait en boutique.`;

  return {
    title,
    description,
    keywords: [
      product.name,
      `${product.name} Ouagadougou`,
      `${product.name} Burkina Faso`,
      `${product.name} prix FCFA`,
      product.brand || "Apple",
      "Mall des iPhones",
      "Prince CFA",
    ],
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: "website",
      locale: "fr_FR",
      url: canonicalUrl,
      siteName: "Mall des iPhones - Prince CFA",
      title,
      description,
      images: [
        {
          url: imageUrl,
          alt: `${product.name} - Mall des iPhones`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { product, allProducts } = await findProductBySlugParam(slug);

  if (!product) {
    notFound();
  }

  const siteUrl = getSiteUrl();
  const canonicalUrl = `${siteUrl}/produit/${getProductSlug(product)}`;
  const displayPrice = Number(product.salePrice || product.price || 0);
  const imageUrls = (
    Array.isArray(product.images) && product.images.length > 0
      ? product.images
      : [product.image]
  )
    .filter(Boolean)
    .map((img: string) => toAbsoluteImageUrl(img));

  // Produits similaires de la même catégorie pour le maillage interne SEO
  const relatedProducts = allProducts
    .filter(
      (p: any) =>
        String(p.id) !== String(product.id) &&
        p.category === product.category
    )
    .slice(0, 4);

  // Données structurées Schema.org (Product + Offer en XOF + BreadcrumbList) pour Google Shopping / Rich Results
  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.desc || product.shortDesc || product.name,
    image: imageUrls,
    sku: String(product.id),
    brand: {
      "@type": "Brand",
      name:
        String(product.brand || "").toLowerCase() === "iphones"
          ? "Apple"
          : product.brand || "Prince CFA",
    },
    offers: {
      "@type": "Offer",
      url: canonicalUrl,
      priceCurrency: "XOF",
      price: displayPrice,
      availability:
        product.stock === 0
          ? "https://schema.org/OutOfStock"
          : "https://schema.org/InStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: {
        "@type": "Organization",
        name: "Mall des iPhones - Prince CFA",
      },
    },
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Accueil",
        item: siteUrl,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: product.name,
        item: canonicalUrl,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <ProductPageClient product={product} relatedProducts={relatedProducts} />
    </>
  );
}
