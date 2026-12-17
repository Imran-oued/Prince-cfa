"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import Link from "next/link";
import { products as defaultProducts } from "@/data/products";
import Navbar from "@/components/Navbar";
import CartDrawer from "@/components/CartDrawer";
import ProductDrawer from "@/components/ProductDrawer";
import { getProductImageBg, isAppleBrand } from "@/lib/productValidation";
import { formatPrice } from "@/lib/formatPrice";
import { SHOP_CONFIG } from "@/config/shop";
import { 
  Truck, 
  Store, 
  ArrowRight, 
  ArrowLeft, 
  ArrowDown,
  ShoppingBag, 
  ShieldCheck, 
  Crown, 
  Search, 
  X, 
  MapPin, 
  Clock, 
  Sparkles, 
  Check, 
  Phone, 
  Compass, 
  CreditCard, 
  Smartphone, 
  Receipt,
  Flame,
  Laptop,
  Tablet,
  Tv,
  Refrigerator,
  Package,
  Bike,
  SunMedium,
  Boxes
} from "lucide-react";

function WhatsAppIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
    </svg>
  );
}

type Product = {
  id: string | number;
  name: string;
  category: string;
  desc: string;
  price: number;
  salePrice?: number | null;
  oldPrice?: number | null;
  isPromo?: boolean;
  isPromotion?: boolean;
  image: string;
  rating: number;
  specs?: Record<string, string | number | boolean | undefined>;
  brand?: string;
  quantity?: number;
  colors?: string[];
  images?: string[];
  cartId?: string;
  selectedColor?: string;
  selectedCapacity?: string;
  selectedSimType?: string;
  storageOptions?: { capacity: string; price: number }[];
  simPricing?: Record<string, any>;
  variants?: any[];
  otherFeatures?: string[];
  stock?: number;
  stockStatus?: 'en_stock' | 'bientot_disponible' | string;
  isComingSoon?: boolean;
  inStock?: boolean;
  shortDesc?: string;
};

const categories = [
  { id: 'all', label: 'Toutes les collections', icon: Boxes },
  { id: 'phones', label: 'Téléphones & Smartphones', icon: Smartphone },
  { id: 'computers', label: 'Ordinateurs & PC', icon: Laptop },
  { id: 'tablets', label: 'Tablettes & iPads', icon: Tablet },
  { id: 'tv', label: 'Téléviseurs & Smart TV', icon: Tv },
  { id: 'appliances', label: 'Électroménager & Maison', icon: Refrigerator },
  { id: 'tech', label: 'High-Tech & Accessoires', icon: Package },
  { id: 'mobility', label: 'Motos Électriques', icon: Bike },
  { id: 'solar', label: 'Énergie Solaire & Kits', icon: SunMedium },
  { id: 'promotion', label: 'PROMOTION & Bons Plans', icon: Flame },
];

const phoneBrands = ['Iphones', 'Samsung', 'Google Pixel', 'Redmi', 'Huawei', 'Tecno', 'Infinix', 'Honor', 'Itel', 'OALE'];

const DEFAULT_PRODUCT_INDEX = new Map<string, number>(
  (defaultProducts as Product[]).map((p, idx) => [String(p.id), idx])
);

function getCategorySortOrder(product: Product): number {
  const cat = (product.category || 'phones').toLowerCase();
  if (cat === 'phones' || cat === 'smartphones') return 1;
  if (cat === 'computers' || cat === 'ordinateurs') return 2;
  if (cat === 'tablets' || cat === 'tablettes') return 3;
  if (cat === 'tv') return 4;
  if (cat === 'appliances' || cat === 'electromenager') return 5;
  if (cat === 'tech' || cat === 'accessories' || cat === 'audio' || cat === 'boomers') return 6;
  if (cat === 'mobility' || cat === 'motos') return 7;
  if (cat === 'solar' || cat === 'solaire') return 8;
  if (cat === 'promotion' || cat === 'promotions' || cat === 'promo') return 9;
  return 99;
}

function getPhoneBrandSortOrder(product: Product): number {
  const nameLower = String(product.name || '').toLowerCase();
  const brandLower = String(product.brand || '').toLowerCase();
  if (isAppleBrand(product.brand) || nameLower.includes('iphone')) return 0;
  const idx = phoneBrands.findIndex(b => {
    const bl = b.toLowerCase();
    return brandLower === bl || nameLower.includes(bl);
  });
  return idx !== -1 ? idx : 99;
}

function getIPhoneModelScore(product: Product): number {
  const n = String(product.name || '').toLowerCase();
  const genMatch = n.match(/iphone\s*(\d{1,2})/);
  const gen = genMatch ? parseInt(genMatch[1], 10) : 0;
  let tier = 15;
  if (n.includes('duo') || n.includes('fold') || n.includes('ultra')) tier = 50;
  else if (n.includes('pro max') || n.includes('promax')) tier = 40;
  else if (/\bpro\b/.test(n)) tier = 30;
  else if (/\bplus\b/.test(n)) tier = 20;
  else if (/\bair\b|\bmini\b/.test(n)) tier = 10;
  return gen * 100 + tier;
}

function getProductCreatedAtMs(product: any): number {
  if (!product) return 0;
  const raw = product.createdAt;
  if (typeof raw === 'number' && isFinite(raw)) return raw;
  if (typeof raw === 'string' && raw.trim()) {
    const parsed = Date.parse(raw);
    if (!isNaN(parsed)) return parsed;
  }
  if (raw && typeof raw === 'object') {
    const secs = raw.seconds ?? raw._seconds;
    if (typeof secs === 'number') return secs * 1000;
  }
  const idMatch = String(product.id || '').match(/^p-(\d{12,15})$/);
  if (idMatch) {
    const ts = Number(idMatch[1]);
    if (isFinite(ts)) return ts;
  }
  return 0;
}

function isAndroidPhoneProduct(p?: any): boolean {
  if (!p) return false;
  const isPhone = p.category === 'phones' || !p.category;
  if (!isPhone) return false;
  return !isAppleBrand(p.brand) && !Boolean(p.name && String(p.name).toLowerCase().includes('iphone'));
}

// Liste des anciens produits définitivement supprimés / exclus
const EXCLUDED_PRODUCT_IDS = new Set(["pcfa-promo-vip-pack", "pcfa-se3"]);

function sanitizeCatalogProducts(prods: Product[]): Product[] {
  if (!Array.isArray(prods)) return [];
  return prods
    .filter(p => p && p.id && !EXCLUDED_PRODUCT_IDS.has(String(p.id)) && !(p as any).isDeleted)
    .map(p => {
    if (!p) return p;
    if (isAndroidPhoneProduct(p)) {
      const { selectedSimType, simPricing, ...rest } = p as any;
      const specs = p.specs ? { ...p.specs } : undefined;
      if (specs) {
        delete (specs as any).simFormat;
        delete (specs as any).sim;
      }
      return { 
        ...rest, 
        colors: [],
        ...(specs ? { specs } : {})
      };
    }
    return p;
  });
}

const getColorCode = (name: string) => {
  const n = (name || '').toLowerCase();
  if (n.includes('cyan') || n.includes('turquoise')) return '#06b6d4';
  if (n.includes('émeraude') || n.includes('horizon')) return '#059669';
  if (n.includes('lavande')) return '#c084fc';
  if (n.includes('inox') || n.includes('acier')) return '#94a3b8';
  if (n.includes('cuivre') || n.includes('copper')) return '#b45309';
  if (n.includes('platine') || n.includes('platinum')) return '#cbd5e1';
  if (n.includes('ciel') || n.includes('ice') || n.includes('glacier') || n.includes('brume')) return '#7dd3fc';
  if (n.includes('onyx') || n.includes('noir') || n.includes('black') || n.includes('sombre') || n.includes('minuit') || n.includes('volcanique') || n.includes('graphite')) return '#18181b';
  if (n.includes('blanc') || n.includes('white') || n.includes('argent') || n.includes('silver') || n.includes('lumière') || n.includes('starlight') || n.includes('porcelaine') || n.includes('neige') || n.includes('lunaire')) return '#f1f5f9';
  if (n.includes('bleu') || n.includes('blue') || n.includes('océan') || n.includes('baie') || n.includes('outremer') || n.includes('navy')) return '#2563eb';
  if (n.includes('champagne') || n.includes('désert') || n.includes('or') || n.includes('gold') || n.includes('jaune') || n.includes('yellow')) return '#d4af37';
  if (n.includes('orange') || n.includes('corail')) return '#f97316';
  if (n.includes('rose') || n.includes('pink')) return '#f472b6';
  if (n.includes('crème') || n.includes('cream') || n.includes('beige') || n.includes('galet') || n.includes('chalk')) return '#e5e5d8';
  if (n.includes('naturel') || n.includes('sable')) return '#a8a29e';
  if (n.includes('vert') || n.includes('green') || n.includes('sauge') || n.includes('menthe') || n.includes('aloe') || n.includes('sarcelle') || n.includes('teal') || n.includes('forêt') || n.includes('graygreen')) return '#10b981';
  if (n.includes('pourpre') || n.includes('violet') || n.includes('purple') || n.includes('mauve') || n.includes('astral')) return '#9333ea';
  if (n.includes('titane') || n.includes('gris') || n.includes('grey') || n.includes('charbon') || n.includes('sidéral')) return '#71717a';
  if (n.includes('rouge') || n.includes('red')) return '#dc2626';
  return '#a1a1aa';
};

function getProductSummarySnippet(product: Product): string {
  const specs = product.specs || {};
  const cat = (product.category || '').toLowerCase();

  if (cat === 'computers' || cat === 'ordinateurs') {
    const parts = [
      specs.processor,
      specs.ram ? `${specs.ram} Go RAM` : null,
      specs.storageSize ? `${specs.storageSize} ${specs.storageType || ''}`.trim() : null
    ].filter(Boolean);
    if (parts.length > 0) return parts.join(' • ');
  }

  if (cat === 'mobility' || cat === 'motos') {
    const parts = [
      specs.motorPower ? `${specs.motorPower} W` : (specs.motor || null),
      specs.rangeKm ? `${specs.rangeKm} km` : (specs.range || null),
      specs.maxSpeedKm ? `${specs.maxSpeedKm} km/h` : (specs.speed || null)
    ].filter(Boolean);
    if (parts.length > 0) return parts.join(' • ');
  }

  if (cat === 'tablets' || cat === 'tablettes') {
    const parts = [
      specs.screenSize ? (String(specs.screenSize).includes('"') || String(specs.screenSize).includes('pouces') ? specs.screenSize : `${specs.screenSize}"`) : (specs.screen || null),
      (specs.storageSize || product.storageOptions?.[0]?.capacity) 
        ? (/go|gb|to|tb/i.test(String(specs.storageSize || product.storageOptions?.[0]?.capacity)) 
            ? String(specs.storageSize || product.storageOptions?.[0]?.capacity) 
            : `${specs.storageSize || product.storageOptions?.[0]?.capacity} Go`) 
        : null,
      specs.ram ? `${specs.ram} Go RAM` : null,
      specs.connectivity === 'wifi_cellular' ? '4G/5G' : (specs.connectivity === 'wifi_only' ? 'Wi-Fi' : specs.connectivity)
    ].filter(Boolean);
    if (parts.length > 0) return parts.join(' • ');
  }

  if (cat === 'accessories' || cat === 'accessoires') {
    const parts = [
      specs.accessoryType,
      specs.compatibility ? `Pour ${specs.compatibility}` : null
    ].filter(Boolean);
    if (parts.length > 0) return parts.join(' • ');
  }

  if (cat === 'phones' || cat === 'smartphones') {
    if (product.shortDesc) {
      return product.shortDesc;
    }
    const parts = [
      specs.storage ? String(specs.storage) : null,
      specs.screen,
      specs.processor,
      specs.ram ? `${specs.ram} Go RAM` : null
    ].filter(Boolean);
    if (parts.length > 0) return parts.join(' • ');
  }

  if (cat === 'appliances' || cat === 'electromenager') {
    const parts = [
      specs.applianceType,
      specs.capacity,
      specs.power,
      specs.energyClass ? `Classe ${specs.energyClass}` : null
    ].filter(Boolean);
    if (parts.length > 0) return parts.join(' • ');
  }

  if (specs.screen || specs.processor) {
    return [specs.screen, specs.processor].filter(Boolean).join(' • ');
  }

  return product.desc || '';
}

function ProductCardItem({ 
  product, 
  onOpen, 
  onAddToCart 
}: { 
  product: Product; 
  onOpen: (p: Product) => void; 
  onAddToCart?: (p: Product, color?: string) => void;
}) {
  const isAndroidPhone = isAndroidPhoneProduct(product);
  const [activeColorIdx, setActiveColorIdx] = useState(0);
  const images = (product.images && product.images.length > 0) ? product.images : (product.image ? [product.image] : []);
  const activeImage = images[activeColorIdx] || product.image;
  const activeColor = isAndroidPhone ? '' : (product.colors?.[activeColorIdx] || product.colors?.[0] || '');
  const specsSnippet = getProductSummarySnippet(product);
  const imgBg = getProductImageBg(product, activeImage);
  const isComingSoon = Boolean(
    product.stockStatus === 'bientot_disponible' ||
    product.isComingSoon === true ||
    product.inStock === false ||
    (typeof product.stock === 'number' && product.stock <= 0)
  );

  // Glissement tactile au doigt directement sur la carte (Amazon / AliExpress Style)
  const [touchStartX, setTouchStartX] = useState(0);
  const [touchStartY, setTouchStartY] = useState(0);

  const handlePrevImage = (e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();
    if (images.length <= 1) return;
    setActiveColorIdx((prev) => (prev - 1 + images.length) % images.length);
  };

  const handleNextImage = (e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();
    if (images.length <= 1) return;
    setActiveColorIdx((prev) => (prev + 1) % images.length);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (images.length <= 1) return;
    setTouchStartX(e.touches[0].clientX);
    setTouchStartY(e.touches[0].clientY);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (images.length <= 1 || touchStartX === 0) return;
    const diffX = e.changedTouches[0].clientX - touchStartX;
    const diffY = e.changedTouches[0].clientY - touchStartY;
    if (Math.abs(diffX) > 28 && Math.abs(diffX) > Math.abs(diffY)) {
      e.stopPropagation();
      if (diffX < 0) {
        handleNextImage(e);
      } else {
        handlePrevImage(e);
      }
    }
    setTouchStartX(0);
    setTouchStartY(0);
  };

  return (
    <div 
      role="button"
      tabIndex={0}
      onClick={() => onOpen(product)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen(product);
        }
      }}
      className="flex flex-row items-stretch transition-colors duration-200 hover:bg-[#FAF9F6] active:bg-[#F5F3EE] group relative overflow-hidden bg-white cursor-pointer w-full max-w-full min-w-0 box-border"
    >
      {/* 1. Colonne GAUCHE : Image Épurée Sans Cadre Style Amazon */}
      <div 
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className={`w-[42%] min-w-[138px] max-w-[172px] sm:w-52 sm:max-w-none md:w-56 min-h-[172px] sm:min-h-[205px] flex-shrink-0 ${imgBg.isBlack ? 'bg-black' : 'bg-[#F7F6F3]'} overflow-hidden flex items-center justify-center p-2.5 sm:p-4 relative group/img select-none cursor-pointer`}
      >
        {activeImage?.length > 4 ? (
          <img 
            key={activeImage}
            src={activeImage} 
            alt={product.name} 
            className={`w-full h-full object-contain object-center ${imgBg.isBlack ? '' : 'mix-blend-multiply'} group-hover/img:scale-105 transition-transform duration-300 animate-in fade-in`} 
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = `https://placehold.co/600x600/121216/d4af37?text=${encodeURIComponent(product.name)}`;
            }}
          />
        ) : (
          <div className="text-6xl sm:text-7xl group-hover/img:scale-105 transition-transform duration-300">{activeImage}</div>
        )}

        {/* Flèches de navigation rapide style Amazon au survol desktop */}
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrevImage}
              aria-label="Couleur précédente"
              className="absolute left-1 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-black/60 hover:bg-black/90 text-white text-xs items-center justify-center hidden sm:group-hover/img:flex transition-all shadow-md z-10 cursor-pointer"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={handleNextImage}
              aria-label="Couleur suivante"
              className="absolute right-1 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-black/60 hover:bg-black/90 text-white text-xs items-center justify-center hidden sm:group-hover/img:flex transition-all shadow-md z-10 cursor-pointer"
            >
              ›
            </button>
          </>
        )}

        {/* Indicateur de pagination à points style Amazon / AliExpress (ex: ● ○ ○ ○) */}
        {images.length > 1 && (
          <div className="absolute bottom-1.5 left-0 right-0 flex items-center justify-center gap-1 z-10 pointer-events-none">
            {images.map((_, i) => (
              <span 
                key={i} 
                className={`transition-all duration-200 rounded-full ${
                  activeColorIdx === i 
                    ? 'w-2 h-2 bg-gold shadow-[0_0_6px_rgba(212,175,55,0.8)] scale-110' 
                    : imgBg.isBlack
                      ? 'w-1.5 h-1.5 bg-white/40 border border-white/20'
                      : 'w-1.5 h-1.5 bg-zinc-300 border border-zinc-200'
                }`} 
              />
            ))}
          </div>
        )}

        {/* Badge Bientôt disponible ou PROMO */}
        {isComingSoon ? (
          <div className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-md bg-amber-500/95 text-[9px] font-black tracking-wider uppercase text-white shadow-md z-10 flex items-center gap-1 pointer-events-none">
            <span>⏳</span>
            <span>Bientôt dispo</span>
          </div>
        ) : (product.category === 'promotion' || (product.salePrice && product.salePrice < product.price)) ? (
          <div className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-md bg-gradient-to-r from-red-600 to-amber-600 text-[9px] font-black tracking-wider uppercase text-white shadow-md z-10 flex items-center gap-1 pointer-events-none animate-pulse">
            <Flame className="w-3 h-3 text-yellow-200 fill-yellow-200" aria-hidden="true" />
            <span>PROMO</span>
          </div>
        ) : null}
      </div>

      {/* 2. Colonne DROITE : Caractéristiques & Infos Style Amazon à côté de l'image */}
      <div className="flex-1 min-w-0 flex flex-col justify-center text-left py-3.5 pl-3.5 pr-3 sm:py-5 sm:px-5 overflow-hidden">
        {/* Titre Produit - Style Amazon */}
        <h3 className="text-sm sm:text-base font-bold text-zinc-900 line-clamp-2 group-hover:text-gold transition-colors leading-snug tracking-tight text-left">
          {product.name}
        </h3>

        {/* Sous-titre / Spécifications courtes - Style Amazon */}
        {specsSnippet && (
          <p className="text-xs sm:text-[13px] text-zinc-600 line-clamp-1 mt-0.5 text-left font-normal">
            {specsSnippet}
          </p>
        )}

        {/* Prix FCFA en grand format doré style Amazon */}
        <div className="mt-1.5 flex items-baseline gap-1.5 flex-wrap text-left">
          {product.salePrice && product.price && Number(product.salePrice) < Number(product.price) ? (
            <>
              <span className="text-lg sm:text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-red-600 via-amber-600 to-gold tracking-tight">
                {formatPrice(product.salePrice)} <span className="text-xs sm:text-sm text-gold font-bold">FCFA</span>
              </span>
              <span className="text-xs sm:text-sm text-zinc-400 line-through">
                {formatPrice(product.price)} FCFA
              </span>
              <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase bg-red-100 text-red-600 border border-red-200">
                PROMO
              </span>
            </>
          ) : (
            <span className="text-lg sm:text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-gold via-amber-600 to-yellow-600 tracking-tight">
              {formatPrice(product.price)} <span className="text-xs sm:text-sm text-gold font-bold">FCFA</span>
            </span>
          )}
        </div>

        {/* Mention Livraison & Retrait */}
        <p className="text-[10px] sm:text-[11px] text-zinc-600 font-medium mt-1 flex items-center gap-2 flex-wrap text-left">
          <span className="text-zinc-700 flex items-center gap-1">
            <Truck className="w-3.5 h-3.5 text-zinc-500 flex-shrink-0" aria-hidden="true" />
            <span>Livraison Express</span>
          </span>
          <span className="text-zinc-300">•</span>
          <span className="text-gold font-semibold flex items-center gap-1">
            <Store className="w-3.5 h-3.5 text-gold flex-shrink-0" aria-hidden="true" />
            <span>Retrait en Boutique</span>
          </span>
        </p>

        {/* Pastilles de couleurs interactives style Amazon */}
        {product.colors && product.colors.length > 0 && !isAndroidPhone && (
          <div className="mt-2.5 w-full text-left">
            <div className="text-[10px] sm:text-[11px] text-zinc-600 mb-1">
              Couleur : <strong className="text-zinc-900 font-semibold">{activeColor}</strong>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap justify-start">
              {product.colors.map((colorName, idx) => {
                const isCurrent = (product.colors && product.colors.length === 1) || activeColorIdx === idx;
                const bgHex = getColorCode(colorName);
                return (
                  <button
                    key={idx}
                    type="button"
                    title={colorName}
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveColorIdx(idx);
                    }}
                    className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full transition-all relative flex items-center justify-center flex-shrink-0 cursor-pointer ${
                      isCurrent 
                        ? 'ring-2 ring-gold ring-offset-2 ring-offset-white scale-110 shadow-sm' 
                        : 'border border-[#E8E4DC] opacity-80 hover:opacity-100 hover:scale-105'
                    }`}
                    style={{ backgroundColor: bgHex }}
                  />
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function Home() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedBrand, setSelectedBrand] = useState('all');
  const [cartItems, setCartItems] = useState<Product[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null); // Produit actif pour le drawer
  const [isProductDrawerOpen, setIsProductDrawerOpen] = useState(false); // État d'ouverture du slide-over
  const [heroSlide, setHeroSlide] = useState(0);
  const [isHeroPaused, setIsHeroPaused] = useState(false);
  const heroTouchStartX = useRef(0);
  
  const [localProducts, setLocalProducts] = useState<Product[]>(() => {
    return (defaultProducts as Product[]).filter(
      p => p && p.id && !EXCLUDED_PRODUCT_IDS.has(String(p.id)) && !(p as any).isDeleted
    );
  });
  const isInitialCartMount = useRef(true);

  // 0. Hydratation instantanée (0ms) depuis le cache localStorage
  // Dès le rafraîchissement de la page, affiche directement le catalogue réel du marchand sans flash d'anciens produits
  useEffect(() => {
    try {
      const savedProducts = localStorage.getItem("prince_cfa_products");
      if (savedProducts) {
        const parsed = JSON.parse(savedProducts);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const valid = parsed.filter((p: any) => p && p.id && p.name && typeof p.price === 'number');
          if (valid.length > 0) {
            setLocalProducts(sanitizeCatalogProducts(valid));
          }
        }
      }
    } catch (e) {
      console.warn("Erreur lecture catalogue cache localStorage:", e);
    }
  }, []);

  // 1. Restauration du panier persistant depuis localStorage au chargement
  useEffect(() => {
    try {
      const savedCart = localStorage.getItem("prince_cfa_cart");
      if (savedCart) {
        const parsed = JSON.parse(savedCart);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setCartItems(parsed);
        }
      }
    } catch (e) {
      console.warn("Erreur lecture panier localStorage:", e);
    }
  }, []);

  // 2. Sauvegarde automatique du panier dans localStorage à chaque modification
  useEffect(() => {
    if (isInitialCartMount.current) {
      isInitialCartMount.current = false;
      return;
    }
    try {
      if (cartItems.length > 0) {
        localStorage.setItem("prince_cfa_cart", JSON.stringify(cartItems));
      } else {
        localStorage.removeItem("prince_cfa_cart");
      }
    } catch (e) {
      console.warn("Erreur sauvegarde panier localStorage:", e);
    }
  }, [cartItems]);

  // 3. Détection de l'ouverture automatique du panier via paramètre URL (?cart=open ou ?cart=1)
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("cart") === "open" || params.get("cart") === "1") {
        setIsCartOpen(true);
      }
    }
  }, []);

  // Charger les produits : API serveur en priorité (cache mémoire), puis fallback localStorage
  useEffect(() => {
    async function loadProducts() {
      try {
        // 1. Essayer l'API serveur optimisée avec cache mémoire (protection et isolation complète de Firestore)
        const apiRes = await fetch("/api/products", { 
          cache: "no-store",
          headers: {
            "Cache-Control": "no-cache",
            "Pragma": "no-cache"
          }
        }).catch(() => null);
        if (apiRes && apiRes.ok) {
          const apiData = await apiRes.json().catch(() => null);
          if (apiData?.success && Array.isArray(apiData.products) && apiData.products.length > 0) {
            const valid = apiData.products.filter((p: any) => p && p.id && p.name && typeof p.price === 'number');
            if (valid.length > 0) {
              const sanitized = sanitizeCatalogProducts(valid);
              setLocalProducts(sanitized);
              try {
                localStorage.setItem("prince_cfa_products", JSON.stringify(sanitized));
              } catch (e) {
                console.warn("Storage warning:", e);
              }
              return;
            }
          }
        }
      } catch (err) {
        console.warn("API serveur non disponible, utilisation du fallback local:", err);
      }

      // 2. Fallback sécurisé : localStorage (protégé contre corruptions de cache)
      try {
        const saved = typeof window !== "undefined" ? localStorage.getItem("prince_cfa_products") : null;
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const migrated = parsed.map((p: Product) => {
              if (!p || typeof p !== "object") return null;
              const defaultMatch = defaultProducts.find(dp => dp.id === p.id);
              const updatedProduct = { ...p };
              if (defaultMatch) {
                if (!updatedProduct.image) updatedProduct.image = defaultMatch.image;
                if (!updatedProduct.images || updatedProduct.images.length === 0) updatedProduct.images = defaultMatch.images;
                if (!updatedProduct.colors || updatedProduct.colors.length === 0) updatedProduct.colors = defaultMatch.colors;
                if (!updatedProduct.specs) updatedProduct.specs = defaultMatch.specs;
                if (!updatedProduct.desc) updatedProduct.desc = defaultMatch.desc;
                if (!updatedProduct.brand && defaultMatch.brand) updatedProduct.brand = defaultMatch.brand;
                if (!updatedProduct.shortDesc && defaultMatch.shortDesc) updatedProduct.shortDesc = defaultMatch.shortDesc;
                if (defaultMatch.variants && (!updatedProduct.variants || updatedProduct.variants.length === 0)) {
                  updatedProduct.variants = defaultMatch.variants;
                }
                if (defaultMatch.simPricing && (!updatedProduct.simPricing || Object.keys(updatedProduct.simPricing).length === 0)) {
                  updatedProduct.simPricing = defaultMatch.simPricing;
                }
                if (defaultMatch.storageOptions && (!p.storageOptions || p.storageOptions.length <= 1)) {
                  updatedProduct.storageOptions = defaultMatch.storageOptions;
                }
              }
              if (updatedProduct.category === 'phones' && !updatedProduct.brand && updatedProduct.name) {
                const nameLower = String(updatedProduct.name).toLowerCase();
                if (nameLower.includes('iphone') || nameLower.includes('se 128')) updatedProduct.brand = 'Iphones';
                else if (nameLower.includes('samsung') || nameLower.includes('fold')) updatedProduct.brand = 'Samsung';
                else if (nameLower.includes('pixel')) updatedProduct.brand = 'Google Pixel';
                else if (nameLower.includes('redmi')) updatedProduct.brand = 'Redmi';
                else if (nameLower.includes('huawei')) updatedProduct.brand = 'Huawei';
                else if (nameLower.includes('tecno')) updatedProduct.brand = 'Tecno';
                else if (nameLower.includes('infinix')) updatedProduct.brand = 'Infinix';
                else if (nameLower.includes('honor')) updatedProduct.brand = 'Honor';
                else if (nameLower.includes('itel')) updatedProduct.brand = 'Itel';
                else if (nameLower.includes('oale')) updatedProduct.brand = 'OALE';
              }
              return updatedProduct;
            }).filter(Boolean) as Product[];

            if (migrated.length > 0) {
              const sanitizedMigrated = sanitizeCatalogProducts(migrated);
              setLocalProducts(sanitizedMigrated);
              return;
            }
          }
        }
      } catch (err) {
        console.warn("Erreur fallback localStorage:", err);
      }

      // 4. Fallback final infaillible : catalogue par défaut assaini
      setLocalProducts(sanitizeCatalogProducts(defaultProducts));
    }
    loadProducts();
  }, []);

  // Défilement horizontal naturel des catégories et marques
  const categoryScrollRef = useRef<HTMLDivElement>(null);
  const brandScrollRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);
  const startXRef = useRef(0);
  const scrollLeftPosRef = useRef(0);
  const hasMovedRef = useRef(false);

  // Centrage automatique de la catégorie active dans son ruban (sans défilement horizontal de la fenêtre)
  useEffect(() => {
    const timer = setTimeout(() => {
      const container = categoryScrollRef.current;
      const activeEl = container?.querySelector(`[data-cat-id="${selectedCategory}"]`) as HTMLElement;
      if (container && activeEl) {
        const containerRect = container.getBoundingClientRect();
        const activeRect = activeEl.getBoundingClientRect();
        const targetScrollLeft = container.scrollLeft + (activeRect.left - containerRect.left) - (container.clientWidth / 2) + (activeEl.clientWidth / 2);
        container.scrollTo({
          left: Math.max(0, targetScrollLeft),
          behavior: 'smooth'
        });
      }
      // Sécurité anti-dérive : s'assurer que la fenêtre principale ne dérive jamais horizontalement
      if (typeof window !== 'undefined' && window.scrollX !== 0) {
        window.scrollTo({ left: 0, top: window.scrollY });
      }
    }, 60);
    return () => clearTimeout(timer);
  }, [selectedCategory]);

  // Centrage automatique de la marque active dans le ruban des marques (sans défilement horizontal de la fenêtre)
  useEffect(() => {
    if (selectedCategory === 'phones') {
      const timer = setTimeout(() => {
        const container = brandScrollRef.current;
        const activeBrandEl = container?.querySelector(`[data-brand="${selectedBrand}"]`) as HTMLElement;
        if (container && activeBrandEl) {
          const containerRect = container.getBoundingClientRect();
          const activeRect = activeBrandEl.getBoundingClientRect();
          const targetScrollLeft = container.scrollLeft + (activeRect.left - containerRect.left) - (container.clientWidth / 2) + (activeBrandEl.clientWidth / 2);
          container.scrollTo({
            left: Math.max(0, targetScrollLeft),
            behavior: 'smooth'
          });
        }
        if (typeof window !== 'undefined' && window.scrollX !== 0) {
          window.scrollTo({ left: 0, top: window.scrollY });
        }
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [selectedBrand, selectedCategory]);

  const handleMouseDown = (e: React.MouseEvent) => {
    const el = categoryScrollRef.current;
    if (!el) return;
    isDraggingRef.current = true;
    startXRef.current = e.pageX - el.offsetLeft;
    scrollLeftPosRef.current = el.scrollLeft;
    hasMovedRef.current = false;
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDraggingRef.current) return;
    const el = categoryScrollRef.current;
    if (!el) return;
    e.preventDefault();
    const x = e.pageX - el.offsetLeft;
    const walk = (x - startXRef.current) * 1.3;
    if (Math.abs(walk) > 4) {
      hasMovedRef.current = true;
    }
    el.scrollLeft = scrollLeftPosRef.current - walk;
  };

  const handleMouseUpOrLeave = () => {
    isDraggingRef.current = false;
  };

  // Gestionnaire de changement de catégorie avec réinitialisation de marque et défilement direct vers les sous-catégories
  const handleSelectCategory = (catId: string) => {
    setSelectedCategory(catId);
    setSelectedBrand('all');

    // Sécurité anti-dérive horizontale du viewport sur mobile
    if (typeof window !== 'undefined' && window.scrollX !== 0) {
      window.scrollTo({ left: 0, top: window.scrollY });
    }

    if (catId === 'phones') {
      setTimeout(() => {
        const subCatElem = document.getElementById('sous-categories-telephones');
        if (subCatElem) {
          subCatElem.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 100);
    }
  };

  const cartCount = cartItems.reduce((sum, item) => sum + (item.quantity || 1), 0);

  // Filtrage combiné (Catégorie + Marque + Recherche intelligente)
  const filteredProducts = useMemo(() => {
    let filtered = (localProducts || []).filter(p => p && p.id && p.name && typeof p.price === 'number');

    // 1. Filtre par catégorie sélectionnée (s'applique en priorité)
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(p => {
        if (selectedCategory === 'appliances' || selectedCategory === 'electromenager') {
          return p.category === 'appliances' || p.category === 'electromenager';
        }
        if (selectedCategory === 'tech' || selectedCategory === 'accessories' || selectedCategory === 'audio' || selectedCategory === 'boomers') {
          return p.category === 'tech' || p.category === 'accessories' || p.category === 'audio' || p.category === 'boomers';
        }
        if (selectedCategory === 'computers' || selectedCategory === 'ordinateurs') {
          return p.category === 'computers' || p.category === 'ordinateurs';
        }
        if (selectedCategory === 'tablets' || selectedCategory === 'tablettes') {
          return p.category === 'tablets' || p.category === 'tablettes';
        }
        if (selectedCategory === 'mobility' || selectedCategory === 'motos') {
          return p.category === 'mobility' || p.category === 'motos';
        }
        if (selectedCategory === 'solar' || selectedCategory === 'solaire') {
          return p.category === 'solar' || p.category === 'solaire';
        }
        if (selectedCategory === 'promotion' || selectedCategory === 'promotions') {
          const cat = (p.category || '').toLowerCase();
          const isPromoCat = cat === 'promotion' || cat === 'promotions' || cat === 'promo';
          const hasDiscount = Boolean(
            (p.salePrice && p.price && Number(p.salePrice) < Number(p.price)) ||
            (p.oldPrice && p.price && Number(p.oldPrice) > Number(p.price)) ||
            (p as any).isPromo ||
            (p as any).isPromotion
          );
          return isPromoCat || hasDiscount;
        }
        return p.category === selectedCategory;
      });
    }
    
    // 2. Filtre par marque (si catégorie Téléphones)
    if (selectedCategory === 'phones' && selectedBrand !== 'all') {
      filtered = filtered.filter(p => {
        const pBrand = (p.brand || '').toLowerCase();
        const pName = (p.name || '').toLowerCase();
        const selBrand = (selectedBrand || '').toLowerCase();
        const matchBrand = pBrand === selBrand;
        const matchName = pName.includes(selBrand) || 
                          (selBrand === 'iphones' && pName.includes('iphone'));
        return matchBrand || matchName;
      });
    }

    // 3. Filtre par mot-clé de recherche (s'applique au sein de la sélection active)
    if (searchQuery.trim()) {
      const normalize = (str: string) =>
        (str || '')
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .trim();

      const escapeRegExp = (str: string) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const tokens = normalize(searchQuery).split(/\s+/).filter(Boolean);

      filtered = filtered.filter((product: Product) => {
        const brandAlias = (product.name?.toLowerCase().includes('iphone') || product.brand?.toLowerCase() === 'iphones')
          ? 'apple iphones'
          : (product.brand || '');

        const capacities = product.storageOptions?.map(s => s.capacity).join(' ') || '';
        const colors = product.colors?.join(' ') || '';
        const specs = product.specs ? Object.values(product.specs).join(' ') : '';
        
        const combined = normalize([
          product.name,
          brandAlias,
          product.category,
          product.desc,
          capacities,
          colors,
          specs
        ].join(' '));

        return tokens.every((token: string) => {
          if (/^[a-z0-9]+$/i.test(token)) {
            const regex = new RegExp(`\\b${escapeRegExp(token)}`, 'i');
            return regex.test(combined);
          }
          return combined.includes(token);
        });
      });
    }
    
    // 4. Tri strict dans l'ordre du menu, puis les produits ajoutés le plus récemment en premier dans leur catégorie
    filtered = [...filtered].sort((a, b) => {
      const catDiff = getCategorySortOrder(a) - getCategorySortOrder(b);
      if (catDiff !== 0) return catDiff;

      if (getCategorySortOrder(a) === 1) {
        const brandA = getPhoneBrandSortOrder(a);
        const brandB = getPhoneBrandSortOrder(b);
        if (brandA !== brandB) return brandA - brandB;

        // Pour les iPhones : classer du plus récent/haut de gamme au plus ancien (iPhone 18 Duo en 1er, 18 Pro Max, 18 Pro, 18, 17..., 11)
        if (brandA === 0) {
          const scoreDiff = getIPhoneModelScore(b) - getIPhoneModelScore(a);
          if (scoreDiff !== 0) return scoreDiff;
        }
      }

      const timeDiff = getProductCreatedAtMs(b) - getProductCreatedAtMs(a);
      if (timeDiff !== 0) return timeDiff;

      const idxA = DEFAULT_PRODUCT_INDEX.has(String(a.id)) ? DEFAULT_PRODUCT_INDEX.get(String(a.id))! : Number.MAX_SAFE_INTEGER;
      const idxB = DEFAULT_PRODUCT_INDEX.has(String(b.id)) ? DEFAULT_PRODUCT_INDEX.get(String(b.id))! : Number.MAX_SAFE_INTEGER;
      if (idxA !== idxB) return idxA - idxB;

      return String(a.name || '').localeCompare(String(b.name || ''), 'fr', { sensitivity: 'base' });
    });

    return filtered;
  }, [searchQuery, selectedCategory, selectedBrand, localProducts]);

  const iphone18DuoProduct = useMemo(() => {
    return (
      localProducts.find(p => String(p.id) === 'pcfa-18duo' || String(p.name || '').toLowerCase().includes('18 duo')) ||
      (defaultProducts as Product[]).find(p => String(p.id) === 'pcfa-18duo') ||
      null
    );
  }, [localProducts]);

  const iphone18ProMaxProduct = useMemo(() => {
    return (
      localProducts.find(p => String(p.id) === 'pcfa-18promax' || String(p.name || '').toLowerCase().includes('18 pro max')) ||
      (defaultProducts as Product[]).find(p => String(p.id) === 'pcfa-18promax') ||
      null
    );
  }, [localProducts]);

  const HERO_SLIDES_COUNT = 3;

  useEffect(() => {
    if (isHeroPaused || isProductDrawerOpen || isCartOpen) return;
    const timer = setInterval(() => {
      setHeroSlide(prev => (prev + 1) % HERO_SLIDES_COUNT);
    }, 5500);
    return () => clearInterval(timer);
  }, [isHeroPaused, isProductDrawerOpen, isCartOpen]);

  const handleHeroTouchStart = (e: React.TouchEvent) => {
    heroTouchStartX.current = e.touches[0].clientX;
    setIsHeroPaused(true);
  };

  const handleHeroTouchEnd = (e: React.TouchEvent) => {
    const diffX = e.changedTouches[0].clientX - heroTouchStartX.current;
    if (Math.abs(diffX) > 40) {
      setHeroSlide(prev => (diffX < 0 ? (prev + 1) % HERO_SLIDES_COUNT : (prev - 1 + HERO_SLIDES_COUNT) % HERO_SLIDES_COUNT));
    }
    setIsHeroPaused(false);
  };

  const handleOpenProduct = (product: Product) => {
    setSelectedProduct(product);
    setIsProductDrawerOpen(true);
  };

  const handleCloseProduct = () => {
    setIsProductDrawerOpen(false);
  };

  const handleOpenProductFromCart = (cartItem: any) => {
    const fullProduct = localProducts.find(p => String(p.id) === String(cartItem.id)) || cartItem;
    const targetProduct: Product = {
      ...fullProduct,
      selectedColor: cartItem.selectedColor || fullProduct.selectedColor,
      selectedCapacity: cartItem.selectedCapacity || fullProduct.selectedCapacity
    };
    setSelectedProduct(targetProduct);
    setIsProductDrawerOpen(true);
  };

  const handleAddToCart = (
    product: Product, 
    color?: string, 
    capacity?: string, 
    customPrice?: number,
    simType?: string,
    openCart: boolean = false
  ) => {
    const isAndroid = isAndroidPhoneProduct(product);
    const chosenColor = isAndroid ? '' : (color || product.colors?.[0] || '');
    const chosenCapacity = capacity || product.selectedCapacity || '';
    const chosenSimType = isAndroid ? '' : (simType || product.selectedSimType || '');
    const finalPrice = customPrice !== undefined ? customPrice : product.price;
    
    const cartId = [product.id, chosenColor, chosenCapacity, chosenSimType].filter(Boolean).join('-');
    
    setCartItems(prev => {
      const existing = prev.find(item => item.cartId === cartId);
      if (existing) {
        return prev.map(item => item.cartId === cartId ? { ...item, quantity: (item.quantity || 1) + 1 } : item);
      }
      return [...prev, { 
        ...product, 
        price: finalPrice, 
        quantity: 1, 
        selectedColor: chosenColor, 
        selectedCapacity: chosenCapacity,
        selectedSimType: chosenSimType,
        cartId 
      }];
    });

    if (openCart) {
      setIsCartOpen(true);
    }
  };

  const handleBuyNow = (
    product: Product, 
    color?: string, 
    capacity?: string, 
    customPrice?: number,
    simType?: string
  ) => {
    handleAddToCart(product, color, capacity, customPrice, simType, true);
    setIsProductDrawerOpen(false);
  };

  const updateCartQuantity = (cartId: string, newQuantity: number) => {
    if (newQuantity < 1) {
      removeCartItem(cartId);
      return;
    }
    setCartItems(prev => prev.map(item => item.cartId === cartId ? { ...item, quantity: newQuantity } : item));
  };

  const removeCartItem = (cartId: string) => {
    setCartItems(prev => prev.filter(item => item.cartId !== cartId));
  };

  return (
    <div className="flex flex-col min-h-screen items-center relative overflow-x-hidden bg-[#F5F3EE] text-[#18181B] w-full max-w-full">
      
      {/* Intégration de la Navbar */}
      <Navbar 
        cartCount={cartCount} 
        searchQuery={searchQuery}
        onSearch={setSearchQuery} 
        onOpenCart={() => setIsCartOpen(true)} 
        onSelectCategory={handleSelectCategory}
        onSelectBrand={setSelectedBrand}
        products={localProducts}
        onOpenProduct={handleOpenProduct}
      />

      {/* Intégration du Tiroir de Panier */}
      <CartDrawer 
        isOpen={isCartOpen} 
        onClose={() => setIsCartOpen(false)} 
        cartItems={cartItems}
        updateQuantity={updateCartQuantity}
        removeItem={removeCartItem}
        onClearCart={() => {
          setCartItems([]);
          try {
            localStorage.removeItem("prince_cfa_cart");
          } catch {}
        }}
        onViewProduct={handleOpenProductFromCart}
      />

      {/* Background glow effects */}
      <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-gold/5 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-0 w-[500px] h-[500px] bg-gold/5 rounded-full blur-[100px] pointer-events-none"></div>

      <main className="z-10 flex flex-col items-center w-full mt-28 sm:mt-32 px-3 sm:px-8 max-w-7xl pb-24 sm:pb-0 box-border">
        
        {/* Section Hero Carrousel : Mall des iPhones & Nouveauté iPhone 18 Duo */}
        <div
          className="relative w-full max-w-5xl mx-auto py-8 sm:py-12 animate-in slide-in-from-bottom-8 duration-1000 fade-in"
          onMouseEnter={() => setIsHeroPaused(true)}
          onMouseLeave={() => setIsHeroPaused(false)}
          onTouchStart={handleHeroTouchStart}
          onTouchEnd={handleHeroTouchEnd}
        >
          <div className="overflow-hidden rounded-3xl">
            <div
              className="flex transition-transform duration-700 ease-in-out"
              style={{ transform: `translateX(-${heroSlide * 100}%)` }}
            >
              {/* Slide 1 : Cadran principal MALL DES IPHONES */}
              <div className="w-full flex-shrink-0 flex flex-col items-center justify-center text-center space-y-5 py-4 sm:py-6 px-2 sm:px-10">
                <svg
                  className="w-12 h-14 sm:w-14 sm:h-16 text-zinc-900 mx-auto drop-shadow-sm"
                  viewBox="0 0 384 512"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z" />
                </svg>
                <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-zinc-900 drop-shadow-sm">
                  MALL DES <span className="text-transparent bg-clip-text bg-gradient-to-br from-gold to-yellow-600">IPHONES</span>
                </h1>
                
                <div className="space-y-3">
                  <p className="text-xl sm:text-2xl lg:text-3xl font-semibold text-zinc-900 tracking-wide">
                    Bienvenue dans l&apos;univers de la technologie.
                  </p>
                  <p className="text-sm sm:text-base lg:text-lg text-zinc-600 max-w-2xl mx-auto font-normal leading-relaxed">
                    Smartphones, ordinateurs et accessoires technologiques : trouvez ce qu&apos;il vous faut au meilleur prix.
                  </p>
                </div>

                {/* Boutons d'action : Découvrir nos produits & Contactez-nous */}
                <div className="pt-2 flex flex-wrap items-center justify-center gap-3.5 sm:gap-4">
                  <a
                    href="#produits"
                    onClick={(e) => {
                      e.preventDefault();
                      const target = document.getElementById('produits');
                      if (target) {
                        target.scrollIntoView({ behavior: 'smooth' });
                      }
                    }}
                    className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-full bg-gradient-to-r from-gold via-yellow-500 to-yellow-600 text-black font-extrabold text-xs sm:text-sm tracking-wider uppercase shadow-md hover:brightness-105 hover:scale-105 active:scale-95 transition-all duration-300 cursor-pointer group"
                  >
                    <span>Découvrir nos produits</span>
                    <ArrowDown className="w-4 h-4 text-black group-hover:translate-y-1 transition-transform" />
                  </a>

                  <a
                    href="#contact"
                    onClick={(e) => {
                      e.preventDefault();
                      const target = document.getElementById('contact');
                      if (target) {
                        target.scrollIntoView({ behavior: 'smooth' });
                      }
                    }}
                    className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-full bg-white hover:bg-gold/10 text-zinc-900 hover:text-gold border border-[#E8E4DC] hover:border-gold/50 font-bold text-xs sm:text-sm tracking-wider uppercase backdrop-blur-md hover:scale-105 active:scale-95 transition-all duration-300 cursor-pointer group shadow-sm"
                  >
                    <Phone className="w-4 h-4 text-gold group-hover:rotate-12 transition-transform" aria-hidden="true" />
                    <span>Contactez-nous</span>
                  </a>
                </div>
              </div>

              {/* Slide 2 : Mise en avant éditoriale iPhone 18 Duo (affichage distinct du catalogue) */}
              <div className="w-full flex-shrink-0 flex items-center justify-center px-1 sm:px-10 py-2">
                <div className="w-full max-w-4xl rounded-3xl bg-gradient-to-br from-zinc-950 via-zinc-900 to-stone-900 border border-gold/30 shadow-md p-5 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-5 sm:gap-8 text-white relative overflow-hidden">
                  <div className="absolute -top-20 -left-20 w-56 h-56 rounded-full bg-gold/10 blur-3xl pointer-events-none" />

                  {/* Visuel éditorial lifestyle (différent du détouré catalogue) */}
                  <button
                    type="button"
                    onClick={() => iphone18DuoProduct && handleOpenProduct(iphone18DuoProduct)}
                    className="relative w-full sm:w-72 h-44 sm:h-60 flex-shrink-0 rounded-2xl overflow-hidden border border-white/15 shadow-lg group cursor-pointer"
                    aria-label="Voir l'iPhone 18 Duo"
                  >
                    <img
                      src="/products/apple/iphone-18-duo-hero.jpg"
                      alt="iPhone 18 Duo Édition Night Sky Pliable"
                      className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                    />
                    <span className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-md border border-gold/40 text-gold text-[10px] font-bold uppercase tracking-wider">
                      Night Sky • Pliable
                    </span>
                  </button>

                  {/* Infos & Mention */}
                  <div className="flex flex-col items-center sm:items-start text-center sm:text-left space-y-3 max-w-lg z-10">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold/15 border border-gold/40 text-gold text-[11px] font-extrabold uppercase tracking-widest">
                      <Sparkles className="w-3.5 h-3.5 text-gold" aria-hidden="true" />
                      <span>Nouveauté Exclusive • 1er iPhone Pliable</span>
                    </span>

                    <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
                      iPhone 18 <span className="text-transparent bg-clip-text bg-gradient-to-br from-gold to-yellow-400">Duo</span>
                    </h2>

                    <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                      Écran pliable 7,6&quot; Super Retina XDR sans pli, écran externe 5,4&quot;, puce Apple A20 Pro et châssis Titane Grade 5.
                    </p>

                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-gold/15 border border-gold/40 text-sm sm:text-base font-extrabold text-amber-300">
                      <span>Obtenir votre iPhone 18 Duo à partir de {formatPrice(iphone18DuoProduct?.price || 2500000)} FCFA</span>
                    </div>

                    <div className="pt-1 flex flex-wrap items-center justify-center sm:justify-start gap-3">
                      <button
                        type="button"
                        onClick={() => iphone18DuoProduct && handleOpenProduct(iphone18DuoProduct)}
                        className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-gold via-yellow-500 to-yellow-600 text-black font-extrabold text-xs sm:text-sm tracking-wider uppercase shadow-md hover:brightness-105 hover:scale-105 active:scale-95 transition-all duration-300 cursor-pointer group"
                      >
                        <span>Voir l&apos;iPhone 18 Duo</span>
                        <ArrowRight className="w-4 h-4 text-black group-hover:translate-x-1 transition-transform" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCategory('phones');
                          setSelectedBrand('Iphones');
                          const target = document.getElementById('produits');
                          if (target) target.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold text-xs sm:text-sm tracking-wider uppercase transition-all duration-300 cursor-pointer"
                      >
                        <span>Tous les iPhones</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Slide 3 : Mise en avant éditoriale iPhone 18 Pro Max (affichage distinct du catalogue) */}
              <div className="w-full flex-shrink-0 flex items-center justify-center px-1 sm:px-10 py-2">
                <div className="w-full max-w-4xl rounded-3xl bg-gradient-to-br from-zinc-950 via-zinc-900 to-stone-900 border border-gold/30 shadow-md p-5 sm:p-8 flex flex-col sm:flex-row-reverse items-center justify-between gap-5 sm:gap-8 text-white relative overflow-hidden">
                  <div className="absolute -top-20 -right-20 w-56 h-56 rounded-full bg-gold/10 blur-3xl pointer-events-none" />

                  {/* Visuel éditorial lifestyle (différent du détouré catalogue) */}
                  <button
                    type="button"
                    onClick={() => iphone18ProMaxProduct && handleOpenProduct(iphone18ProMaxProduct)}
                    className="relative w-full sm:w-72 h-44 sm:h-60 flex-shrink-0 rounded-2xl overflow-hidden border border-white/15 shadow-lg group cursor-pointer"
                    aria-label="Voir l'iPhone 18 Pro Max"
                  >
                    <img
                      src="/products/apple/iphone-18-promax-1.jpg"
                      alt="iPhone 18 Pro Max Édition Titane Bordeaux"
                      className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                    />
                    <span className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-md border border-gold/40 text-gold text-[10px] font-bold uppercase tracking-wider">
                      Titane Bordeaux
                    </span>
                  </button>

                  {/* Infos & Mention */}
                  <div className="flex flex-col items-center sm:items-start text-center sm:text-left space-y-3 max-w-lg z-10">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold/15 border border-gold/40 text-gold text-[11px] font-extrabold uppercase tracking-widest">
                      <Crown className="w-3.5 h-3.5 text-gold" aria-hidden="true" />
                      <span>Flagship Apple • Puce A20 Pro</span>
                    </span>

                    <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
                      iPhone 18 <span className="text-transparent bg-clip-text bg-gradient-to-br from-gold to-yellow-400">Pro Max</span>
                    </h2>

                    <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                      Écran immersif 6,9&quot; 120Hz 3 000 nits, ouverture variable mécanique 48 MP et batterie record 5 567 mAh.
                    </p>

                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-gold/15 border border-gold/40 text-sm sm:text-base font-extrabold text-amber-300">
                      <span>Obtenir votre 18 Pro Max à partir de 1 200 000 FCFA</span>
                    </div>

                    <div className="pt-1 flex flex-wrap items-center justify-center sm:justify-start gap-3">
                      <button
                        type="button"
                        onClick={() => iphone18ProMaxProduct && handleOpenProduct(iphone18ProMaxProduct)}
                        className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-gold via-yellow-500 to-yellow-600 text-black font-extrabold text-xs sm:text-sm tracking-wider uppercase shadow-md hover:brightness-105 hover:scale-105 active:scale-95 transition-all duration-300 cursor-pointer group"
                      >
                        <span>Voir l&apos;iPhone 18 Pro Max</span>
                        <ArrowRight className="w-4 h-4 text-black group-hover:translate-x-1 transition-transform" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCategory('phones');
                          setSelectedBrand('Iphones');
                          const target = document.getElementById('produits');
                          if (target) target.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold text-xs sm:text-sm tracking-wider uppercase transition-all duration-300 cursor-pointer"
                      >
                        <span>Tous les iPhones</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Flèches latérales desktop */}
          <button
            type="button"
            onClick={() => setHeroSlide(prev => (prev - 1 + HERO_SLIDES_COUNT) % HERO_SLIDES_COUNT)}
            aria-label="Slide précédent"
            className="hidden sm:flex absolute left-1 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white hover:bg-gold/10 text-zinc-900 hover:text-gold border border-[#E8E4DC] shadow-sm items-center justify-center transition-all cursor-pointer z-20"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setHeroSlide(prev => (prev + 1) % HERO_SLIDES_COUNT)}
            aria-label="Slide suivant"
            className="hidden sm:flex absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white hover:bg-gold/10 text-zinc-900 hover:text-gold border border-[#E8E4DC] shadow-sm items-center justify-center transition-all cursor-pointer z-20"
          >
            <ArrowRight className="w-4 h-4" />
          </button>

          {/* Indicateurs de pagination cliquables */}
          <div className="flex items-center justify-center gap-2 mt-4">
            <button
              type="button"
              onClick={() => setHeroSlide(0)}
              aria-label="Afficher Mall des iPhones"
              className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                heroSlide === 0 ? 'w-7 bg-gold shadow-sm' : 'w-2 bg-zinc-300 hover:bg-zinc-400'
              }`}
            />
            <button
              type="button"
              onClick={() => setHeroSlide(1)}
              aria-label="Afficher iPhone 18 Duo"
              className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                heroSlide === 1 ? 'w-7 bg-gold shadow-sm' : 'w-2 bg-zinc-300 hover:bg-zinc-400'
              }`}
            />
            <button
              type="button"
              onClick={() => setHeroSlide(2)}
              aria-label="Afficher iPhone 18 Pro Max"
              className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                heroSlide === 2 ? 'w-7 bg-gold shadow-sm' : 'w-2 bg-zinc-300 hover:bg-zinc-400'
              }`}
            />
          </div>
        </div>

        {/* Bandeau de Réassurance Épuré (Sans boîtes imbriquées) */}
        <div className="-mx-3 w-[calc(100%+1.5rem)] sm:mx-0 sm:w-full max-w-6xl bg-white border-y sm:border border-[#E8E4DC] grid grid-cols-2 md:grid-cols-4 divide-x divide-y md:divide-y-0 divide-[#E8E4DC]/80 my-4 z-20">
          <div className="p-3.5 sm:p-4 hover:bg-[#FAF9F6] transition-colors flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-2 sm:gap-3 group">
            <ShieldCheck className="w-5 h-5 sm:w-6 sm:h-6 text-gold flex-shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-zinc-900 group-hover:text-gold transition-colors">100% Authentique</h4>
              <p className="text-[10px] sm:text-xs text-zinc-600 mt-0.5 leading-snug">Produits certifiés d&apos;origine sous garantie.</p>
            </div>
          </div>

          <div className="p-3.5 sm:p-4 hover:bg-[#FAF9F6] transition-colors flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-2 sm:gap-3 group">
            <div className="flex items-center gap-1 flex-shrink-0 mt-0.5">
              <img src="/orange-money.png" alt="Orange Money" className="w-4 h-4 sm:w-5 sm:h-5 rounded object-contain" />
              <img src="/wave.png" alt="Wave" className="w-4 h-4 sm:w-5 sm:h-5 rounded-full object-cover" />
            </div>
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-zinc-900 group-hover:text-gold transition-colors">Orange Money & Wave</h4>
              <p className="text-[10px] sm:text-xs text-zinc-600 mt-0.5 leading-snug">Dépôt Orange Money ou Wave, ou règlement direct en boutique physique.</p>
            </div>
          </div>

          <div className="p-3.5 sm:p-4 hover:bg-[#FAF9F6] transition-colors flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-2 sm:gap-3 group">
            <Truck className="w-5 h-5 sm:w-6 sm:h-6 text-gold flex-shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-zinc-900 group-hover:text-gold transition-colors">Livraison Express</h4>
              <p className="text-[10px] sm:text-xs text-zinc-600 mt-0.5 leading-snug">Expédition rapide et sécurisée à votre porte.</p>
            </div>
          </div>

          <div className="p-3.5 sm:p-4 hover:bg-[#FAF9F6] transition-colors flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-2 sm:gap-3 group">
            <Crown className="w-5 h-5 sm:w-6 sm:h-6 text-gold flex-shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-zinc-900 group-hover:text-gold transition-colors">Service VIP 7j/7</h4>
              <p className="text-[10px] sm:text-xs text-zinc-600 mt-0.5 leading-snug">Assistance et conseils personnalisés sur WhatsApp.</p>
            </div>
          </div>
        </div>

        {/* Barres de Filtres Dynamiques */}
        <div id="produits" className="flex flex-col items-center w-full max-w-6xl mx-auto mt-8 mb-14 relative z-20 scroll-mt-28 px-2 sm:px-4">
          
          {/* Ruban Horizontal Défilable des Catégories (Défilement naturel) */}
          <div className="w-full max-w-full overflow-hidden">
            {/* Piste de Défilement Horizontal */}
            <div
              ref={categoryScrollRef}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUpOrLeave}
              onMouseLeave={handleMouseUpOrLeave}
              className="flex items-center gap-2 sm:gap-3 overflow-x-auto scroll-smooth py-3 px-3 sm:px-6 no-scrollbar cursor-grab active:cursor-grabbing select-none"
            >
              {categories.map(cat => {
                const isPromo = cat.id === 'promotion';
                const isSelected = selectedCategory === cat.id;
                const Icon = cat.icon;

                return (
                  <button
                    key={cat.id}
                    data-cat-id={cat.id}
                    onClick={(e) => {
                      if (hasMovedRef.current) {
                        e.preventDefault();
                        return;
                      }
                      handleSelectCategory(cat.id);
                    }}
                    className={`shrink-0 flex items-center gap-2 sm:gap-2.5 px-4 sm:px-5 py-2.5 sm:py-3 rounded-full text-xs sm:text-sm font-semibold tracking-wider uppercase transition-all duration-300 active:scale-95 cursor-pointer whitespace-nowrap group ${
                      isSelected
                        ? isPromo
                          ? 'bg-gradient-to-r from-red-600 via-rose-500 to-amber-500 text-white font-bold shadow-md border border-red-400/60 scale-[1.02]'
                          : 'bg-gradient-to-r from-gold via-amber-400 to-yellow-500 text-black font-bold shadow-md border border-yellow-400 scale-[1.02]'
                        : isPromo
                          ? 'bg-red-50 hover:bg-red-100 text-red-600 hover:text-red-700 border border-red-200 hover:border-red-300 shadow-sm'
                          : 'bg-white hover:bg-zinc-50 text-zinc-700 hover:text-gold border border-[#E8E4DC] hover:border-gold/40 shadow-sm backdrop-blur-sm'
                    }`}
                  >
                    {Icon && (
                      <Icon
                        className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 transition-transform duration-300 ${
                          isSelected
                            ? isPromo
                              ? 'text-white fill-white'
                              : 'text-black'
                            : isPromo
                              ? 'text-red-500 group-hover:scale-110'
                              : 'text-zinc-600 group-hover:text-gold group-hover:scale-110'
                        }`}
                        aria-hidden="true"
                      />
                    )}
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>


          {/* Sous-catégories Marques (Uniquement si Téléphones est sélectionné) */}
          {selectedCategory === 'phones' && (
            <div 
              id="sous-categories-telephones" 
              className="w-full max-w-5xl mt-3 pt-3 border-t border-[#E8E4DC] animate-in slide-in-from-top-2 fade-in duration-300 scroll-mt-24 sm:scroll-mt-28 overflow-hidden"
            >
              <div className="text-[11px] font-bold text-gold uppercase tracking-[0.2em] mb-2 px-2 flex items-center gap-1.5">
                <Smartphone className="w-3.5 h-3.5 text-gold" aria-hidden="true" />
                <span>MARQUES</span>
              </div>
              <div 
                ref={brandScrollRef}
                className="flex items-center gap-2 sm:gap-2.5 overflow-x-auto scroll-smooth py-2 px-3 sm:px-4 no-scrollbar justify-start"
              >
                <button
                  data-brand="all"
                  onClick={() => setSelectedBrand('all')}
                  className={`shrink-0 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-all duration-200 active:scale-95 cursor-pointer ${
                    selectedBrand === 'all'
                      ? "bg-gradient-to-r from-gold to-yellow-600 text-black font-extrabold shadow-sm scale-105"
                      : "bg-white text-zinc-700 border border-[#E8E4DC] hover:border-gold/50 hover:text-gold shadow-sm"
                  }`}
                >
                  Toutes les marques
                </button>
                {phoneBrands.map(brand => (
                  <button
                    key={brand}
                    data-brand={brand}
                    onClick={() => setSelectedBrand(brand)}
                    className={`shrink-0 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-all duration-200 active:scale-95 cursor-pointer ${
                      selectedBrand === brand
                        ? "bg-gradient-to-r from-gold to-yellow-600 text-black font-extrabold shadow-sm scale-105"
                        : "bg-white text-zinc-700 border border-[#E8E4DC] hover:border-gold/50 hover:text-gold shadow-sm"
                    }`}
                  >
                    {brand}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Grille de Produits */}
        <div className="w-full flex flex-col items-center mb-24 min-h-[500px]" id="collection">
          
          {/* Bandeau d'état de recherche active */}
          {searchQuery.trim() && (
            <div className="-mx-3 w-[calc(100%+1.5rem)] sm:mx-0 sm:w-full mb-4 px-4 py-3 bg-white border-y sm:border border-[#E8E4DC] flex flex-wrap items-center justify-between gap-3 animate-in fade-in duration-300">
              <div className="flex items-center gap-2.5">
                <Search className="w-4 h-4 text-gold flex-shrink-0" aria-hidden="true" />
                <div className="text-sm sm:text-base font-bold text-zinc-900">
                  &quot;<span className="text-gold">{searchQuery}</span>&quot;
                  <span className="text-xs font-normal text-zinc-600 ml-2">
                    ({filteredProducts.length} résultat{filteredProducts.length > 1 ? 's' : ''})
                  </span>
                </div>
              </div>

              <button
                onClick={() => setSearchQuery('')}
                className="px-3 py-1.5 rounded-full bg-[#F5F3EE] hover:bg-gold/20 hover:text-gold text-xs font-semibold text-zinc-800 transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Effacer</span>
              </button>
            </div>
          )}

          {filteredProducts.length === 0 ? (
            <div className="py-20 text-center animate-in fade-in duration-500">
              <div className="w-16 h-16 rounded-full bg-gold/10 border border-gold/20 flex items-center justify-center mx-auto mb-4 text-gold">
                <Search className="w-8 h-8 text-gold" aria-hidden="true" />
              </div>
              <p className="text-xl text-zinc-900 font-bold">
                {searchQuery.trim() ? `Aucun produit ne correspond à "${searchQuery}"` : "Aucun produit ne correspond à votre sélection."}
              </p>
              <p className="text-sm text-zinc-600 mt-2 max-w-md mx-auto font-normal">
                {searchQuery.trim() 
                  ? "Vérifiez l'orthographe ou essayez un mot-clé plus simple (ex: iPhone, Samsung, AirPods, 128 Go)." 
                  : "Veuillez choisir une autre catégorie ou marque."}
              </p>
              {searchQuery.trim() && (
                <button
                  onClick={() => {
                    setSearchQuery('');
                    handleSelectCategory('all');
                  }}
                  className="mt-6 px-6 py-2.5 rounded-full bg-gold text-black font-bold text-xs uppercase tracking-wider hover:bg-yellow-400 transition-all shadow-md cursor-pointer"
                >
                  Afficher tout le catalogue
                </button>
              )}
            </div>
          ) : (
            <div className="-mx-3 w-[calc(100%+1.5rem)] sm:mx-0 sm:w-full bg-white border-y sm:border border-[#E8E4DC] divide-y divide-[#E8E4DC] lg:grid lg:grid-cols-2 lg:divide-y-0 text-left min-w-0 [&>*]:lg:border-b [&>*]:lg:border-[#E8E4DC] [&>*:nth-child(odd)]:lg:border-r">
              {filteredProducts.map((product) => (
                <ProductCardItem
                  key={product.id}
                  product={product}
                  onOpen={handleOpenProduct}
                  onAddToCart={handleAddToCart}
                />
              ))}
            </div>
          )}
        </div>

      </main>

      {/* Footer Luxueux */}
      <footer id="about" className="w-full border-t border-[#E8E4DC] bg-[#EBE8E1]/90 relative z-20 mt-16 pt-16 pb-36 sm:pb-16 px-4 sm:px-8 scroll-mt-8">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 mb-12">
          
          {/* Col 1 : Marque */}
          <div className="space-y-4">
            <h3 className="text-xl font-black text-zinc-900 tracking-widest flex items-center gap-2">
              PRINCE <span className="text-gold">CFA</span>
            </h3>
            <p className="text-xs text-zinc-600 leading-relaxed">
              Maison de référence pour les smartphones haut de gamme, l&apos;électronique de prestige et le high-tech en Afrique de l&apos;Ouest.
            </p>
            <div className="flex items-center gap-2 text-xs text-zinc-600">
              <CreditCard className="w-3.5 h-3.5 text-zinc-600" aria-hidden="true" />
              <span>Devises : <strong>Francs CFA (XOF / XAF)</strong></span>
            </div>
          </div>

          {/* Col 2 : Rayons */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-widest text-gold">Nos Rayons</h4>
            <ul className="text-xs text-zinc-600 space-y-2">
              <li><button onClick={() => { handleSelectCategory('phones'); window.scrollTo({top: 400, behavior: 'smooth'}); }} className="hover:text-gold transition-colors">Téléphones & Smartphones</button></li>
              <li><button onClick={() => { handleSelectCategory('computers'); window.scrollTo({top: 400, behavior: 'smooth'}); }} className="hover:text-gold transition-colors">Ordinateurs & PC</button></li>
              <li><button onClick={() => { handleSelectCategory('tablets'); window.scrollTo({top: 400, behavior: 'smooth'}); }} className="hover:text-gold transition-colors">Tablettes & iPads</button></li>
              <li><button onClick={() => { handleSelectCategory('tv'); window.scrollTo({top: 400, behavior: 'smooth'}); }} className="hover:text-gold transition-colors">Téléviseurs & Smart TV</button></li>
              <li><button onClick={() => { handleSelectCategory('appliances'); window.scrollTo({top: 400, behavior: 'smooth'}); }} className="hover:text-gold transition-colors">Électroménager & Maison</button></li>
              <li><button onClick={() => { handleSelectCategory('tech'); window.scrollTo({top: 400, behavior: 'smooth'}); }} className="hover:text-gold transition-colors">High-Tech & Accessoires</button></li>
              <li><button onClick={() => { handleSelectCategory('mobility'); window.scrollTo({top: 400, behavior: 'smooth'}); }} className="hover:text-gold transition-colors">Motos Électriques</button></li>
              <li><button onClick={() => { handleSelectCategory('solar'); window.scrollTo({top: 400, behavior: 'smooth'}); }} className="hover:text-gold transition-colors">Énergie Solaire & Kits</button></li>
              <li>
                <button 
                  onClick={() => { handleSelectCategory('promotion'); window.scrollTo({top: 400, behavior: 'smooth'}); }} 
                  className="text-red-600 font-bold hover:text-gold transition-colors flex items-center gap-1.5 pt-1"
                >
                  <Flame className="w-3.5 h-3.5 text-red-500 fill-red-500" aria-hidden="true" />
                  <span>PROMOTION & Bons Plans</span>
                </button>
              </li>
            </ul>
          </div>

          {/* Col 3 : Sécurité & Engagements */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-widest text-gold">Engagements</h4>
            <ul className="text-xs text-zinc-600 space-y-2">
              <li className="flex items-center gap-2">
                <ShieldCheck className="w-3.5 h-3.5 text-gold flex-shrink-0" aria-hidden="true" />
                <span>Garantie 100% Produit Neuf</span>
              </li>
              <li className="flex items-center gap-2">
                <Smartphone className="w-3.5 h-3.5 text-gold flex-shrink-0" aria-hidden="true" />
                <span>Dépôt Mobile Money & En Boutique</span>
              </li>
              <li className="flex items-center gap-2">
                <Truck className="w-3.5 h-3.5 text-gold flex-shrink-0" aria-hidden="true" />
                <span>Expédition express & sécurisée</span>
              </li>
              <li className="flex items-center gap-2">
                <Receipt className="w-3.5 h-3.5 text-gold flex-shrink-0" aria-hidden="true" />
                <span>Facture légale certifiée</span>
              </li>
              <li className="pt-2 border-t border-[#E8E4DC] flex flex-wrap items-center gap-2.5 text-[11px] text-zinc-600">
                <Link href="/a-propos" className="hover:text-gold transition-colors font-medium">
                  À Propos
                </Link>
                <span>•</span>
                <Link href="/mentions-legales" className="hover:text-gold transition-colors">
                  Mentions Légales
                </Link>
                <span>•</span>
                <Link href="/politique-de-confidentialite" className="hover:text-gold transition-colors">
                  Confidentialité
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 4 : NOUS JOINDRE */}
          <div id="contact" className="space-y-3 scroll-mt-28">
            <h4 className="text-xs font-bold uppercase tracking-widest text-gold flex items-center gap-2">
              <Phone className="w-3.5 h-3.5 text-gold" aria-hidden="true" />
              <span>NOUS JOINDRE</span>
            </h4>
            <div className="space-y-3 text-xs text-zinc-700">
              <div className="space-y-1.5">
                {(SHOP_CONFIG.phones || [
                  { display: "+226 77 43 43 97", raw: "+22677434397", wa: "22677434397", isWhatsApp: true },
                  { display: "+226 64 76 91 30", raw: "+22664769130" },
                  { display: "+226 77 14 67 13", raw: "+22677146713" }
                ]).map((item, idx) => {
                  const isWa = item.isWhatsApp || idx === 0;
                  return (
                    <a 
                      key={idx}
                      href={isWa ? `https://wa.me/${item.wa || '22677434397'}?text=Bonjour%20Prince%20CFA` : `tel:${item.raw}`}
                      target={isWa ? "_blank" : undefined}
                      rel={isWa ? "noopener noreferrer" : undefined}
                      className="flex items-center gap-2 hover:text-gold transition-colors group"
                      title={isWa ? "Contacter sur WhatsApp" : "Appeler"}
                    >
                      {isWa ? (
                        <WhatsAppIcon className="w-3.5 h-3.5 text-[#25D366] flex-shrink-0" />
                      ) : (
                        <Phone className="w-3 h-3 text-gold/80 group-hover:text-gold flex-shrink-0" aria-hidden="true" />
                      )}
                      <span className="font-semibold text-zinc-900 group-hover:text-gold">{item.display}</span>
                    </a>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-[#E8E4DC] space-y-1.5">
                <p className="flex items-center gap-2 text-zinc-700 font-medium">
                  <MapPin className="w-3.5 h-3.5 text-gold flex-shrink-0" aria-hidden="true" />
                  <span>Koulouba, Ouagadougou</span>
                </p>
                <a 
                  href={SHOP_CONFIG.directionsUrl || SHOP_CONFIG.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[11px] font-bold text-gold hover:underline"
                >
                  <Compass className="w-3.5 h-3.5 text-gold" aria-hidden="true" />
                  <span>Itinéraire Google Maps</span>
                </a>
              </div>

              <div className="pt-2 border-t border-[#E8E4DC] text-[11px] text-zinc-600 space-y-1 leading-relaxed">
                <p className="flex justify-between">
                  <span className="text-zinc-600">Lundi – Samedi :</span>
                  <span className="text-zinc-900 font-medium">9 h – 19 h</span>
                </p>
                <p className="flex justify-between">
                  <span className="text-zinc-600">Dimanche :</span>
                  <span className="text-zinc-900 font-medium">10 h – 16 h</span>
                </p>
              </div>
            </div>
          </div>

        </div>

        {/* Ligne Liens d'information & Copyright */}
        <div className="max-w-7xl mx-auto pt-8 border-t border-[#E8E4DC] flex flex-col sm:flex-row items-center justify-between text-xs text-zinc-600 gap-4">
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
            <Link 
              href="/a-propos" 
              className="px-3.5 py-2 rounded-xl bg-white border border-[#E8E4DC] text-zinc-900 hover:text-gold hover:border-gold/40 font-semibold transition-all shadow-sm"
            >
              À Propos
            </Link>
            <Link 
              href="/mentions-legales" 
              className="px-3.5 py-2 rounded-xl bg-white border border-[#E8E4DC] text-zinc-900 hover:text-gold hover:border-gold/40 font-semibold transition-all shadow-sm"
            >
              Mentions Légales
            </Link>
            <Link 
              href="/politique-de-confidentialite" 
              className="px-3.5 py-2 rounded-xl bg-white border border-[#E8E4DC] text-zinc-900 hover:text-gold hover:border-gold/40 font-semibold transition-all shadow-sm"
            >
              Politique de Confidentialité
            </Link>
          </div>
          <p className="text-zinc-600 text-xs text-center sm:text-right">© 2026 PRINCE CFA. Tous droits réservés.</p>
        </div>
      </footer>

      {/* Barre de Navigation Mobile Inférieure : Style Amazon (Épurée, Tailles Identiques, Minimaliste) */}
      <nav 
        aria-label="Navigation mobile" 
        className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E8E4DC] grid grid-cols-3 items-center py-1.5 pb-[max(0.4rem,env(safe-area-inset-bottom))] shadow-sm"
      >
        {/* 1. Accueil */}
        <button 
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="flex flex-col items-center justify-center py-1.5 text-zinc-600 hover:text-gold active:text-gold active:scale-95 transition-all gap-1 cursor-pointer touch-manipulation select-none group"
        >
          <svg className="w-5 h-5 group-hover:text-gold transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
          </svg>
          <span className="text-[10px] font-medium tracking-tight">Accueil</span>
        </button>

        {/* 2. Panier (Même taille, badge épuré style Amazon) */}
        <button 
          onClick={() => setIsCartOpen(true)}
          className="flex flex-col items-center justify-center py-1.5 text-zinc-600 hover:text-gold active:text-gold active:scale-95 transition-all gap-1 cursor-pointer touch-manipulation select-none group"
          title="Mon Panier"
        >
          <div className="relative flex items-center justify-center">
            <svg className="w-5 h-5 group-hover:text-gold transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            {cartCount > 0 && (
              <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-gold text-black text-[9px] font-black flex items-center justify-center shadow-sm">
                {cartCount}
              </span>
            )}
          </div>
          <span className="text-[10px] font-medium tracking-tight">Panier</span>
        </button>

        {/* 3. Boutique */}
        <button 
          onClick={() => {
            const elem = document.getElementById('about');
            if (elem) elem.scrollIntoView({ behavior: 'smooth' });
          }}
          className="flex flex-col items-center justify-center py-1.5 text-zinc-600 hover:text-gold active:text-gold active:scale-95 transition-all gap-1 cursor-pointer touch-manipulation select-none group"
        >
          <svg className="w-5 h-5 group-hover:text-gold transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
          </svg>
          <span className="text-[10px] font-medium tracking-tight">Boutique</span>
        </button>
      </nav>

      {/* Fiche Produit en Slide-Over Drawer (Image 1) */}
      <ProductDrawer 
        isOpen={isProductDrawerOpen} 
        onClose={handleCloseProduct} 
        product={selectedProduct}
        onAddToCart={handleAddToCart}
        onBuyNow={handleBuyNow}
        onOpenCart={() => setIsCartOpen(true)}
      />
    </div>
  );
}
