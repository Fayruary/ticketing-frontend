"use client";

import React, { useState } from "react";
import { Lock, Users, RefreshCw, Search } from "lucide-react";

interface PetugasVisitorsTabProps {
  canViewVisitors: boolean;
  checkinHistory: any[];
  onRefresh: () => void;
  refreshing: boolean;
}

export default function PetugasVisitorsTab({
  canViewVisitors,
  checkinHistory,
  onRefresh,
  refreshing,
}: PetugasVisitorsTabProps) {
  const [search, setSearch] = useState("");

  if (!canViewVisitors) {
    return (
      <div className="p-10 rounded-3xl bg-white border border-gray-200 text-center space-y-3 max-w-xl mx-auto shadow-xs">
        <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 text-[#111d5e] flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h3 className="font-bold text-gray-900 text-base">Akses Riwayat Pengunjung Dibatasi</h3>
        <p className="text-xs text-gray-500 max-w-sm mx-auto">
          Akun Anda tidak memiliki izin <strong>view_visitors</strong> pada event ini. Hubungi Admin untuk mengaktifkan izin ini.
        </p>
      </div>
    );
  }

  const filteredHistory = checkinHistory.filter((v: any) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      (v.ticket_code && v.ticket_code.toLowerCase().includes(q)) ||
      (v.visitor_name && v.visitor_name.toLowerCase().includes(q)) ||
      (v.ticket_category && v.ticket_category.toLowerCase().includes(q)) ||
      (v.staff_name && v.staff_name.toLowerCase().includes(q))
    );
  });

  return (
    <section className="rounded-3xl bg-white border border-gray-200 shadow-xs overflow-hidden">
      <div className="p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-gray-100">
        <div>
          <h3 className="font-black text-base sm:text-lg text-gray-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-[#111d5e]" />
            Daftar Pengunjung Telah Check-In
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Total {checkinHistory.length} pengunjung hadir dan telah masuk venue
          </p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kode atau nama pengunjung..."
              className="w-full pl-8 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-800 placeholder-gray-400 focus:bg-white focus:outline-none focus:border-[#111d5e]"
            />
          </div>
          <button
            onClick={onRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-200 bg-white hover:bg-slate-50 text-xs font-bold text-[#111d5e] transition-colors shrink-0 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Segarkan
          </button>
        </div>
      </div>

      {filteredHistory.length === 0 ? (
        <p className="text-xs text-gray-400 text-center py-12 px-4">
          {search
            ? "Tidak ada pengunjung yang cocok dengan pencarian."
            : "Belum ada pengunjung yang melakukan check-in pada event ini."}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-gray-200 text-gray-500 font-bold bg-slate-50/70">
                <th className="py-3 px-5">Kode Tiket</th>
                <th className="py-3 px-4">Nama Pengunjung</th>
                <th className="py-3 px-4">Kategori Tiket</th>
                <th className="py-3 px-4">Waktu Masuk</th>
                <th className="py-3 px-5 text-right">Petugas Validator</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredHistory.map((v: any) => (
                <tr key={v.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-3.5 px-5 font-mono text-[#111d5e] font-bold">
                    {v.ticket_code}
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-gray-900">
                    {v.visitor_name || "Pengunjung"}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold bg-[#111d5e]/10 text-[#111d5e]">
                      {v.ticket_category || "General Pass"}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-gray-500">
                    {v.checkin_time
                      ? new Date(v.checkin_time).toLocaleString("id-ID", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })
                      : "-"}
                  </td>
                  <td className="py-3.5 px-5 text-right text-gray-600 font-medium">
                    {v.staff_name || "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
