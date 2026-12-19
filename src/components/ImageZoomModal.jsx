"use client";

import { useState, useEffect, useRef } from "react";
import { X, ZoomIn, ZoomOut, RotateCcw, ChevronLeft, ChevronRight } from "lucide-react";

/**
 * Visionneuse plein écran avec zoom tactile (pinch-to-zoom, double-tap, glisser pour explorer)
 * et zoom souris (molette + boutons +/-).
 * @param {{ isOpen: boolean, onClose: () => void, images?: string[], initialIndex?: number, productName?: string, isDarkBg?: boolean }} props
 */
export default function ImageZoomModal({
  isOpen,
  onClose,
  images = [],
  initialIndex = 0,
  productName = "Produit",
  isDarkBg = false,
}) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);

  const panStartRef = useRef({ x: 0, y: 0, offsetX: 0, offsetY: 0 });
  const pinchStartRef = useRef({ distance: 0, scale: 1 });
  const lastTapRef = useRef(0);

  useEffect(() => {
    if (isOpen) {
      setCurrentIndex(initialIndex);
      setScale(1);
      setOffset({ x: 0, y: 0 });
    }
  }, [isOpen, initialIndex]);

  // Fermer avec Échap et naviguer au clavier
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      } else if (e.key === "ArrowRight" && images.length > 1) {
        setCurrentIndex((prev) => (prev + 1) % images.length);
        setScale(1);
        setOffset({ x: 0, y: 0 });
      } else if (e.key === "ArrowLeft" && images.length > 1) {
        setCurrentIndex((prev) => (prev - 1 + images.length) % images.length);
        setScale(1);
        setOffset({ x: 0, y: 0 });
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose, images.length]);

  if (!isOpen || !images.length) return null;

  const currentSrc = images[currentIndex] || images[0];

  const clampScale = (s) => Math.min(4, Math.max(1, Number(s.toFixed(2))));

  const applyScale = (nextScale) => {
    const clamped = clampScale(nextScale);
    setScale(clamped);
    if (clamped <= 1) {
      setOffset({ x: 0, y: 0 });
    }
  };

  const toggleDoubleZoom = () => {
    if (scale > 1.2) {
      applyScale(1);
    } else {
      applyScale(2.5);
    }
  };

  const handleWheel = (e) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.35 : -0.35;
    applyScale(scale + delta);
  };

  // Souris : glisser pour déplacer l'image zoomée
  const handleMouseDown = (e) => {
    if (scale <= 1) return;
    e.preventDefault();
    setIsPanning(true);
    panStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      offsetX: offset.x,
      offsetY: offset.y,
    };
  };

  const handleMouseMove = (e) => {
    if (!isPanning || scale <= 1) return;
    const dx = e.clientX - panStartRef.current.x;
    const dy = e.clientY - panStartRef.current.y;
    setOffset({
      x: panStartRef.current.offsetX + dx,
      y: panStartRef.current.offsetY + dy,
    });
  };

  const handleMouseUp = () => {
    setIsPanning(false);
  };

  // Tactile : pinch-to-zoom (2 doigts) + pan (1 doigt si zoomé) + double-tap
  const getTouchDistance = (touches) => {
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.hypot(dx, dy);
  };

  const handleTouchStart = (e) => {
    if (e.touches.length === 2) {
      pinchStartRef.current = {
        distance: getTouchDistance(e.touches),
        scale,
      };
      setIsPanning(false);
    } else if (e.touches.length === 1) {
      const now = Date.now();
      if (now - lastTapRef.current < 280) {
        toggleDoubleZoom();
        lastTapRef.current = 0;
        return;
      }
      lastTapRef.current = now;

      if (scale > 1) {
        setIsPanning(true);
        panStartRef.current = {
          x: e.touches[0].clientX,
          y: e.touches[0].clientY,
          offsetX: offset.x,
          offsetY: offset.y,
        };
      }
    }
  };

  const handleTouchMove = (e) => {
    if (e.touches.length === 2 && pinchStartRef.current.distance > 0) {
      const dist = getTouchDistance(e.touches);
      const ratio = dist / pinchStartRef.current.distance;
      applyScale(pinchStartRef.current.scale * ratio);
    } else if (e.touches.length === 1 && isPanning && scale > 1) {
      const dx = e.touches[0].clientX - panStartRef.current.x;
      const dy = e.touches[0].clientY - panStartRef.current.y;
      setOffset({
        x: panStartRef.current.offsetX + dx,
        y: panStartRef.current.offsetY + dy,
      });
    }
  };

  const handleTouchEnd = () => {
    setIsPanning(false);
    pinchStartRef.current.distance = 0;
  };

  const goPrev = () => {
    setCurrentIndex((prev) => (prev - 1 + images.length) % images.length);
    setScale(1);
    setOffset({ x: 0, y: 0 });
  };

  const goNext = () => {
    setCurrentIndex((prev) => (prev + 1) % images.length);
    setScale(1);
    setOffset({ x: 0, y: 0 });
  };

  return (
    <div
      className={`fixed inset-0 z-[200] flex flex-col ${
        isDarkBg ? "bg-black/95 text-white" : "bg-[#FAF9F6]/98 text-zinc-900"
      } backdrop-blur-md animate-in fade-in duration-150 select-none`}
      role="dialog"
      aria-modal="true"
      aria-label={`Zoom photo ${productName}`}
    >
      {/* Barre supérieure */}
      <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 z-20">
        <div className="text-xs sm:text-sm font-bold truncate max-w-[70%]">
          {productName}
          {images.length > 1 && (
            <span className="ml-2 text-zinc-400 font-medium">
              {currentIndex + 1} / {images.length}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer shadow-sm ${
            isDarkBg
              ? "bg-white/10 hover:bg-white/20 text-white"
              : "bg-white hover:bg-zinc-100 text-zinc-900 border border-[#E8E4DC]"
          }`}
          aria-label="Fermer le zoom"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Zone image zoomable */}
      <div
        className={`relative flex-1 overflow-hidden flex items-center justify-center touch-none ${
          scale > 1 ? (isPanning ? "cursor-grabbing" : "cursor-grab") : "cursor-zoom-in"
        }`}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onDoubleClick={toggleDoubleZoom}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <img
          src={currentSrc}
          alt={`${productName} - Vue agrandie`}
          draggable={false}
          className={`max-w-[92vw] max-h-[75vh] object-contain pointer-events-none ${
            isDarkBg ? "" : "mix-blend-multiply"
          }`}
          style={{
            transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
            transition: isPanning ? "none" : "transform 180ms ease-out",
          }}
        />

        {/* Flèches Précédent / Suivant si plusieurs photos */}
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              className={`absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-sm ${
                isDarkBg
                  ? "bg-white/10 hover:bg-white/20 text-white"
                  : "bg-white/90 hover:bg-white text-zinc-900 border border-[#E8E4DC]"
              }`}
              aria-label="Photo précédente"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              className={`absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-sm ${
                isDarkBg
                  ? "bg-white/10 hover:bg-white/20 text-white"
                  : "bg-white/90 hover:bg-white text-zinc-900 border border-[#E8E4DC]"
              }`}
              aria-label="Photo suivante"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}
      </div>

      {/* Contrôles de zoom en bas */}
      <div className="flex flex-col items-center gap-2 pb-5 pt-2 z-20">
        <div
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full shadow-md ${
            isDarkBg
              ? "bg-zinc-900/90 border border-white/15 text-white"
              : "bg-white border border-[#E8E4DC] text-zinc-900"
          }`}
        >
          <button
            type="button"
            onClick={() => applyScale(scale - 0.5)}
            disabled={scale <= 1}
            className="p-1.5 rounded-full hover:bg-zinc-100 disabled:opacity-35 transition-colors cursor-pointer"
            aria-label="Dézoomer"
          >
            <ZoomOut className="w-4 h-4" />
          </button>

          <span className="text-xs font-bold min-w-[46px] text-center tabular-nums">
            {Math.round(scale * 100)}%
          </span>

          <button
            type="button"
            onClick={() => applyScale(scale + 0.5)}
            disabled={scale >= 4}
            className="p-1.5 rounded-full hover:bg-zinc-100 disabled:opacity-35 transition-colors cursor-pointer"
            aria-label="Zoomer"
          >
            <ZoomIn className="w-4 h-4" />
          </button>

          {scale > 1 && (
            <button
              type="button"
              onClick={() => applyScale(1)}
              className="p-1.5 rounded-full hover:bg-zinc-100 transition-colors cursor-pointer ml-0.5"
              title="Réinitialiser le zoom"
              aria-label="Réinitialiser le zoom"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <span className="text-[11px] text-zinc-500">
          Double-tapez ou pincez pour zoomer
        </span>
      </div>
    </div>
  );
}
