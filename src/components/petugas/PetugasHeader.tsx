"use client";

import React from "react";
import Link from "next/link";
import {
  ShieldCheck,
  LogOut,
  RefreshCw,
  Lock,
  BarChart3,
  QrCode,
  Users,
  ShoppingBag,
  CalendarDays,
} from "lucide-react";
import CustomSelect from "@/components/ui/CustomSelect";
import { formatDate } from "@/lib/utils";
import type { AssignedEvent } from "@/services/staffService";

export type PetugasTab = "dashboard" | "checkin" | "visitors" | "offline";

interface PetugasHeaderProps {
  user: any;
  tab: PetugasTab;
  setTab: (tab: PetugasTab) => void;
  assignedEvents: AssignedEvent[];
  selectedEventId: string;
  setSelectedEventId: (id: string) => void;
  refreshing: boolean;
  canCheckin: boolean;
  canOfflineSales: boolean;
  canViewVisitors: boolean;
  canViewReports: boolean;
  logout: () => void;
  onLogoutRedirect: () => void;
}

export default function PetugasHeader({
  user,
  tab,
  setTab,
  assignedEvents,
  selectedEventId,
  setSelectedEventId,
  refreshing,
  canCheckin,
  canOfflineSales,
  canViewVisitors,
  canViewReports,
  logout,
  onLogoutRedirect,
}: PetugasHeaderProps) {
  const tabs: { id: PetugasTab; label: string; icon: React.ReactNode; allowed: boolean }[] = [
    {
      id: "dashboard",
      label: "Laporan & Statistik",
      icon: <BarChart3 className="w-4 h-4" />,
      allowed: canViewReports,
    },
    {
      id: "checkin",
      label: "Scan & Validasi QR",
      icon: <QrCode className="w-4 h-4" />,
      allowed: canCheckin,
    },
    {
      id: "visitors",
      label: "Daftar Pengunjung",
      icon: <Users className="w-4 h-4" />,
      allowed: canViewVisitors,
    },
    {
      id: "offline",
      label: "Penjualan OTS",
      icon: <ShoppingBag className="w-4 h-4" />,
      allowed: canOfflineSales,
    },
  ];

  const eventOptions = assignedEvents.map((evt) => {
    const evtId = evt.id || (evt as any).event_id;
    const evtName = evt.name || (evt as any).event_name || "Event Konser";
    const subParts = [evt.city, evt.event_date ? formatDate(evt.event_date) : ""].filter(Boolean);
    return {
      value: evtId,
      label: evtName,
      description: subParts.join(" · ") || undefined,
    };
  });

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-30 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Brand / Logo */}
        <div className="flex items-center gap-2.5 shrink-0">
          <Link href="/" className="flex items-center group">
            <img
              src="/logo-tix.png"
              alt="TixGoo Logo"
              className="h-8 w-auto object-contain transition-transform group-hover:scale-105"
            />
          </Link>
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#111d5e]/10 text-[#111d5e] text-[10px] font-black uppercase tracking-wider border border-[#111d5e]/20">
            <ShieldCheck className="w-3 h-3" />
            Petugas
          </span>
        </div>

        {/* Custom Event Switcher Dropdown */}
        <div className="flex items-center gap-2 flex-1 max-w-xs sm:max-w-sm justify-center">
          {assignedEvents.length > 0 && (
            <CustomSelect
              value={selectedEventId}
              onChange={setSelectedEventId}
              options={eventOptions}
              placeholder="Pilih Event Tugas..."
              searchable={assignedEvents.length > 4}
              searchPlaceholder="Cari event penugasan..."
              icon={<CalendarDays className="w-3.5 h-3.5" />}
              size="sm"
              className="w-full"
            />
          )}
          {refreshing && (
            <RefreshCw className="w-4 h-4 text-[#111d5e] animate-spin shrink-0 hidden sm:inline" />
          )}
        </div>

        {/* User Info & Logout */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-[#111d5e] text-white text-xs font-bold flex items-center justify-center shrink-0">
              {user?.name?.slice(0, 2).toUpperCase() || "PT"}
            </div>
            <div className="hidden md:flex flex-col text-left">
              <span className="text-xs font-bold text-gray-900 leading-tight">
                {user?.name}
              </span>
              <span className="text-[10px] font-bold text-emerald-600 uppercase">
                Petugas Lapangan
              </span>
            </div>
          </div>
          <button
            onClick={() => {
              logout();
              onLogoutRedirect();
            }}
            className="p-2 rounded-xl border border-gray-200 text-gray-500 hover:text-red-600 hover:bg-red-50 hover:border-red-200 transition-colors cursor-pointer"
            title="Keluar dari Akun"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Dynamic Tab Navigation */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-t border-gray-100 bg-slate-50/60">
        <div className="flex items-center gap-1.5 overflow-x-auto py-2 scrollbar-hide">
          {tabs.map((t) => {
            const isActive = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  isActive
                    ? "bg-[#111d5e] text-white shadow-xs"
                    : t.allowed
                    ? "bg-white text-gray-700 border border-gray-200/80 hover:border-[#111d5e]/40 hover:text-[#111d5e]"
                    : "bg-gray-100/80 text-gray-400 border border-transparent cursor-not-allowed opacity-65"
                }`}
                title={!t.allowed ? "Anda tidak memiliki hak akses untuk fitur ini" : undefined}
              >
                {t.icon}
                <span>{t.label}</span>
                {!t.allowed && <Lock className="w-3 h-3 ml-0.5 opacity-70" />}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
