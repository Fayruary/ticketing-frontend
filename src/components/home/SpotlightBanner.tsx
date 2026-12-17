"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getActiveBanners, resolveBannerImageUrl } from "@/services/bannerService";

interface SpotlightBannerProps {
  className?: string;
}

interface EventBannerItem {
  id: string | number;
  title: string;
  image_url: string;
  link_url: string;
}

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=1400&q=80";

const FALLBACK_EVENT_BANNERS: EventBannerItem[] = [
  {
    id: "fallback-spotlight",
    title: "TixGoo Spotlight Event",
    image_url: "/spotlight.png",
    link_url: "/#events",
  },
  {
    id: "fallback-funhouse",
    title: "Festival & Hiburan Seru",
    image_url: "/bannerr/banner 1.png",
    link_url: "/#events",
  },
  {
    id: "fallback-carnaval",
    title: "Konser Spesial 2026",
    image_url: "/bannerr/banner-2.jpg",
    link_url: "/#events",
  },
];

// Link dari dashboard admin, mis. "/events/12". Tambahkan "/" otomatis bila lupa diawali "/"
const normalizeLink = (url?: string) => {
  const v = (url || "").trim();
  if (!v) return "";
  return /^(https?:\/\/|\/|#)/.test(v) ? v : `/${v}`;
};

export default function SpotlightBanner({ className = "" }: SpotlightBannerProps) {
  const router = useRouter();
  const [banners, setBanners] = useState<EventBannerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Tetap terhubung ke backend & dashboard Admin (getActiveBanners -> /api/banners/active)
  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const list = await getActiveBanners();
        if (!isMounted) return;
        if (Array.isArray(list) && list.length > 0) {
          const mapped: EventBannerItem[] = list.map((b) => ({
            id: b.id,
            title: (b.title || "TixGoo Event").trim(),
            image_url: resolveBannerImageUrl(b.image || b.image_url) || FALLBACK_IMAGE,
            link_url: normalizeLink(b.link_url || (b as any).link || (b as any).url),
          }));
          setBanners(mapped);
          setActiveIndex(0);
        } else {
          setBanners(FALLBACK_EVENT_BANNERS);
        }
      } catch (err) {
        console.error("Gagal mengambil banner event aktif:", err);
        if (isMounted) setBanners(FALLBACK_EVENT_BANNERS);
      } finally {
        if (isMounted) setLoading(false);
      }
    })();

    return () => {
      isMounted = false;
    };
  }, []);

  // Autoplay setiap 4,5 detik (jeda sementara hanya saat kursor berada di area banner agar mudah diklik)
  useEffect(() => {
    if (banners.length <= 1 || isPaused) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1 >= banners.length ? 0 : prev + 1));
    }, 4500);
    return () => clearInterval(timer);
  }, [banners.length, isPaused]);

  const safeActiveIdx = activeIndex >= banners.length ? 0 : activeIndex;

  const navigateToBanner = (url: string) => {
    if (!url) return;
    if (/^https?:\/\//.test(url)) {
      window.open(url, "_blank", "noopener,noreferrer");
    } else {
      router.push(url);
    }
  };

  if (loading) {
    return (
      <section className={`w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 ${className}`}>
        <div
          className="flex items-stretch gap-3 h-[210px] sm:h-[290px] lg:h-[330px]"
          role="status"
          aria-label="Memuat banner event"
        >
          <div className="flex-[5.8] rounded-2xl bg-slate-200 animate-pulse" />
          <div className="hidden sm:block flex-[1] rounded-2xl bg-slate-200/80 animate-pulse" />
          <div className="hidden sm:block flex-[1] rounded-2xl bg-slate-200/60 animate-pulse" />
        </div>
      </section>
    );
  }

  if (banners.length === 0) return null;

  const renderCardInner = (banner: EventBannerItem, isActive: boolean) => (
    <>
      {/* Gambar tajam penuh tanpa overlay transparan/gelap di bagian bawah */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={banner.image_url}
        alt={banner.title}
        onError={(e: any) => {
          if (e.currentTarget.dataset.fallbackApplied) return;
          e.currentTarget.dataset.fallbackApplied = "1";
          e.currentTarget.src = FALLBACK_IMAGE;
        }}
        className="w-full h-full object-cover object-center transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform group-hover:scale-[1.03]"
        style={{
          transform: isActive ? "scale(1)" : "scale(1.03)",
        }}
      />

      {/* Pill judul bersih hanya pada kartu yang sedang aktif/terbuka */}
      <div
        className="absolute inset-x-0 bottom-3.5 sm:bottom-4 flex justify-center px-3 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] pointer-events-none"
        style={{
          opacity: isActive ? 1 : 0,
          transform: isActive ? "translateY(0px) scale(1)" : "translateY(10px) scale(0.95)",
        }}
      >
        <span className="inline-flex items-center px-4 py-1.5 rounded-full bg-white text-[#111d5e] text-xs font-bold shadow-[0_4px_14px_rgba(15,23,42,0.2)] border border-slate-200/80 max-w-[85%] truncate">
          {banner.title}
        </span>
      </div>
    </>
  );

  return (
    <section
      className={`w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 ${className}`}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Desktop & Tablet: Klik sekali untuk memperbesar kartu, klik lagi saat sudah besar untuk membuka halaman event */}
      <div className="hidden sm:flex items-stretch gap-3 lg:gap-3.5 h-[270px] md:h-[310px] lg:h-[340px] w-full">
        {banners.map((banner, idx) => {
          const isActive = idx === safeActiveIdx;

          return (
            <div
              key={banner.id}
              role={isActive && banner.link_url ? "link" : "button"}
              tabIndex={0}
              aria-label={
                isActive && banner.link_url
                  ? `Buka event ${banner.title}`
                  : `Perbesar banner ${banner.title}`
              }
              aria-pressed={isActive}
              onClick={() => {
                if (isActive && banner.link_url) {
                  navigateToBanner(banner.link_url);
                } else {
                  setActiveIndex(idx);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  if (isActive && banner.link_url) navigateToBanner(banner.link_url);
                  else setActiveIndex(idx);
                }
              }}
              style={{
                flexGrow: banners.length === 1 ? 1 : isActive ? 5.8 : 1,
                flexShrink: 1,
                flexBasis: "0%",
                transition:
                  "flex-grow 700ms cubic-bezier(0.22, 1, 0.36, 1), transform 400ms ease",
              }}
              className={`group relative min-w-[44px] rounded-2xl overflow-hidden border cursor-pointer will-change-[flex-grow] ${
                isActive
                  ? "border-slate-200/80"
                  : "border-slate-200/70 hover:-translate-y-0.5"
              }`}
            >
              {renderCardInner(banner, isActive)}
            </div>
          );
        })}
      </div>

      {/* Mobile: Stacked Crossfade/Slide Halus + Strip Mini Interaktif */}
      <div className="sm:hidden space-y-2.5">
        <div className="relative w-full h-[195px] rounded-2xl overflow-hidden border border-slate-200/80 bg-white">
          {banners.map((banner, idx) => {
            const isActive = idx === safeActiveIdx;
            return (
              <div
                key={banner.id}
                role={isActive && banner.link_url ? "link" : undefined}
                aria-hidden={!isActive}
                onClick={() => {
                  if (isActive && banner.link_url) navigateToBanner(banner.link_url);
                }}
                style={{
                  transition:
                    "opacity 700ms cubic-bezier(0.22, 1, 0.36, 1), transform 700ms cubic-bezier(0.22, 1, 0.36, 1)",
                  opacity: isActive ? 1 : 0,
                  transform: isActive ? "scale(1)" : "scale(1.04)",
                  zIndex: isActive ? 10 : 0,
                  pointerEvents: isActive ? "auto" : "none",
                }}
                className="group absolute inset-0 cursor-pointer"
              >
                {renderCardInner(banner, isActive)}
              </div>
            );
          })}
        </div>

        {banners.length > 1 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            {banners.map((banner, idx) => {
              const isActive = idx === safeActiveIdx;
              return (
                <button
                  key={banner.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={banner.title}
                  className={`relative h-14 shrink-0 rounded-xl overflow-hidden border-2 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isActive
                      ? "w-28 border-[#111d5e]"
                      : "w-16 border-transparent"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={banner.image_url}
                    alt={banner.title}
                    className="w-full h-full object-cover"
                  />
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
