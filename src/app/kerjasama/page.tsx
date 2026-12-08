"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Script from "next/script";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import useAuth from "@/hooks/useAuth";
import { getPackages, type CooperationPackage } from "@/services/packageService";
import {
  submitCooperation,
  getCooperationStatus,
  simulateCooperationPayment,
  type CooperationSubmitResult,
} from "@/services/cooperationService";
import { formatDate, formatRupiah } from "@/lib/utils";
import {
  Handshake,
  CheckCircle2,
  MessageSquare,
  CalendarDays,
  Ticket,
  Plus,
  Trash2,
  CreditCard,
  Lock,
  RefreshCw,
  AlertCircle,
  Building2,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Sparkles,
} from "lucide-react";

declare global {
  interface Window {
    snap?: any;
  }
}

interface TicketCategoryDraft {
  name: string;
  price: string;
  stock: string;
}

interface EnrichedPackage extends CooperationPackage {
  validityNote: string;
  highlights: string[];
}

const DEFAULT_PACKAGES: CooperationPackage[] = [
  {
    id: 1,
    name: "Paket Per Event",
    duration: "1 Event (Hingga Selesai)",
    price: 1500000,
    description:
      "Khusus untuk 1 judul event saja (bukan langganan bulanan). Event aktif sejak disetujui & dipublikasikan Admin hingga hari pelaksanaan acara selesai (H+1). Cocok untuk konser tunggal, pensi, atau acara satu kali.",
  },
  {
    id: 2,
    name: "Paket 1 Bulan",
    duration: "1 Bulan (30 Hari)",
    price: 3500000,
    description:
      "Masa aktif selama 30 hari kalender untuk menayangkan beberapa event sekaligus dalam 1 bulan. Ideal untuk Event Organizer yang rutin menggelar konser mingguan atau rangkaian showcase.",
  },
  {
    id: 3,
    name: "Paket 3 Bulan",
    duration: "3 Bulan (90 Hari)",
    price: 8500000,
    description:
      "Masa aktif 90 hari kalender dengan kuota multi-event tanpa batas selama periode berjalan. Pilihan tepat untuk tour konser lintas kota atau rangkaian festival musik berkala.",
  },
  {
    id: 4,
    name: "Paket 6 Bulan",
    duration: "6 Bulan (180 Hari)",
    price: 15000000,
    description:
      "Kemitraan eksklusif selama 6 bulan (180 hari) untuk promotor aktif dengan prioritas peninjauan publikasi, manajemen banyak event, dan dukungan teknis tim lapangan.",
  },
];

function enrichPackage(pkg: CooperationPackage): EnrichedPackage {
  const key = `${pkg.name} ${pkg.duration}`.toLowerCase();

  if (key.includes("6 bulan")) {
    return {
      ...pkg,
      description:
        pkg.description ||
        "Kemitraan eksklusif selama 6 bulan (180 hari) untuk promotor aktif dengan prioritas peninjauan publikasi dan dukungan teknis penuh.",
      validityNote: "Aktif 180 hari (Multi-Event)",
      highlights: [
        "Unlimited event selama 6 bulan",
        "Sistem E-Ticket QR Code & Midtrans",
        "Akun Petugas Scan & Penjualan OTS",
        "Prioritas review & support teknis",
      ],
    };
  }
  if (key.includes("3 bulan")) {
    return {
      ...pkg,
      description:
        pkg.description ||
        "Masa aktif 90 hari kalender dengan kuota multi-event selama periode berjalan. Cocok untuk tour konser lintas kota atau festival berkala.",
      validityNote: "Aktif 90 hari (Multi-Event)",
      highlights: [
        "Unlimited event selama 3 bulan",
        "Sistem E-Ticket QR Code & Midtrans",
        "Akun Petugas Scan Check-in Venue",
        "Laporan transaksi & penjualan OTS",
      ],
    };
  }
  if (key.includes("1 bulan")) {
    return {
      ...pkg,
      description:
        pkg.description ||
        "Masa aktif 30 hari kalender untuk menayangkan beberapa event dalam 1 bulan penuh. Cocok untuk EO dengan agenda konser rutin.",
      validityNote: "Aktif 30 hari (Multi-Event)",
      highlights: [
        "Unlimited event selama 1 bulan",
        "Sistem E-Ticket QR Code & Midtrans",
        "Akun Petugas Scan Check-in Venue",
        "Penjualan Tiket Offline On the Spot",
      ],
    };
  }

  // Default: Paket Per Event
  return {
    ...pkg,
    description:
      pkg.description ||
      "Khusus untuk 1 judul event saja (sekali selenggara). Aktif mulai event dipublikasikan Admin hingga tanggal acara selesai (H+1), tanpa batasan durasi persiapan sebelumnya.",
    validityNote: "1 Event · Aktif s/d acara selesai (H+1)",
    highlights: [
      "Berlaku untuk 1 judul event penuh",
      "Aktif hingga H+1 tanggal acara",
      "Sistem E-Ticket QR Code & Midtrans",
      "Akun Petugas Check-in & OTS Venue",
    ],
  };
}

const INITIAL_EVENT_FORM = {
  name: "",
  city: "",
  venue: "",
  capacity: "",
  event_date: "",
  event_time: "",
  genre: "",
  poster: "",
  description: "",
};

const INITIAL_ORGANIZER_FORM = {
  organizer_name: "",
  company_name: "",
  organizer_email: "",
  organizer_phone: "",
  organizer_address: "",
};

export default function KerjasamaPage() {
  const { user } = useAuth();

  const [packages, setPackages] = useState<EnrichedPackage[]>(
    DEFAULT_PACKAGES.map(enrichPackage)
  );
  const [loadingPackages, setLoadingPackages] = useState(true);
  const [selectedPackageId, setSelectedPackageId] = useState<number>(1);
  const [packageDropdownOpen, setPackageDropdownOpen] = useState(false);
  const packageDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        packageDropdownRef.current &&
        !packageDropdownRef.current.contains(e.target as Node)
      ) {
        setPackageDropdownOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPackageDropdownOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, []);

  // Stepper: 1 = Form Pengajuan, 2 = Pembayaran Midtrans, 3 = Terkirim & Lunas
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Form states
  const [organizerForm, setOrganizerForm] = useState(INITIAL_ORGANIZER_FORM);
  const [eventForm, setEventForm] = useState(INITIAL_EVENT_FORM);
  const [ticketCategories, setTicketCategories] = useState<TicketCategoryDraft[]>([
    { name: "Regular", price: "", stock: "" },
  ]);

  // Submission & Midtrans states
  const [submitting, setSubmitting] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submission, setSubmission] = useState<CooperationSubmitResult | null>(null);

  useEffect(() => {
    fetchPackages();
  }, []);

  useEffect(() => {
    if (user) {
      setOrganizerForm((prev) => ({
        ...prev,
        organizer_name: prev.organizer_name || user.name || "",
        organizer_email: prev.organizer_email || user.email || "",
        organizer_phone: prev.organizer_phone || user.phone || "",
      }));
    }
  }, [user]);

  const fetchPackages = async () => {
    try {
      setLoadingPackages(true);
      const res: any = await getPackages().catch(() => []);
      const pkgs: CooperationPackage[] = Array.isArray(res) ? res : res?.data || [];
      const rawList = pkgs.length > 0 ? pkgs : DEFAULT_PACKAGES;
      const enriched = rawList.map(enrichPackage);
      setPackages(enriched);
      if (enriched.length > 0) {
        setSelectedPackageId(Number(enriched[0].id));
      }
    } catch {
      const enriched = DEFAULT_PACKAGES.map(enrichPackage);
      setPackages(enriched);
      setSelectedPackageId(enriched[0].id);
    } finally {
      setLoadingPackages(false);
    }
  };

  const selectedPackage =
    packages.find((p) => Number(p.id) === Number(selectedPackageId)) || packages[0];

  const handleSelectPackageFromCard = (pkgId: number) => {
    setSelectedPackageId(Number(pkgId));
    if (step !== 1) return;
    document.getElementById("form-kerjasama")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  // Ticket category dynamic rows
  const handleAddCategory = () => {
    setTicketCategories((prev) => [...prev, { name: "", price: "", stock: "" }]);
  };

  const handleRemoveCategory = (idx: number) => {
    if (ticketCategories.length <= 1) return;
    setTicketCategories((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleCategoryChange = (
    idx: number,
    field: keyof TicketCategoryDraft,
    value: string
  ) => {
    setTicketCategories((prev) => {
      const next = [...prev];
      if (field === "price" || field === "stock") {
        next[idx] = { ...next[idx], [field]: value.replace(/\D/g, "") };
      } else {
        next[idx] = { ...next[idx], [field]: value };
      }
      return next;
    });
  };

  const totalTicketStock = ticketCategories.reduce(
    (sum, c) => sum + (parseInt(c.stock || "0", 10) || 0),
    0
  );

  // Submit form -> masuk ke DB Admin (status 'draft') & dapatkan Snap Token Midtrans
  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!selectedPackage) {
      setError("Pilih paket kerja sama terlebih dahulu.");
      return;
    }
    if (
      !organizerForm.organizer_name.trim() ||
      !organizerForm.organizer_email.trim() ||
      !organizerForm.organizer_phone.trim()
    ) {
      setError("Lengkapi Nama PIC, Email, dan Nomor WhatsApp penyelenggara.");
      return;
    }
    if (
      !eventForm.name.trim() ||
      !eventForm.city.trim() ||
      !eventForm.venue.trim() ||
      !eventForm.event_date
    ) {
      setError("Lengkapi Nama Event, Kota, Venue, dan Tanggal Event.");
      return;
    }

    const parsedCategories: { name: string; price: number; stock: number }[] = [];
    for (let i = 0; i < ticketCategories.length; i++) {
      const cat = ticketCategories[i];
      if (!cat.name.trim()) {
        setError(`Nama kategori tiket baris ke-${i + 1} wajib diisi.`);
        return;
      }
      const priceNum = Number(cat.price || 0);
      const stockNum = parseInt(cat.stock || "0", 10);
      if (Number.isNaN(priceNum) || priceNum < 0) {
        setError(`Harga kategori "${cat.name}" tidak valid.`);
        return;
      }
      if (Number.isNaN(stockNum) || stockNum <= 0) {
        setError(`Stok kategori "${cat.name}" harus lebih dari 0.`);
        return;
      }
      parsedCategories.push({
        name: cat.name.trim(),
        price: priceNum,
        stock: stockNum,
      });
    }

    try {
      setSubmitting(true);
      const res = await submitCooperation({
        organizer_name: organizerForm.organizer_name.trim(),
        company_name:
          organizerForm.company_name.trim() || organizerForm.organizer_name.trim(),
        organizer_email: organizerForm.organizer_email.trim(),
        organizer_phone: organizerForm.organizer_phone.trim(),
        organizer_address: organizerForm.organizer_address.trim() || eventForm.city.trim(),

        package_id: selectedPackage.id,
        package_name: selectedPackage.name,
        package_duration: selectedPackage.duration,
        package_price: Number(selectedPackage.price),

        name: eventForm.name.trim(),
        city: eventForm.city.trim(),
        venue: eventForm.venue.trim(),
        capacity: eventForm.capacity ? Number(eventForm.capacity) : undefined,
        event_date: eventForm.event_date,
        event_time: eventForm.event_time || undefined,
        genre: eventForm.genre.trim() || undefined,
        poster: eventForm.poster.trim() || undefined,
        description: eventForm.description.trim() || undefined,

        ticket_categories: parsedCategories,
      });

      setSubmission(res);
      setStep(2);
      document.getElementById("form-kerjasama")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    } catch (err: any) {
      setError(err.message || "Gagal mengirim pengajuan event kerja sama.");
    } finally {
      setSubmitting(false);
    }
  };

  // Midtrans Snap Payment (sama seperti checkout tiket)
  const handleOpenMidtransSnap = () => {
    const snapToken = submission?.snap_token;
    if (!snapToken) {
      setError("Token transaksi Midtrans belum siap. Silakan coba lagi.");
      return;
    }

    if (snapToken.startsWith("DEMO-SNAP-")) {
      const ok = confirm(
        "Kunci Server Key di .env backend masih menggunakan demo token.\n\nJalankan Simulasi Pembayaran Berhasil untuk demonstrasi UKK sekarang?"
      );
      if (ok) {
        handleSimulatePayment();
      }
      return;
    }

    if (typeof window !== "undefined" && window.snap) {
      window.snap.pay(snapToken, {
        onSuccess: async () => {
          await handleCheckPaymentStatus();
        },
        onPending: async () => {
          alert("Pembayaran Anda menunggu penyelesaian di Midtrans Sandbox.");
          await handleCheckPaymentStatus();
        },
        onError: () => {
          setError("Pembayaran gagal atau dibatalkan oleh Midtrans.");
        },
        onClose: () => {
          console.log("Customer closed Midtrans Snap popup");
        },
      });
    } else {
      setError(
        "Gateway Midtrans Snap sedang dimuat atau terblokir. Anda dapat menggunakan tombol Simulasi Sandbox di bawah."
      );
    }
  };

  const handleCheckPaymentStatus = async () => {
    const identifier = submission?.event?.id || submission?.invoice_code;
    if (!identifier) return;
    try {
      setVerifying(true);
      setError(null);
      const res = await getCooperationStatus(identifier);
      const paid =
        res?.event?.cooperation_payment_status === "paid" ||
        res?.event?.cooperation_payment_status === "settlement";
      if (res?.event) {
        setSubmission((prev) =>
          prev
            ? {
                ...prev,
                event: res.event,
                ticket_categories: res.ticket_categories || prev.ticket_categories,
              }
            : null
        );
      }
      if (paid) {
        setStep(3);
      } else {
        setError(
          "Pembayaran belum berstatus Lunas. Selesaikan pembayaran di Midtrans atau gunakan Simulasi Sandbox."
        );
      }
    } catch (err: any) {
      setError(err.message || "Gagal memeriksa status pembayaran.");
    } finally {
      setVerifying(false);
    }
  };

  const handleSimulatePayment = async () => {
    const identifier = submission?.event?.id || submission?.invoice_code;
    if (!identifier) return;
    try {
      setVerifying(true);
      setError(null);
      const res = await simulateCooperationPayment(identifier);
      if (res?.event) {
        setSubmission((prev) =>
          prev
            ? {
                ...prev,
                event: res.event,
                ticket_categories: res.ticket_categories || prev.ticket_categories,
              }
            : null
        );
      }
      setStep(3);
      document.getElementById("form-kerjasama")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    } catch (err: any) {
      setError(err.message || "Gagal memproses simulasi pembayaran.");
    } finally {
      setVerifying(false);
    }
  };

  const handleResetSubmission = () => {
    setSubmission(null);
    setEventForm(INITIAL_EVENT_FORM);
    setTicketCategories([{ name: "Regular", price: "", stock: "" }]);
    setError(null);
    setStep(1);
  };

  const handleOpenWhatsApp = (packageName?: string) => {
    const phoneNumber = "6281234567890";
    const text = packageName
      ? `Halo Admin TixGoo, saya ingin berkonsultasi mengenai kerja sama event di TixGoo untuk pilihan: ${packageName}.`
      : `Halo Admin TixGoo, saya Penyelenggara Event ingin menanyakan kerja sama penjualan tiket di TixGoo.`;
    window.open(
      `https://wa.me/${phoneNumber}?text=${encodeURIComponent(text)}`,
      "_blank"
    );
  };

  const clientKey =
    submission?.client_key ||
    process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY ||
    "SB-Mid-client-L5k1x8Y4nQz0mP2v-DEMO";

  return (
    <div className="min-h-screen flex flex-col bg-white text-gray-700 font-sans selection:bg-[#111d5e] selection:text-white">
      <Navbar />

      <Script
        src="https://app.sandbox.midtrans.com/snap/snap.js"
        data-client-key={clientKey}
        strategy="lazyOnload"
      />

      <main className="flex-1 pb-20">
        {/* Header Hero */}
        <section className="relative overflow-hidden py-14 bg-gradient-to-b from-slate-50 to-white border-b border-gray-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#111d5e]/10 border border-[#111d5e]/20 text-[#111d5e] text-xs font-bold uppercase tracking-widest mb-5">
              <Handshake className="w-4 h-4 text-[#111d5e]" />
              <span>Program Kemitraan Event Organizer</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-gray-900 max-w-4xl mx-auto leading-tight">
              Ajukan & Jual Tiket Konsermu di{" "}
              <span className="text-[#111d5e]">Platform TixGoo</span>
            </h1>

            <p className="mt-4 text-sm sm:text-base text-gray-600 max-w-2xl mx-auto">
              Pilih paket durasi kerja sama, ajukan detail event lengkap beserta kategori tiket & stoknya, lalu selesaikan pembayaran melalui Midtrans. Admin akan meninjau dan mempublikasikan event Anda.
            </p>
          </div>
        </section>

        {/* Pricelist Grid */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-14">
          <div className="text-center mb-10 space-y-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900">
              Paket Kerja Sama & Pricelist
            </h2>
            <p className="text-sm text-gray-600">
              Setiap paket memiliki masa aktif dan cakupan yang berbeda sesuai kebutuhan acara Anda
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {packages.map((pkg) => {
              const isSelected = Number(pkg.id) === Number(selectedPackageId);
              return (
                <div
                  key={pkg.id}
                  className={`bg-white p-6 rounded-3xl border transition-all duration-300 flex flex-col justify-between space-y-5 relative group hover:-translate-y-1 ${
                    isSelected
                      ? "border-[#111d5e] ring-2 ring-[#111d5e]/15 shadow-md"
                      : "border-gray-200 shadow-xs hover:shadow-md hover:border-[#111d5e]/50"
                  }`}
                >
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-[#111d5e]/10 text-[#111d5e] border border-[#111d5e]/20">
                        {pkg.duration}
                      </span>
                      {isSelected && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#111d5e] text-white">
                          <Check className="w-3 h-3" /> Dipilih
                        </span>
                      )}
                    </div>

                    <div>
                      <h3 className="text-lg font-extrabold text-gray-900 group-hover:text-[#111d5e] transition-colors">
                        {pkg.name}
                      </h3>
                      <p className="text-[11px] font-semibold text-[#111d5e]/80 mt-0.5">
                        {pkg.validityNote}
                      </p>
                    </div>

                    <div>
                      <span className="text-2xl sm:text-3xl font-black text-[#111d5e]">
                        {formatRupiah(pkg.price)}
                      </span>
                    </div>

                    {/* Deskripsi Paket */}
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                      <p className="text-xs text-gray-700 leading-relaxed">
                        {pkg.description}
                      </p>
                    </div>

                    <ul className="pt-2 border-t border-gray-100 space-y-2 text-xs text-gray-700">
                      {pkg.highlights.map((feat, idx) => (
                        <li key={idx} className="flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleSelectPackageFromCard(Number(pkg.id))}
                      className={`w-full py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
                        isSelected
                          ? "bg-[#0c1543] text-white shadow-sm"
                          : "bg-[#111d5e] hover:bg-[#0c1543] text-white"
                      }`}
                    >
                      <span>{isSelected ? "Paket Dipilih — Isi Form" : "Pilih Paket Ini"}</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenWhatsApp(pkg.name)}
                      className="w-full py-2.5 rounded-xl font-semibold text-[11px] text-[#111d5e] hover:bg-slate-100 bg-slate-50 border border-slate-200 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      Tanya Admin via WhatsApp
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ============================================================== */}
        {/* FORM PENGAJUAN EVENT KERJA SAMA & PEMBAYARAN MIDTRANS          */}
        {/* ============================================================== */}
        <section
          id="form-kerjasama"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-14 scroll-mt-24"
        >
          {/* Stepper Bar */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-200 shadow-xs mb-6">
            <div className="grid grid-cols-3 gap-2 text-center">
              {[
                { num: 1, label: "1. Form Pengajuan & Kategori Tiket" },
                { num: 2, label: "2. Pembayaran Midtrans" },
                { num: 3, label: "3. Menunggu Publikasi Admin" },
              ].map((item) => {
                const isActive = step === item.num;
                const isPassed = step > item.num;
                return (
                  <div key={item.num} className="flex flex-col items-center">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black mb-1.5 ${
                        isPassed
                          ? "bg-emerald-600 text-white"
                          : isActive
                          ? "bg-[#111d5e] text-white ring-4 ring-[#111d5e]/15"
                          : "bg-gray-100 text-gray-400"
                      }`}
                    >
                      {isPassed ? <Check className="w-4 h-4 stroke-[3]" /> : item.num}
                    </div>
                    <span
                      className={`text-[11px] sm:text-xs ${
                        isActive
                          ? "font-extrabold text-[#111d5e]"
                          : isPassed
                          ? "font-bold text-emerald-700"
                          : "font-medium text-gray-400"
                      }`}
                    >
                      {item.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {error && (
            <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm flex items-center gap-3">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* STEP 1: FORM PENGAJUAN */}
          {step === 1 && (
            <form
              onSubmit={handleSubmitForm}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
            >
              <div className="lg:col-span-8 space-y-6">
                {/* 1. Paket Durasi Kerja Sama */}
                <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-xs space-y-4">
                  <div className="border-b border-gray-100 pb-3 flex items-center justify-between">
                    <h3 className="text-base sm:text-lg font-extrabold text-gray-900 flex items-center gap-2">
                      <Handshake className="w-5 h-5 text-[#111d5e]" />
                      Paket Durasi Kerja Sama
                    </h3>
                    <span className="text-xs font-semibold text-gray-400">
                      {loadingPackages ? "Memuat..." : `${packages.length} paket tersedia`}
                    </span>
                  </div>

                  <div className="relative" ref={packageDropdownRef}>
                    <label className="block text-xs font-bold text-gray-700 mb-2">
                      Pilih Paket Kerja Sama (Per Event / Durasi Bulan) *
                    </label>

                    <button
                      type="button"
                      aria-haspopup="listbox"
                      aria-expanded={packageDropdownOpen}
                      onClick={() => setPackageDropdownOpen((prev) => !prev)}
                      className={`w-full flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                        packageDropdownOpen
                          ? "bg-white border-[#111d5e] ring-2 ring-[#111d5e]/15 shadow-sm"
                          : "bg-slate-50/70 border-gray-200 hover:bg-white hover:border-[#111d5e]/50"
                      }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-[#111d5e] text-white flex items-center justify-center shrink-0 shadow-xs">
                          <Handshake className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-extrabold text-gray-900 truncate">
                              {selectedPackage?.name || "Pilih Paket Kerja Sama"}
                            </span>
                            {selectedPackage?.duration && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#111d5e]/10 text-[#111d5e] border border-[#111d5e]/20 shrink-0">
                                {selectedPackage.duration}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-gray-500 mt-0.5 truncate">
                            {selectedPackage?.validityNote}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-sm sm:text-base font-black text-[#111d5e] tabular-nums">
                          {formatRupiah(selectedPackage?.price || 0)}
                        </span>
                        <div
                          className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
                            packageDropdownOpen
                              ? "bg-[#111d5e] text-white"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          <ChevronDown
                            className={`w-4 h-4 transition-transform duration-200 ${
                              packageDropdownOpen ? "rotate-180" : ""
                            }`}
                          />
                        </div>
                      </div>
                    </button>

                    {/* Custom Dropdown Panel */}
                    {packageDropdownOpen && (
                      <div
                        role="listbox"
                        aria-label="Daftar Paket Kerja Sama"
                        className="absolute left-0 right-0 mt-2 z-30 bg-white rounded-2xl border border-gray-200 shadow-xl overflow-hidden divide-y divide-gray-100"
                      >
                        {packages.map((pkg) => {
                          const isSelected = Number(pkg.id) === Number(selectedPackageId);
                          return (
                            <button
                              key={pkg.id}
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              onClick={() => {
                                setSelectedPackageId(Number(pkg.id));
                                setPackageDropdownOpen(false);
                              }}
                              className={`w-full px-4 py-3.5 text-left flex items-start justify-between gap-4 transition-colors cursor-pointer ${
                                isSelected
                                  ? "bg-[#111d5e]/[0.05]"
                                  : "bg-white hover:bg-slate-50"
                              }`}
                            >
                              <div className="min-w-0 space-y-1 flex-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span
                                    className={`text-sm font-extrabold ${
                                      isSelected ? "text-[#111d5e]" : "text-gray-900"
                                    }`}
                                  >
                                    {pkg.name}
                                  </span>
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#111d5e]/10 text-[#111d5e] border border-[#111d5e]/20">
                                    {pkg.duration}
                                  </span>
                                </div>
                                <p className="text-xs text-gray-500 leading-relaxed line-clamp-2">
                                  {pkg.description}
                                </p>
                              </div>

                              <div className="flex items-center gap-2.5 shrink-0 pt-0.5">
                                <span className="text-sm font-black text-[#111d5e] tabular-nums">
                                  {formatRupiah(pkg.price)}
                                </span>
                                {isSelected ? (
                                  <span className="w-5 h-5 rounded-full bg-[#111d5e] text-white flex items-center justify-center">
                                    <Check className="w-3 h-3 stroke-[3]" />
                                  </span>
                                ) : (
                                  <span className="w-5 h-5 rounded-full border border-gray-300 bg-white" />
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {selectedPackage && (
                      <p className="mt-2.5 text-xs text-gray-600 bg-slate-50 border border-slate-200 rounded-xl p-3 leading-relaxed">
                        <strong className="text-[#111d5e]">{selectedPackage.name}:</strong>{" "}
                        {selectedPackage.description}
                      </p>
                    )}
                  </div>
                </div>

                {/* 2. Data Penyelenggara / EO */}
                <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-xs space-y-4">
                  <div className="border-b border-gray-100 pb-3">
                    <h3 className="text-base sm:text-lg font-extrabold text-gray-900 flex items-center gap-2">
                      <Building2 className="w-5 h-5 text-[#111d5e]" />
                      Data Penyelenggara (Event Organizer)
                    </h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Data EO akan tercatat sebagai organizer event Anda di dashboard Admin.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Nama PIC / Penanggung Jawab *
                      </label>
                      <input
                        type="text"
                        required
                        value={organizerForm.organizer_name}
                        onChange={(e) =>
                          setOrganizerForm({ ...organizerForm, organizer_name: e.target.value })
                        }
                        placeholder="Contoh: Raka Pratama"
                        className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111d5e]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Nama Perusahaan / EO / Komunitas *
                      </label>
                      <input
                        type="text"
                        required
                        value={organizerForm.company_name}
                        onChange={(e) =>
                          setOrganizerForm({ ...organizerForm, company_name: e.target.value })
                        }
                        placeholder="Contoh: PT Nada Kreasi"
                        className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111d5e]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Email Penyelenggara *
                      </label>
                      <input
                        type="email"
                        required
                        value={organizerForm.organizer_email}
                        onChange={(e) =>
                          setOrganizerForm({ ...organizerForm, organizer_email: e.target.value })
                        }
                        placeholder="eo@email.com"
                        className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111d5e]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Nomor WhatsApp *
                      </label>
                      <input
                        type="tel"
                        required
                        value={organizerForm.organizer_phone}
                        onChange={(e) =>
                          setOrganizerForm({ ...organizerForm, organizer_phone: e.target.value })
                        }
                        placeholder="08xxxxxxxxxx"
                        className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111d5e]"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Alamat Kantor / Domisili
                      </label>
                      <input
                        type="text"
                        value={organizerForm.organizer_address}
                        onChange={(e) =>
                          setOrganizerForm({
                            ...organizerForm,
                            organizer_address: e.target.value,
                          })
                        }
                        placeholder="Alamat singkat penyelenggara (opsional)"
                        className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111d5e]"
                      />
                    </div>
                  </div>
                </div>

                {/* 3. Detail Event (Sama seperti Tambah Event di Admin) */}
                <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-xs space-y-4">
                  <div className="border-b border-gray-100 pb-3">
                    <h3 className="text-base sm:text-lg font-extrabold text-gray-900 flex items-center gap-2">
                      <CalendarDays className="w-5 h-5 text-[#111d5e]" />
                      Detail Event yang Diajukan
                    </h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Informasi event ini akan langsung masuk ke menu Event Admin untuk ditinjau & dipublikasikan.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Nama event *
                      </label>
                      <input
                        type="text"
                        required
                        value={eventForm.name}
                        onChange={(e) => setEventForm({ ...eventForm, name: e.target.value })}
                        placeholder="Contoh: Soundfest Jakarta 2026"
                        className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111d5e]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Kota *
                      </label>
                      <input
                        type="text"
                        required
                        value={eventForm.city}
                        onChange={(e) => setEventForm({ ...eventForm, city: e.target.value })}
                        placeholder="Contoh: Jakarta"
                        className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111d5e]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Venue *
                      </label>
                      <input
                        type="text"
                        required
                        value={eventForm.venue}
                        onChange={(e) => setEventForm({ ...eventForm, venue: e.target.value })}
                        placeholder="Contoh: GBK Senayan"
                        className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111d5e]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Kapasitas
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={eventForm.capacity}
                        onChange={(e) => setEventForm({ ...eventForm, capacity: e.target.value })}
                        placeholder="Contoh: 5000"
                        className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111d5e]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Tanggal *
                      </label>
                      <input
                        type="date"
                        required
                        value={eventForm.event_date}
                        onChange={(e) =>
                          setEventForm({ ...eventForm, event_date: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111d5e]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Waktu
                      </label>
                      <input
                        type="time"
                        value={eventForm.event_time}
                        onChange={(e) =>
                          setEventForm({ ...eventForm, event_time: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111d5e]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Genre musik
                      </label>
                      <input
                        type="text"
                        value={eventForm.genre}
                        onChange={(e) => setEventForm({ ...eventForm, genre: e.target.value })}
                        placeholder="Pop, Rock, Jazz, Indie, EDM..."
                        className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111d5e]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        URL poster
                      </label>
                      <input
                        type="url"
                        value={eventForm.poster}
                        onChange={(e) => setEventForm({ ...eventForm, poster: e.target.value })}
                        placeholder="https://..."
                        className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111d5e]"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Deskripsi
                      </label>
                      <textarea
                        rows={3}
                        value={eventForm.description}
                        onChange={(e) =>
                          setEventForm({ ...eventForm, description: e.target.value })
                        }
                        placeholder="Ceritakan konsep konser, line-up bintang tamu, dan informasi penting untuk penonton..."
                        className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#111d5e] resize-none"
                      />
                    </div>
                  </div>
                </div>

                {/* 4. Kategori Tiket & Stok */}
                <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-xs space-y-4">
                  <div className="border-b border-gray-100 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base sm:text-lg font-extrabold text-gray-900 flex items-center gap-2">
                        <Ticket className="w-5 h-5 text-[#111d5e]" />
                        Kategori Tiket & Stok
                      </h3>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Tambahkan kategori tiket (Reguler, VIP, Festival, dll.) beserta harga dan jumlah stoknya.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddCategory}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#111d5e]/10 text-[#111d5e] hover:bg-[#111d5e]/15 border border-[#111d5e]/20 transition-colors cursor-pointer self-start"
                    >
                      <Plus className="w-4 h-4" />
                      Tambah Kategori
                    </button>
                  </div>

                  <div className="space-y-3">
                    {ticketCategories.map((cat, idx) => (
                      <div
                        key={idx}
                        className="p-4 rounded-2xl bg-gray-50 border border-gray-200 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
                      >
                        <div className="sm:col-span-5">
                          <label className="block text-[11px] font-bold text-gray-700 mb-1">
                            Nama Kategori *
                          </label>
                          <input
                            type="text"
                            required
                            value={cat.name}
                            onChange={(e) => handleCategoryChange(idx, "name", e.target.value)}
                            placeholder="Contoh: VIP Standing"
                            className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#111d5e]"
                          />
                        </div>

                        <div className="sm:col-span-4">
                          <label className="block text-[11px] font-bold text-gray-700 mb-1">
                            Harga Tiket (Rp) *
                          </label>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-gray-400">
                              Rp
                            </span>
                            <input
                              type="text"
                              inputMode="numeric"
                              required
                              value={
                                cat.price
                                  ? Number(cat.price).toLocaleString("id-ID")
                                  : ""
                              }
                              onChange={(e) => handleCategoryChange(idx, "price", e.target.value)}
                              placeholder="250.000"
                              className="w-full pl-9 pr-3 py-2 bg-white border border-gray-200 rounded-xl text-sm text-gray-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#111d5e]"
                            />
                          </div>
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-bold text-gray-700 mb-1">
                            Stok *
                          </label>
                          <input
                            type="number"
                            min={1}
                            required
                            value={cat.stock}
                            onChange={(e) => handleCategoryChange(idx, "stock", e.target.value)}
                            placeholder="100"
                            className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-sm text-gray-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#111d5e]"
                          />
                        </div>

                        <div className="sm:col-span-1 flex justify-end">
                          <button
                            type="button"
                            onClick={() => handleRemoveCategory(idx)}
                            disabled={ticketCategories.length <= 1}
                            title="Hapus kategori"
                            className="w-9 h-9 rounded-xl bg-white border border-gray-200 text-rose-500 hover:bg-rose-50 flex items-center justify-center disabled:opacity-40 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Sticky Summary Sidebar + Info Kontak Kerja Sama */}
              <div className="lg:col-span-4 lg:sticky lg:top-24 space-y-5">
                <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm space-y-5">
                  <h3 className="text-base font-extrabold text-gray-900 border-b border-gray-100 pb-3">
                    Ringkasan Pengajuan Kerja Sama
                  </h3>

                  <div className="space-y-3 text-xs">
                    <div className="flex justify-between gap-3">
                      <span className="text-gray-500">Paket Pilihan</span>
                      <span className="font-bold text-gray-900 text-right">
                        {selectedPackage?.name}
                      </span>
                    </div>
                    <div className="flex justify-between gap-3">
                      <span className="text-gray-500">Durasi / Masa Aktif</span>
                      <span className="font-bold text-[#111d5e] text-right">
                        {selectedPackage?.duration}
                      </span>
                    </div>
                    <div className="flex justify-between gap-3">
                      <span className="text-gray-500">Kategori Tiket</span>
                      <span className="font-bold text-gray-900 text-right">
                        {ticketCategories.length} Kategori ({totalTicketStock} stok)
                      </span>
                    </div>
                  </div>

                  <div className="border-t border-gray-100 pt-4 flex items-center justify-between">
                    <span className="text-sm font-bold text-gray-800">Biaya Paket</span>
                    <span className="text-xl font-black text-[#111d5e]">
                      {formatRupiah(selectedPackage?.price || 0)}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-[11px] text-gray-600 leading-relaxed">
                    Setelah dikirim, data event akan masuk ke daftar Admin (status{" "}
                    <strong className="text-gray-800">Draft</strong>). Selesaikan pembayaran melalui Midtrans agar Admin dapat segera meninjau dan mempublikasikan event Anda.
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3.5 rounded-xl bg-[#111d5e] hover:bg-[#0c1543] text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 transition-all disabled:opacity-50 cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Mengirim Pengajuan...</span>
                      </>
                    ) : (
                      <>
                        <span>Kirim Pengajuan & Lanjut Bayar</span>
                        <ChevronRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* STEP 2: PEMBAYARAN MIDTRANS SANDBOX */}
          {step === 2 && submission && (
            <div className="max-w-2xl mx-auto">
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-200 shadow-sm space-y-6 text-center">
                <div className="w-14 h-14 rounded-2xl bg-[#111d5e]/10 border border-[#111d5e]/20 flex items-center justify-center text-[#111d5e] mx-auto">
                  <CreditCard className="w-7 h-7" />
                </div>

                <div className="space-y-1.5">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Pengajuan Event Berhasil Terkirim ke Admin
                  </span>
                  <h2 className="text-xl sm:text-2xl font-black text-gray-900 pt-1">
                    Selesaikan Pembayaran Paket Kerja Sama
                  </h2>
                  <p className="text-xs text-gray-500">
                    Invoice{" "}
                    <strong className="text-gray-800">{submission.invoice_code}</strong> untuk
                    event <strong className="text-gray-800">{submission.event.name}</strong> siap
                    dibayar via Midtrans Snap Gateway.
                  </p>
                </div>

                <div className="p-5 rounded-2xl bg-[#111d5e]/5 border border-[#111d5e]/20 max-w-sm mx-auto">
                  <span className="text-[11px] font-bold text-gray-500 block">
                    TOTAL TAGIHAN KERJA SAMA
                  </span>
                  <span className="text-2xl sm:text-3xl font-black text-[#111d5e] block mt-1">
                    {formatRupiah(
                      submission.event.cooperation_price || selectedPackage?.price || 0
                    )}
                  </span>
                  <span className="text-xs text-gray-600 block mt-1">
                    {submission.event.cooperation_package_name || selectedPackage?.name} (
                    {submission.event.cooperation_duration || selectedPackage?.duration})
                  </span>
                </div>

                <div className="space-y-3 text-left bg-gray-50 p-4 sm:p-5 rounded-2xl border border-gray-200/80">
                  <span className="text-xs font-black text-gray-800 block">
                    Metode Pembayaran Tersedia (Midtrans Sandbox):
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-[11px] font-bold text-gray-700">
                    <div className="p-2.5 rounded-xl bg-white border border-gray-200">
                      QRIS Instan
                    </div>
                    <div className="p-2.5 rounded-xl bg-white border border-gray-200">
                      BCA / Mandiri VA
                    </div>
                    <div className="p-2.5 rounded-xl bg-white border border-gray-200">
                      BNI / BRI VA
                    </div>
                    <div className="p-2.5 rounded-xl bg-white border border-gray-200">
                      Kartu Kredit Demo
                    </div>
                  </div>
                </div>

                <div className="space-y-3 pt-1">
                  <button
                    type="button"
                    onClick={handleOpenMidtransSnap}
                    disabled={verifying}
                    className="w-full py-4 rounded-2xl font-black text-sm bg-[#111d5e] hover:bg-[#0c1543] text-white shadow-lg flex items-center justify-center gap-2 transition-all disabled:opacity-50 cursor-pointer"
                  >
                    <Lock className="w-4 h-4" />
                    <span>Buka Pembayaran Midtrans Snap</span>
                  </button>

                  <div className="pt-4 border-t border-gray-100 space-y-2.5">
                    <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block">
                      Mode Pengujian / Demonstrasi UKK:
                    </span>
                    <button
                      type="button"
                      onClick={handleSimulatePayment}
                      disabled={verifying}
                      className="w-full py-3 rounded-2xl font-bold text-xs bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm flex items-center justify-center gap-2 transition-all disabled:opacity-50 cursor-pointer"
                    >
                      {verifying ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Memverifikasi Pembayaran...</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Simulasikan Pembayaran Berhasil (Sandbox Simulator)</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleCheckPaymentStatus}
                      disabled={verifying}
                      className="inline-flex items-center justify-center gap-1.5 text-xs font-bold text-[#111d5e] hover:underline py-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Cek Status Pembayaran Midtrans</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: TERKIRIM & SUDAH BAYAR -> MENUNGGU PUBLIKASI ADMIN */}
          {step === 3 && submission && (
            <div className="max-w-3xl mx-auto">
              <div className="bg-white rounded-3xl border border-gray-200 shadow-sm p-6 sm:p-10 text-center space-y-6">
                <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                  <Sparkles className="w-8 h-8" />
                </div>

                <div className="space-y-2">
                  <p className="text-sm font-bold text-emerald-700">
                    Pembayaran Kerja Sama Lunas & Terverifikasi
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-black text-gray-900">
                    Pengajuan Event Anda Siap Ditinjau Admin!
                  </h2>
                  <p className="text-sm text-gray-600 max-w-lg mx-auto">
                    Data event <strong className="text-gray-900">{submission.event.name}</strong>{" "}
                    beserta {submission.ticket_categories.length} kategori tiket sudah masuk ke
                    dashboard Admin dengan status pembayaran <strong>Lunas</strong>. Admin akan
                    meninjau dan mempublikasikan event Anda.
                  </p>
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-4 gap-4 p-5 rounded-2xl bg-gray-50 border border-gray-200 text-left">
                  <div>
                    <dt className="text-[11px] text-gray-500">No. Invoice</dt>
                    <dd className="text-xs font-bold text-gray-900 mt-0.5 break-all">
                      {submission.invoice_code}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-gray-500">Paket Kerja Sama</dt>
                    <dd className="text-xs font-bold text-gray-900 mt-0.5">
                      {submission.event.cooperation_package_name} (
                      {submission.event.cooperation_duration})
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-gray-500">Status Pembayaran</dt>
                    <dd className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      Sudah Bayar (Lunas)
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-gray-500">Status Event</dt>
                    <dd className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-bold text-amber-700">
                      <Clock className="w-3.5 h-3.5" />
                      Draft (Menunggu Admin)
                    </dd>
                  </div>
                </dl>

                <div className="p-5 rounded-2xl bg-white border border-gray-200 text-left space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
                    <div>
                      <h3 className="font-extrabold text-gray-900 text-base">
                        {submission.event.name}
                      </h3>
                      <p className="text-xs text-gray-500">
                        {submission.event.venue}, {submission.event.city} ·{" "}
                        {formatDate(submission.event.event_date)}
                      </p>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-bold text-gray-700 mb-2">
                      Kategori Tiket Terdaftar:
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {submission.ticket_categories.map((cat) => (
                        <div
                          key={cat.id}
                          className="flex items-center justify-between px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-xs"
                        >
                          <span className="font-bold text-gray-900">{cat.name}</span>
                          <span className="text-gray-600">
                            {formatRupiah(cat.price)} · Stok {cat.stock}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleResetSubmission}
                    className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#111d5e] hover:bg-[#0c1543] text-white text-sm font-bold cursor-pointer transition-colors"
                  >
                    Ajukan Event Lainnya
                  </button>
                  <Link
                    href="/"
                    className="w-full sm:w-auto px-6 py-3 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 text-sm font-bold transition-colors text-center"
                  >
                    Kembali ke Beranda
                  </Link>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Workflow Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-20">
          <div className="p-8 sm:p-12 rounded-3xl border border-gray-200 bg-gray-50/50 space-y-8">
            <div className="text-center space-y-2">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900">
                Alur Kerja Sama Penyelenggara Event
              </h2>
              <p className="text-xs sm:text-sm text-gray-600">
                Proses cepat dan terintegrasi dari pengajuan hingga tiket siap dijual
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-4">
              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-3">
                <div className="w-10 h-10 rounded-xl bg-[#111d5e]/10 border border-[#111d5e]/20 text-[#111d5e] font-extrabold flex items-center justify-center text-base">
                  1
                </div>
                <h3 className="font-bold text-gray-900 text-sm">Pilih Paket Durasi</h3>
                <p className="text-xs text-gray-600 leading-relaxed">
                  Pilih paket kerja sama per event atau durasi bulanan sesuai jadwal acaramu.
                </p>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-3">
                <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-200 text-teal-700 font-extrabold flex items-center justify-center text-base">
                  2
                </div>
                <h3 className="font-bold text-gray-900 text-sm">Isi Form Event & Tiket</h3>
                <p className="text-xs text-gray-600 leading-relaxed">
                  Lengkapi data EO, detail konser, serta kategori tiket dan stoknya langsung.
                </p>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 font-extrabold flex items-center justify-center text-base">
                  3
                </div>
                <h3 className="font-bold text-gray-900 text-sm">Bayar via Midtrans</h3>
                <p className="text-xs text-gray-600 leading-relaxed">
                  Selesaikan pembayaran paket kerja sama secara instan lewat Midtrans Snap.
                </p>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-extrabold flex items-center justify-center text-base">
                  4
                </div>
                <h3 className="font-bold text-gray-900 text-sm">Publikasi Oleh Admin</h3>
                <p className="text-xs text-gray-600 leading-relaxed">
                  Admin memeriksa status pembayaran dan mempublikasikan event agar siap dibeli user.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
