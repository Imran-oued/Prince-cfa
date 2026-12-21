import { getProducts as getFirestoreProducts, getOrders as getFirestoreOrders, getDeletedProductIds } from "./firestore.js";
import { products as defaultProducts } from "../data/products.js";
import { isAppleBrand } from "./productValidation.ts";

// Cache mémoire serveur partagé globalement entre toutes les routes Next.js (/api/products, /sitemap.xml, /produit/[slug])
interface ProductsCacheEntry {
  data: any[];
  jsonString: string;
  etag: string;
  expiresAt: number;
  source: "firestore" | "fallback";
}

interface GlobalProductsCacheState {
  entry: ProductsCacheEntry | null;
  lastGoodFirestoreEntry: ProductsCacheEntry | null;
  inFlight: Promise<ProductsCacheEntry> | null;
}

const globalForCache = globalThis as unknown as {
  __princeCfaProductsCache?: GlobalProductsCacheState;
};

if (!globalForCache.__princeCfaProductsCache) {
  globalForCache.__princeCfaProductsCache = {
    entry: null,
    lastGoodFirestoreEntry: null,
    inFlight: null,
  };
}

const cacheState = globalForCache.__princeCfaProductsCache;
const PRODUCTS_TTL_MS = 30 * 60 * 1000; // 30 minutes (invalidé instantanément à chaque modif admin)
const FALLBACK_TTL_MS = 5 * 1000; // 5 secondes seulement en cas d'indisponibilité temporaire Firestore
const PERMANENTLY_EXCLUDED_IDS = new Set(["pcfa-promo-vip-pack", "pcfa-se3", "pcfa-18"]);

function buildCacheEntry(
  products: any[],
  ttlMs: number,
  source: "firestore" | "fallback"
): ProductsCacheEntry {
  const jsonString = JSON.stringify({ success: true, source, products });
  // Générer un ETag déterministe et ultra-rapide basé sur la taille et le contenu
  let hash = 0;
  for (let i = 0; i < jsonString.length; i = i + 16) {
    hash = (hash << 5) - hash + jsonString.charCodeAt(i);
    hash |= 0;
  }
  const etag = `W/"prod-${Math.abs(hash).toString(36)}-${products.length}"`;

  return {
    data: products,
    jsonString,
    etag,
    expiresAt: Date.now() + ttlMs,
    source,
  };
}

function sanitizeProductMedia(product: any): any {
  if (!product || typeof product !== "object" || !product.id || !product.name || typeof product.price !== "number") {
    return null;
  }
  let image = product.image;
  let images = Array.isArray(product.images) ? [...product.images] : [];
  let modified = false;

  // Dictionnaire des produits avec images statiques pré-extraites dans public/products/accessories
  const staticAccessoryFiles: Record<string, { image: string; images?: string[] }> = {
    "p-1793436636409": { image: "/products/accessories/p-1793436636409.jpg", images: ["/products/accessories/p-1793436636409.jpg"] },
    "p-1793438013744": { image: "/products/accessories/p-1793438013744.jpg", images: ["/products/accessories/p-1793438013744.jpg"] },
    "p-1793438552357": { image: "/products/accessories/p-1793438552357.jpg", images: ["/products/accessories/p-1793438552357.jpg"] },
    "p-1793451231100": { image: "/products/accessories/p-1793451231100.jpg", images: ["/products/accessories/p-1793451231100.jpg"] },
    "p-1793451514805": { image: "/products/accessories/p-1793451514805.jpg", images: ["/products/accessories/p-1793451514805.jpg"] },
    "p-1793451797408": { image: "/products/accessories/p-1793451797408.jpg", images: ["/products/accessories/p-1793451797408.jpg"] },
    "p-1793452645875": { image: "/products/accessories/p-1793452645875.jpg", images: ["/products/accessories/p-1793452645875.jpg"] },
    "p-1793452841657": { image: "/products/accessories/p-1793452841657.jpg", images: ["/products/accessories/p-1793452841657.jpg"] },
    "p-1793453107207": { image: "/products/accessories/p-1793453107207.jpg", images: ["/products/accessories/p-1793453107207.jpg"] },
    "p-1793453840425": { image: "/products/accessories/p-1793453840425.jpg", images: ["/products/accessories/p-1793453840425.jpg"] },
    "p-1793454132122": { image: "/products/accessories/p-1793454132122.jpg", images: ["/products/accessories/p-1793454132122.jpg"] },
    "p-1793464524867": { image: "/products/accessories/p-1793464524867.jpg", images: ["/products/accessories/p-1793464524867.jpg", "/products/accessories/p-1793464524867-2.jpg"] },
  };

  const staticConfig = staticAccessoryFiles[String(product.id)];
  if (staticConfig) {
    if (typeof image === "string" && image.startsWith("data:image/")) {
      image = staticConfig.image;
      modified = true;
    }
    if (Array.isArray(images) && images.length > 0 && staticConfig.images) {
      images = staticConfig.images;
      modified = true;
    }
  } else if (product.id === "UOGdbGVosnh6CovWNOkD") {
    if (typeof image === "string" && image.startsWith("data:image/")) {
      image = "/products/mobility/moto-electrique-1.jpg";
      modified = true;
    }
    if (Array.isArray(images) && images.length > 0) {
      images = images.map((img: any, idx: number) => {
        if (typeof img === "string" && img.startsWith("data:image/")) {
          modified = true;
          return idx === 1 ? "/products/mobility/moto-electrique-2.jpg" : "/products/mobility/moto-electrique-1.jpg";
        }
        return img;
      });
    }
  }

  // Mode Autres Marques (Android) : aucun choix de couleur ni format de SIM (suppression systématique même pour l'existant)
  const isAndroidPhone = (product.category === "phones" || !product.category) &&
    !isAppleBrand(product.brand) &&
    !Boolean(product.name && String(product.name).toLowerCase().includes("iphone"));

  const colors = isAndroidPhone ? [] : (Array.isArray(product.colors) ? product.colors : []);

  const cleaned = {
    ...product,
    image,
    images,
    colors,
  };

  if (isAndroidPhone) {
    delete cleaned.simPricing;
    delete cleaned.selectedSimType;
    if (cleaned.specs) {
      const sp = { ...cleaned.specs };
      delete sp.simFormat;
      delete sp.sim;
      cleaned.specs = sp;
    }
  }

  return cleaned;
}

/**
 * Charge ou rafraîchit l'entrée de cache des produits (avec déduplication des requêtes simultanées).
 */
async function loadProductsCacheEntry(): Promise<ProductsCacheEntry> {
  const now = Date.now();
  if (cacheState.entry && now < cacheState.entry.expiresAt) {
    return cacheState.entry;
  }

  if (cacheState.inFlight) {
    return cacheState.inFlight;
  }

  cacheState.inFlight = (async () => {
    let deletedSet: Set<string> = new Set();
    try {
      // Jusqu'à 3 tentatives rapides (0ms, 400ms, 900ms) pour absorber les démarrages à froid Hostinger / reconnexions gRPC Firestore
      let cloudProducts: any[] | null = null;
      let deletedIds: Set<string> = new Set();
      const retryDelays = [0, 400, 900];

      for (let attempt = 0; attempt < retryDelays.length; attempt++) {
        if (retryDelays[attempt] > 0) {
          await new Promise((resolve) => setTimeout(resolve, retryDelays[attempt]));
        }
        const [cp, dIds] = await Promise.all([
          getFirestoreProducts().catch(() => null),
          getDeletedProductIds().catch(() => new Set<string>()),
        ]);
        if (dIds instanceof Set && dIds.size > 0) {
          deletedIds = dIds;
        }
        if (cp && Array.isArray(cp)) {
          cloudProducts = cp;
          break;
        }
      }

      deletedSet = deletedIds instanceof Set ? deletedIds : new Set<string>();

      if (cloudProducts && Array.isArray(cloudProducts)) {
        // 1. Exclure tout produit cloud qui aurait été marqué supprimé ou exclu définitivement
        const activeCloud = cloudProducts.filter(
          (p: any) => !deletedSet.has(String(p.id)) && !p.isDeleted && !PERMANENTLY_EXCLUDED_IDS.has(String(p.id))
        );

        // 2. Fusionner avec les produits par défaut non présents ET non supprimés
        const existingIds = new Set(cloudProducts.map((p: any) => String(p.id)));
        const missingDefaults = (defaultProducts as any[]).filter(
          dp => !existingIds.has(String(dp.id)) && !deletedSet.has(String(dp.id)) && !PERMANENTLY_EXCLUDED_IDS.has(String(dp.id))
        );
        const combined = [...activeCloud, ...missingDefaults]
          .map(sanitizeProductMedia)
          .filter(Boolean);

        // Déduplication stricte par ID pour garantir l'absence totale de doublons
        const uniqueMap = new Map();
        for (const p of combined) {
          const idKey = String(p.id);
          if (!uniqueMap.has(idKey)) {
            uniqueMap.set(idKey, p);
          }
        }
        const deduplicated = Array.from(uniqueMap.values());

        const freshEntry = buildCacheEntry(deduplicated, PRODUCTS_TTL_MS, "firestore");
        cacheState.entry = freshEntry;
        cacheState.lastGoodFirestoreEntry = freshEntry;
        return freshEntry;
      }
    } catch (error) {
      console.warn("[serverCache] Impossible de charger Firestore, utilisation du cache de secours:", error);
    }

    // Si Firestore a un incident passager mais qu'on a déjà une bonne copie en mémoire, la conserver
    if (cacheState.lastGoodFirestoreEntry) {
      const staleSafe: ProductsCacheEntry = {
        ...cacheState.lastGoodFirestoreEntry,
        expiresAt: Date.now() + FALLBACK_TTL_MS,
      };
      cacheState.entry = staleSafe;
      return staleSafe;
    }

    // Fallback si Firestore indisponible au démarrage : exclure systématiquement les produits supprimés
    try {
      if (deletedSet.size === 0) {
        const ids = await getDeletedProductIds().catch(() => new Set<string>());
        deletedSet = ids instanceof Set ? ids : new Set<string>();
      }
    } catch {}

    const fallback = (defaultProducts as any[])
      .filter(dp => !deletedSet.has(String(dp.id)) && !PERMANENTLY_EXCLUDED_IDS.has(String(dp.id)))
      .map(sanitizeProductMedia)
      .filter(Boolean);
    const fallbackEntry = buildCacheEntry(fallback, FALLBACK_TTL_MS, "fallback");
    cacheState.entry = fallbackEntry;
    return fallbackEntry;
  })();

  try {
    return await cacheState.inFlight;
  } finally {
    cacheState.inFlight = null;
  }
}

/**
 * Récupère le catalogue de produits avec mise en cache mémoire côté serveur.
 */
export async function getCachedProducts(): Promise<any[]> {
  const entry = await loadProductsCacheEntry();
  return entry.data;
}

/**
 * Récupère directement le JSON pré-sérialisé et l'ETag en mémoire vive.
 * Élimine à 100% le goulot d'étranglement de JSON.stringify() sous 1 000 connexions concurrentes.
 */
export async function getCachedProductsJson(): Promise<{ data: any[]; jsonString: string; etag: string; source: "firestore" | "fallback" }> {
  const entry = await loadProductsCacheEntry();
  return {
    data: entry.data,
    jsonString: entry.jsonString,
    etag: entry.etag,
    source: entry.source,
  };
}

/**
 * Invalide immédiatement le cache des produits (ex: lors d'un ajout / modification admin).
 */
export function invalidateProductsCache(): void {
  cacheState.entry = null;
}

// Cache mémoire serveur pour la liste des commandes (utilisé pour les recherches de suivi)
interface OrdersCacheEntry {
  data: any[];
  expiresAt: number;
}

let ordersCache: OrdersCacheEntry | null = null;
const ORDERS_TTL_MS = 30 * 1000; // 30 secondes pour une fraîcheur maximale

/**
 * Récupère les commandes avec une fenêtre de cache courte (30 secondes)
 * pour éviter les scans complets de collection Firestore lors de requêtes de suivi concurrentes.
 */
export async function getCachedOrders(): Promise<any[]> {
  const now = Date.now();

  if (ordersCache && now < ordersCache.expiresAt) {
    return ordersCache.data;
  }

  try {
    const orders = await getFirestoreOrders();
    ordersCache = {
      data: orders || [],
      expiresAt: now + ORDERS_TTL_MS,
    };
    return ordersCache.data;
  } catch (error) {
    console.warn("[serverCache] Impossible de charger les commandes:", error);
    return ordersCache ? ordersCache.data : [];
  }
}

/**
 * Invalide immédiatement le cache des commandes (ex: lors d'une nouvelle commande ou validation admin).
 */
export function invalidateOrdersCache(): void {
  ordersCache = null;
}
