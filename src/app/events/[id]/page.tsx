"use client";

import React, { useEffect, useMemo, useRef, useState, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import EventLocationMap from "@/components/events/EventLocationMap";
import { getEventById, type Event } from "@/services/eventService";
import { getTicketCategories, type TicketCategory } from "@/services/ticketService";
import { getArtistsByEvent, type Artist } from "@/services/artistService";
import { formatDate, formatRupiah } from "@/lib/utils";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  FileText,
  Info,
  MapPin,
  Share2,
  ShieldCheck,
  Tag,
  Ticket,
  Users,
} from "lucide-react";

type DetailTab = "deskripsi" | "tiket" | "syarat" | "lokasi";

const FALLBACK_POSTER =
  "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=1200&q=80";

const TABS: { id: DetailTab; label: string }[] = [
  { id: "deskripsi", label: "Deskripsi" },
  { id: "tiket", label: "Tiket" },
  { id: "syarat", label: "Syarat dan Ketentuan" },
  { id: "lokasi", label: "Lokasi" },
];

function resolvePosterUrl(poster?: string): string {
  if (!poster) return FALLBACK_POSTER;
  if (poster.startsWith("http://") || poster.startsWith("https://")) return poster;
  const apiHost =
    process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/?$/, "") || "http://localhost:5000";
  if (poster.startsWith("/")) return `${apiHost}${poster}`;
  return `${apiHost}/uploads/banners/${poster}`;
}

function formatTimeShort(time?: string): string {
  if (!time) return "";
  const match = time.match(/^(\d{2}:\d{2})/);
  return match ? match[1] : time;
}

function getOrganizerInitials(name?: string): string {
  if (!name) return "EO";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ""}${parts[1][0] || ""}`.toUpperCase();
}

export default function EventDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const tabSectionRef = useRef<HTMLDivElement>(null);

  const [event, setEvent] = useState<Event | null>(null);
  const [categories, setCategories] = useState<TicketCategory[]>([]);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [loadedId, setLoadedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<DetailTab>("deskripsi");
  const [posterFailedForId, setPosterFailedForId] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    let active = true;

    Promise.all([
      getEventById(id),
      getTicketCategories(id).catch(() => []),
      getArtistsByEvent(id).catch(() => []),
    ])
      .then(([eventRes, catRes, artistRes]) => {
        if (!active) return;

        const rawEvent = eventRes as unknown as { data?: Event } | Event;
        const eventData =
          "data" in rawEvent && rawEvent.data ? rawEvent.data : (rawEvent as Event);
        setEvent(eventData || null);

        const rawCats = catRes as unknown as { data?: TicketCategory[] } | TicketCategory[];
        const catsData = Array.isArray(rawCats)
          ? rawCats
          : Array.isArray(rawCats?.data)
            ? rawCats.data
            : [];
        setCategories(catsData);

        const rawArtists = artistRes as unknown as { data?: Artist[] } | Artist[];
        const artistData = Array.isArray(rawArtists)
          ? rawArtists
          : Array.isArray(rawArtists?.data)
            ? rawArtists.data
            : [];
        setArtists(artistData);
        setError(null);
        setLoadedId(id);
      })
      .catch((err: unknown) => {
        if (!active) return;
        console.error("Error loading event detail:", err);
        setEvent(null);
        setError(err instanceof Error ? err.message : "Gagal memuat detail event");
        setLoadedId(id);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const loading = loadedId !== id;
  const posterFailed = posterFailedForId === id;

  const availableCategories = useMemo(
    () => categories.filter((c) => Number(c.stock) > 0),
    [categories]
  );
  const allSoldOut = categories.length > 0 && availableCategories.length === 0;
  const minPrice = useMemo(() => {
    const source = availableCategories.length > 0 ? availableCategories : categories;
    if (source.length === 0) return 0;
    return Math.min(...source.map((c) => Number(c.price) || 0));
  }, [availableCategories, categories]);

  const isEventClosed = event?.status === "cancelled" || event?.status === "finished";
  const canPurchase = !allSoldOut && !isEventClosed && categories.length > 0;

  const formattedPriceStart =
    categories.length === 0
      ? "Belum Tersedia"
      : minPrice === 0
        ? "Gratis"
        : formatRupiah(minPrice);

  const handleProceedToTickets = () => {
    if (!canPurchase) return;
    router.push(`/checkout/${id}?step=1`);
  };

  const handleSelectCategory = (categoryId: string) => {
    router.push(`/checkout/${id}?categoryId=${categoryId}&qty=1`);
  };

  const handleTabChange = (tab: DetailTab, shouldScroll = false) => {
    setActiveTab(tab);
    if (shouldScroll && tabSectionRef.current) {
      tabSectionRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleCopyShareLink = async () => {
    if (typeof window === "undefined") return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      // Abaikan jika browser membatasi clipboard API
    }
  };

  const handleShareWhatsApp = () => {
    if (typeof window === "undefined" || !event) return;
    const text = `Lihat event ${event.name} di TixGoo: ${window.location.href}`;
    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-[#f8fafc] text-slate-900">
        <Navbar />
        <div className="flex-1 flex items-center justify-center p-12">
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-4 border-[#111d5e] border-t-transparent rounded-full animate-spin" />
            <p className="text-sm font-semibold text-slate-500">Memuat detail event...</p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="min-h-screen flex flex-col bg-[#f8fafc] text-slate-900">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center p-12 text-center">
          <AlertCircle className="w-14 h-14 text-rose-500 mb-4" />
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Event Tidak Ditemukan</h2>
          <p className="text-sm text-slate-500 mb-6 max-w-md">
            {error || "Informasi event yang Anda cari tidak tersedia atau telah dihapus."}
          </p>
          <Link
            href="/"
            className="px-6 py-3 rounded-xl font-bold bg-[#111d5e] text-white hover:bg-[#0c1543] transition-colors inline-flex items-center gap-2 text-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali ke Beranda
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  const posterUrl = posterFailed ? FALLBACK_POSTER : resolvePosterUrl(event.poster);
  const customTerms = (event.terms_and_conditions || event.terms || "").trim();
  const timeDisplay = formatTimeShort(event.event_time);
  const organizerDisplay = event.organizer_name || event.company_name || "Penyelenggara Resmi";

  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc] text-slate-900 antialiased overflow-x-clip">
      <Navbar />

      <main className="flex-1 pb-24 lg:pb-16">
        {/* ========================================================= */}
        {/* HERO SECTION: Komposisi Loket + Dynamic Banner Ambient    */}
        {/* ========================================================= */}
        <section className="relative bg-neutral-950 text-white overflow-hidden">
          {/* Dynamic ambient background derived directly from the event banner */}
          <div
            aria-hidden="true"
            className="absolute inset-0 overflow-hidden pointer-events-none select-none"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={posterUrl}
              alt=""
              onError={() => setPosterFailedForId(id)}
              className="w-full h-full object-cover object-center scale-125 blur-[56px] sm:blur-[64px] saturate-150 brightness-90"
            />
          </div>
          {/* Scrim netral agar warna dominan banner tetap hidup & teks terbaca */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/40 to-black/25 pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/30 pointer-events-none"
          />

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-8 sm:pt-7 sm:pb-10">
            {/* Breadcrumb */}
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-2 text-xs text-white/75 mb-5 sm:mb-6"
            >
              <Link href="/" className="hover:text-white transition-colors">
                Beranda
              </Link>
              <ChevronRight className="w-3.5 h-3.5 text-white/50 shrink-0" />
              <Link href="/#events" className="hover:text-white transition-colors">
                Event
              </Link>
              <ChevronRight className="w-3.5 h-3.5 text-white/50 shrink-0" />
              <span className="text-white font-medium truncate max-w-[210px] sm:max-w-md">
                {event.name}
              </span>
            </nav>

            {/* 2 Kolom Seimbang: Kiri Info Event, Kanan Poster */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
              {/* Poster tampil dulu di mobile agar visual event langsung terlihat */}
              <div className="order-1 lg:order-2 lg:col-span-5 xl:col-span-4">
                <div className="relative w-full aspect-[16/10] rounded-xl overflow-hidden bg-black/40 border border-white/15 shadow-lg">
                  {/* Backdrop halus agar poster portrait tidak terpotong & tetap penuh */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={posterUrl}
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 w-full h-full object-cover blur-xl opacity-45 scale-110"
                  />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={posterUrl}
                    alt={event.name}
                    onError={() => setPosterFailedForId(id)}
                    className="relative z-10 w-full h-full object-contain"
                  />
                </div>
              </div>

              {/* Info Utama Event */}
              <div className="order-2 lg:order-1 lg:col-span-7 xl:col-span-8 space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  {event.genre && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/15 text-white border border-white/20 backdrop-blur-xs">
                      <Tag className="w-3.5 h-3.5 text-white/85" />
                      {event.genre}
                    </span>
                  )}
                  {isEventClosed ? (
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-rose-500/20 text-rose-100 border border-rose-400/30">
                      {event.status === "cancelled" ? "Event Dibatalkan" : "Event Selesai"}
                    </span>
                  ) : allSoldOut ? (
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-rose-500/20 text-rose-100 border border-rose-400/30">
                      Tiket Habis Terjual
                    </span>
                  ) : categories.length > 0 ? (
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-100 border border-emerald-400/30">
                      Tiket Tersedia
                    </span>
                  ) : null}
                </div>

                <h1 className="text-2xl sm:text-3xl lg:text-[34px] font-extrabold text-white tracking-tight leading-snug">
                  {event.name}
                </h1>

                <div className="space-y-2.5 pt-1 text-sm text-white/90">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-white/80 shrink-0 mt-0.5" />
                    <span>
                      <strong className="font-semibold text-white">
                        {event.venue || "Venue belum diumumkan"}
                      </strong>
                      {event.city ? `, ${event.city}` : ""}
                    </span>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <Calendar className="w-4 h-4 text-white/80 shrink-0 mt-0.5" />
                    <span>
                      {formatDate(event.event_date)}
                      {timeDisplay ? `, ${timeDisplay} WIB` : ""}
                    </span>
                  </div>

                  {event.capacity ? (
                    <div className="flex items-start gap-2.5">
                      <Users className="w-4 h-4 text-white/80 shrink-0 mt-0.5" />
                      <span>
                        Kapasitas {Number(event.capacity).toLocaleString("id-ID")} pengunjung
                      </span>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================= */}
        {/* BODY UTAMA: Kiri Tab & Konten | Kanan Sticky Card         */}
        {/* ========================================================= */}
        <section
          ref={tabSectionRef}
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 scroll-mt-20"
        >
          {/* Baris Tab Navigasi di atas grid agar top card kiri & kanan sejajar */}
          <div className="lg:grid lg:grid-cols-12 lg:gap-10 mb-6">
            <div
              role="tablist"
              aria-label="Informasi event"
              className="lg:col-span-7 xl:col-span-8 flex items-center gap-6 sm:gap-8 border-b border-slate-200 overflow-x-auto no-scrollbar"
            >
              {TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => handleTabChange(tab.id)}
                    className={`relative pb-3.5 text-sm whitespace-nowrap transition-colors cursor-pointer inline-flex items-center gap-2 ${
                      isActive
                        ? "text-[#111d5e] font-bold"
                        : "text-slate-500 hover:text-slate-800 font-medium"
                    }`}
                  >
                    <span>{tab.label}</span>
                    {tab.id === "tiket" && categories.length > 0 && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          isActive
                            ? "bg-[#111d5e]/10 text-[#111d5e]"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {categories.length}
                      </span>
                    )}
                    {isActive && (
                      <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#111d5e] rounded-full" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* KOLOM KIRI: Isi Section */}
            <div className="lg:col-span-7 xl:col-span-8 min-w-0">

              {/* TAB 1: DESKRIPSI */}
              {activeTab === "deskripsi" && (
                <div className="space-y-8">
                  <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-7 space-y-4">
                    <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                      {event.name}
                    </h2>
                    {event.description ? (
                      <div className="text-sm sm:text-[15px] text-slate-700 leading-relaxed whitespace-pre-line">
                        {event.description}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-500 italic">
                        Deskripsi lengkap event belum ditambahkan oleh penyelenggara.
                      </p>
                    )}

                    <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleTabChange("tiket", true)}
                        className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#111d5e] hover:text-[#2563eb] transition-colors cursor-pointer"
                      >
                        <Ticket className="w-4 h-4" />
                        <span>Lihat Kategori Tiket</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-slate-300">|</span>
                      <button
                        type="button"
                        onClick={() => handleTabChange("lokasi", true)}
                        className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-600 hover:text-[#111d5e] transition-colors cursor-pointer"
                      >
                        <MapPin className="w-4 h-4" />
                        <span>Lihat Peta Lokasi</span>
                      </button>
                    </div>
                  </div>

                  {/* Informasi Penyelenggara (penting untuk mobile & detail lengkap) */}
                  <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
                    <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">
                      Informasi Penyelenggara &amp; Jadwal
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-full bg-[#111d5e]/10 text-[#111d5e] font-bold flex items-center justify-center text-xs shrink-0">
                          {getOrganizerInitials(organizerDisplay)}
                        </div>
                        <div>
                          <span className="block text-xs text-slate-500">Penyelenggara</span>
                          <span className="font-bold text-slate-900 block">
                            {organizerDisplay}
                          </span>
                          {event.company_name && event.company_name !== event.organizer_name && (
                            <span className="text-xs text-slate-500 block">
                              {event.company_name}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                          <Calendar className="w-4 h-4" />
                        </div>
                        <div>
                          <span className="block text-xs text-slate-500">Waktu Pelaksanaan</span>
                          <span className="font-semibold text-slate-900 block">
                            {formatDate(event.event_date)}
                          </span>
                          {timeDisplay && (
                            <span className="text-xs text-slate-500">
                              Mulai {timeDisplay} WIB
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Line-up Artis (jika ada di backend) */}
                  {artists.length > 0 && (
                    <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
                      <h3 className="text-base sm:text-lg font-bold text-slate-900">
                        Line-up &amp; Pengisi Acara
                      </h3>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                        {artists.map((artist) => (
                          <div
                            key={artist.id}
                            className="flex flex-col items-center text-center p-4 rounded-xl border border-slate-200/80 bg-slate-50/50"
                          >
                            <div className="w-16 h-16 rounded-full overflow-hidden bg-slate-200 border border-slate-200 mb-3">
                              {artist.photo || artist.image_url ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={artist.photo || artist.image_url}
                                  alt={artist.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center font-bold text-slate-500 text-sm">
                                  {artist.name.slice(0, 2).toUpperCase()}
                                </div>
                              )}
                            </div>
                            <h4 className="font-bold text-sm text-slate-900 leading-tight">
                              {artist.name}
                            </h4>
                            {(artist.role || artist.genre) && (
                              <span className="text-xs text-slate-500 mt-1">
                                {artist.role || artist.genre}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: TIKET */}
              {activeTab === "tiket" && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-bold text-slate-900">Pilih Kategori Tiket</h2>
                      <p className="text-xs sm:text-sm text-slate-500">
                        Pilih kategori untuk melanjutkan ke halaman checkout TixGoo.
                      </p>
                    </div>
                    {categories.length > 0 && (
                      <span className="text-xs font-semibold text-slate-500">
                        {availableCategories.length} dari {categories.length} kategori tersedia
                      </span>
                    )}
                  </div>

                  {categories.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-2">
                      <Ticket className="w-9 h-9 text-slate-400 mx-auto" />
                      <h3 className="text-base font-bold text-slate-800">
                        Kategori Tiket Belum Tersedia
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
                        Penyelenggara belum mempublikasikan daftar kategori tiket untuk event ini.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3.5">
                      {categories.map((cat) => {
                        const stock = Number(cat.stock) || 0;
                        const isSoldOut = stock <= 0;
                        const isLowStock = stock > 0 && stock <= 10;
                        const disabled = isSoldOut || isEventClosed;
                        const priceVal = Number(cat.price) || 0;

                        return (
                          <div
                            key={cat.id}
                            className={`rounded-xl border bg-white p-5 transition-colors ${
                              disabled
                                ? "border-slate-200 bg-slate-50/70 opacity-80"
                                : "border-slate-200 hover:border-[#111d5e]/40"
                            }`}
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                              <div className="space-y-1.5 min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <h3 className="text-base font-bold text-slate-900">
                                    {cat.name}
                                  </h3>
                                  {isSoldOut ? (
                                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                      Habis Terjual
                                    </span>
                                  ) : isLowStock ? (
                                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                      Sisa {stock} Tiket
                                    </span>
                                  ) : (
                                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                      Tersedia
                                    </span>
                                  )}
                                </div>

                                {cat.description && (
                                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                                    {cat.description}
                                  </p>
                                )}

                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 pt-0.5">
                                  <span>Stok tersisa: {stock}</span>
                                  <span>
                                    Maks. {cat.max_per_transaction || 5} tiket/transaksi
                                  </span>
                                  {cat.tickets_per_package && cat.tickets_per_package > 1 && (
                                    <span>{cat.tickets_per_package} tiket per paket</span>
                                  )}
                                </div>
                              </div>

                              <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 shrink-0 pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                                <div className="text-left sm:text-right">
                                  <span className="block text-[11px] text-slate-400 font-medium">
                                    Harga tiket
                                  </span>
                                  <span className="text-lg font-extrabold text-[#111d5e] tabular-nums">
                                    {priceVal === 0 ? "Gratis" : formatRupiah(priceVal)}
                                  </span>
                                </div>

                                <button
                                  type="button"
                                  disabled={disabled}
                                  onClick={() => handleSelectCategory(cat.id)}
                                  className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-colors ${
                                    disabled
                                      ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                                      : "bg-[#111d5e] hover:bg-[#0c1543] text-white cursor-pointer"
                                  }`}
                                >
                                  <span>{isSoldOut ? "Habis" : "Pilih Tiket"}</span>
                                  {!disabled && <ChevronRight className="w-4 h-4" />}
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: SYARAT DAN KETENTUAN */}
              {activeTab === "syarat" && (
                <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-7 space-y-5">
                  <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                    <FileText className="w-5 h-5 text-[#111d5e]" />
                    <h2 className="text-lg font-bold text-slate-900">
                      Syarat dan Ketentuan
                    </h2>
                  </div>

                  {customTerms ? (
                    <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                      {customTerms}
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-600">
                        <Info className="w-4 h-4 text-[#111d5e] shrink-0 mt-0.5" />
                        <span>
                          Penyelenggara belum melampirkan syarat khusus tambahan untuk event ini. Berikut ketentuan umum pemesanan e-ticket di platform TixGoo:
                        </span>
                      </div>

                      <ul className="space-y-3 text-sm text-slate-700">
                        <li className="flex items-start gap-2.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#111d5e] mt-2 shrink-0" />
                          <span>
                            Setiap transaksi mengikuti batas jumlah maksimal pembelian per kategori tiket dan ketersediaan stok pada sistem.
                          </span>
                        </li>
                        <li className="flex items-start gap-2.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#111d5e] mt-2 shrink-0" />
                          <span>
                            E-Ticket resmi berisi kode tiket dan QR Code unik akan tersedia pada halaman pesanan/tiket setelah pembayaran lunas melalui Midtrans.
                          </span>
                        </li>
                        <li className="flex items-start gap-2.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#111d5e] mt-2 shrink-0" />
                          <span>
                            Satu QR Code berlaku untuk satu kali proses check-in oleh petugas pada pintu masuk acara.
                          </span>
                        </li>
                        <li className="flex items-start gap-2.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#111d5e] mt-2 shrink-0" />
                          <span>
                            Pengunjung wajib menyiapkan kartu identitas yang sesuai dengan data pemegang tiket apabila diminta saat verifikasi di lokasi.
                          </span>
                        </li>
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: LOKASI & GOOGLE MAPS */}
              {activeTab === "lokasi" && (
                <EventLocationMap
                  venue={event.venue}
                  address={event.address}
                  city={event.city}
                  latitude={event.latitude}
                  longitude={event.longitude}
                />
              )}
            </div>

            {/* ========================================================= */}
            {/* KOLOM KANAN: Sticky Purchase Card + Bagikan Event         */}
            {/* ========================================================= */}
            <aside
              aria-label="Ringkasan pembelian tiket"
              className="hidden lg:block lg:col-span-5 xl:col-span-4 lg:sticky lg:top-24 space-y-5"
            >
              {/* Card Harga & Beli Tiket (Referensi Loket) */}
              <div className="rounded-xl bg-white border border-slate-200 shadow-xs overflow-hidden">
                <div className="p-5 flex items-center justify-between gap-4 border-b border-slate-100">
                  <div>
                    <span className="block text-xs text-slate-500 font-medium">
                      Harga mulai dari
                    </span>
                    <span className="text-2xl font-extrabold text-slate-900 tabular-nums mt-0.5 block">
                      {formattedPriceStart}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleProceedToTickets}
                    disabled={!canPurchase}
                    className={`px-5 py-3 rounded-xl font-bold text-sm inline-flex items-center justify-center gap-1.5 transition-colors shrink-0 ${
                      !canPurchase
                        ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                        : "bg-[#111d5e] hover:bg-[#0c1543] text-white cursor-pointer"
                    }`}
                  >
                    <span>
                      {isEventClosed
                        ? "Ditutup"
                        : allSoldOut
                          ? "Tiket Habis"
                          : "Beli Tiket"}
                    </span>
                    {canPurchase && <ChevronRight className="w-4 h-4" />}
                  </button>
                </div>

                {/* Penyelenggara */}
                <div className="p-5 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#111d5e]/10 text-[#111d5e] font-bold text-xs flex items-center justify-center shrink-0">
                      {getOrganizerInitials(organizerDisplay)}
                    </div>
                    <div className="min-w-0">
                      <span className="block text-xs text-slate-500">Diselenggarakan oleh</span>
                      <span className="block text-sm font-bold text-slate-900 truncate">
                        {organizerDisplay}
                      </span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 space-y-2 text-xs text-slate-600">
                    <div className="flex items-center justify-between">
                      <span>Kategori Tiket</span>
                      <span className="font-semibold text-slate-900">
                        {categories.length} Kategori
                      </span>
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <ShieldCheck className="w-4 h-4 text-[#111d5e] shrink-0" />
                      <span>Pembayaran aman melalui Midtrans</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>E-Ticket QR Code otomatis setelah lunas</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bagikan Event */}
              <div className="px-1 space-y-2.5">
                <span className="block text-sm font-bold text-slate-900">Bagikan Event</span>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleCopyShareLink}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:border-[#111d5e] hover:text-[#111d5e] transition-colors cursor-pointer"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-700">Link Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Salin Link</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleShareWhatsApp}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:border-emerald-600 hover:text-emerald-700 transition-colors cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </button>
                </div>
              </div>
            </aside>
          </div>
        </section>
      </main>

      {/* ========================================================= */}
      {/* MOBILE / TABLET BOTTOM STICKY PURCHASE BAR (< 1024px)     */}
      {/* ========================================================= */}
      <aside
        aria-label="Aksi pembelian tiket mobile"
        className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 px-4 py-3 flex items-center justify-between gap-4 shadow-[0_-4px_16px_rgba(15,23,42,0.06)] lg:hidden"
      >
        <div className="min-w-0">
          <span className="block text-[11px] font-medium text-slate-500">
            Harga mulai dari
          </span>
          <span className="block text-lg font-extrabold text-[#111d5e] truncate tabular-nums">
            {formattedPriceStart}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {activeTab !== "tiket" && categories.length > 0 && (
            <button
              type="button"
              onClick={() => handleTabChange("tiket", true)}
              className="px-3.5 py-2.5 rounded-xl text-xs font-semibold border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Lihat Tiket
            </button>
          )}
          <button
            type="button"
            onClick={handleProceedToTickets}
            disabled={!canPurchase}
            className={`py-2.5 px-5 rounded-xl font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 transition-colors ${
              !canPurchase
                ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                : "bg-[#111d5e] hover:bg-[#0c1543] text-white cursor-pointer"
            }`}
          >
            <span>
              {isEventClosed ? "Ditutup" : allSoldOut ? "Habis" : "Beli Tiket"}
            </span>
            {canPurchase && <ChevronRight className="w-4 h-4" />}
          </button>
        </div>
      </aside>

      <Footer />
    </div>
  );
}
