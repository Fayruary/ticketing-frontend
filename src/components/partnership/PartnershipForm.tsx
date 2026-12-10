"use client";

import React, { useState } from "react";
import {
  Plus,
  Trash2,
  Upload,
  Loader2,
  AlertCircle,
  Image as ImageIcon,
  Link as LinkIcon,
  Lock,
} from "lucide-react";
import type { CooperationPackage } from "@/services/packageService";
import { resolveBannerImageUrl } from "@/services/bannerService";
import {
  packageSupportsBanner,
  uploadPartnershipBanner,
  uploadPartnershipPoster,
  type CreatePartnershipPayload,
  type TicketCategoryDraft,
} from "@/services/partnershipService";
import { formatRupiah } from "@/lib/utils";

interface PartnershipFormProps {
  mode: "create" | "edit";
  packages: CooperationPackage[];
  selectedPackageId?: number | null;
  onSelectPackage?: (pkgId: number) => void;
  initialValues?: Partial<CreatePartnershipPayload>;
  defaultUser?: { name?: string; email?: string; phone?: string | null } | null;
  submitting?: boolean;
  onCancel?: () => void;
  onSubmit: (payload: CreatePartnershipPayload) => Promise<void>;
}

const GENRE_OPTIONS = [
  "Pop",
  "Rock",
  "Jazz",
  "EDM",
  "Hip Hop",
  "Dangdut",
  "Indie",
  "Metal",
  "R&B",
  "Festival",
  "Lainnya",
];

const emptyCategory = (): TicketCategoryDraft => ({
  name: "",
  price: 0,
  stock: 100,
  description: "",
});

export default function PartnershipForm({
  mode,
  packages,
  selectedPackageId,
  onSelectPackage,
  initialValues,
  defaultUser,
  submitting = false,
  onCancel,
  onSubmit,
}: PartnershipFormProps) {
  const [localPackageId, setLocalPackageId] = useState<number>(
    initialValues?.package_id || selectedPackageId || packages[0]?.id || 1
  );
  const packageId =
    mode === "create" && selectedPackageId
      ? selectedPackageId
      : localPackageId || packages[0]?.id || 1;

  const selectedPackage = packages.find(
    (p) => Number(p.id) === Number(packageId)
  );
  const supportsBanner = packageSupportsBanner(selectedPackage);

  const [eoName, setEoName] = useState(initialValues?.eo_name || "");
  const [companyName, setCompanyName] = useState(initialValues?.company_name || "");
  const [picName, setPicName] = useState(
    initialValues?.pic_name || defaultUser?.name || ""
  );
  const [picEmail, setPicEmail] = useState(
    initialValues?.pic_email || defaultUser?.email || ""
  );
  const [picPhone, setPicPhone] = useState(
    initialValues?.pic_phone || defaultUser?.phone || ""
  );

  const [eventName, setEventName] = useState(initialValues?.event_name || "");
  const [eventGenre, setEventGenre] = useState(initialValues?.event_genre || "Pop");
  const [eventCity, setEventCity] = useState(initialValues?.event_city || "");
  const [eventVenue, setEventVenue] = useState(initialValues?.event_venue || "");
  const [estimatedCapacity, setEstimatedCapacity] = useState(
    initialValues?.estimated_capacity ? String(initialValues.estimated_capacity) : ""
  );
  const [eventDate, setEventDate] = useState(
    initialValues?.event_date ? String(initialValues.event_date).slice(0, 10) : ""
  );
  const [eventTime, setEventTime] = useState(
    initialValues?.event_time ? String(initialValues.event_time).slice(0, 5) : ""
  );
  const [posterUrl, setPosterUrl] = useState(initialValues?.poster_url || "");
  const [eventDescription, setEventDescription] = useState(
    initialValues?.event_description || ""
  );
  const [eoNotes, setEoNotes] = useState(initialValues?.eo_notes || "");

  // Banner Iklan Homepage (khusus paket 3 & 6 bulan)
  const [bannerTitle, setBannerTitle] = useState(initialValues?.banner_title || "");
  const [bannerImage, setBannerImage] = useState(initialValues?.banner_image || "");
  const [bannerImageMode, setBannerImageMode] = useState<"file" | "url">(
    initialValues?.banner_image && initialValues.banner_image.startsWith("http")
      ? "url"
      : "file"
  );
  const [bannerFileName, setBannerFileName] = useState("");
  const [uploadingBanner, setUploadingBanner] = useState(false);

  const [categories, setCategories] = useState<TicketCategoryDraft[]>(
    initialValues?.ticket_categories_draft &&
      initialValues.ticket_categories_draft.length > 0
      ? initialValues.ticket_categories_draft
      : [{ name: "Regular", price: 150000, stock: 200, description: "" }]
  );

  const [uploadingPoster, setUploadingPoster] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSelectPkg = (pkg: CooperationPackage) => {
    setLocalPackageId(pkg.id);
    onSelectPackage?.(pkg.id);
    if (!packageSupportsBanner(pkg)) {
      setBannerTitle("");
      setBannerImage("");
      setBannerFileName("");
    }
  };

  const handlePosterFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);
    setUploadingPoster(true);
    try {
      const url = await uploadPartnershipPoster(file);
      setPosterUrl(url);
    } catch (err: unknown) {
      setFormError(
        err instanceof Error ? err.message : "Gagal mengunggah poster event"
      );
    } finally {
      setUploadingPoster(false);
      e.target.value = "";
    }
  };

  const handleBannerFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);
    setUploadingBanner(true);
    try {
      const url = await uploadPartnershipBanner(file);
      setBannerImage(url);
      setBannerFileName(file.name);
    } catch (err: unknown) {
      setFormError(
        err instanceof Error ? err.message : "Gagal mengunggah gambar banner"
      );
    } finally {
      setUploadingBanner(false);
      e.target.value = "";
    }
  };

  const updateCategory = (
    idx: number,
    patch: Partial<TicketCategoryDraft>
  ) => {
    setCategories((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, ...patch } : item))
    );
  };

  const removeCategory = (idx: number) => {
    if (categories.length <= 1) return;
    setCategories((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!eoName.trim() || !picName.trim() || !picEmail.trim() || !picPhone.trim()) {
      setFormError("Lengkapi data EO dan penanggung jawab (PIC).");
      return;
    }

    if (
      !eventName.trim() ||
      !eventCity.trim() ||
      !eventVenue.trim() ||
      !eventDate ||
      !eventDescription.trim()
    ) {
      setFormError("Lengkapi seluruh detail rencana event.");
      return;
    }

    if (supportsBanner) {
      const hasAnyBanner = Boolean(bannerTitle.trim() || bannerImage.trim());
      if (hasAnyBanner && (!bannerTitle.trim() || !bannerImage.trim())) {
        setFormError(
          "Jika mengisi banner iklan homepage, judul dan gambar banner wajib dilengkapi."
        );
        return;
      }
    }

    for (let i = 0; i < categories.length; i++) {
      const c = categories[i];
      if (!c.name.trim()) {
        setFormError(`Nama kategori tiket #${i + 1} wajib diisi.`);
        return;
      }
      if (Number(c.price) < 0 || !Number.isFinite(Number(c.price))) {
        setFormError(`Harga kategori "${c.name}" tidak valid.`);
        return;
      }
      if (!Number.isInteger(Number(c.stock)) || Number(c.stock) <= 0) {
        setFormError(`Kuota kategori "${c.name}" minimal 1 tiket.`);
        return;
      }
    }

    try {
      await onSubmit({
        package_id: packageId,
        eo_name: eoName.trim(),
        company_name: companyName.trim() || undefined,
        pic_name: picName.trim(),
        pic_email: picEmail.trim(),
        pic_phone: picPhone.trim(),
        event_name: eventName.trim(),
        event_genre: eventGenre || undefined,
        event_city: eventCity.trim(),
        event_venue: eventVenue.trim(),
        estimated_capacity: estimatedCapacity ? Number(estimatedCapacity) : null,
        event_date: eventDate,
        event_time: eventTime || undefined,
        poster_url: posterUrl.trim() || undefined,
        event_description: eventDescription.trim(),
        ticket_categories_draft: categories.map((c) => ({
          name: c.name.trim(),
          price: Number(c.price) || 0,
          stock: Number(c.stock) || 1,
          description: c.description?.trim() || "",
        })),
        eo_notes: eoNotes.trim() || undefined,
        banner_title: supportsBanner ? bannerTitle.trim() || undefined : undefined,
        banner_image: supportsBanner ? bannerImage.trim() || undefined : undefined,
      });
    } catch (err: unknown) {
      setFormError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat menyimpan pengajuan"
      );
    }
  };

  const inputClass =
    "w-full px-3.5 py-2.5 bg-white border border-gray-300 rounded-xl text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#111d5e] focus:border-transparent transition-all";
  const labelClass = "block text-xs font-bold text-gray-700 mb-1.5";
  const resolvedBannerPreview = resolveBannerImageUrl(bannerImage);

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {formError && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{formError}</span>
        </div>
      )}

      {/* 1. Paket Kerja Sama */}
      <div className="space-y-3">
        <h3 className="text-sm font-black text-gray-900 uppercase tracking-wider">
          1. Pilihan Paket Kerja Sama
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {packages.map((pkg) => {
            const active = Number(packageId) === Number(pkg.id);
            const hasBannerPerk = packageSupportsBanner(pkg);
            return (
              <button
                key={pkg.id}
                type="button"
                onClick={() => handleSelectPkg(pkg)}
                className={`text-left p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                  active
                    ? "border-[#111d5e] bg-blue-50/50 ring-1 ring-[#111d5e]"
                    : "border-gray-200 bg-white hover:border-gray-300"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-blue-600">{pkg.duration}</p>
                    {hasBannerPerk && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-700">
                        + Banner
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-bold text-gray-900 mt-0.5">{pkg.name}</p>
                </div>
                <p className="text-base font-black text-[#111d5e] mt-3 tabular-nums">
                  {formatRupiah(pkg.price)}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Identitas Penyelenggara / PIC */}
      <div className="space-y-4 pt-6 border-t border-gray-100">
        <h3 className="text-sm font-black text-gray-900 uppercase tracking-wider">
          2. Data Penyelenggara (EO) &amp; PIC
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Nama Event Organizer / Brand *</label>
            <input
              type="text"
              value={eoName}
              onChange={(e) => setEoName(e.target.value)}
              placeholder="Contoh: Nada Kreasi Live"
              className={inputClass}
              required
            />
          </div>
          <div>
            <label className={labelClass}>Nama Perusahaan / Badan Usaha (Opsional)</label>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Contoh: PT Nada Kreasi Nusantara"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Nama Lengkap PIC *</label>
            <input
              type="text"
              value={picName}
              onChange={(e) => setPicName(e.target.value)}
              placeholder="Nama penanggung jawab"
              className={inputClass}
              required
            />
          </div>
          <div>
            <label className={labelClass}>Email PIC *</label>
            <input
              type="email"
              value={picEmail}
              onChange={(e) => setPicEmail(e.target.value)}
              placeholder="email@eoanda.com"
              className={inputClass}
              required
            />
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass}>Nomor WhatsApp / HP Aktif PIC *</label>
            <input
              type="tel"
              value={picPhone}
              onChange={(e) => setPicPhone(e.target.value)}
              placeholder="081234567890"
              className={inputClass}
              required
            />
          </div>
        </div>
      </div>

      {/* 3. Detail Rencana Event */}
      <div className="space-y-4 pt-6 border-t border-gray-100">
        <h3 className="text-sm font-black text-gray-900 uppercase tracking-wider">
          3. Detail Rencana Event
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Nama Event / Konser *</label>
            <input
              type="text"
              value={eventName}
              onChange={(e) => setEventName(e.target.value)}
              placeholder="Contoh: Malam Melodi Nusantara 2026"
              className={inputClass}
              required
            />
          </div>
          <div>
            <label className={labelClass}>Genre / Kategori</label>
            <select
              value={eventGenre}
              onChange={(e) => setEventGenre(e.target.value)}
              className={inputClass}
            >
              {GENRE_OPTIONS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Kota *</label>
            <input
              type="text"
              value={eventCity}
              onChange={(e) => setEventCity(e.target.value)}
              placeholder="Contoh: Jakarta"
              className={inputClass}
              required
            />
          </div>
          <div>
            <label className={labelClass}>Lokasi / Venue *</label>
            <input
              type="text"
              value={eventVenue}
              onChange={(e) => setEventVenue(e.target.value)}
              placeholder="Contoh: Istora Senayan"
              className={inputClass}
              required
            />
          </div>
          <div>
            <label className={labelClass}>Tanggal Event *</label>
            <input
              type="date"
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              className={inputClass}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Jam Mulai</label>
              <input
                type="time"
                value={eventTime}
                onChange={(e) => setEventTime(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Kapasitas Venue</label>
              <input
                type="number"
                min={1}
                value={estimatedCapacity}
                onChange={(e) => setEstimatedCapacity(e.target.value)}
                placeholder="5000"
                className={inputClass}
              />
            </div>
          </div>

          <div className="sm:col-span-2 space-y-2">
            <label className={labelClass}>Poster Event (URL atau Upload Gambar)</label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={posterUrl}
                onChange={(e) => setPosterUrl(e.target.value)}
                placeholder="https://... atau unggah gambar poster"
                className={`${inputClass} flex-1`}
              />
              <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-gray-300 bg-white text-xs font-bold text-gray-700 hover:bg-gray-50 cursor-pointer shrink-0 transition-colors">
                {uploadingPoster ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Mengunggah...
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4 text-[#111d5e]" />
                    Upload Poster
                  </>
                )}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePosterFileChange}
                  disabled={uploadingPoster}
                  className="hidden"
                />
              </label>
            </div>
            {posterUrl && (
              <div className="mt-2 flex items-center gap-3 p-2.5 rounded-xl bg-gray-50 border border-gray-200">
                <img
                  src={posterUrl}
                  alt="Preview poster"
                  className="w-24 h-14 rounded-lg object-cover bg-gray-200 shrink-0"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-gray-700 flex items-center gap-1">
                    <ImageIcon className="w-3.5 h-3.5 text-[#111d5e]" />
                    Poster terpasang
                  </p>
                  <p className="text-[11px] text-gray-500 truncate">{posterUrl}</p>
                </div>
              </div>
            )}
          </div>

          <div className="sm:col-span-2">
            <label className={labelClass}>Deskripsi Event &amp; Lineup *</label>
            <textarea
              rows={3}
              value={eventDescription}
              onChange={(e) => setEventDescription(e.target.value)}
              placeholder="Jelaskan konsep acara, bintang tamu/artis, dan informasi penting untuk pengunjung..."
              className={`${inputClass} resize-none`}
              required
            />
          </div>
        </div>
      </div>

      {/* 4. Rancangan Kategori Tiket */}
      <div className="space-y-4 pt-6 border-t border-gray-100">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-black text-gray-900 uppercase tracking-wider">
              4. Rancangan Kategori Tiket
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Minimal 1 kategori tiket; otomatis dibuat saat pengajuan disetujui Admin.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCategories((prev) => [...prev, emptyCategory()])}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#111d5e] text-[#111d5e] text-xs font-bold hover:bg-[#111d5e] hover:text-white transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Kategori
          </button>
        </div>

        <div className="space-y-3">
          {categories.map((cat, idx) => (
            <div
              key={idx}
              className="p-4 rounded-2xl bg-gray-50 border border-gray-200/80 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
            >
              <div className="sm:col-span-5">
                <label className={labelClass}>Nama Kategori *</label>
                <input
                  type="text"
                  value={cat.name}
                  onChange={(e) => updateCategory(idx, { name: e.target.value })}
                  placeholder="Misal: Presale / VIP"
                  className={inputClass}
                  required
                />
              </div>
              <div className="sm:col-span-3">
                <label className={labelClass}>Harga (Rp) *</label>
                <input
                  type="number"
                  min={0}
                  value={cat.price}
                  onChange={(e) =>
                    updateCategory(idx, { price: Number(e.target.value) || 0 })
                  }
                  className={inputClass}
                  required
                />
              </div>
              <div className="sm:col-span-3">
                <label className={labelClass}>Kuota Tiket *</label>
                <input
                  type="number"
                  min={1}
                  value={cat.stock}
                  onChange={(e) =>
                    updateCategory(idx, { stock: Number(e.target.value) || 1 })
                  }
                  className={inputClass}
                  required
                />
              </div>
              <div className="sm:col-span-1 flex justify-end">
                <button
                  type="button"
                  onClick={() => removeCategory(idx)}
                  disabled={categories.length <= 1}
                  title="Hapus kategori"
                  className="p-2.5 rounded-xl text-gray-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 5. Form Banner Iklan Bersyarat (Hanya Paket 3 & 6 Bulan) */}
      <div className="space-y-4 pt-6 border-t border-gray-100">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-black text-gray-900 uppercase tracking-wider">
              5. Banner Iklan Homepage
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Tersedia khusus untuk paket 3 Bulan dan 6 Bulan; otomatis aktif setelah pembayaran lunas.
            </p>
          </div>
          {supportsBanner && (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 self-start">
              Termasuk dalam Paket {selectedPackage?.name}
            </span>
          )}
        </div>

        {supportsBanner ? (
          <div className="p-5 sm:p-6 rounded-2xl border border-gray-200 bg-gray-50/60">
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
              <div className="lg:col-span-3 space-y-4">
                <div>
                  <label className={labelClass}>Judul Banner Promo (Opsional)</label>
                  <input
                    type="text"
                    value={bannerTitle}
                    onChange={(e) => setBannerTitle(e.target.value)}
                    placeholder="Contoh: Malam Melodi Nusantara 2026 - Istora Senayan"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Link Tujuan Banner</label>
                  <input
                    type="text"
                    readOnly
                    value="Otomatis menuju halaman event Anda setelah pembayaran lunas"
                    className={`${inputClass} bg-gray-100 text-gray-500 cursor-not-allowed`}
                  />
                </div>

                <div>
                  <span className={labelClass}>Pilihan Sumber Gambar Banner</span>
                  <div className="inline-flex p-0.5 bg-gray-200/70 rounded-lg mb-3">
                    {(
                      [
                        ["file", "Upload File", Upload],
                        ["url", "Pakai Link URL", LinkIcon],
                      ] as const
                    ).map(([m, text, Icon]) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setBannerImageMode(m)}
                        className={`px-3 py-1.5 rounded-md text-xs flex items-center gap-1.5 transition-colors cursor-pointer ${
                          bannerImageMode === m
                            ? "bg-white text-gray-900 font-bold shadow-2xs"
                            : "text-gray-600 hover:text-gray-900"
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" /> {text}
                      </button>
                    ))}
                  </div>

                  {bannerImageMode === "file" ? (
                    <label className="flex flex-col items-center justify-center w-full h-28 border border-dashed border-gray-300 bg-white rounded-xl cursor-pointer hover:border-[#111d5e] hover:bg-gray-50 transition-colors">
                      {uploadingBanner ? (
                        <div className="flex items-center gap-2 text-xs font-semibold text-gray-600">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Mengunggah banner...
                        </div>
                      ) : (
                        <>
                          <Upload className="w-5 h-5 text-gray-400 mb-1.5" />
                          <span className="text-xs font-semibold text-gray-700 px-3 text-center">
                            {bannerFileName ||
                              (bannerImage ? "Banner terunggah (klik untuk ganti)" : "Pilih gambar banner dari perangkat")}
                          </span>
                          <span className="text-[11px] text-gray-400 mt-0.5">
                            PNG, JPG, WEBP, atau GIF, maks. 10 MB
                          </span>
                        </>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingBanner}
                        className="hidden"
                        onChange={handleBannerFileChange}
                      />
                    </label>
                  ) : (
                    <input
                      type="url"
                      value={bannerImage}
                      onChange={(e) => setBannerImage(e.target.value)}
                      placeholder="https://..."
                      className={inputClass}
                    />
                  )}
                </div>
              </div>

              {/* Pratinjau Banner (sama seperti Admin BannersTab) */}
              <div className="lg:col-span-2">
                <span className={labelClass}>Pratinjau Banner</span>
                <div className="relative aspect-[16/10] bg-gray-100 rounded-xl overflow-hidden border border-gray-200 flex items-center justify-center">
                  {resolvedBannerPreview ? (
                    <>
                      <img
                        src={resolvedBannerPreview}
                        alt="Pratinjau banner"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                      />
                      <div className="absolute inset-x-0 bottom-0 p-3 bg-black/65 text-white">
                        <p className="text-xs font-bold line-clamp-1">
                          {bannerTitle || eventName || "Judul banner promo"}
                        </p>
                      </div>
                    </>
                  ) : (
                    <div className="text-center text-gray-400 p-4">
                      <ImageIcon className="w-8 h-8 mx-auto mb-1.5 opacity-60" />
                      <p className="text-xs font-semibold">Belum ada gambar banner</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-2xl border border-gray-200 bg-gray-50 flex items-start gap-3 text-xs text-gray-600">
            <Lock className="w-4 h-4 text-gray-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-gray-800">
                Form Banner Iklan Tidak Tersedia untuk Paket {selectedPackage?.name || "Ini"}
              </p>
              <p className="mt-0.5 leading-relaxed">
                Paket Per Event dan Paket 1 Bulan tidak mendapatkan akses iklan banner slider di
                homepage. Pilih <strong>Paket 3 Bulan</strong> atau <strong>Paket 6 Bulan</strong>{" "}
                di atas jika ingin menyertakan banner iklan.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* 6. Catatan Tambahan */}
      <div className="space-y-2 pt-6 border-t border-gray-100">
        <label className={labelClass}>
          {mode === "edit"
            ? "Catatan Perbaikan untuk Admin (Opsional)"
            : "Catatan Tambahan untuk Admin (Opsional)"}
        </label>
        <textarea
          rows={2}
          value={eoNotes}
          onChange={(e) => setEoNotes(e.target.value)}
          placeholder={
            mode === "edit"
              ? "Jelaskan bagian yang sudah diperbaiki..."
              : "Info tambahan mengenai jadwal, izin venue, atau kebutuhan petugas..."
          }
          className={`${inputClass} resize-none`}
        />
      </div>

      {/* Submit Actions */}
      <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-6 py-2.5 rounded-full border border-gray-300 text-sm font-bold text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer"
          >
            Batal
          </button>
        )}
        <button
          type="submit"
          disabled={submitting || uploadingPoster || uploadingBanner}
          className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full text-sm font-bold text-white bg-[#111d5e] hover:bg-[#0c1543] disabled:opacity-60 disabled:cursor-not-allowed transition-all shadow-sm cursor-pointer"
        >
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          {mode === "edit"
            ? submitting
              ? "Mengirim Ulang..."
              : "Simpan & Kirim Ulang Pengajuan"
            : submitting
            ? "Mengirim Pengajuan..."
            : "Kirim Pengajuan Kerja Sama"}
        </button>
      </div>
    </form>
  );
}
