"use client";

import React, { useState } from "react";
import {
  Calendar,
  CheckCircle2,
  CreditCard,
  Landmark,
  Loader2,
  Lock,
  MapPin,
  QrCode,
  ShieldCheck,
  ShoppingBag,
  Ticket,
  User,
} from "lucide-react";
import type { Event } from "@/services/eventService";
import type { TicketCategory } from "@/services/ticketService";
import type { Order } from "@/services/orderService";
import { formatDate, formatRupiah } from "@/lib/utils";

type PaymentChannelId = "qris" | "va_bca_mandiri" | "va_bni_bri" | "credit_card";

const FALLBACK_POSTER =
  "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&q=80";

const PAYMENT_CHANNELS: {
  id: PaymentChannelId;
  name: string;
  description: string;
  icon: "qris" | "bank" | "card";
}[] = [
  {
    id: "qris",
    name: "QRIS Instan",
    description: "Scan via e-wallet & mobile banking",
    icon: "qris",
  },
  {
    id: "va_bca_mandiri",
    name: "BCA / Mandiri VA",
    description: "Transfer Virtual Account otomatis",
    icon: "bank",
  },
  {
    id: "va_bni_bri",
    name: "BNI / BRI VA",
    description: "Transfer Virtual Account otomatis",
    icon: "bank",
  },
  {
    id: "credit_card",
    name: "Kartu Kredit Demo",
    description: "Kartu kredit / debit berlogo Visa & Mastercard",
    icon: "card",
  },
];

interface CheckoutPaymentStepProps {
  event: Event | null;
  order: Order | null;
  snapToken: string | null;
  categories: TicketCategory[];
  selectedItems: Record<string, number>;
  totalPhysicalTickets: number;
  buyerName: string;
  buyerEmail: string;
  subtotal: number;
  adminFee: number;
  grandTotal: number;
  verifyingPayment: boolean;
  onOpenMidtransSnap: () => void;
  onSimulatePayment: () => void;
}

export default function CheckoutPaymentStep({
  event,
  order,
  snapToken,
  categories,
  selectedItems,
  totalPhysicalTickets,
  buyerName,
  buyerEmail,
  subtotal,
  adminFee,
  grandTotal,
  verifyingPayment,
  onOpenMidtransSnap,
  onSimulatePayment,
}: CheckoutPaymentStepProps) {
  const [selectedChannel, setSelectedChannel] = useState<PaymentChannelId>("qris");
  const [posterFailed, setPosterFailed] = useState(false);

  const totalAmount = order?.total || grandTotal;
  const invoiceCode = order?.invoice_code || "INV-TAGIHAN";
  const customerName = buyerName || order?.buyer_name || "-";
  const posterSrc = posterFailed || !event?.poster ? FALLBACK_POSTER : event.poster;

  const selectedEntries = Object.entries(selectedItems).filter(([, qty]) => qty > 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
      {/* ============================================================ */}
      {/* KOLOM KIRI: PEMBAYARAN (KONTEN UTAMA)                        */}
      {/* ============================================================ */}
      <div className="lg:col-span-7 xl:col-span-8 min-w-0">
        <div className="bg-white rounded-2xl border border-[#e2e8f0] p-6 sm:p-8 shadow-xs space-y-6">
          {/* Header Pembayaran & Invoice */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[#e2e8f0]">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#2563eb]">
                <CreditCard className="w-4 h-4" />
                <span>Pembayaran Resmi Midtrans</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#0f172a] tracking-tight">
                Selesaikan Pembayaran Anda
              </h2>
              <p className="text-sm text-[#64748b]">
                Lanjutkan pembayaran melalui jendela aman Midtrans Snap untuk menerbitkan e-ticket Anda.
              </p>
            </div>

            <div className="sm:text-right shrink-0 space-y-1">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#64748b]">
                Nomor Invoice
              </span>
              <span className="inline-block px-3 py-1.5 rounded-lg bg-[#f8fafc] border border-[#e2e8f0] font-mono text-xs sm:text-sm font-bold text-[#0f172a]">
                {invoiceCode}
              </span>
            </div>
          </div>

          {/* Ringkasan Total Pembayaran */}
          <div className="rounded-xl bg-[#f8fafc] border border-[#e2e8f0] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <span className="block text-xs font-semibold uppercase tracking-wider text-[#64748b]">
                Total Pembayaran
              </span>
              <span className="block text-xs text-[#64748b]">
                {totalPhysicalTickets} tiket · atas nama {customerName}
              </span>
            </div>
            <span className="text-2xl sm:text-3xl font-extrabold text-[#111d5e] tabular-nums">
              {formatRupiah(totalAmount)}
            </span>
          </div>

          {/* Pilihan Metode Pembayaran Midtrans */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#0f172a]">
                Metode Pembayaran Tersedia (Midtrans Sandbox)
              </h3>
              <span className="text-xs text-[#64748b]">
                Dipilih di jendela Midtrans Snap
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {PAYMENT_CHANNELS.map((channel) => {
                const isSelected = selectedChannel === channel.id;
                return (
                  <button
                    key={channel.id}
                    type="button"
                    onClick={() => setSelectedChannel(channel.id)}
                    className={`text-left p-3.5 rounded-xl border transition-colors flex items-start gap-3 cursor-pointer ${
                      isSelected
                        ? "border-[#111d5e] bg-[#111d5e]/[0.03]"
                        : "border-[#e2e8f0] bg-white hover:border-slate-300"
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                        isSelected
                          ? "bg-[#111d5e] text-white"
                          : "bg-[#f8fafc] text-[#64748b] border border-[#e2e8f0]"
                      }`}
                    >
                      {channel.icon === "qris" ? (
                        <QrCode className="w-4 h-4" />
                      ) : channel.icon === "bank" ? (
                        <Landmark className="w-4 h-4" />
                      ) : (
                        <CreditCard className="w-4 h-4" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <span className="block text-sm font-bold text-[#0f172a]">
                        {channel.name}
                      </span>
                      <span className="block text-xs text-[#64748b] mt-0.5 leading-snug">
                        {channel.description}
                      </span>
                    </div>

                    <span
                      aria-hidden="true"
                      className={`mt-1 w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                        isSelected ? "border-[#111d5e]" : "border-slate-300"
                      }`}
                    >
                      {isSelected && (
                        <span className="w-2 h-2 rounded-full bg-[#111d5e]" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Informasi Midtrans & CTA Utama */}
          <div className="space-y-3 pt-1">
            <button
              type="button"
              onClick={onOpenMidtransSnap}
              disabled={verifyingPayment || !snapToken}
              className="w-full py-3.5 px-6 rounded-xl font-bold text-sm bg-[#111d5e] hover:bg-[#0c1543] active:bg-[#0a1139] text-white flex items-center justify-center gap-2 transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
            >
              {verifyingPayment ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Memverifikasi Pembayaran...</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  <span>Buka Pembayaran Midtrans Snap</span>
                </>
              )}
            </button>

            <div className="flex items-center justify-center gap-2 text-xs text-[#64748b]">
              <ShieldCheck className="w-4 h-4 text-[#111d5e] shrink-0" />
              <span>Terintegrasi langsung dengan Snap API resmi Midtrans Sandbox.</span>
            </div>
          </div>

          {/* Secondary Action: Simulasi Pembayaran Sandbox */}
          <div className="pt-5 border-t border-[#e2e8f0]">
            <div className="rounded-xl bg-[#f8fafc] border border-[#e2e8f0] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#64748b]">
                  Khusus Pengujian / Demonstrasi Sandbox
                </span>
                <p className="text-xs text-[#64748b] leading-relaxed">
                  Gunakan opsi ini hanya untuk pengujian agar transaksi terverifikasi tanpa webhook eksternal.
                </p>
              </div>

              <button
                type="button"
                onClick={onSimulatePayment}
                disabled={verifyingPayment}
                className="px-4 py-2.5 rounded-lg border border-[#e2e8f0] bg-white hover:bg-slate-50 text-[#0f172a] font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shrink-0"
              >
                {verifyingPayment ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#64748b]" />
                    <span>Memverifikasi...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#64748b]" />
                    <span>Simulasikan Pembayaran Berhasil</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* KOLOM KANAN: RINGKASAN PESANAN (SIDEBAR)                     */}
      {/* ============================================================ */}
      <aside
        aria-label="Ringkasan pesanan"
        className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-24 min-w-0"
      >
        <div className="bg-white rounded-2xl border border-[#e2e8f0] p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between pb-3.5 border-b border-[#e2e8f0]">
            <h3 className="text-base font-bold text-[#0f172a] flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-[#111d5e]" />
              <span>Ringkasan Pesanan</span>
            </h3>
            <span className="text-xs font-semibold text-[#64748b]">
              {totalPhysicalTickets} Tiket
            </span>
          </div>

          {/* Info Event + Poster Compact */}
          {event && (
            <div className="flex items-start gap-3.5 pb-4 border-b border-[#e2e8f0]">
              <div className="w-20 h-14 rounded-lg overflow-hidden bg-slate-100 border border-[#e2e8f0] shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={posterSrc}
                  alt={event.name}
                  onError={() => setPosterFailed(true)}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="min-w-0 space-y-1">
                <h4 className="text-sm font-bold text-[#0f172a] line-clamp-2 leading-snug">
                  {event.name}
                </h4>
                <div className="flex items-center gap-1.5 text-xs text-[#64748b]">
                  <Calendar className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{formatDate(event.event_date)}</span>
                </div>
                {(event.venue || event.city) && (
                  <div className="flex items-center gap-1.5 text-xs text-[#64748b]">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{event.venue || event.city}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Info Pemesan */}
          <div className="pb-4 border-b border-[#e2e8f0] space-y-1.5">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#64748b]">
              Data Pemesan
            </span>
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0f172a]">
              <User className="w-4 h-4 text-[#64748b] shrink-0" />
              <span className="truncate">{customerName}</span>
            </div>
            {(buyerEmail || order?.buyer_email) && (
              <p className="text-xs text-[#64748b] pl-6 truncate">
                {buyerEmail || order?.buyer_email}
              </p>
            )}
          </div>

          {/* Rincian Kategori & Jumlah Tiket */}
          <div className="space-y-3">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#64748b]">
              Kategori Tiket
            </span>

            {selectedEntries.map(([catId, qty]) => {
              const cat = categories.find((c) => c.id === catId);
              if (!cat) return null;
              const bundleSize = cat.tickets_per_package || 1;
              const ticketQty = qty * bundleSize;

              return (
                <div key={catId} className="flex items-start justify-between gap-3 text-xs">
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-bold text-[#0f172a] flex items-center gap-1.5">
                      <Ticket className="w-3.5 h-3.5 text-[#111d5e] shrink-0" />
                      <span className="truncate">{cat.name}</span>
                    </p>
                    <p className="text-[#64748b] pl-5">
                      {qty} × {formatRupiah(cat.price)}
                      {bundleSize > 1 ? ` (${ticketQty} tiket)` : ""}
                    </p>
                  </div>
                  <span className="font-bold text-[#0f172a] tabular-nums shrink-0">
                    {formatRupiah(Number(cat.price) * qty)}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Subtotal, Biaya Layanan & Total */}
          <div className="border-t border-[#e2e8f0] pt-4 space-y-2.5 text-xs sm:text-sm">
            <div className="flex items-center justify-between text-[#64748b]">
              <span>Subtotal Tiket</span>
              <span className="font-semibold text-[#0f172a] tabular-nums">
                {formatRupiah(subtotal)}
              </span>
            </div>
            <div className="flex items-center justify-between text-[#64748b]">
              <span>Biaya Layanan Platform</span>
              <span className="font-semibold text-[#0f172a] tabular-nums">
                {formatRupiah(adminFee)}
              </span>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-[#e2e8f0]">
              <span className="font-bold text-[#0f172a]">Total Pembayaran</span>
              <span className="text-lg font-extrabold text-[#111d5e] tabular-nums">
                {formatRupiah(totalAmount)}
              </span>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
