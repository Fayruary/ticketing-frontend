"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import PartnershipForm from "@/components/partnership/PartnershipForm";
import useAuth from "@/hooks/useAuth";
import { getPackages, type CooperationPackage } from "@/services/packageService";
import {
  createPartnershipSubmission,
  getMyPartnerships,
  packageSupportsBanner,
  type CreatePartnershipPayload,
  type PartnershipSubmission,
} from "@/services/partnershipService";
import { formatRupiah } from "@/lib/utils";
import {
  Handshake,
  CheckCircle2,
  ClipboardList,
  ArrowRight,
  MessageSquare,
  Lock,
} from "lucide-react";

const DEFAULT_PACKAGES: CooperationPackage[] = [
  {
    id: 1,
    name: "Paket Per Event",
    duration: "1 Event",
    price: 1500000,
    description:
      "Cocok untuk event tunggal atau konser skala sedang dengan kebutuhan validasi tiket instan.",
  },
  {
    id: 2,
    name: "Paket 1 Bulan",
    duration: "1 Bulan Unlimited",
    price: 3500000,
    description:
      "Ideal untuk Event Organizer yang menyelenggarakan beberapa konser dalam 1 bulan.",
  },
  {
    id: 3,
    name: "Paket 3 Bulan",
    duration: "3 Bulan Unlimited",
    price: 8500000,
    description:
      "Pilihan populer untuk festival musik dan tur konser berkala di beberapa kota.",
  },
  {
    id: 4,
    name: "Paket 6 Bulan",
    duration: "6 Bulan Exclusive",
    price: 15000000,
    description:
      "Kemitraan jangka panjang dengan dukungan operasional penuh dari tim TixGoo.",
  },
];

export default function KerjasamaPage() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();

  const [packages, setPackages] = useState<CooperationPackage[]>(DEFAULT_PACKAGES);
  const [selectedPackageId, setSelectedPackageId] = useState<number>(1);
  const [submitting, setSubmitting] = useState(false);
  const [createdSubmission, setCreatedSubmission] =
    useState<PartnershipSubmission | null>(null);
  const [myCount, setMyCount] = useState<number>(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = (await getPackages().catch(() => [])) as
          | CooperationPackage[]
          | { data?: CooperationPackage[] };
        const pkgs = Array.isArray(res) ? res : res?.data || [];
        if (!cancelled && pkgs.length > 0) {
          setPackages(pkgs);
          setSelectedPackageId(pkgs[0].id);
        }
      } catch {
        // Gunakan fallback default packages
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }
    let cancelled = false;
    getMyPartnerships()
      .then((list) => {
        if (!cancelled) setMyCount(list.length);
      })
      .catch(() => {
        if (!cancelled) setMyCount(0);
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, createdSubmission]);

  const visibleMyCount = isAuthenticated ? myCount : 0;

  const scrollToForm = (pkgId?: number) => {
    if (pkgId) setSelectedPackageId(pkgId);
    document
      .getElementById("form-pengajuan")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSubmitApplication = async (payload: CreatePartnershipPayload) => {
    setSubmitting(true);
    try {
      const created = await createPartnershipSubmission(payload);
      setCreatedSubmission(created);
      document
        .getElementById("form-pengajuan")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenWhatsAppHelp = () => {
    const phoneNumber = "6281234567890";
    const text = createdSubmission
      ? `Halo Admin TixGoo, saya baru mengirim pengajuan kerja sama dengan kode ${createdSubmission.submission_code} untuk event "${createdSubmission.event_name}". Mohon bantuannya jika ada informasi tambahan.`
      : `Halo Admin TixGoo, saya ingin berkonsultasi mengenai pengajuan kerja sama penjualan tiket event di TixGoo.`;
    window.open(
      `https://wa.me/${phoneNumber}?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const workflowSteps = [
    {
      num: "01",
      title: "Pilih Paket & Ajukan Event",
      desc: "Isi profil EO, detail acara, dan rancangan kategori tiket langsung di halaman ini.",
    },
    {
      num: "02",
      title: "Review oleh Admin TixGoo",
      desc: "Admin memeriksa kelayakan event dengan status Disetujui, Perlu Revisi, atau Ditolak.",
    },
    {
      num: "03",
      title: "Pembayaran Paket (Midtrans)",
      desc: "Setelah disetujui, selesaikan pembayaran paket via Midtrans dari halaman Status Pengajuan.",
    },
    {
      num: "04",
      title: "Tayang Otomatis & Pantau",
      desc: "Begitu lunas, event (dan banner iklan untuk paket 3/6 bulan) otomatis langsung tayang.",
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-white text-gray-900 font-sans selection:bg-blue-100 selection:text-blue-900">
      <Navbar />

      <main className="flex-1 w-full pb-20">
        {/* Hero Section */}
        <section className="border-b border-gray-100 bg-white">
          <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
            <div className="mx-auto max-w-3xl text-center">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-100 text-[#111d5e] text-xs font-bold mb-5">
                <Handshake className="w-4 h-4 text-blue-600" />
                <span>Program Kemitraan Event Organizer</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#111d5e] leading-[1.15]">
                Ajukan &amp; Jual Tiket Event Anda di TixGoo
              </h1>

              <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-gray-600 sm:text-base">
                Daftarkan konser, festival, atau acara Anda secara online. Pantau proses
                review Admin, revisi data bila diperlukan, hingga event tayang dan siap
                dijual ke pengunjung.
              </p>

              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => scrollToForm()}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-bold text-white bg-[#111d5e] hover:bg-[#0c1543] transition-all shadow-sm cursor-pointer"
                >
                  <span>Ajukan Kerja Sama</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

              </div>
            </div>
          </div>
        </section>

        {/* Pricelist Section */}
        <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">
                Pilihan Paket Kerja Sama
              </h2>
              <p className="text-sm text-gray-600 mt-1">
                Pilih paket yang sesuai dengan skala acara Anda lalu isi formulir pengajuan.
              </p>
            </div>
            <Link
              href="/kerjasama/status"
              className="inline-flex w-fit shrink-0 items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-5 py-2.5 text-sm font-bold text-[#111d5e] transition-colors hover:border-[#111d5e] hover:bg-blue-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111d5e] focus-visible:ring-offset-2"
            >
              <ClipboardList className="h-4 w-4" />
              <span>Pantau Pengajuan Saya</span>
              {visibleMyCount > 0 && (
                <span className="ml-0.5 rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-[#111d5e]">
                  {visibleMyCount}
                </span>
              )}
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {packages.map((pkg) => (
              <div
                key={pkg.id}
                className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md hover:border-gray-200 transition-all duration-200 flex flex-col justify-between space-y-6"
              >
                <div className="space-y-4">
                  <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-600 border border-blue-100">
                    {pkg.duration}
                  </span>

                  <h3 className="text-lg font-bold text-gray-900">{pkg.name}</h3>

                  <p className="text-2xl font-black text-[#111d5e] tabular-nums">
                    {formatRupiah(pkg.price)}
                  </p>

                  <p className="text-xs text-gray-600 leading-relaxed">
                    {pkg.description ||
                      "Termasuk sistem e-ticket QR Code, pembayaran Midtrans, dan dukungan validasi check-in."}
                  </p>

                  <ul className="pt-4 border-t border-gray-100 space-y-2 text-xs text-gray-700">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>E-Ticket QR Code Otomatis</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Pembayaran Online Midtrans</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Sistem Scan Check-in Petugas</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Pemantauan Status &amp; Penjualan</span>
                    </li>
                    {packageSupportsBanner(pkg) && (
                      <li className="flex items-center gap-2 font-semibold text-[#111d5e]">
                        <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
                        <span>Bonus Banner Iklan Homepage</span>
                      </li>
                    )}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => scrollToForm(pkg.id)}
                  className="w-full py-2.5 px-4 rounded-full font-bold text-xs bg-[#111d5e] hover:bg-[#0c1543] text-white transition-colors cursor-pointer"
                >
                  Pilih Paket Ini
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Workflow Section */}
        <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="p-6 sm:p-8 rounded-2xl border border-gray-100 bg-gray-50/70">
            <h2 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight mb-6">
              Alur Pengajuan Kerja Sama
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {workflowSteps.map((step) => (
                <div
                  key={step.num}
                  className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-2"
                >
                  <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-blue-50 text-[#111d5e] text-xs font-black border border-blue-100">
                    {step.num}
                  </span>
                  <h3 className="font-bold text-sm text-gray-900">{step.title}</h3>
                  <p className="text-xs text-gray-600 leading-relaxed">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Form Pengajuan Section */}
        <section
          id="form-pengajuan"
          className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 scroll-mt-24"
        >
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 mb-6 border-b border-gray-100">
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">
                  Formulir Pengajuan Event EO
                </h2>
                <p className="text-xs sm:text-sm text-gray-600 mt-1">
                  Pengajuan yang dikirim akan berstatus Pending sampai Admin TixGoo selesai
                  melakukan pengecekan.
                </p>
              </div>
              <Link
                href="/kerjasama/status"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#111d5e] hover:underline shrink-0"
              >
                <ClipboardList className="w-4 h-4" />
                Lihat Pengajuan Saya
              </Link>
            </div>

            {createdSubmission ? (
              <div className="p-6 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-emerald-700 uppercase tracking-wider">
                      Pengajuan Berhasil Dikirim · {createdSubmission.submission_code}
                    </p>
                    <h3 className="text-lg font-bold text-gray-900">
                      {createdSubmission.event_name}
                    </h3>
                    <p className="text-sm text-gray-700">
                      Status pengajuan Anda saat ini adalah{" "}
                      <span className="font-bold text-amber-700">Pending (Menunggu Review Admin)</span>.
                      Anda dapat memantau progres, catatan revisi, maupun status publikasi event
                      melalui halaman pemantauan.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Link
                    href="/kerjasama/status"
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-xs sm:text-sm font-bold text-white bg-[#111d5e] hover:bg-[#0c1543] transition-colors"
                  >
                    <ClipboardList className="w-4 h-4" />
                    Pantau Perkembangan Event
                  </Link>
                  <button
                    type="button"
                    onClick={() => setCreatedSubmission(null)}
                    className="px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold text-[#111d5e] border border-[#111d5e] hover:bg-[#111d5e] hover:text-white transition-colors cursor-pointer"
                  >
                    Ajukan Event Lainnya
                  </button>
                </div>
              </div>
            ) : authLoading ? (
              <div className="py-12 text-center text-sm text-gray-500">
                Memeriksa status login...
              </div>
            ) : !isAuthenticated ? (
              <div className="py-10 px-4 text-center space-y-4">
                <div className="w-12 h-12 rounded-full bg-blue-50 border border-blue-100 text-[#111d5e] flex items-center justify-center mx-auto">
                  <Lock className="w-5 h-5" />
                </div>
                <div className="space-y-1 max-w-md mx-auto">
                  <h3 className="text-base font-bold text-gray-900">
                    Masuk ke Akun TixGoo untuk Mengajukan Kerja Sama
                  </h3>
                  <p className="text-xs text-gray-600">
                    Pengajuan terhubung dengan akun Anda agar dapat memantau status review Admin,
                    mengirim revisi, dan melihat progres event Anda.
                  </p>
                </div>
                <div className="flex items-center justify-center gap-3 pt-1">
                  <Link
                    href="/login?redirect=/kerjasama"
                    className="px-6 py-2.5 rounded-full text-xs sm:text-sm font-bold text-white bg-[#111d5e] hover:bg-[#0c1543] transition-colors"
                  >
                    Masuk Sekarang
                  </Link>
                  <Link
                    href="/register"
                    className="px-6 py-2.5 rounded-full text-xs sm:text-sm font-bold text-[#111d5e] border border-[#111d5e] hover:bg-[#111d5e] hover:text-white transition-colors"
                  >
                    Daftar Akun
                  </Link>
                </div>
              </div>
            ) : (
              <PartnershipForm
                mode="create"
                packages={packages}
                selectedPackageId={selectedPackageId}
                onSelectPackage={setSelectedPackageId}
                defaultUser={user}
                submitting={submitting}
                onSubmit={handleSubmitApplication}
              />
            )}
          </div>

          {/* Bantuan WhatsApp Opsional */}
          <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-3 p-5 rounded-2xl border border-gray-100 bg-gray-50/70">
            <p className="text-xs sm:text-sm text-gray-600">
              Butuh informasi tambahan sebelum atau sesudah mengajukan kerja sama?
            </p>
            <button
              type="button"
              onClick={handleOpenWhatsAppHelp}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-full border border-gray-300 bg-white text-xs font-bold text-gray-700 hover:border-[#111d5e] hover:text-[#111d5e] transition-colors cursor-pointer shrink-0"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              Hubungi Admin via WhatsApp
            </button>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
