"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Script from "next/script";
import { useRouter } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import PartnershipForm from "@/components/partnership/PartnershipForm";
import useAuth from "@/hooks/useAuth";
import { getPackages, type CooperationPackage } from "@/services/packageService";
import { resolveBannerImageUrl } from "@/services/bannerService";
import {
  getMyPartnerships,
  getPartnershipPaymentStatus,
  recreatePartnershipPayment,
  resubmitPartnership,
  simulatePartnershipPayment,
  type CreatePartnershipPayload,
  type PartnershipPaymentStatus,
  type PartnershipStatus,
  type PartnershipSubmission,
} from "@/services/partnershipService";
import { formatDate, formatRupiah, formatTime } from "@/lib/utils";
import {
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  CreditCard,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  MapPin,
  MessageSquare,
  Pencil,
  Plus,
  RefreshCw,
  Ticket,
  AlertTriangle,
  XCircle,
  ClipboardList,
} from "lucide-react";

type SnapWindow = Window & {
  snap?: {
    pay: (
      token: string,
      callbacks?: {
        onSuccess?: (result: unknown) => void;
        onPending?: (result: unknown) => void;
        onError?: (result: unknown) => void;
        onClose?: () => void;
      }
    ) => void;
  };
};

const STATUS_META: Record<
  PartnershipStatus,
  { label: string; badgeClass: string; dotClass: string }
> = {
  pending: {
    label: "Pending · Menunggu Review Admin",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
    dotClass: "bg-amber-500",
  },
  revision_requested: {
    label: "Perlu Revisi",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
    dotClass: "bg-blue-600",
  },
  approved: {
    label: "Disetujui Admin",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dotClass: "bg-emerald-500",
  },
  rejected: {
    label: "Ditolak",
    badgeClass: "bg-red-50 text-red-700 border-red-200",
    dotClass: "bg-red-500",
  },
};

const PAYMENT_META: Record<
  PartnershipPaymentStatus,
  { label: string; badgeClass: string }
> = {
  not_required: {
    label: "Menunggu Review",
    badgeClass: "bg-gray-100 text-gray-600 border-gray-200",
  },
  unpaid: {
    label: "Belum Dibayar",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
  },
  paid: {
    label: "Sudah Dibayar (Lunas)",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  failed: {
    label: "Pembayaran Gagal",
    badgeClass: "bg-red-50 text-red-700 border-red-200",
  },
  expired: {
    label: "Kedaluwarsa",
    badgeClass: "bg-red-50 text-red-700 border-red-200",
  },
};

const DEFAULT_PACKAGES: CooperationPackage[] = [
  { id: 1, name: "1 Bulan", duration: "1 Bulan", price: 1000000, includes_banner: false },
  { id: 2, name: "3 Bulan", duration: "3 Bulan", price: 2500000, includes_banner: true },
  { id: 3, name: "6 Bulan", duration: "6 Bulan", price: 4500000, includes_banner: true },
  { id: 4, name: "Per Event", duration: "Per Event", price: 750000, includes_banner: false },
];

function SubmissionProgressStepper({
  status,
  paymentStatus,
  eventStatus,
  hasBanner,
}: {
  status: PartnershipStatus;
  paymentStatus: PartnershipPaymentStatus;
  eventStatus?: string | null;
  hasBanner?: boolean;
}) {
  const isPaid = paymentStatus === "paid";
  const isPublished = status === "approved" && isPaid && eventStatus === "published";

  const steps = [
    {
      label: "Pengajuan Dikirim",
      state: "done" as const,
    },
    {
      label:
        status === "revision_requested"
          ? "Revisi Diminta"
          : status === "rejected"
          ? "Ditolak Admin"
          : "Review Admin",
      state:
        status === "approved"
          ? ("done" as const)
          : status === "rejected"
          ? ("error" as const)
          : status === "revision_requested"
          ? ("warning" as const)
          : ("active" as const),
    },
    {
      label: "Pembayaran Paket",
      state:
        status !== "approved"
          ? ("upcoming" as const)
          : isPaid
          ? ("done" as const)
          : paymentStatus === "failed" || paymentStatus === "expired"
          ? ("error" as const)
          : ("active" as const),
    },
    {
      label: hasBanner ? "Event & Banner Tayang" : "Event Dipublikasikan",
      state: isPublished
        ? ("done" as const)
        : isPaid
        ? ("active" as const)
        : ("upcoming" as const),
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-gray-100">
      {steps.map((step, idx) => {
        const badgeStyle =
          step.state === "done"
            ? "bg-emerald-50 border-emerald-200 text-emerald-700"
            : step.state === "active"
            ? "bg-[#111d5e] border-[#111d5e] text-white"
            : step.state === "warning"
            ? "bg-amber-50 border-amber-200 text-amber-700"
            : step.state === "error"
            ? "bg-red-50 border-red-200 text-red-700"
            : "bg-gray-50 border-gray-200 text-gray-400";

        return (
          <div key={step.label} className="flex items-center gap-2.5">
            <div
              className={`w-7 h-7 rounded-full border flex items-center justify-center text-xs font-bold shrink-0 ${badgeStyle}`}
            >
              {step.state === "done" ? <Check className="w-3.5 h-3.5" /> : idx + 1}
            </div>
            <span
              className={`text-xs font-semibold leading-tight ${
                step.state === "upcoming" ? "text-gray-400" : "text-gray-800"
              }`}
            >
              {step.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export default function KerjasamaStatusPage() {
  const router = useRouter();
  const { isAuthenticated, loading: authLoading } = useAuth();

  const [submissions, setSubmissions] = useState<PartnershipSubmission[]>([]);
  const [packages, setPackages] = useState<CooperationPackage[]>(DEFAULT_PACKAGES);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [resubmitting, setResubmitting] = useState(false);
  const [payingId, setPayingId] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login?redirect=/kerjasama/status");
    }
  }, [authLoading, isAuthenticated, router]);

  const loadSubmissions = useCallback(async () => {
    const [myList, pkgList] = await Promise.all([
      getMyPartnerships(),
      getPackages().catch(() => []),
    ]);
    return { myList, pkgList };
  }, []);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const { myList, pkgList } = await loadSubmissions();
      setSubmissions(myList);
      if (Array.isArray(pkgList) && pkgList.length > 0) {
        setPackages(pkgList);
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal memuat data pengajuan kerja sama"
      );
    } finally {
      setLoading(false);
    }
  }, [loadSubmissions]);

  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    loadSubmissions()
      .then(({ myList, pkgList }) => {
        if (cancelled) return;
        setSubmissions(myList);
        if (Array.isArray(pkgList) && pkgList.length > 0) {
          setPackages(pkgList);
        }
        setError(null);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Gagal memuat data pengajuan kerja sama"
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, loadSubmissions]);

  const handleResubmit = async (
    id: string,
    payload: CreatePartnershipPayload
  ) => {
    setResubmitting(true);
    try {
      await resubmitPartnership(id, payload);
      setEditingId(null);
      await fetchData();
    } finally {
      setResubmitting(false);
    }
  };

  const handleVerifyPaymentRealtime = async (id: string) => {
    setPayingId(id);
    setError(null);
    setStatusMsg(null);
    try {
      const updated = await getPartnershipPaymentStatus(id);
      setSubmissions((prev) =>
        prev.map((s) => (s.id === id ? updated : s))
      );
      if (updated.payment_status === "paid") {
        setStatusMsg(
          updated.banner_id
            ? `Pembayaran lunas! Event "${updated.event_name}" dan banner iklan homepage otomatis dipublikasikan.`
            : `Pembayaran lunas! Event "${updated.event_name}" otomatis dipublikasikan di TixGoo.`
        );
      } else {
        setStatusMsg(
          "Pembayaran belum tercatat lunas. Selesaikan pembayaran di Midtrans lalu cek kembali."
        );
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Gagal memverifikasi status pembayaran"
      );
    } finally {
      setPayingId(null);
    }
  };

  const handleSimulateSandboxPay = async (item: PartnershipSubmission) => {
    setPayingId(item.id);
    setError(null);
    setStatusMsg(null);
    try {
      const updated = await simulatePartnershipPayment(item.id);
      setSubmissions((prev) =>
        prev.map((s) => (s.id === item.id ? updated : s))
      );
      setStatusMsg(
        updated.banner_id
          ? `Pembayaran ${item.invoice_code} berhasil! Event "${item.event_name}" dan banner iklan otomatis tayang.`
          : `Pembayaran ${item.invoice_code} berhasil! Event "${item.event_name}" otomatis dipublikasikan.`
      );
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Gagal memproses simulasi pembayaran"
      );
    } finally {
      setPayingId(null);
    }
  };

  const handlePayWithMidtrans = async (item: PartnershipSubmission) => {
    setError(null);
    setStatusMsg(null);

    let snapToken = item.snap_token;
    if (!snapToken || item.payment_status === "expired" || item.payment_status === "failed") {
      setPayingId(item.id);
      try {
        const refreshed = await recreatePartnershipPayment(item.id);
        snapToken = refreshed.snap_token;
        setSubmissions((prev) =>
          prev.map((s) => (s.id === item.id ? refreshed : s))
        );
      } catch (err: unknown) {
        setError(
          err instanceof Error ? err.message : "Gagal menyiapkan token Midtrans"
        );
        setPayingId(null);
        return;
      } finally {
        setPayingId(null);
      }
    }

    if (!snapToken) {
      setError("Token pembayaran Midtrans belum tersedia.");
      return;
    }

    if (snapToken.startsWith("DEMO-SNAP-")) {
      const ok = confirm(
        "Token Midtrans Sandbox sedang dalam mode demo lokal.\n\nLanjutkan simulasi pembayaran lunas sekarang agar event langsung terpublikasi otomatis?"
      );
      if (ok) {
        await handleSimulateSandboxPay(item);
      }
      return;
    }

    const win = typeof window !== "undefined" ? (window as SnapWindow) : null;
    if (win?.snap) {
      win.snap.pay(snapToken, {
        onSuccess: async () => {
          await handleVerifyPaymentRealtime(item.id);
        },
        onPending: async () => {
          await handleVerifyPaymentRealtime(item.id);
        },
        onError: () => {
          setError("Pembayaran gagal atau dibatalkan oleh Midtrans.");
        },
        onClose: () => {
          handleVerifyPaymentRealtime(item.id);
        },
      });
    } else {
      setError(
        "Popup Midtrans Snap belum siap. Silakan muat ulang halaman atau coba beberapa saat lagi."
      );
    }
  };

  const handleOpenWhatsApp = (sub: PartnershipSubmission) => {
    const phoneNumber = "6281234567890";
    const text = `Halo Admin TixGoo, saya ingin menanyakan perkembangan pengajuan kerja sama ${sub.submission_code} untuk event "${sub.event_name}".`;
    window.open(
      `https://wa.me/${phoneNumber}?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  if (authLoading || (!isAuthenticated && loading)) {
    return (
      <div className="min-h-screen flex flex-col bg-white text-gray-900">
        <Navbar />
        <div className="flex-1 flex items-center justify-center py-20 text-sm text-gray-500">
          Memuat halaman pemantauan...
        </div>
        <Footer />
      </div>
    );
  }

  if (!isAuthenticated) return null;

  const filtered =
    statusFilter === "all"
      ? submissions
      : submissions.filter((s) => s.status === statusFilter);

  const counts = {
    all: submissions.length,
    pending: submissions.filter((s) => s.status === "pending").length,
    revision_requested: submissions.filter((s) => s.status === "revision_requested")
      .length,
    approved: submissions.filter((s) => s.status === "approved").length,
    rejected: submissions.filter((s) => s.status === "rejected").length,
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-gray-900 font-sans selection:bg-blue-100 selection:text-blue-900">
      <Script
        src="https://app.sandbox.midtrans.com/snap/snap.js"
        data-client-key={
          process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY ||
          "SB-Mid-client-L5k1x8Y4nQz0mP2v-DEMO"
        }
        strategy="lazyOnload"
      />
      <Navbar />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-gray-100">
          <div className="space-y-1">
            <Link
              href="/kerjasama"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-[#111d5e] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Kembali ke Halaman Kerja Sama
            </Link>
            <h1 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight">
              Pantau Perkembangan Pengajuan Event
            </h1>
            <p className="text-sm text-gray-600">
              Cek status review Admin, selesaikan pembayaran Midtrans setelah disetujui, dan pantau
              event yang sudah tayang.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={fetchData}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-gray-300 bg-white text-xs font-bold text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Muat Ulang
            </button>
            <Link
              href="/kerjasama#form-pengajuan"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#111d5e] hover:bg-[#0c1543] text-white text-xs font-bold transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4" />
              Ajukan Event Baru
            </Link>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: "all", label: `Semua (${counts.all})` },
            { id: "pending", label: `Pending (${counts.pending})` },
            {
              id: "revision_requested",
              label: `Perlu Revisi (${counts.revision_requested})`,
            },
            { id: "approved", label: `Disetujui (${counts.approved})` },
            { id: "rejected", label: `Ditolak (${counts.rejected})` },
          ].map((f) => {
            const active = statusFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`px-4 py-2 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                  active
                    ? "bg-[#111d5e] text-white border-[#111d5e]"
                    : "bg-white text-gray-700 border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}

        {statusMsg && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center justify-between gap-3">
            <span>{statusMsg}</span>
            <button
              type="button"
              onClick={() => setStatusMsg(null)}
              className="text-xs font-bold hover:underline shrink-0 cursor-pointer"
            >
              Tutup
            </button>
          </div>
        )}

        {loading ? (
          <div className="space-y-4">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-48 rounded-2xl bg-gray-100 animate-pulse"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-12 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-blue-50 border border-blue-100 text-[#111d5e] flex items-center justify-center mx-auto">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div className="space-y-1 max-w-md mx-auto">
              <h2 className="text-base font-bold text-gray-900">
                Belum Ada Pengajuan pada Filter Ini
              </h2>
              <p className="text-xs text-gray-600">
                Ajukan event pertama Anda di halaman Kerja Sama untuk mulai berkolaborasi dengan
                TixGoo.
              </p>
            </div>
            <Link
              href="/kerjasama#form-pengajuan"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-bold text-white bg-[#111d5e] hover:bg-[#0c1543] transition-colors"
            >
              <Plus className="w-4 h-4" />
              Buat Pengajuan Sekarang
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {filtered.map((item) => {
              const meta = STATUS_META[item.status] || STATUS_META.pending;
              const payMeta =
                PAYMENT_META[item.payment_status] || PAYMENT_META.not_required;
              const isExpanded = expandedId === item.id;
              const isEditing = editingId === item.id;
              const isPaying = payingId === item.id;
              const hasBanner = Boolean(item.banner_image);

              return (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-5"
                >
                  {/* Top Summary */}
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-mono font-bold text-[#111d5e] bg-blue-50 border border-blue-100 px-2.5 py-0.5 rounded-md">
                          {item.submission_code}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-bold border ${meta.badgeClass}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`} />
                          {meta.label}
                        </span>
                        {item.status === "approved" && (
                          <span
                            className={`inline-flex items-center gap-1 px-3 py-0.5 rounded-full text-xs font-bold border ${payMeta.badgeClass}`}
                          >
                            <CreditCard className="w-3 h-3" />
                            {payMeta.label}
                          </span>
                        )}
                        {item.revision_count > 0 && (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-gray-100 text-gray-600">
                            Revisi ke-{item.revision_count}
                          </span>
                        )}
                      </div>

                      <h2 className="text-lg sm:text-xl font-bold text-gray-900">
                        {item.event_name}
                      </h2>

                      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-gray-600">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-gray-400" />
                          {formatDate(item.event_date)}
                          {item.event_time ? ` · ${formatTime(item.event_time)} WIB` : ""}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-gray-400" />
                          {item.event_venue}, {item.event_city}
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[#111d5e]">
                          <Ticket className="w-3.5 h-3.5" />
                          {item.package_name} ({formatRupiah(item.package_price)})
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {item.status === "revision_requested" && (
                        <button
                          type="button"
                          onClick={() => setEditingId(isEditing ? null : item.id)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold text-white bg-[#111d5e] hover:bg-[#0c1543] transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          {isEditing ? "Tutup Form Revisi" : "Perbaiki & Kirim Ulang"}
                        </button>
                      )}

                      {item.status === "approved" &&
                        item.payment_status === "paid" &&
                        item.event_id &&
                        item.event_status === "published" && (
                          <Link
                            href={`/events/${item.event_id}`}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold text-white bg-[#111d5e] hover:bg-[#0c1543] transition-colors"
                          >
                            <span>Lihat Halaman Event</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Link>
                        )}

                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : item.id)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer"
                      >
                        <span>{isExpanded ? "Tutup Detail" : "Detail & Riwayat"}</span>
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* 4-Step Progress Stepper */}
                  <SubmissionProgressStepper
                    status={item.status}
                    paymentStatus={item.payment_status}
                    eventStatus={item.event_status}
                    hasBanner={hasBanner}
                  />

                  {/* Contextual Status Boxes */}
                  {item.status === "pending" && (
                    <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 flex items-start gap-3 text-xs text-amber-800">
                      <Clock className="w-4 h-4 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold">Sedang dalam antrean review Admin</p>
                        <p className="mt-0.5 text-amber-700">
                          Pengajuan Anda sudah diterima pada {formatDate(item.created_at)}. Setelah
                          disetujui Admin, Anda dapat melakukan pembayaran via Midtrans agar event
                          otomatis dipublikasikan.
                        </p>
                      </div>
                    </div>
                  )}

                  {item.status === "revision_requested" && (
                    <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200 flex items-start gap-3 text-xs text-blue-900">
                      <AlertTriangle className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold">Catatan Revisi dari Admin:</p>
                        <p className="mt-1 whitespace-pre-line leading-relaxed">
                          {item.admin_note || "Mohon periksa kembali data pengajuan Anda."}
                        </p>
                      </div>
                    </div>
                  )}

                  {item.status === "rejected" && (
                    <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-start justify-between gap-3 flex-wrap text-xs text-red-800">
                      <div className="flex items-start gap-3">
                        <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-bold">Alasan Penolakan Admin:</p>
                          <p className="mt-1 whitespace-pre-line leading-relaxed">
                            {item.admin_note || "Pengajuan tidak dapat disetujui."}
                          </p>
                        </div>
                      </div>
                      <Link
                        href="/kerjasama#form-pengajuan"
                        className="px-4 py-2 rounded-full bg-white border border-red-200 font-bold text-red-700 hover:bg-red-100 transition-colors shrink-0"
                      >
                        Ajukan Event Baru
                      </Link>
                    </div>
                  )}

                  {/* Approved & Belum Bayar -> Kartu Pembayaran Midtrans */}
                  {item.status === "approved" && item.payment_status !== "paid" && (
                    <div className="p-5 rounded-2xl bg-blue-50/50 border border-blue-200 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-bold text-[#111d5e] uppercase tracking-wider">
                              Tagihan Pembayaran Paket Kerja Sama
                            </span>
                            {item.invoice_code && (
                              <span className="font-mono text-xs font-bold bg-white border border-blue-200 px-2.5 py-0.5 rounded-md text-[#111d5e]">
                                {item.invoice_code}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-gray-700">
                            Pengajuan Anda telah disetujui. Selesaikan pembayaran sebesar{" "}
                            <span className="font-black text-[#111d5e]">
                              {formatRupiah(item.package_price)}
                            </span>{" "}
                            melalui Midtrans agar event{" "}
                            {hasBanner ? "beserta banner iklan homepage " : ""}
                            otomatis langsung dipublikasikan secara realtime.
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={isPaying}
                            onClick={() => handlePayWithMidtrans(item)}
                            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold text-white bg-[#111d5e] hover:bg-[#0c1543] disabled:opacity-60 transition-colors shadow-sm cursor-pointer"
                          >
                            {isPaying ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <CreditCard className="w-3.5 h-3.5" />
                            )}
                            Bayar Sekarang (Midtrans)
                          </button>

                          <button
                            type="button"
                            disabled={isPaying}
                            onClick={() => handleVerifyPaymentRealtime(item.id)}
                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full border border-[#111d5e] bg-white text-xs font-bold text-[#111d5e] hover:bg-blue-50 disabled:opacity-60 transition-colors cursor-pointer"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            Cek Status Pembayaran
                          </button>
                        </div>
                      </div>

                      {item.snap_token?.startsWith("DEMO-SNAP-") && (
                        <div className="pt-2 border-t border-blue-200/70 flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-600">
                          <span>
                            Mode sandbox demo aktif: tombol Bayar akan memproses simulasi pelunasan
                            instan dan mempublikasikan event secara otomatis.
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Approved & Sudah Bayar -> Info Publikasi + Metrik Penjualan */}
                  {item.status === "approved" && item.payment_status === "paid" && (
                    <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-emerald-900">
                        <div className="flex items-center gap-2 flex-wrap">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span className="font-bold">
                            Pembayaran Lunas · Event{" "}
                            {item.event_status === "published"
                              ? "Sudah Dipublikasikan & Tiket Dapat Dibeli"
                              : item.event_status === "finished"
                              ? "Selesai"
                              : "Sedang Disiapkan"}
                          </span>
                          {item.banner_id && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white border border-emerald-200 text-emerald-700 font-bold text-[11px]">
                              <ImageIcon className="w-3 h-3" />
                              Banner Iklan Aktif di Homepage
                            </span>
                          )}
                        </div>
                        {item.paid_at && (
                          <span className="text-[11px] text-emerald-700">
                            Lunas: {formatDate(item.paid_at)}
                          </span>
                        )}
                      </div>

                      {item.event_metrics && (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-emerald-200/70">
                          <div className="bg-white/90 rounded-xl p-3 border border-emerald-100">
                            <p className="text-[11px] text-gray-500">Kategori Tiket</p>
                            <p className="text-base font-black text-gray-900 mt-0.5">
                              {item.event_metrics.total_categories}
                            </p>
                          </div>
                          <div className="bg-white/90 rounded-xl p-3 border border-emerald-100">
                            <p className="text-[11px] text-gray-500">Tiket Terjual</p>
                            <p className="text-base font-black text-[#111d5e] mt-0.5">
                              {item.event_metrics.tickets_sold}
                            </p>
                          </div>
                          <div className="bg-white/90 rounded-xl p-3 border border-emerald-100">
                            <p className="text-[11px] text-gray-500">Sisa Stok</p>
                            <p className="text-base font-black text-gray-900 mt-0.5">
                              {item.event_metrics.remaining_stock}
                            </p>
                          </div>
                          <div className="bg-white/90 rounded-xl p-3 border border-emerald-100">
                            <p className="text-[11px] text-gray-500">Total Penjualan</p>
                            <p className="text-base font-black text-emerald-700 mt-0.5 tabular-nums">
                              {formatRupiah(item.event_metrics.gross_revenue)}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Inline Edit Form for Revision */}
                  {isEditing && item.status === "revision_requested" && (
                    <div className="pt-5 border-t border-gray-200">
                      <h3 className="text-base font-bold text-gray-900 mb-4">
                        Perbarui Data Pengajuan ({item.submission_code})
                      </h3>
                      <PartnershipForm
                        mode="edit"
                        packages={packages}
                        initialValues={{
                          package_id: item.package_id || packages[0]?.id || 1,
                          eo_name: item.eo_name,
                          company_name: item.company_name || "",
                          pic_name: item.pic_name,
                          pic_email: item.pic_email,
                          pic_phone: item.pic_phone,
                          event_name: item.event_name,
                          event_genre: item.event_genre || "Pop",
                          event_city: item.event_city,
                          event_venue: item.event_venue,
                          estimated_capacity: item.estimated_capacity || "",
                          event_date: item.event_date,
                          event_time: item.event_time || "",
                          poster_url: item.poster_url || "",
                          event_description: item.event_description,
                          ticket_categories_draft: item.ticket_categories_draft,
                          banner_title: item.banner_title || "",
                          banner_image: item.banner_image || "",
                          eo_notes: "",
                        }}
                        submitting={resubmitting}
                        onCancel={() => setEditingId(null)}
                        onSubmit={(payload) => handleResubmit(item.id, payload)}
                      />
                    </div>
                  )}

                  {/* Expanded Detail & Timeline */}
                  {isExpanded && (
                    <div className="pt-5 border-t border-gray-100 grid grid-cols-1 lg:grid-cols-12 gap-6">
                      <div className="lg:col-span-7 space-y-4">
                        <h3 className="text-sm font-bold text-gray-900">
                          Detail Acara &amp; Rancangan Tiket
                        </h3>

                        {item.poster_url && (
                          <img
                            src={item.poster_url}
                            alt={item.event_name}
                            className="w-full max-h-56 object-cover rounded-xl border border-gray-100"
                          />
                        )}

                        {item.banner_image && (
                          <div className="space-y-1.5">
                            <p className="text-xs font-bold text-gray-700">
                              Banner Iklan Homepage ({item.banner_id ? "Sudah Aktif" : "Menunggu Pembayaran"})
                            </p>
                            <div className="relative aspect-[16/10] max-w-md rounded-xl overflow-hidden border border-gray-200 bg-gray-100">
                              <img
                                src={resolveBannerImageUrl(item.banner_image)}
                                alt={item.banner_title || item.event_name}
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute inset-x-0 bottom-0 p-3 bg-black/65 text-white">
                                <p className="text-xs font-bold line-clamp-1">
                                  {item.banner_title || item.event_name}
                                </p>
                              </div>
                            </div>
                          </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-gray-50 p-4 rounded-xl border border-gray-100">
                          <div>
                            <p className="text-gray-500">Event Organizer</p>
                            <p className="font-bold text-gray-900">
                              {item.eo_name}
                              {item.company_name ? ` (${item.company_name})` : ""}
                            </p>
                          </div>
                          <div>
                            <p className="text-gray-500">Kontak PIC</p>
                            <p className="font-bold text-gray-900">
                              {item.pic_name} · {item.pic_phone}
                            </p>
                          </div>
                          <div>
                            <p className="text-gray-500">Kapasitas Venue</p>
                            <p className="font-bold text-gray-900">
                              {item.estimated_capacity
                                ? `${item.estimated_capacity.toLocaleString("id-ID")} orang`
                                : "-"}
                            </p>
                          </div>
                          <div>
                            <p className="text-gray-500">Genre</p>
                            <p className="font-bold text-gray-900">
                              {item.event_genre || "-"}
                            </p>
                          </div>
                        </div>

                        <p className="text-xs text-gray-600 leading-relaxed whitespace-pre-line">
                          {item.event_description}
                        </p>

                        <div className="space-y-2">
                          <p className="text-xs font-bold text-gray-700">
                            Rancangan Kategori Tiket
                          </p>
                          <div className="divide-y divide-gray-100 border border-gray-100 rounded-xl overflow-hidden">
                            {(item.ticket_categories_draft || []).map((cat, idx) => (
                              <div
                                key={idx}
                                className="flex items-center justify-between px-4 py-2.5 text-xs bg-white"
                              >
                                <span className="font-semibold text-gray-900">
                                  {cat.name}
                                </span>
                                <div className="flex items-center gap-4 text-gray-600">
                                  <span>Kuota: {cat.stock}</span>
                                  <span className="font-bold text-[#111d5e] tabular-nums">
                                    {formatRupiah(cat.price)}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="lg:col-span-5 space-y-4">
                        <div className="flex items-center justify-between">
                          <h3 className="text-sm font-bold text-gray-900">
                            Riwayat Aktivitas &amp; Review
                          </h3>
                          <button
                            type="button"
                            onClick={() => handleOpenWhatsApp(item)}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#111d5e] hover:underline cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            Tanya Admin
                          </button>
                        </div>

                        <div className="space-y-3 border-l-2 border-gray-200 pl-4 ml-1">
                          {(item.logs || []).map((log) => (
                            <div key={log.id} className="space-y-1">
                              <div className="flex items-center justify-between gap-2 text-[11px]">
                                <span className="font-bold text-gray-900">
                                  {log.action === "submitted"
                                    ? "Pengajuan Dikirim"
                                    : log.action === "resubmitted"
                                    ? "Revisi Dikirim Ulang"
                                    : log.action === "revision_requested"
                                    ? "Admin Meminta Revisi"
                                    : log.action === "approved"
                                    ? "Disetujui Admin"
                                    : log.action === "invoiced"
                                    ? "Tagihan Midtrans Diterbitkan"
                                    : log.action === "paid"
                                    ? "Pembayaran Lunas & Tayang"
                                    : log.action === "payment_failed"
                                    ? "Pembayaran Gagal / Kedaluwarsa"
                                    : "Ditolak Admin"}
                                </span>
                                <span className="text-gray-400">
                                  {new Date(log.created_at).toLocaleString("id-ID", {
                                    day: "2-digit",
                                    month: "short",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </span>
                              </div>
                              {log.note && (
                                <p className="text-xs text-gray-600 bg-gray-50 p-2.5 rounded-lg border border-gray-100">
                                  {log.note}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
