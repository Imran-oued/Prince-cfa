"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  Share2,
  Check,
  ShieldCheck,
  Truck,
  Store,
  ShoppingBag,
  HardDrive,
} from "lucide-react";
import CartDrawer from "@/components/CartDrawer";
import { formatPrice } from "@/lib/formatPrice";
import { getProductUrl } from "@/lib/seo";
import { isAppleBrand } from "@/lib/productValidation";

const SPEC_LABELS: Record<string, string> = {
  screen: "Écran",
  processor: "Processeur",
  camera: "Appareil Photo",
  battery: "Batterie & Autonomie",
  ram: "Mémoire RAM",
  resolution: "Résolution",
  hdr: "Format HDR",
  smart: "Système Smart TV",
  power: "Puissance Audio",
  connectivity: "Connectivité",
  battery_life: "Autonomie",
  waterproof: "Étanchéité",
  motor: "Motorisation",
  range: "Autonomie",
  max_speed: "Vitesse Max",
  charge_time: "Temps de Charge",
  panels: "Panneaux Solaires",
  inverter: "Onduleur",
  storage: "Stockage Énergie",
  warranty: "Garantie Constructeur",
  noise_cancelling: "Réduction de Bruit",
  materials: "Matériaux & Finition",
};

function formatCleanSimLabel(rawLabel?: string): string {
  if (!rawLabel) return "";
  const lower = String(rawLabel).toLowerCase();
  if (lower.includes("sans sim") || lower.includes("esim uniquement") || lower.includes("e-sim uniquement")) {
    return "e-sim uniquement";
  }
  if (lower.includes("physique") || lower.includes("sim +")) {
    return "esim+sim physique";
  }
  return rawLabel;
}

interface ProductPageClientProps {
  product: any;
  relatedProducts: any[];
}

export default function ProductPageClient({
  product,
  relatedProducts,
}: ProductPageClientProps) {
  const images = useMemo<string[]>(() => {
    const arr = Array.isArray(product.images) && product.images.length > 0
      ? product.images.filter(Boolean)
      : product.image
        ? [product.image]
        : [];
    return arr.length > 0 ? arr : ["/icon-512.png"];
  }, [product]);

  const colors = useMemo<string[]>(() => {
    const isAndroidPhone =
      (product.category === "phones" || !product.category) &&
      !isAppleBrand(product.brand) &&
      !String(product.name || "").toLowerCase().includes("iphone");
    if (isAndroidPhone) return [];
    return Array.isArray(product.colors) ? product.colors.filter(Boolean) : [];
  }, [product]);

  const storageOptions = useMemo<Array<{ capacity: string; price: number }>>(() => {
    if (!Array.isArray(product.storageOptions)) return [];
    return product.storageOptions.filter(
      (opt: any) => opt && opt.capacity && typeof opt.price === "number"
    );
  }, [product]);

  const simOptions = useMemo<Array<{ id: string; label: string; delta: number }>>(() => {
    const sp = product.simPricing;
    if (!sp || typeof sp !== "object") return [];
    return Object.entries(sp)
      .filter(([, cfg]: [string, any]) => cfg && cfg.enabled !== false)
      .map(([id, cfg]: [string, any]) => ({
        id,
        label: formatCleanSimLabel(cfg.label || id),
        delta: Number(cfg.delta) || 0,
      }));
  }, [product]);

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const photoRef = useRef<HTMLDivElement | null>(null);
  const pinchRef = useRef({ active: false, startDist: 1, startMidX: 0, startMidY: 0 });
  const [isPinching, setIsPinching] = useState(false);
  const [pinchScale, setPinchScale] = useState(1);
  const [pinchOffset, setPinchOffset] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const el = photoRef.current;
    if (!el) return;
    const getDist = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    const getMid = (t: TouchList) => ({ x: (t[0].clientX + t[1].clientX) / 2, y: (t[0].clientY + t[1].clientY) / 2 });

    const onStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        const mid = getMid(e.touches);
        pinchRef.current = { active: true, startDist: getDist(e.touches) || 1, startMidX: mid.x, startMidY: mid.y };
        setIsPinching(true);
      }
    };
    const onMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && pinchRef.current.active) {
        e.preventDefault();
        const mid = getMid(e.touches);
        setPinchScale(Math.min(3.5, Math.max(1, getDist(e.touches) / pinchRef.current.startDist)));
        setPinchOffset({ x: mid.x - pinchRef.current.startMidX, y: mid.y - pinchRef.current.startMidY });
      }
    };
    const onEnd = (e: TouchEvent) => {
      if (pinchRef.current.active && e.touches.length < 2) {
        pinchRef.current.active = false;
        setIsPinching(false);
        setPinchScale(1);
        setPinchOffset({ x: 0, y: 0 });
      }
    };

    el.addEventListener("touchstart", onStart, { passive: true });
    el.addEventListener("touchmove", onMove, { passive: false });
    el.addEventListener("touchend", onEnd, { passive: true });
    el.addEventListener("touchcancel", onEnd, { passive: true });
    return () => {
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchmove", onMove);
      el.removeEventListener("touchend", onEnd);
      el.removeEventListener("touchcancel", onEnd);
    };
  }, []);
  const [selectedColor, setSelectedColor] = useState<string>(colors[0] || "");
  const [selectedStorage, setSelectedStorage] = useState<string>(
    storageOptions[0]?.capacity || ""
  );
  const [selectedSimId, setSelectedSimId] = useState<string>(
    simOptions[0]?.id || ""
  );
  const [copiedLink, setCopiedLink] = useState(false);
  const [addedToast, setAddedToast] = useState(false);

  // Panier partagé avec localStorage ("prince_cfa_cart")
  const [cartItems, setCartItems] = useState<any[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [cartLoaded, setCartLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("prince_cfa_cart");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setCartItems(parsed);
      }
    } catch {}
    setCartLoaded(true);
  }, []);

  useEffect(() => {
    if (!cartLoaded) return;
    try {
      if (cartItems.length > 0) {
        localStorage.setItem("prince_cfa_cart", JSON.stringify(cartItems));
      } else {
        localStorage.removeItem("prince_cfa_cart");
      }
    } catch {}
  }, [cartItems, cartLoaded]);

  const currentPrice = useMemo(() => {
    const baseStoragePrice = storageOptions.find(
      (o) => o.capacity === selectedStorage
    )?.price;
    const base =
      typeof baseStoragePrice === "number"
        ? baseStoragePrice
        : Number(product.salePrice || product.price || 0);
    const simDelta =
      simOptions.find((s) => s.id === selectedSimId)?.delta || 0;
    return Math.max(0, base + simDelta);
  }, [product, storageOptions, selectedStorage, simOptions, selectedSimId]);

  const selectedSimLabel =
    simOptions.find((s) => s.id === selectedSimId)?.label || "";

  const buildCartPayload = () => ({
    ...product,
    price: currentPrice,
    selectedCapacity: selectedStorage || undefined,
    selectedColor: selectedColor || undefined,
    selectedSimType: selectedSimLabel || undefined,
    image: images[activeImageIdx] || product.image,
    cartItemId: `${product.id}-${selectedStorage || "std"}-${selectedColor || "std"}-${selectedSimId || "std"}`,
    quantity: 1,
  });

  const handleAddToCart = (openCartImmediately = false) => {
    const newItem = buildCartPayload();
    setCartItems((prev) => {
      const idx = prev.findIndex(
        (i) =>
          (i.cartItemId && i.cartItemId === newItem.cartItemId) ||
          (i.id === newItem.id &&
            i.selectedCapacity === newItem.selectedCapacity &&
            i.selectedColor === newItem.selectedColor &&
            i.selectedSimType === newItem.selectedSimType)
      );
      if (idx !== -1) {
        const updated = [...prev];
        updated[idx] = { ...updated[idx], quantity: (updated[idx].quantity || 1) + 1 };
        return updated;
      }
      return [...prev, newItem];
    });
    if (openCartImmediately) {
      setIsCartOpen(true);
    } else {
      setAddedToast(true);
      setTimeout(() => setAddedToast(false), 2200);
    }
  };

  const updateQuantity = (itemId: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) => {
          const key = item.cartItemId || String(item.id);
          if (key === String(itemId) || String(item.id) === String(itemId)) {
            return { ...item, quantity: Math.max(0, (item.quantity || 1) + delta) };
          }
          return item;
        })
        .filter((i) => i.quantity > 0)
    );
  };

  const removeItem = (itemId: string) => {
    setCartItems((prev) =>
      prev.filter(
        (item) =>
          (item.cartItemId || String(item.id)) !== String(itemId) &&
          String(item.id) !== String(itemId)
      )
    );
  };

  const handleShare = async () => {
    const url = typeof window !== "undefined" ? window.location.href : "";
    if (!url) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${product.name} — Mall des iPhones`,
          text: `${product.name} à ${formatPrice(currentPrice)} chez Mall des iPhones (Prince CFA Ouagadougou)`,
          url,
        });
        return;
      } catch {}
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {}
  };

  const cartCount = cartItems.reduce((acc, i) => acc + (i.quantity || 1), 0);
  const specsEntries = Object.entries(product.specs || {}).filter(
    ([, v]) => typeof v === "string" && v.trim().length > 0
  );

  return (
    <div className="min-h-screen bg-[#F5F3EE] text-[#18181B] flex flex-col">
      {/* Header minimaliste fixe */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E8E4DC] shadow-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-white border border-[#E8E4DC] text-zinc-900 hover:border-gold/60 hover:text-gold text-xs sm:text-sm font-bold transition-colors shadow-sm"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Catalogue</span>
          </Link>

          <Link
            href="/"
            className="text-sm sm:text-base font-black tracking-wider text-zinc-900 truncate"
          >
            MALL DES <span className="text-gold">IPHONES</span>
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-white border border-[#E8E4DC] text-zinc-800 hover:border-gold/60 hover:text-gold text-xs font-bold transition-colors shadow-sm cursor-pointer"
              title="Partager le lien de ce produit"
            >
              {copiedLink ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span className="hidden sm:inline text-emerald-700">Lien copié</span>
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4" />
                  <span className="hidden sm:inline">Partager</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="relative inline-flex items-center justify-center w-10 h-10 rounded-full bg-white border border-[#E8E4DC] text-zinc-900 hover:border-gold/60 hover:text-gold transition-colors shadow-sm cursor-pointer"
              aria-label="Ouvrir le panier"
            >
              <ShoppingBag className="w-4 h-4" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-gold text-black text-[10px] font-black flex items-center justify-center shadow-sm">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Fil d'Ariane SEO */}
      <nav
        aria-label="Fil d'Ariane"
        className="max-w-6xl w-full mx-auto px-4 sm:px-6 pt-4 text-xs text-zinc-500 flex items-center gap-2 flex-wrap"
      >
        <Link href="/" className="hover:text-gold transition-colors">
          Accueil
        </Link>
        <span>/</span>
        <span className="capitalize">{product.brand || product.category || "Produits"}</span>
        <span>/</span>
        <span className="text-zinc-900 font-semibold truncate">{product.name}</span>
      </nav>

      {/* Fiche Produit Principale */}
      <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 flex-1">
        <div className="bg-white border border-[#E8E4DC] rounded-3xl shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-2">
          {/* Galerie d'images */}
          <div className="p-6 sm:p-10 bg-white flex flex-col items-center justify-center border-b lg:border-b-0 lg:border-r border-[#E8E4DC]">
            <div
              ref={photoRef}
              className={`relative w-full max-w-md aspect-square flex items-center justify-center touch-pan-y select-none ${
                isPinching ? "z-40 overflow-visible" : "overflow-hidden"
              }`}
            >
              <img
                src={images[activeImageIdx]}
                alt={`${product.name} - Mall des iPhones Ouagadougou`}
                className="max-w-full max-h-full object-contain pointer-events-none"
                style={{
                  transform: `translate3d(${pinchOffset.x}px, ${pinchOffset.y}px, 0) scale(${pinchScale})`,
                  transition: isPinching
                    ? "none"
                    : "transform 240ms cubic-bezier(0.22, 1, 0.36, 1)",
                }}
              />
            </div>

            {images.length > 1 && (
              <div className="flex items-center gap-2.5 mt-6 overflow-x-auto max-w-full pb-1">
                {images.map((img, idx) => (
                  <button
                    key={`${img}-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`w-16 h-16 rounded-xl border p-1.5 flex-shrink-0 bg-white transition-all cursor-pointer ${
                      activeImageIdx === idx
                        ? "border-gold ring-2 ring-gold/30"
                        : "border-[#E8E4DC] hover:border-zinc-300"
                    }`}
                  >
                    <img
                      src={img}
                      alt={`${product.name} vue ${idx + 1}`}
                      className="w-full h-full object-contain"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Détails & Options d'achat */}
          <div className="p-6 sm:p-10 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-bold uppercase tracking-wider text-gold">
                  {product.brand || "Mall des iPhones"}
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  En stock à Ouagadougou
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-black text-zinc-900 tracking-tight">
                {product.name}
              </h1>

              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-black text-zinc-900">
                  {formatPrice(currentPrice)}
                </span>
                <span className="text-xs text-zinc-500">TVA incluse</span>
              </div>

              <p className="text-sm text-zinc-600 leading-relaxed">
                {product.desc || product.shortDesc}
              </p>

              {/* Sélecteur de Format SIM */}
              {simOptions.length > 0 && (
                <div className="pt-2 space-y-2">
                  <div className="text-xs font-bold text-zinc-700 uppercase tracking-wider">
                    Format SIM : <span className="text-zinc-900">{selectedSimLabel}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {simOptions.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSelectedSimId(opt.id)}
                        className={`px-3.5 py-2 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                          selectedSimId === opt.id
                            ? "bg-zinc-900 text-white border-zinc-900"
                            : "bg-white text-zinc-800 border-[#E8E4DC] hover:border-gold"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Sélecteur de Stockage */}
              {storageOptions.length > 0 && (
                <div className="pt-2 space-y-2">
                  <div className="text-xs font-bold text-zinc-700 uppercase tracking-wider flex items-center gap-1.5">
                    <HardDrive className="w-3.5 h-3.5 text-gold" />
                    <span>Capacité :</span>
                    <span className="text-zinc-900">{selectedStorage}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {storageOptions.map((opt) => (
                      <button
                        key={opt.capacity}
                        type="button"
                        onClick={() => setSelectedStorage(opt.capacity)}
                        className={`px-3.5 py-2 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                          selectedStorage === opt.capacity
                            ? "bg-zinc-900 text-white border-zinc-900"
                            : "bg-white text-zinc-800 border-[#E8E4DC] hover:border-gold"
                        }`}
                      >
                        {opt.capacity}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Sélecteur de Couleurs */}
              {colors.length > 0 && (
                <div className="pt-2 space-y-2">
                  <div className="text-xs font-bold text-zinc-700 uppercase tracking-wider">
                    Couleur : <span className="text-zinc-900">{selectedColor}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {colors.map((c, idx) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => {
                          setSelectedColor(c);
                          if (images[idx]) setActiveImageIdx(idx);
                        }}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                          selectedColor === c
                            ? "bg-gold/15 text-zinc-900 border-gold font-bold"
                            : "bg-white text-zinc-700 border-[#E8E4DC] hover:border-zinc-400"
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Boutons d'action */}
            <div className="space-y-3 pt-4 border-t border-[#E8E4DC]">
              {addedToast && (
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold text-center">
                  Ajouté au panier avec succès !
                </div>
              )}

              <button
                type="button"
                onClick={() => handleAddToCart(false)}
                className="w-full py-3.5 px-6 rounded-full bg-[#FFD814] hover:bg-[#F7CA00] text-zinc-900 font-bold text-sm transition-colors cursor-pointer shadow-sm"
              >
                Ajouter au panier
              </button>

              <button
                type="button"
                onClick={() => handleAddToCart(true)}
                className="w-full py-3.5 px-6 rounded-full bg-[#FFA41C] hover:bg-[#FA8900] text-zinc-900 font-bold text-sm transition-colors cursor-pointer shadow-sm"
              >
                Acheter cet article
              </button>

              <div className="grid grid-cols-3 gap-2 pt-3 text-[11px] text-zinc-600">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-gold flex-shrink-0" />
                  <span>{product.warranty || "Garantie 1 Mois"}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-gold flex-shrink-0" />
                  <span>Livraison Express</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Store className="w-4 h-4 text-gold flex-shrink-0" />
                  <span>Retrait Boutique</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Caractéristiques techniques */}
        {specsEntries.length > 0 && (
          <section className="mt-8 bg-white border border-[#E8E4DC] rounded-3xl p-6 sm:p-8 shadow-sm">
            <h2 className="text-lg font-black text-zinc-900 mb-4">
              Caractéristiques techniques
            </h2>
            <dl className="divide-y divide-[#E8E4DC]">
              {specsEntries.map(([key, val]) => (
                <div
                  key={key}
                  className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4 text-sm"
                >
                  <dt className="font-bold text-zinc-500">
                    {SPEC_LABELS[key] || key}
                  </dt>
                  <dd className="sm:col-span-2 text-zinc-900 font-medium">
                    {String(val)}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {/* Produits similaires (Maillage interne SEO pour Google) */}
        {relatedProducts.length > 0 && (
          <section className="mt-10">
            <h2 className="text-lg font-black text-zinc-900 mb-4">
              Autres modèles disponibles chez Mall des iPhones
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
              {relatedProducts.map((rel) => (
                <Link
                  key={rel.id}
                  href={getProductUrl(rel)}
                  className="bg-white border border-[#E8E4DC] rounded-2xl p-4 hover:border-gold/60 transition-all shadow-sm flex flex-col justify-between group"
                >
                  <div className="aspect-square flex items-center justify-center mb-3">
                    <img
                      src={rel.image}
                      alt={rel.name}
                      className="max-w-full max-h-full object-contain group-hover:scale-105 transition-transform"
                      loading="lazy"
                    />
                  </div>
                  <div>
                    <h3 className="text-xs sm:text-sm font-bold text-zinc-900 group-hover:text-gold transition-colors line-clamp-2">
                      {rel.name}
                    </h3>
                    <p className="text-xs sm:text-sm font-black text-gold mt-1">
                      {formatPrice(rel.salePrice || rel.price)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cartItems={cartItems}
        updateQuantity={updateQuantity}
        removeItem={removeItem}
        onClearCart={() => setCartItems([])}
        onViewProduct={() => setIsCartOpen(false)}
      />
    </div>
  );
}
