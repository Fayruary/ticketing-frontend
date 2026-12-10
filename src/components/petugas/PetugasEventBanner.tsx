"use client";

import React from "react";
import { formatDate } from "@/lib/utils";
import { Calendar, Check, MapPin, ShieldCheck } from "lucide-react";
import type { AssignedEvent } from "@/services/staffService";

interface PetugasEventBannerProps {
  selectedEvent: AssignedEvent | undefined;
  canCheckin: boolean;
  canOfflineSales: boolean;
  canViewVisitors: boolean;
  canViewReports: boolean;
}

export default function PetugasEventBanner({
  selectedEvent,
  canCheckin,
  canOfflineSales,
  canViewVisitors,
  canViewReports,
}: PetugasEventBannerProps) {
  if (!selectedEvent) return null;

  const currentEventTitle =
    selectedEvent.name || (selectedEvent as any).event_name || "Event Konser";
  const permissions = selectedEvent.permissions || [];

  const permBadges = [
    { enabled: canCheckin, label: "Scan & Check-in", tone: "bg-emerald-50 text-emerald-700 border-emerald-200" },
    { enabled: canOfflineSales, label: "Penjualan OTS", tone: "bg-amber-50 text-amber-700 border-amber-200" },
    { enabled: canViewVisitors, label: "Daftar Pengunjung", tone: "bg-slate-100 text-[#111d5e] border-slate-200" },
    { enabled: canViewReports, label: "Laporan Statistik", tone: "bg-purple-50 text-purple-700 border-purple-200" },
  ].filter((p) => p.enabled);

  return (
    <section className="rounded-3xl bg-white border border-gray-200 shadow-xs overflow-hidden">
      <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-l-4 border-l-[#111d5e]">
        <div className="space-y-2 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Event Aktif Bertugas
            </span>
          </div>

          <h2 className="font-black text-xl sm:text-2xl text-gray-900 tracking-tight truncate">
            {currentEventTitle}
          </h2>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-gray-600">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Calendar className="w-3.5 h-3.5 text-[#111d5e]" />
              {formatDate(selectedEvent.event_date)}
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <MapPin className="w-3.5 h-3.5 text-rose-500" />
              {selectedEvent.venue || "Venue Konser"}
              {selectedEvent.city ? `, ${selectedEvent.city}` : ""}
            </span>
          </div>
        </div>

        {/* Hak Akses Petugas */}
        <div className="lg:text-right space-y-1.5 shrink-0">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-gray-500 uppercase tracking-wider">
            <ShieldCheck className="w-3.5 h-3.5 text-[#111d5e]" />
            Hak Akses Anda
          </span>
          <div className="flex items-center gap-1.5 flex-wrap lg:justify-end">
            {permBadges.map((badge) => (
              <span
                key={badge.label}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border ${badge.tone}`}
              >
                <Check className="w-3.5 h-3.5" />
                {badge.label}
              </span>
            ))}
            {permissions.length === 0 && (
              <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                Belum ada izin operasional
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
