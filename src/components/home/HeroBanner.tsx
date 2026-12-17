"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface HeroBannerProps {
  className?: string;
}

interface PromoItem {
  id: string;
  title: string;
  imageUrl: string;
  href: string;
}

const BASE_PROMOS: PromoItem[] = [
  {
    id: "promo-ide-event",
    title: "Punya Ide Event Keren? Bikin Tiketnya Di Sini, Langsung Siap Jual!",
    imageUrl: "/banners/promo-ide-event.jpg",
    href: "/kerjasama",
  },
  {
    id: "promo-jual-tiket",
    title: "Jual Tiket Eventmu Cepat & Bebas Ribet Bersama TixGoo",
    imageUrl: "/banners/promo-jual-tiket.jpg",
    href: "/kerjasama",
  },
  {
    id: "promo-pilih-acara",
    title: "Pilih Acaramu, Beli Tiketnya! Anti Repot, Langsung Masuk",
    imageUrl: "/banners/promo-pilih-acara.jpg",
    href: "/#events",
  },
  {
    id: "promo-amankan-tiket",
    title: "Nonton Konser & Festival Seru? Amankan Tiketmu Sekarang!",
    imageUrl: "/banners/promo-amankan-tiket.jpg",
    href: "/#events",
  },
  {
    id: "promo-nonton-rame",
    title: "Mau Nonton Rame-Rame? Tiket Resmi & Aman Di TixGoo Aja!",
    imageUrl: "/banners/promo-nonton-rame.jpg",
    href: "/#events",
  },
];

// Ulang 2x (10 slot) supaya tumpukan 3 lapis kiri & 3 lapis kanan (-3..+3) selalu berpindah mulus
const PROMO_DECK = [...BASE_PROMOS, ...BASE_PROMOS].map((item, idx) => ({
  ...item,
  deckKey: `${idx}-${item.id}`,
  baseIdx: idx % BASE_PROMOS.length,
}));

// Jarak lapis dirapatkan namun tetap berjarak jelas (~3.15% lebar layar per lapis) & menempel ke tepi layar (±50vw)
// Kartu utama lebar 81% (setengah = 40.5vw), lapis terluar skala 0.79 + shift 22.23% => tepi tepat di ±50vw
const DEPTH_LAYER_STYLE: Record<
  number,
  { shiftPct: number; scale: number; zIndex: number; opacity: number }
> = {
  0: { shiftPct: 0, scale: 1, zIndex: 40, opacity: 1 },
  1: { shiftPct: 7.45, scale: 0.93, zIndex: 30, opacity: 0.87 },
  2: { shiftPct: 14.84, scale: 0.86, zIndex: 20, opacity: 0.72 },
  3: { shiftPct: 22.23, scale: 0.79, zIndex: 10, opacity: 0.56 },
};

export default function HeroBanner({ className = "" }: HeroBannerProps) {
  const router = useRouter();
  const [activeSlide, setActiveSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const totalSlides = PROMO_DECK.length;

  const handlePrev = useCallback(() => {
    setActiveSlide((prev) => (prev === 0 ? totalSlides - 1 : prev - 1));
  }, [totalSlides]);

  const handleNext = useCallback(() => {
    setActiveSlide((prev) => (prev === totalSlides - 1 ? 0 : prev + 1));
  }, [totalSlides]);

  // Autoplay setiap 4 detik
  useEffect(() => {
    if (totalSlides <= 1 || isPaused) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1 >= totalSlides ? 0 : prev + 1));
    }, 4000);
    return () => clearInterval(timer);
  }, [totalSlides, isPaused]);

  const getRelativeOffset = (index: number) => {
    let diff = index - activeSlide;
    if (diff > totalSlides / 2) diff -= totalSlides;
    if (diff < -totalSlides / 2) diff += totalSlides;
    return diff;
  };

  const activeBaseIdx = activeSlide % BASE_PROMOS.length;

  const handleDotClick = (targetBaseIdx: number) => {
    const stepDiff = (targetBaseIdx - activeBaseIdx + BASE_PROMOS.length) % BASE_PROMOS.length;
    if (stepDiff === 0) return;
    setActiveSlide((prev) => (prev + stepDiff) % totalSlides);
  };

  const handleCardAction = (idx: number, isCenter: boolean, href: string) => {
    if (isCenter) {
      router.push(href);
    } else {
      setActiveSlide(idx);
    }
  };

  return (
    <section
      className={`w-full overflow-hidden bg-white pt-3 pb-2 sm:pt-5 sm:pb-3 ${className}`}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const deltaX = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
        if (deltaX > 40) handlePrev();
        else if (deltaX < -40) handleNext();
        touchStartX.current = null;
      }}
    >
      {/* Stage full-width: tumpukan terluar menyentuh tepi layar */}
      <div className="relative w-full">
        {/* Penentu tinggi sesuai rasio asli banner 1600x480 (10:3) */}
        <div
          className="w-[81%] aspect-[10/3] mx-auto invisible pointer-events-none"
          aria-hidden="true"
        />

        {PROMO_DECK.map((slide, idx) => {
          const offset = getRelativeOffset(idx);
          const absDepth = Math.abs(offset);
          const isCenter = offset === 0;
          const isVisibleLayer = absDepth <= 3;

          const layer = DEPTH_LAYER_STYLE[Math.min(absDepth, 3)];
          const sign = offset < 0 ? -1 : 1;
          const translateExpr = isVisibleLayer
            ? `translate3d(calc(-50% + ${sign * layer.shiftPct}%), 0, 0) scale(${layer.scale})`
            : `translate3d(-50%, 0, 0) scale(0.7)`;

          // Konsisten pakai <div> agar DOM node tidak di-unmount saat menjadi kartu aktif -> animasi selalu smooth
          return (
            <div
              key={slide.deckKey}
              role={isCenter ? "link" : "button"}
              tabIndex={isCenter ? 0 : -1}
              aria-hidden={!isVisibleLayer}
              aria-label={isCenter ? slide.title : undefined}
              onClick={() => {
                if (isVisibleLayer) handleCardAction(idx, isCenter, slide.href);
              }}
              onKeyDown={(e) => {
                if ((e.key === "Enter" || e.key === " ") && isCenter) {
                  e.preventDefault();
                  router.push(slide.href);
                }
              }}
              style={{
                transform: translateExpr,
                zIndex: isVisibleLayer ? layer.zIndex : 0,
                opacity: isVisibleLayer ? layer.opacity : 0,
                pointerEvents: isVisibleLayer ? "auto" : "none",
              }}
              className="absolute top-0 left-1/2 w-[81%] aspect-[10/3] rounded-xl sm:rounded-2xl overflow-hidden bg-white cursor-pointer will-change-[transform,opacity] transition-[transform,opacity] duration-[850ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={slide.imageUrl}
                alt={isCenter ? slide.title : ""}
                className="w-full h-full object-cover object-center select-none"
                draggable={false}
              />
            </div>
          );
        })}

        {/* Tombol panah bulat putih di tepi kartu utama */}
        <div className="pointer-events-none absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[81%] z-50 flex items-center justify-between">
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Banner sebelumnya"
            className="pointer-events-auto -translate-x-1/2 w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-white text-slate-800 shadow-[0_4px_14px_rgba(15,23,42,0.22)] border border-slate-200/80 flex items-center justify-center hover:scale-110 active:scale-95 transition-transform duration-200 cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>

          <button
            type="button"
            onClick={handleNext}
            aria-label="Banner berikutnya"
            className="pointer-events-auto translate-x-1/2 w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-white text-slate-800 shadow-[0_4px_14px_rgba(15,23,42,0.22)] border border-slate-200/80 flex items-center justify-center hover:scale-110 active:scale-95 transition-transform duration-200 cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
        </div>
      </div>

      {/* Dots Indikator */}
      <div className="mt-3 flex items-center justify-center gap-1.5">
        {BASE_PROMOS.map((promo, idx) => (
          <button
            key={promo.id}
            type="button"
            onClick={() => handleDotClick(idx)}
            aria-label={`Promo ${idx + 1}`}
            className={`h-1.5 rounded-full transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer ${
              activeBaseIdx === idx
                ? "w-7 bg-[#111d5e]"
                : "w-2 bg-slate-300 hover:bg-slate-400"
            }`}
          />
        ))}
      </div>
    </section>
  );
}
