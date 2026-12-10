"use client";

import React, { useCallback, useState } from "react";
import { Plus, Trash2, ClipboardList, Package as PackageIcon } from "lucide-react";
import {
  UI,
  Field,
  FormPanel,
  SectionBar,
  Pagination,
  usePagination,
  RupiahInput,
} from "./adminShared";
import PartnershipSubmissionsPanel from "./PartnershipSubmissionsPanel";
import { formatRupiah } from "@/lib/utils";
import type { CooperationPackage } from "@/services/packageService";
import { packageSupportsBanner, type PartnershipCounts } from "@/services/partnershipService";

interface PackagesTabProps {
  packages: CooperationPackage[];
  showPackageForm: boolean;
  setShowPackageForm: (show: boolean) => void;
  packageForm: Partial<CooperationPackage>;
  setPackageForm: React.Dispatch<React.SetStateAction<Partial<CooperationPackage>>>;
  handleSavePackage: () => void;
  handleDeletePackage: (id: number) => void;
  onPartnershipChanged?: () => void;
  onOpenEventsTab?: () => void;
}

export default function PackagesTab({
  packages,
  showPackageForm,
  setShowPackageForm,
  packageForm,
  setPackageForm,
  handleSavePackage,
  handleDeletePackage,
  onPartnershipChanged,
  onOpenEventsTab,
}: PackagesTabProps) {
  const [subTab, setSubTab] = useState<"submissions" | "packages">("submissions");
  const [pendingCount, setPendingCount] = useState<number>(0);

  const packagePg = usePagination(packages);

  const handleCountsChange = useCallback((counts: PartnershipCounts) => {
    setPendingCount(counts.pending);
  }, []);

  return (
    <div className="space-y-6">
      {/* Sub-Tab Switcher inside "Paket Kerja Sama EO" */}
      <div className="flex flex-wrap items-center gap-2 border-b border-gray-200 pb-4">
        <button
          type="button"
          onClick={() => setSubTab("submissions")}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
            subTab === "submissions"
              ? "bg-[#111d5e] text-white"
              : "bg-white border border-gray-200 text-gray-700 hover:bg-gray-50"
          }`}
        >
          <ClipboardList className="w-4 h-4" />
          <span>Pengajuan EO</span>
          {pendingCount > 0 && (
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                subTab === "submissions"
                  ? "bg-amber-400 text-[#111d5e]"
                  : "bg-amber-100 text-amber-800"
              }`}
            >
              {pendingCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setSubTab("packages")}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
            subTab === "packages"
              ? "bg-[#111d5e] text-white"
              : "bg-white border border-gray-200 text-gray-700 hover:bg-gray-50"
          }`}
        >
          <PackageIcon className="w-4 h-4" />
          <span>Daftar Paket ({packages.length})</span>
        </button>
      </div>

      {subTab === "submissions" ? (
        <PartnershipSubmissionsPanel
          onPartnershipChanged={onPartnershipChanged}
          onOpenEventsTab={onOpenEventsTab}
          onCountsChange={handleCountsChange}
        />
      ) : (
        <div className="space-y-6">
          <SectionBar
            text={`${packages.length} paket kerja sama EO`}
            action={
              <button
                onClick={() => setShowPackageForm(!showPackageForm)}
                className={UI.btn}
              >
                <Plus className="w-4 h-4" /> Tambah Paket
              </button>
            }
          />

          {showPackageForm && (
            <FormPanel
              title="Paket Kerja Sama Baru"
              onClose={() => setShowPackageForm(false)}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { key: "name", label: "Nama Paket", type: "text" },
                  { key: "duration", label: "Durasi (contoh: 1 bulan)", type: "text" },
                  { key: "price", label: "Harga (Rp)", type: "number" },
                ].map(({ key, label, type }) => (
                  <Field key={key} label={label}>
                    {key === "price" ? (
                      <RupiahInput
                        value={packageForm.price}
                        onChange={(n) => setPackageForm({ ...packageForm, price: n })}
                      />
                    ) : (
                      <input
                        type={type}
                        value={
                          (key === "name" ? packageForm.name : packageForm.duration) || ""
                        }
                        onChange={(e) =>
                          setPackageForm({ ...packageForm, [key]: e.target.value })
                        }
                        className={UI.input}
                      />
                    )}
                  </Field>
                ))}
                <Field label="Deskripsi Paket" className="sm:col-span-2">
                  <textarea
                    rows={2}
                    value={packageForm.description || ""}
                    onChange={(e) =>
                      setPackageForm({ ...packageForm, description: e.target.value })
                    }
                    className={`${UI.input} resize-none`}
                  />
                </Field>
                <label className="sm:col-span-2 flex items-start gap-3 p-3.5 rounded-xl border border-gray-200 bg-gray-50 cursor-pointer hover:bg-gray-100/70 transition-colors">
                  <input
                    type="checkbox"
                    checked={Boolean(packageForm.includes_banner)}
                    onChange={(e) =>
                      setPackageForm({ ...packageForm, includes_banner: e.target.checked })
                    }
                    className="mt-0.5 w-4 h-4 rounded border-gray-300 text-[#111d5e] focus:ring-[#111d5e]"
                  />
                  <span>
                    <span className="block text-sm font-semibold text-gray-900">
                      Sertakan Slot Banner Iklan Homepage
                    </span>
                    <span className="block text-xs text-gray-500 mt-0.5">
                      EO yang memilih paket ini dapat mengunggah banner iklan saat pengajuan dan otomatis tayang setelah pembayaran lunas.
                    </span>
                  </span>
                </label>
              </div>
              <div className="flex gap-2 mt-6">
                <button onClick={handleSavePackage} className={UI.btn}>
                  Simpan Paket
                </button>
                <button
                  onClick={() => setShowPackageForm(false)}
                  className={UI.btnGhost}
                >
                  Batal
                </button>
              </div>
            </FormPanel>
          )}

          {packages.length === 0 ? (
            <p className={`${UI.card} text-sm text-gray-500 text-center py-10`}>
              Belum ada paket kerja sama yang terdaftar.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {packagePg.pageItems.map((pkg) => (
                  <div
                    key={pkg.id}
                    className={`${UI.card} p-5 flex flex-col border-t-[3px] border-t-[#111d5e] shadow-2xs hover:shadow-xs transition-shadow`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="text-base font-bold text-gray-900">{pkg.name}</h4>
                        <p className="text-xs text-gray-500 font-semibold">{pkg.duration}</p>
                      </div>
                      <button
                        onClick={() => handleDeletePackage(pkg.id)}
                        className={UI.iconBtnDanger}
                        title="Hapus Paket"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xl font-black text-[#111d5e] mt-4 tabular-nums">
                      {formatRupiah(pkg.price)}
                    </p>
                    {packageSupportsBanner(pkg) && (
                      <span className="inline-flex items-center self-start mt-2 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#111d5e]/10 text-[#111d5e]">
                        Termasuk Banner Iklan
                      </span>
                    )}
                    <p className="text-xs text-gray-600 mt-2 leading-relaxed">
                      {pkg.description || "-"}
                    </p>
                  </div>
                ))}
              </div>
              <Pagination {...packagePg} onChange={packagePg.setPage} />
            </>
          )}
        </div>
      )}
    </div>
  );
}
