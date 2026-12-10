"use client";

import React from "react";
import {
  Lock,
  Ticket,
  UserCheck,
  Clock,
  Users,
  ShoppingBag,
  Globe,
  TrendingUp,
} from "lucide-react";
import type { PetugasDashboard } from "@/services/dashboardService";

interface PetugasDashboardTabProps {
  canViewReports: boolean;
  dashboard: PetugasDashboard | null;
}

export default function PetugasDashboardTab({
  canViewReports,
  dashboard,
}: PetugasDashboardTabProps) {
  if (!canViewReports) {
    return (
      <div className="p-10 rounded-3xl bg-white border border-gray-200 text-center space-y-3 shadow-xs max-w-xl mx-auto">
        <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 text-[#111d5e] flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h3 className="font-bold text-gray-900 text-base">Akses Dashboard Laporan Dibatasi</h3>
        <p className="text-xs text-gray-500 max-w-sm mx-auto">
          Akun Anda tidak memiliki izin <strong>view_reports</strong> pada event ini. Hubungi Admin untuk membuka akses laporan.
        </p>
      </div>
    );
  }

  const totalTickets = dashboard?.total_tickets ?? 0;
  const onlineTickets = dashboard?.online_tickets ?? 0;
  const offlineTickets = dashboard?.offline_tickets ?? 0;
  const checkedIn = dashboard?.checked_in ?? 0;
  const notCheckedIn = dashboard?.not_checked_in ?? 0;
  const remainingTickets = dashboard?.remaining_tickets ?? 0;

  const attendancePercentage =
    totalTickets > 0 ? Math.round((checkedIn / totalTickets) * 100) : 0;
  const onlinePct = totalTickets > 0 ? Math.round((onlineTickets / totalTickets) * 100) : 0;
  const offlinePct = totalTickets > 0 ? Math.round((offlineTickets / totalTickets) * 100) : 0;

  const kpis = [
    {
      label: "Total Tiket Terjual",
      value: totalTickets,
      sub: "Online + Loket OTS",
      icon: <Ticket className="w-5 h-5 text-[#111d5e]" />,
      iconBg: "bg-[#111d5e]/10",
      valueColor: "text-[#111d5e]",
    },
    {
      label: "Sudah Check-In",
      value: checkedIn,
      sub: `${attendancePercentage}% dari terjual`,
      icon: <UserCheck className="w-5 h-5 text-emerald-600" />,
      iconBg: "bg-emerald-50",
      valueColor: "text-emerald-600",
    },
    {
      label: "Belum Check-In",
      value: notCheckedIn,
      sub: "Menunggu di gerbang",
      icon: <Clock className="w-5 h-5 text-amber-600" />,
      iconBg: "bg-amber-50",
      valueColor: "text-amber-600",
    },
    {
      label: "Sisa Kapasitas Venue",
      value: remainingTickets,
      sub: "Kuota tersedia",
      icon: <Users className="w-5 h-5 text-gray-700" />,
      iconBg: "bg-gray-100",
      valueColor: "text-gray-900",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((stat) => (
          <div
            key={stat.label}
            className="p-5 rounded-2xl border border-gray-200 bg-white shadow-xs flex items-start justify-between gap-4"
          >
            <div className="space-y-1">
              <p className="text-xs font-bold text-gray-500">{stat.label}</p>
              <p className={`text-3xl font-black tabular-nums ${stat.valueColor}`}>
                {stat.value}
              </p>
              <p className="text-[11px] text-gray-400 font-medium">{stat.sub}</p>
            </div>
            <div
              className={`w-11 h-11 rounded-2xl ${stat.iconBg} flex items-center justify-center shrink-0`}
            >
              {stat.icon}
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Split: Kehadiran & Kanal Penjualan */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Progress Kehadiran */}
        <div className="lg:col-span-7 p-6 rounded-3xl bg-white border border-gray-200 shadow-xs flex flex-col justify-between space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-base font-extrabold text-gray-900 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#111d5e]" />
                Tingkat Kehadiran Pengunjung Venue
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Perbandingan pengunjung yang sudah scan QR masuk vs total tiket terjual
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 font-black text-sm tabular-nums">
              {attendancePercentage}%
            </span>
          </div>

          <div className="space-y-2.5">
            <div className="w-full bg-gray-100 rounded-full h-4 overflow-hidden">
              <div
                className="bg-emerald-500 h-4 rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, attendancePercentage)}%` }}
              />
            </div>
            <div className="flex justify-between text-xs text-gray-500 font-medium">
              <span>{checkedIn} Sudah Masuk</span>
              <span>{notCheckedIn} Belum Masuk</span>
            </div>
          </div>

          <p className="text-xs text-gray-500 bg-slate-50 border border-slate-200/80 rounded-xl p-3">
            Dari total <strong className="text-gray-800">{totalTickets}</strong> tiket terjual, sebanyak{" "}
            <strong className="text-emerald-700">{checkedIn}</strong> pengunjung telah berhasil melakukan check-in di gerbang masuk.
          </p>
        </div>

        {/* Ringkasan Kanal Penjualan */}
        <div className="lg:col-span-5 p-6 rounded-3xl bg-white border border-gray-200 shadow-xs space-y-4">
          <h3 className="text-base font-extrabold text-gray-900">
            Rincian Kanal Penjualan
          </h3>

          <div className="space-y-3">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#111d5e] text-white flex items-center justify-center shrink-0">
                  <Globe className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-900">Penjualan Online</p>
                  <p className="text-[11px] text-gray-500">{onlinePct}% dari total tiket</p>
                </div>
              </div>
              <span className="text-xl font-black text-[#111d5e] tabular-nums">
                {onlineTickets}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-900">Penjualan Offline OTS</p>
                  <p className="text-[11px] text-gray-500">{offlinePct}% dari total tiket</p>
                </div>
              </div>
              <span className="text-xl font-black text-amber-700 tabular-nums">
                {offlineTickets}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
