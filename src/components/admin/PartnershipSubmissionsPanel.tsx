"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Eye,
  RotateCcw,
  Search,
  XCircle,
  CalendarDays,
  MapPin,
  Ticket,
  ExternalLink,
  CreditCard,
  Image as ImageIcon,
} from "lucide-react";
import {
  UI,
  Table,
  Badge,
  FormPanel,
  SectionBar,
  Pagination,
  usePagination,
} from "./adminShared";
import { resolveBannerImageUrl } from "@/services/bannerService";
import {
  approvePartnership,
  getAllPartnerships,
  rejectPartnership,
  requestPartnershipRevision,
  type PartnershipCounts,
  type PartnershipPaymentStatus,
  type PartnershipStatus,
  type PartnershipSubmission,
} from "@/services/partnershipService";
import { formatDate, formatRupiah, formatTime } from "@/lib/utils";

interface PartnershipSubmissionsPanelProps {
  onPartnershipChanged?: () => void;
  onOpenEventsTab?: () => void;
  onCountsChange?: (counts: PartnershipCounts) => void;
}

const STATUS_BADGE: Record<
  PartnershipStatus,
  { tone: "amber" | "blue" | "green" | "red"; label: string }
> = {
  pending: { tone: "amber", label: "Pending" },
  revision_requested: { tone: "blue", label: "Perlu Revisi" },
  approved: { tone: "green", label: "Disetujui" },
  rejected: { tone: "red", label: "Ditolak" },
};

const PAYMENT_BADGE: Record<
  PartnershipPaymentStatus,
  { tone: "gray" | "amber" | "green" | "red"; label: string }
> = {
  not_required: { tone: "gray", label: "-" },
  unpaid: { tone: "amber", label: "Belum Bayar" },
  paid: { tone: "green", label: "Sudah Bayar" },
  failed: { tone: "red", label: "Gagal" },
  expired: { tone: "red", label: "Kedaluwarsa" },
};

export default function PartnershipSubmissionsPanel({
  onPartnershipChanged,
  onOpenEventsTab,
  onCountsChange,
}: PartnershipSubmissionsPanelProps) {
  const [submissions, setSubmissions] = useState<PartnershipSubmission[]>([]);
  const [counts, setCounts] = useState<PartnershipCounts>({
    total: 0,
    pending: 0,
    revision_requested: 0,
    approved: 0,
    rejected: 0,
    unpaid_approved: 0,
    paid_approved: 0,
  });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [paymentFilter, setPaymentFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selected, setSelected] = useState<PartnershipSubmission | null>(null);
  const [adminNote, setAdminNote] = useState<string>("");
  const [actionLoading, setActionLoading] = useState(false);
  const [actionMsg, setActionMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const onCountsChangeRef = useRef(onCountsChange);
  useEffect(() => {
    onCountsChangeRef.current = onCountsChange;
  }, [onCountsChange]);

  const fetchSubmissions = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getAllPartnerships({
        status: statusFilter,
        payment_status: paymentFilter,
        search: searchQuery,
      });
      setSubmissions(res.submissions);
      setCounts(res.counts);
      onCountsChangeRef.current?.(res.counts);

      setSelected((prev) =>
        prev ? res.submissions.find((s) => s.id === prev.id) || null : null
      );
    } catch (err: unknown) {
      setActionMsg({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal memuat daftar pengajuan EO",
      });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, paymentFilter, searchQuery]);

  useEffect(() => {
    const t = setTimeout(fetchSubmissions, 250);
    return () => clearTimeout(t);
  }, [fetchSubmissions]);

  const pg = usePagination(submissions, 8);

  const openDetail = (item: PartnershipSubmission) => {
    setSelected(item);
    setAdminNote(item.admin_note || "");
    setActionMsg(null);
  };

  const handleAction = async (
    action: "approve" | "revision" | "reject"
  ) => {
    if (!selected || actionLoading) return;
    setActionMsg(null);

    const trimmedNote = adminNote.trim();
    if ((action === "revision" || action === "reject") && !trimmedNote) {
      setActionMsg({
        type: "error",
        text:
          action === "revision"
            ? "Catatan revisi wajib diisi agar EO tahu bagian yang harus diperbaiki."
            : "Alasan penolakan wajib diisi.",
      });
      return;
    }

    setActionLoading(true);
    try {
      let updated: PartnershipSubmission;
      if (action === "approve") {
        updated = await approvePartnership(selected.id, trimmedNote);
        setActionMsg({
          type: "success",
          text: `Pengajuan "${selected.event_name}" disetujui. Tagihan Midtrans (${updated.invoice_code}) diterbitkan; event otomatis tayang setelah EO melunasi pembayaran.`,
        });
      } else if (action === "revision") {
        updated = await requestPartnershipRevision(selected.id, trimmedNote);
        setActionMsg({
          type: "success",
          text: `Permintaan revisi dikirim untuk pengajuan ${selected.submission_code}.`,
        });
      } else {
        updated = await rejectPartnership(selected.id, trimmedNote);
        setActionMsg({
          type: "success",
          text: `Pengajuan ${selected.submission_code} telah ditolak.`,
        });
      }

      setSelected(updated);
      await fetchSubmissions();
      onPartnershipChanged?.();
    } catch (err: unknown) {
      setActionMsg({
        type: "error",
        text: err instanceof Error ? err.message : "Gagal memproses aksi review",
      });
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionBar
        text={`${counts.total} pengajuan · ${counts.pending} pending · ${counts.unpaid_approved} belum bayar · ${counts.paid_approved} lunas`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kode / invoice / EO / event..."
                className="pl-8 pr-3 py-2 bg-white border border-gray-300 rounded-lg text-xs text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#111d5e]"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 bg-white border border-gray-300 rounded-lg text-xs font-medium text-gray-700 focus:outline-none focus:border-[#111d5e]"
            >
              <option value="all">Semua Review</option>
              <option value="pending">Pending</option>
              <option value="revision_requested">Perlu Revisi</option>
              <option value="approved">Disetujui</option>
              <option value="rejected">Ditolak</option>
            </select>
            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              className="px-3 py-2 bg-white border border-gray-300 rounded-lg text-xs font-medium text-gray-700 focus:outline-none focus:border-[#111d5e]"
            >
              <option value="all">Semua Pembayaran</option>
              <option value="unpaid">Belum Bayar</option>
              <option value="paid">Sudah Bayar</option>
              <option value="expired">Kedaluwarsa</option>
              <option value="failed">Gagal</option>
            </select>
          </div>
        }
      />

      {actionMsg && (
        <div
          className={`p-4 rounded-xl border text-sm flex items-center justify-between ${
            actionMsg.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-700"
              : "bg-red-50 border-red-200 text-red-700"
          }`}
        >
          <span>{actionMsg.text}</span>
          <button
            type="button"
            onClick={() => setActionMsg(null)}
            className="text-xs font-semibold hover:underline ml-4 cursor-pointer"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Detail Review Panel */}
      {selected && (
        <FormPanel
          title={`Detail Pengajuan · ${selected.submission_code}`}
          onClose={() => setSelected(null)}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={STATUS_BADGE[selected.status]?.tone || "gray"}>
                  {STATUS_BADGE[selected.status]?.label || selected.status}
                </Badge>
                {selected.status === "approved" && (
                  <Badge
                    tone={PAYMENT_BADGE[selected.payment_status]?.tone || "gray"}
                  >
                    {PAYMENT_BADGE[selected.payment_status]?.label ||
                      selected.payment_status}
                  </Badge>
                )}
                <span className="text-xs font-semibold text-[#111d5e] bg-blue-50 px-2.5 py-0.5 rounded-md">
                  {selected.package_name} ({formatRupiah(selected.package_price)})
                </span>
                {selected.revision_count > 0 && (
                  <span className="text-xs text-gray-500">
                    · Revisi ke-{selected.revision_count}
                  </span>
                )}
              </div>

              <div>
                <h4 className="text-lg font-bold text-gray-900">
                  {selected.event_name}
                </h4>
                <div className="flex flex-wrap items-center gap-4 text-xs text-gray-600 mt-1">
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays className="w-3.5 h-3.5 text-gray-400" />
                    {formatDate(selected.event_date)}
                    {selected.event_time
                      ? ` · ${formatTime(selected.event_time)} WIB`
                      : ""}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-gray-400" />
                    {selected.event_venue}, {selected.event_city}
                  </span>
                </div>
              </div>

              {selected.poster_url && (
                <img
                  src={selected.poster_url}
                  alt={selected.event_name}
                  className="w-full max-h-56 object-cover rounded-xl border border-gray-200"
                />
              )}

              {selected.banner_image && (
                <div className="space-y-1.5">
                  <p className="text-xs font-bold text-gray-700 flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-[#111d5e]" />
                    Materi Banner Iklan Homepage (Paket 3/6 Bulan)
                  </p>
                  <div className="relative aspect-[16/10] max-w-md rounded-xl overflow-hidden border border-gray-200 bg-gray-100">
                    <img
                      src={resolveBannerImageUrl(selected.banner_image)}
                      alt={selected.banner_title || selected.event_name}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 p-3 bg-black/65 text-white">
                      <p className="text-xs font-bold line-clamp-1">
                        {selected.banner_title || selected.event_name}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-gray-50 p-4 rounded-xl border border-gray-200/80">
                <div>
                  <p className="text-gray-500">EO / Brand</p>
                  <p className="font-semibold text-gray-900">
                    {selected.eo_name}
                    {selected.company_name ? ` (${selected.company_name})` : ""}
                  </p>
                </div>
                <div>
                  <p className="text-gray-500">PIC &amp; Kontak</p>
                  <p className="font-semibold text-gray-900">
                    {selected.pic_name} · {selected.pic_phone}
                  </p>
                  <p className="text-gray-500">{selected.pic_email}</p>
                </div>
                <div>
                  <p className="text-gray-500">Genre &amp; Kapasitas</p>
                  <p className="font-semibold text-gray-900">
                    {selected.event_genre || "-"} ·{" "}
                    {selected.estimated_capacity
                      ? `${selected.estimated_capacity.toLocaleString("id-ID")} orang`
                      : "-"}
                  </p>
                </div>
                <div>
                  <p className="text-gray-500">Akun Pengaju</p>
                  <p className="font-semibold text-gray-900">
                    {selected.account_name || "-"} ({selected.account_email || "-"})
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs font-bold text-gray-700 mb-1">
                  Deskripsi Event
                </p>
                <p className="text-xs text-gray-600 leading-relaxed whitespace-pre-line bg-white p-3 rounded-xl border border-gray-200">
                  {selected.event_description}
                </p>
              </div>

              <div>
                <p className="text-xs font-bold text-gray-700 mb-1.5 flex items-center gap-1.5">
                  <Ticket className="w-3.5 h-3.5 text-[#111d5e]" />
                  Rancangan Kategori Tiket
                </p>
                <div className="divide-y divide-gray-100 border border-gray-200 rounded-xl overflow-hidden">
                  {(selected.ticket_categories_draft || []).map((cat, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between px-4 py-2 text-xs bg-white"
                    >
                      <span className="font-semibold text-gray-900">{cat.name}</span>
                      <div className="flex items-center gap-4 text-gray-600">
                        <span>Stok: {cat.stock}</span>
                        <span className="font-bold text-[#111d5e] tabular-nums">
                          {formatRupiah(cat.price)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-5">
              {/* Admin Review Controls */}
              {["pending", "revision_requested"].includes(selected.status) ? (
                <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-4">
                  <h5 className="text-sm font-bold text-gray-900">
                    Tindakan Review Admin
                  </h5>
                  <div>
                    <label className={UI.label}>
                      Catatan Admin (wajib untuk Revisi / Tolak)
                    </label>
                    <textarea
                      rows={3}
                      value={adminNote}
                      onChange={(e) => setAdminNote(e.target.value)}
                      placeholder="Tuliskan catatan persetujuan, data yang harus direvisi, atau alasan penolakan..."
                      className={`${UI.input} resize-none`}
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => handleAction("approve")}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Setujui &amp; Terbitkan Tagihan Midtrans
                    </button>
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => handleAction("revision")}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold text-amber-800 bg-amber-50 border border-amber-300 hover:bg-amber-100 disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      Minta Revisi ke EO
                    </button>
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => handleAction("reject")}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      <XCircle className="w-4 h-4" />
                      Tolak Pengajuan
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-3 text-xs">
                  <p className="font-bold text-gray-900">
                    Keputusan &amp; Status Pembayaran
                  </p>
                  <div className="space-y-1.5">
                    <p className="text-gray-600">
                      Status review:{" "}
                      <span className="font-bold text-gray-900">
                        {STATUS_BADGE[selected.status]?.label}
                      </span>
                    </p>
                    {selected.status === "approved" && (
                      <>
                        <p className="text-gray-600 flex items-center gap-1.5">
                          <CreditCard className="w-3.5 h-3.5 text-gray-400" />
                          <span>Status bayar:</span>
                          <span className="font-bold text-gray-900">
                            {PAYMENT_BADGE[selected.payment_status]?.label}
                          </span>
                        </p>
                        {selected.invoice_code && (
                          <p className="text-gray-600">
                            Invoice:{" "}
                            <span className="font-mono font-bold text-[#111d5e]">
                              {selected.invoice_code}
                            </span>
                          </p>
                        )}
                        {selected.paid_at && (
                          <p className="text-emerald-700 font-semibold">
                            Dibayar pada: {formatDate(selected.paid_at)}
                          </p>
                        )}
                      </>
                    )}
                  </div>

                  {selected.admin_note && (
                    <p className="text-gray-700 bg-white p-2.5 rounded-lg border border-gray-200">
                      {selected.admin_note}
                    </p>
                  )}

                  {selected.status === "approved" && selected.event_id && (
                    <div className="pt-2 space-y-2 border-t border-gray-200">
                      <p
                        className={`font-semibold ${
                          selected.event_status === "published"
                            ? "text-emerald-700"
                            : "text-amber-700"
                        }`}
                      >
                        Status Event:{" "}
                        {selected.event_status === "published"
                          ? "Sudah Dipublikasikan (Auto-Published)"
                          : "Draft — Menunggu Pembayaran Lunas"}
                      </p>
                      {selected.banner_id && (
                        <p className="text-emerald-700 font-semibold">
                          Banner Iklan: {selected.banner_is_active ? "Aktif di Homepage" : "Nonaktif"}
                        </p>
                      )}
                      {onOpenEventsTab && (
                        <button
                          type="button"
                          onClick={onOpenEventsTab}
                          className={UI.btn}
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          Buka Manajemen Event
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Activity Logs */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-gray-700">
                  Riwayat Aktivitas ({selected.logs?.length || 0})
                </p>
                <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                  {(selected.logs || []).map((log) => (
                    <div
                      key={log.id}
                      className="p-2.5 rounded-lg bg-gray-50 border border-gray-200/80 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-gray-900">
                          {log.action === "submitted"
                            ? "Pengajuan Dikirim"
                            : log.action === "resubmitted"
                            ? "Revisi Dikirim Ulang"
                            : log.action === "revision_requested"
                            ? "Diminta Revisi"
                            : log.action === "approved"
                            ? "Disetujui"
                            : log.action === "invoiced"
                            ? "Tagihan Midtrans Terbit"
                            : log.action === "paid"
                            ? "Pembayaran Lunas & Tayang"
                            : log.action === "payment_failed"
                            ? "Pembayaran Gagal"
                            : "Ditolak"}
                        </span>
                        <span className="text-[11px] text-gray-400">
                          {new Date(log.created_at).toLocaleString("id-ID", {
                            day: "2-digit",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                      {log.note && <p className="text-gray-600">{log.note}</p>}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </FormPanel>
      )}

      {/* Submissions Table */}
      {loading ? (
        <div className={`${UI.card} p-10 text-center text-sm text-gray-500`}>
          Memuat pengajuan kerja sama EO...
        </div>
      ) : (
        <Table
          head={[
            { label: "Kode & EO" },
            { label: "Rencana Event" },
            { label: "Paket" },
            { label: "Review" },
            { label: "Pembayaran" },
            { label: "", align: "right" },
          ]}
          empty="Belum ada pengajuan kerja sama EO yang cocok dengan filter."
          footer={<Pagination {...pg} onChange={pg.setPage} inCard />}
        >
          {pg.pageItems.map((item) => {
            const badge = STATUS_BADGE[item.status] || {
              tone: "gray" as const,
              label: item.status,
            };
            const payBadge = PAYMENT_BADGE[item.payment_status] || {
              tone: "gray" as const,
              label: item.payment_status,
            };

            return (
              <tr
                key={item.id}
                className="hover:bg-gray-50/70 transition-colors"
              >
                <td className={UI.td}>
                  <p className="font-mono text-xs font-bold text-[#111d5e]">
                    {item.submission_code}
                  </p>
                  <p className="font-semibold text-gray-900">{item.eo_name}</p>
                  <p className="text-xs text-gray-500">{item.pic_phone}</p>
                </td>
                <td className={UI.td}>
                  <p className="font-semibold text-gray-900">{item.event_name}</p>
                  <p className="text-xs text-gray-500">
                    {item.event_city} · {formatDate(item.event_date)}
                  </p>
                </td>
                <td className={UI.td}>
                  <p className="font-medium text-gray-800">{item.package_name}</p>
                  <p className="text-xs text-gray-500 tabular-nums">
                    {formatRupiah(item.package_price)}
                  </p>
                  {item.banner_image && (
                    <span className="inline-block mt-0.5 text-[10px] font-semibold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded">
                      + Banner Iklan
                    </span>
                  )}
                </td>
                <td className={UI.td}>
                  <Badge tone={badge.tone}>{badge.label}</Badge>
                </td>
                <td className={UI.td}>
                  <Badge tone={payBadge.tone}>{payBadge.label}</Badge>
                  {item.invoice_code && (
                    <p className="text-[11px] font-mono text-gray-400 mt-1">
                      {item.invoice_code}
                    </p>
                  )}
                </td>
                <td className={`${UI.td} text-right`}>
                  <button
                    type="button"
                    onClick={() => openDetail(item)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 bg-white text-xs font-semibold text-[#111d5e] hover:bg-blue-50 transition-colors cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Lihat Detail
                  </button>
                </td>
              </tr>
            );
          })}
        </Table>
      )}
    </div>
  );
}
