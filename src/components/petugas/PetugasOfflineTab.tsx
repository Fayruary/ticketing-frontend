"use client";

import React, { useState } from "react";
import {
  Lock,
  ShoppingBag,
  CheckCircle2,
  AlertCircle,
  User,
  Phone,
  Mail,
  Clock,
  Wallet,
  Ticket,
} from "lucide-react";
import { formatRupiah } from "@/lib/utils";
import CustomSelect from "@/components/ui/CustomSelect";
import { createOfflineSale, type OfflineSale } from "@/services/offlineSaleService";
import type { TicketCategory } from "@/services/ticketService";

interface PetugasOfflineTabProps {
  canOfflineSales: boolean;
  selectedEventId: string;
  ticketCategories: TicketCategory[];
  offlineSales: OfflineSale[];
  onSaleSuccess: () => void;
}

export default function PetugasOfflineTab({
  canOfflineSales,
  selectedEventId,
  ticketCategories,
  offlineSales,
  onSaleSuccess,
}: PetugasOfflineTabProps) {
  const [offlineForm, setOfflineForm] = useState({
    buyer_name: "",
    phone: "",
    buyer_email: "",
    payment_method: "cash" as "cash" | "qris" | "transfer",
    ticket_category_id: "",
    quantity: 1,
  });
  const [offlineLoading, setOfflineLoading] = useState(false);
  const [offlineSuccess, setOfflineSuccess] = useState<string | null>(null);
  const [offlineError, setOfflineError] = useState<string | null>(null);

  if (!canOfflineSales) {
    return (
      <div className="p-10 rounded-3xl bg-white border border-gray-200 text-center space-y-3 max-w-xl mx-auto shadow-xs">
        <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-100 text-amber-600 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h3 className="font-bold text-gray-900 text-base">Akses Penjualan Offline Dibatasi</h3>
        <p className="text-xs text-gray-500 max-w-sm mx-auto">
          Akun Anda tidak memiliki izin <strong>offline_sales</strong> pada event ini. Hubungi Admin untuk mengaktifkan izin penjualan tiket.
        </p>
      </div>
    );
  }

  const selectedCategory = ticketCategories.find((c) => c.id === offlineForm.ticket_category_id);
  const offlineTotal = selectedCategory
    ? Number(selectedCategory.price) * Number(offlineForm.quantity)
    : 0;

  const handleOfflineSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEventId || !canOfflineSales) return;
    if (!offlineForm.ticket_category_id) {
      setOfflineError("Pilih kategori tiket terlebih dahulu.");
      return;
    }

    try {
      setOfflineLoading(true);
      setOfflineError(null);
      setOfflineSuccess(null);

      await createOfflineSale({
        event_id: selectedEventId,
        buyer_name: offlineForm.buyer_name.trim(),
        phone: offlineForm.phone.trim(),
        buyer_email: offlineForm.buyer_email ? offlineForm.buyer_email.trim() : undefined,
        payment_method: offlineForm.payment_method,
        ticket_category_id: offlineForm.ticket_category_id,
        quantity: offlineForm.quantity,
      });

      setOfflineSuccess(
        "Penjualan tiket offline berhasil diproses! E-Ticket OTS telah diterbitkan."
      );
      setOfflineForm({
        buyer_name: "",
        phone: "",
        buyer_email: "",
        payment_method: "cash",
        ticket_category_id: "",
        quantity: 1,
      });

      onSaleSuccess();
    } catch (err: any) {
      setOfflineError(err.message || "Gagal memproses penjualan tiket offline.");
    } finally {
      setOfflineLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Form Penjualan Offline OTS */}
      <div className="lg:col-span-7 p-6 sm:p-7 rounded-3xl bg-white border border-gray-200 shadow-xs space-y-6">
        <div className="flex items-center gap-3 border-b border-gray-100 pb-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-black text-gray-900 tracking-tight">
              Penjualan Tiket Offline / Loket OTS
            </h2>
            <p className="text-xs text-gray-500">
              Input transaksi pembelian tiket langsung di loket venue konser
            </p>
          </div>
        </div>

        {offlineSuccess && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{offlineSuccess}</span>
          </div>
        )}

        {offlineError && (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              <span>{offlineError}</span>
            </div>
            <button
              onClick={() => setOfflineError(null)}
              className="text-gray-400 hover:text-gray-600 cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        <form onSubmit={handleOfflineSale} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Nama Pembeli *
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={offlineForm.buyer_name}
                  onChange={(e) =>
                    setOfflineForm({ ...offlineForm, buyer_name: e.target.value })
                  }
                  placeholder="Nama lengkap pembeli"
                  className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 focus:bg-white focus:outline-none focus:border-[#111d5e]"
                />
                <User className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Nomor WhatsApp / HP *
              </label>
              <div className="relative">
                <input
                  type="tel"
                  required
                  value={offlineForm.phone}
                  onChange={(e) =>
                    setOfflineForm({ ...offlineForm, phone: e.target.value })
                  }
                  placeholder="081234567890"
                  className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 focus:bg-white focus:outline-none focus:border-[#111d5e]"
                />
                <Phone className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1.5">
              Email Pembeli (Opsional)
            </label>
            <div className="relative">
              <input
                type="email"
                value={offlineForm.buyer_email}
                onChange={(e) =>
                  setOfflineForm({ ...offlineForm, buyer_email: e.target.value })
                }
                placeholder="pembeli@email.com"
                className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 focus:bg-white focus:outline-none focus:border-[#111d5e]"
              />
              <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Metode Pembayaran *
              </label>
              <CustomSelect
                value={offlineForm.payment_method}
                onChange={(val) =>
                  setOfflineForm({ ...offlineForm, payment_method: val as any })
                }
                icon={<Wallet className="w-4 h-4" />}
                options={[
                  { value: "cash", label: "Tunai (Cash Loket)" },
                  { value: "qris", label: "QRIS Statis Venue" },
                  { value: "transfer", label: "Transfer Bank" },
                ]}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Kategori Tiket *
              </label>
              <CustomSelect
                value={offlineForm.ticket_category_id}
                onChange={(val) =>
                  setOfflineForm({ ...offlineForm, ticket_category_id: val })
                }
                placeholder="Pilih Kategori Tiket"
                icon={<Ticket className="w-4 h-4" />}
                options={ticketCategories.map((cat) => ({
                  value: cat.id,
                  label: cat.name,
                  description: `${formatRupiah(cat.price)} · Sisa ${cat.stock} tiket`,
                  badge: cat.stock <= 0 ? "Habis" : undefined,
                  disabled: cat.stock <= 0,
                }))}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1.5">
              Jumlah Tiket
            </label>
            <input
              type="number"
              min={1}
              max={selectedCategory?.stock || 10}
              value={offlineForm.quantity}
              onChange={(e) =>
                setOfflineForm({
                  ...offlineForm,
                  quantity: Math.max(1, parseInt(e.target.value) || 1),
                })
              }
              className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 focus:bg-white focus:outline-none focus:border-[#111d5e]"
            />
          </div>

          <button
            type="submit"
            disabled={offlineLoading || !selectedEventId || !offlineForm.ticket_category_id}
            className="w-full py-3.5 rounded-xl font-bold text-sm bg-[#111d5e] hover:bg-[#0c1543] text-white shadow-sm flex items-center justify-center gap-2 transition-all disabled:opacity-50 cursor-pointer"
          >
            {offlineLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Memproses Transaksi...
              </>
            ) : (
              <>
                <ShoppingBag className="w-4 h-4" />
                Proses Penjualan & Terbitkan E-Ticket OTS
              </>
            )}
          </button>
        </form>
      </div>

      {/* Right: Ringkasan & Riwayat Penjualan OTS */}
      <div className="lg:col-span-5 space-y-5">
        {/* Ringkasan Biaya */}
        <div className="p-6 rounded-3xl bg-white border border-gray-200 shadow-xs space-y-4">
          <h3 className="font-extrabold text-sm text-gray-900 border-b border-gray-100 pb-3">
            Ringkasan Transaksi Loket
          </h3>
          {selectedCategory ? (
            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between text-gray-500">
                <span>Kategori Dipilih</span>
                <span className="text-gray-900 font-bold">{selectedCategory.name}</span>
              </div>
              <div className="flex justify-between text-gray-500">
                <span>Harga Satuan</span>
                <span className="text-gray-900 font-bold">
                  {formatRupiah(selectedCategory.price)}
                </span>
              </div>
              <div className="flex justify-between text-gray-500">
                <span>Jumlah Pembelian</span>
                <span className="text-gray-900 font-bold">{offlineForm.quantity} Tiket</span>
              </div>
              <div className="flex justify-between text-sm border-t border-gray-100 pt-3 mt-2">
                <span className="font-bold text-gray-700">Total Pembayaran</span>
                <span className="font-black text-[#111d5e] text-lg">
                  {formatRupiah(offlineTotal)}
                </span>
              </div>
            </div>
          ) : (
            <p className="text-xs text-gray-400 py-3 text-center">
              Pilih kategori tiket di formulir untuk melihat rincian harga.
            </p>
          )}
        </div>

        {/* Riwayat Transaksi Offline */}
        <div className="p-6 rounded-3xl bg-white border border-gray-200 shadow-xs space-y-4">
          <h3 className="font-extrabold text-sm text-gray-900 flex items-center gap-2 border-b border-gray-100 pb-3">
            <Clock className="w-4 h-4 text-amber-600" />
            Riwayat Penjualan OTS Terkini
          </h3>
          {offlineSales.length === 0 ? (
            <p className="text-xs text-gray-400 text-center py-6">
              Belum ada transaksi penjualan loket pada event ini.
            </p>
          ) : (
            <div className="divide-y divide-gray-100">
              {offlineSales.slice(0, 6).map((sale) => (
                <div key={sale.id} className="py-3 flex items-center justify-between text-xs">
                  <div className="min-w-0 pr-2">
                    <p className="font-bold text-gray-900 truncate">{sale.buyer_name}</p>
                    <p className="text-gray-400 text-[11px]">
                      {sale.phone} • {sale.quantity} Tiket ({sale.payment_method?.toUpperCase()})
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-black text-[#111d5e]">{formatRupiah(sale.total)}</p>
                    <span className="text-[10px] text-emerald-600 font-bold">Lunas</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
