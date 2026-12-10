"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import {
  QrCode,
  Camera,
  CameraOff,
  SwitchCamera,
  ImageUp,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Lock,
  Search,
  UserCheck,
  Calendar,
  Clock,
  MapPin,
  Ticket as TicketIcon,
  RotateCcw,
  Sparkles,
  Mail,
  User,
} from "lucide-react";
import {
  checkinTicket,
  validateTicketCode,
  type TicketValidationResult,
  type CheckinResponse,
} from "@/services/checkinService";
import { formatDate } from "@/lib/utils";

interface PetugasCheckinTabProps {
  canCheckin: boolean;
  selectedEventId: string;
  onCheckinSuccess?: () => void;
}

/**
 * Validasi ketat format isi QR Code E-Ticket TixGoo:
 * - JSON string dari backend: {"code":"TIX-...","invoice":"...","event":"...","name":"..."}
 * - Atau string kode tiket resmi TixGoo: TIX-... / TKT-...
 */
function extractStrictTicketQR(raw: string): { validFormat: boolean; code: string; reason?: string } {
  const trimmed = String(raw || "").trim();
  if (!trimmed) {
    return { validFormat: false, code: "", reason: "QR Code kosong atau tidak terbaca." };
  }

  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    try {
      const parsed = JSON.parse(trimmed);
      const candidate = String(parsed?.code || parsed?.ticket_code || "")
        .trim()
        .toUpperCase();
      if (candidate && /^T(IX|KT)-[A-Z0-9-]+$/i.test(candidate)) {
        return { validFormat: true, code: candidate };
      }
      return {
        validFormat: false,
        code: "",
        reason: "QR Code JSON tidak memiliki kode E-Ticket TixGoo yang valid.",
      };
    } catch {
      return {
        validFormat: false,
        code: "",
        reason: "Format QR Code tidak valid untuk E-Ticket TixGoo.",
      };
    }
  }

  const upper = trimmed.toUpperCase();
  if (/^T(IX|KT)-[A-Z0-9-]+$/i.test(upper)) {
    return { validFormat: true, code: upper };
  }

  const preview = trimmed.length > 36 ? `${trimmed.slice(0, 36)}...` : trimmed;
  return {
    validFormat: false,
    code: "",
    reason: `QR Code ("${preview}") bukan E-Ticket resmi TixGoo. Hanya QR tiket event yang dapat dipindai.`,
  };
}

export default function PetugasCheckinTab({
  canCheckin,
  selectedEventId,
  onCheckinSuccess,
}: PetugasCheckinTabProps) {
  const [ticketCodeInput, setTicketCodeInput] = useState("");
  const [loadingCheck, setLoadingCheck] = useState(false);
  const [loadingCheckin, setLoadingCheckin] = useState(false);

  // Camera Scanner State
  const [cameraActive, setCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scanHint, setScanHint] = useState<string>(
    "Arahkan kamera ke QR Code E-Ticket pengunjung"
  );

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastScanRef = useRef<{ raw: string; time: number }>({ raw: "", time: 0 });
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Hasil validasi (cek status)
  const [validationResult, setValidationResult] = useState<TicketValidationResult | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Hasil check-in langsung
  const [checkinResult, setCheckinResult] = useState<CheckinResponse | null>(null);
  const [checkinError, setCheckinError] = useState<string | null>(null);

  // Helper membersihkan input manual (ketik / paste)
  const cleanManualInput = (raw: string): string => {
    const trimmed = raw.trim();
    if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (parsed.code) return String(parsed.code).trim().toUpperCase();
        if (parsed.ticket_code) return String(parsed.ticket_code).trim().toUpperCase();
      } catch {
        // bukan JSON
      }
    }
    return trimmed.toUpperCase();
  };

  // Stop camera helper
  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  // Reset saat pindah event
  useEffect(() => {
    setValidationResult(null);
    setValidationError(null);
    setCheckinResult(null);
    setCheckinError(null);
    setTicketCodeInput("");
  }, [selectedEventId]);

  // 1. Validasi Kode Tiket ke Backend (Cek keaslian & kecocokan event)
  const validateCodeAgainstServer = useCallback(
    async (cleanCode: string) => {
      if (!cleanCode) return;

      try {
        setLoadingCheck(true);
        setValidationError(null);
        setCheckinResult(null);
        setCheckinError(null);

        const res = await validateTicketCode(cleanCode, selectedEventId);

        if (res.event_id && selectedEventId && String(res.event_id) !== String(selectedEventId)) {
          setValidationResult(null);
          setValidationError(
            `Tiket "${cleanCode}" terdaftar untuk event "${res.event_name}", bukan event yang sedang Anda kelola.`
          );
          return;
        }

        setValidationResult(res);
      } catch (err: any) {
        setValidationResult(null);
        setValidationError(
          err.message ||
            `Kode tiket "${cleanCode}" tidak ditemukan atau tidak terdaftar pada event ini.`
        );
      } finally {
        setLoadingCheck(false);
      }
    },
    [selectedEventId]
  );

  // Handler saat QR terbaca dari kamera atau file gambar
  const handleDecodedQRPayload = useCallback(
    (rawPayload: string) => {
      const now = Date.now();
      if (
        lastScanRef.current.raw === rawPayload &&
        now - lastScanRef.current.time < 2500
      ) {
        return;
      }
      lastScanRef.current = { raw: rawPayload, time: now };

      const parsed = extractStrictTicketQR(rawPayload);
      if (!parsed.validFormat) {
        setValidationResult(null);
        setCheckinResult(null);
        setCheckinError(null);
        setValidationError(parsed.reason || "QR Code tidak valid.");
        setScanHint("QR ditolak — bukan format E-Ticket TixGoo!");
        return;
      }

      setTicketCodeInput(parsed.code);
      setScanHint(`QR Terbaca: ${parsed.code} — memvalidasi...`);
      stopCamera();
      validateCodeAgainstServer(parsed.code);
    },
    [stopCamera, validateCodeAgainstServer]
  );

  // Start Camera & Loop jsQR
  const startCamera = useCallback(
    async (mode: "environment" | "user" = facingMode) => {
      stopCamera();
      setCameraError(null);
      setScanHint("Mengaktifkan kamera...");

      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        setCameraError(
          "Browser ini tidak mendukung akses kamera langsung. Gunakan HTTPS/localhost atau unggah gambar QR."
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        streamRef.current = stream;
        setCameraActive(true);
        setScanHint("Arahkan kamera ke QR Code E-Ticket pengunjung");

        // Tunggu render <video> element
        requestAnimationFrame(() => {
          const video = videoRef.current;
          if (!video) return;
          video.srcObject = stream;
          video.play().catch(() => {});

          let lastCheckAt = 0;
          const scanLoop = (timestamp: number) => {
            if (!streamRef.current || !videoRef.current) return;

            if (
              video.readyState === video.HAVE_ENOUGH_DATA &&
              timestamp - lastCheckAt >= 150
            ) {
              lastCheckAt = timestamp;
              const canvas = canvasRef.current;
              if (canvas && video.videoWidth > 0 && video.videoHeight > 0) {
                canvas.width = video.videoWidth;
                canvas.height = video.videoHeight;
                const ctx = canvas.getContext("2d", { willReadFrequently: true });
                if (ctx) {
                  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                  const qr = jsQR(imageData.data, imageData.width, imageData.height, {
                    inversionAttempts: "attemptBoth",
                  });
                  if (qr?.data) {
                    handleDecodedQRPayload(qr.data);
                    return;
                  }
                }
              }
            }
            rafRef.current = requestAnimationFrame(scanLoop);
          };

          rafRef.current = requestAnimationFrame(scanLoop);
        });
      } catch (err: any) {
        setCameraActive(false);
        if (err?.name === "NotAllowedError" || err?.name === "PermissionDeniedError") {
          setCameraError(
            "Izin akses kamera ditolak. Izinkan akses kamera di browser Anda untuk memindai QR Code."
          );
        } else if (err?.name === "NotFoundError") {
          setCameraError(
            "Kamera tidak ditemukan pada perangkat ini. Anda dapat mengunggah gambar QR atau mengetik kode tiket."
          );
        } else {
          setCameraError(err?.message || "Gagal membuka kamera perangkat.");
        }
      }
    },
    [facingMode, handleDecodedQRPayload, stopCamera]
  );

  const handleToggleFacingMode = () => {
    const next = facingMode === "environment" ? "user" : "environment";
    setFacingMode(next);
    if (cameraActive) {
      startCamera(next);
    }
  };

  // Upload Gambar QR untuk didecode dengan jsQR
  const handleScanImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const qr = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: "attemptBoth",
        });
        if (!qr?.data) {
          setValidationResult(null);
          setCheckinResult(null);
          setValidationError("QR Code tidak terbaca pada gambar yang dipilih.");
          return;
        }
        handleDecodedQRPayload(qr.data);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleValidateSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const clean = cleanManualInput(ticketCodeInput);
    if (!clean) return;
    await validateCodeAgainstServer(clean);
  };

  // 2. Proses Check-in Masuk Venue
  const handleProcessCheckin = async (codeToUse?: string) => {
    const targetCode = cleanManualInput(codeToUse || ticketCodeInput);
    if (!targetCode) return;

    try {
      setLoadingCheckin(true);
      setCheckinError(null);

      const res = await checkinTicket(targetCode, selectedEventId);
      setCheckinResult(res);

      if (validationResult && validationResult.ticket_code === targetCode) {
        setValidationResult({
          ...validationResult,
          status: "used",
          is_valid: false,
          status_label: "Sudah Digunakan (Telah Masuk)",
          checkin_time: new Date().toISOString(),
        });
      }

      if (onCheckinSuccess) {
        onCheckinSuccess();
      }
    } catch (err: any) {
      setCheckinError(
        err.message ||
          "Gagal melakukan check-in. Pastikan tiket valid untuk event ini."
      );
    } finally {
      setLoadingCheckin(false);
    }
  };

  const handleReset = () => {
    setTicketCodeInput("");
    setValidationResult(null);
    setValidationError(null);
    setCheckinResult(null);
    setCheckinError(null);
    lastScanRef.current = { raw: "", time: 0 };
    setScanHint("Arahkan kamera ke QR Code E-Ticket pengunjung");
  };

  if (!canCheckin) {
    return (
      <div className="p-10 rounded-3xl bg-white border border-gray-200 text-center space-y-3 max-w-xl mx-auto shadow-xs">
        <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h3 className="font-bold text-gray-900 text-base">Akses Scan Check-in Dibatasi</h3>
        <p className="text-xs text-gray-500 max-w-sm mx-auto">
          Akun Anda tidak memiliki izin <strong>checkin</strong> pada event ini. Hubungi Admin untuk mengaktifkan izin scan tiket.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* LEFT SECTION: Kamera QR Scanner + Input Kode Manual */}
      <div className="lg:col-span-6 space-y-6">
        <section className="p-6 rounded-3xl bg-white border border-gray-200 shadow-xs space-y-5">
          {/* Header Section */}
          <div className="flex items-start justify-between gap-3 border-b border-gray-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#111d5e] text-white flex items-center justify-center shrink-0">
                <QrCode className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-lg font-black text-gray-900 tracking-tight">
                  Scan & Validasi E-Ticket
                </h2>
                <p className="text-xs text-gray-500">
                  Pindai QR Code via kamera atau masukkan kode tiket secara manual
                </p>
              </div>
            </div>
          </div>

          {/* Camera Control Bar */}
          <div className="flex flex-wrap items-center gap-2.5">
            {!cameraActive ? (
              <button
                type="button"
                onClick={() => startCamera()}
                className="flex-1 min-w-[180px] py-2.5 px-4 rounded-xl bg-[#111d5e] hover:bg-[#0c1543] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-xs transition-colors cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>Buka Kamera Scan QR</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <CameraOff className="w-4 h-4" />
                  <span>Tutup Kamera</span>
                </button>
                <button
                  type="button"
                  onClick={handleToggleFacingMode}
                  className="py-2.5 px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-gray-800 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                  title="Ganti Kamera Depan / Belakang"
                >
                  <SwitchCamera className="w-4 h-4" />
                  <span>Ganti</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="py-2.5 px-4 rounded-xl bg-slate-50 hover:bg-slate-100 border border-gray-200 text-[#111d5e] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <ImageUp className="w-4 h-4" />
              <span>Upload Gambar QR</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleScanImageFile}
              className="hidden"
            />
          </div>

          {/* Camera Viewport */}
          {cameraError && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{cameraError}</span>
            </div>
          )}

          {cameraActive && (
            <div className="relative rounded-2xl overflow-hidden bg-slate-950 border-2 border-[#111d5e] aspect-[4/3]">
              <video
                ref={videoRef}
                playsInline
                muted
                autoPlay
                className="w-full h-full object-cover"
              />
              <canvas ref={canvasRef} className="hidden" />

              {/* Viewfinder Framing Guide */}
              <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center p-6">
                <div className="w-48 h-48 sm:w-56 sm:h-56 relative">
                  <span className="absolute top-0 left-0 w-7 h-7 border-t-4 border-l-4 border-emerald-400 rounded-tl-xl" />
                  <span className="absolute top-0 right-0 w-7 h-7 border-t-4 border-r-4 border-emerald-400 rounded-tr-xl" />
                  <span className="absolute bottom-0 left-0 w-7 h-7 border-b-4 border-l-4 border-emerald-400 rounded-bl-xl" />
                  <span className="absolute bottom-0 right-0 w-7 h-7 border-b-4 border-r-4 border-emerald-400 rounded-br-xl" />
                </div>
              </div>

              <div className="absolute bottom-3 inset-x-4 flex justify-center pointer-events-none">
                <span className="px-3 py-1 rounded-full bg-black/70 text-white text-[11px] font-semibold backdrop-blur-xs text-center">
                  {scanHint}
                </span>
              </div>
            </div>
          )}

          {/* Form Input Manual */}
          <form onSubmit={handleValidateSubmit} className="space-y-4 pt-1">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                Kode Tiket (Hasil Scan QR / Input Manual)
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={ticketCodeInput}
                  onChange={(e) => setTicketCodeInput(e.target.value.toUpperCase())}
                  placeholder="Contoh: TIX-2612-AB12CD"
                  className="w-full pl-4 pr-10 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm font-mono font-bold text-gray-900 focus:bg-white focus:border-[#111d5e] focus:outline-none uppercase tracking-wider placeholder:font-sans placeholder:font-normal placeholder:text-gray-400"
                />
                {ticketCodeInput && (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-200 cursor-pointer"
                    title="Reset Input"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleValidateSubmit()}
                disabled={loadingCheck || !ticketCodeInput.trim()}
                className="px-4 py-3 rounded-xl font-bold text-xs sm:text-sm bg-white border-2 border-[#111d5e] text-[#111d5e] hover:bg-slate-50 flex items-center justify-center gap-2 transition-all disabled:opacity-50 cursor-pointer"
              >
                {loadingCheck ? (
                  <div className="w-4 h-4 border-2 border-[#111d5e] border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Search className="w-4 h-4" />
                )}
                Cek Status Validitas
              </button>

              <button
                type="button"
                onClick={() => handleProcessCheckin()}
                disabled={loadingCheckin || !ticketCodeInput.trim()}
                className="px-4 py-3 rounded-xl font-bold text-xs sm:text-sm bg-[#111d5e] text-white hover:bg-[#0c1543] flex items-center justify-center gap-2 transition-all disabled:opacity-50 shadow-sm cursor-pointer"
              >
                {loadingCheckin ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                Langsung Check-in
              </button>
            </div>
          </form>
        </section>

        {/* Ketentuan Verifikasi */}
        <section className="p-5 rounded-3xl bg-white border border-gray-200 shadow-xs text-xs text-gray-600 space-y-2">
          <p className="font-extrabold text-gray-900 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-[#111d5e]" />
            Ketentuan Pemindaian & Validasi Tiket:
          </p>
          <ul className="list-disc list-inside space-y-1 text-gray-600 leading-relaxed">
            <li>Hanya QR Code E-Ticket resmi milik event aktif yang diterima oleh sistem.</li>
            <li>QR Code sembarangan atau QR dari event lain otomatis ditolak.</li>
            <li>1 kode tiket hanya berlaku untuk 1 kali masuk venue (anti-duplikasi).</li>
          </ul>
        </section>
      </div>

      {/* RIGHT SECTION: Hasil Validasi & Check-in */}
      <div className="lg:col-span-6 space-y-5">
        {!validationError && !checkinError && !checkinResult && !validationResult && (
          <div className="p-10 rounded-3xl bg-white border border-dashed border-gray-300 text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 text-[#111d5e] flex items-center justify-center mx-auto">
              <QrCode className="w-7 h-7" />
            </div>
            <h3 className="font-extrabold text-base text-gray-900">
              Menunggu Pemindaian QR Tiket
            </h3>
            <p className="text-xs text-gray-500 max-w-xs mx-auto leading-relaxed">
              Aktifkan kamera di sebelah kiri untuk memindai QR Code pengunjung, atau masukkan kode tiket secara manual lalu klik <strong>Cek Status Validitas</strong>.
            </p>
          </div>
        )}

        {/* Notifikasi Error Validasi / QR Ngasal / Salah Event */}
        {validationError && (
          <div className="p-5 rounded-3xl bg-red-50 border-2 border-red-200 text-red-900 space-y-3 animate-in fade-in duration-200">
            <div className="flex items-start gap-3">
              <XCircle className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs">
                <p className="font-black text-base text-red-800">
                  Tiket Tidak Valid / Ditolak
                </p>
                <p className="text-red-900/80 leading-relaxed">{validationError}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="w-full py-2.5 rounded-xl bg-white border border-red-200 text-red-700 font-bold text-xs hover:bg-red-100/60 transition-colors cursor-pointer"
            >
              Pindai Ulang Tiket Lain
            </button>
          </div>
        )}

        {/* Notifikasi Error Check-In */}
        {checkinError && (
          <div className="p-5 rounded-3xl bg-amber-50 border-2 border-amber-200 text-amber-900 flex items-start gap-3 animate-in fade-in duration-200">
            <AlertCircle className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs">
              <p className="font-black text-base text-amber-900">Check-In Ditolak</p>
              <p className="text-amber-900/80 leading-relaxed">{checkinError}</p>
            </div>
          </div>
        )}

        {/* Notifikasi Sukses Langsung Check-In */}
        {checkinResult && checkinResult.success && (
          <div className="p-6 rounded-3xl bg-emerald-50 border-2 border-emerald-300 text-emerald-950 space-y-4 animate-in fade-in duration-200 shadow-xs">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-black text-base text-emerald-900">
                  CHECK-IN BERHASIL • DIIZINKAN MASUK
                </h4>
                <p className="text-xs text-emerald-700 font-medium">{checkinResult.message}</p>
              </div>
            </div>

            {checkinResult.ticket && (
              <div className="bg-white p-4 rounded-2xl border border-emerald-200 text-xs space-y-2 text-gray-800">
                <div className="flex justify-between items-center pb-1.5 border-b border-gray-100">
                  <span className="text-gray-500">Kode Tiket</span>
                  <span className="font-mono font-bold text-gray-900">
                    {checkinResult.ticket.ticket_code}
                  </span>
                </div>
                <div className="flex justify-between items-center pb-1.5 border-b border-gray-100">
                  <span className="text-gray-500">Nama Pemilik</span>
                  <span className="font-bold text-gray-900">
                    {checkinResult.ticket.owner_name || "-"}
                  </span>
                </div>
                <div className="flex justify-between items-center pb-1.5 border-b border-gray-100">
                  <span className="text-gray-500">Kategori Tiket</span>
                  <span className="font-bold text-[#111d5e]">
                    {checkinResult.ticket.ticket_category || "-"}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-500">Event</span>
                  <span className="font-semibold text-gray-900">
                    {checkinResult.ticket.event_name || "-"}
                  </span>
                </div>
              </div>
            )}

            <button
              onClick={handleReset}
              className="w-full py-3 rounded-xl text-xs font-bold bg-emerald-700 text-white hover:bg-emerald-800 transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Scan / Cek Tiket Berikutnya
            </button>
          </div>
        )}

        {/* HASIL VALIDASI TIKET DETAIL */}
        {validationResult && (
          <div
            className={`p-6 rounded-3xl border-2 space-y-5 animate-in fade-in duration-200 ${
              validationResult.is_valid
                ? "bg-emerald-50/70 border-emerald-400"
                : "bg-amber-50/70 border-amber-400"
            }`}
          >
            {/* Header Status Tiket */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4 border-gray-200/80">
              <div className="flex items-center gap-3">
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                    validationResult.is_valid
                      ? "bg-emerald-600 text-white"
                      : "bg-amber-500 text-white"
                  }`}
                >
                  {validationResult.is_valid ? (
                    <CheckCircle2 className="w-7 h-7" />
                  ) : (
                    <AlertCircle className="w-7 h-7" />
                  )}
                </div>
                <div>
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider mb-1 ${
                      validationResult.is_valid
                        ? "bg-emerald-200 text-emerald-950"
                        : "bg-amber-200 text-amber-950"
                    }`}
                  >
                    {validationResult.is_valid ? "Status: TIKET VALID" : "Status: SUDAH DIPAKAI"}
                  </span>
                  <h3 className="font-black text-lg text-gray-900 leading-tight">
                    {validationResult.status_label}
                  </h3>
                </div>
              </div>

              <div className="sm:text-right">
                <span className="text-[11px] text-gray-500 block">Kode Tiket</span>
                <span className="font-mono font-black text-base text-gray-900">
                  {validationResult.ticket_code}
                </span>
              </div>
            </div>

            {!validationResult.is_valid && validationResult.checkin_time && (
              <div className="p-3.5 bg-amber-100/80 rounded-2xl border border-amber-300 text-xs text-amber-950 space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-amber-800" />
                  Waktu Check-In Sebelumnya:
                </p>
                <p className="pl-5 font-semibold text-gray-900">
                  {new Date(validationResult.checkin_time).toLocaleString("id-ID", {
                    timeZone: "Asia/Jakarta",
                    dateStyle: "full",
                    timeStyle: "medium",
                  })}
                  {validationResult.checked_in_by_staff && (
                    <span>
                      {" "}
                      oleh petugas <strong>{validationResult.checked_in_by_staff}</strong>
                    </span>
                  )}
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-white p-4 rounded-2xl border border-gray-200/90">
              <div className="space-y-1">
                <span className="text-gray-400 font-semibold block">Pemegang Tiket</span>
                <p className="font-bold text-gray-900 text-sm flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-gray-400" />
                  {validationResult.owner_name}
                </p>
                {validationResult.owner_email && (
                  <p className="text-gray-500 flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-gray-400" />
                    {validationResult.owner_email}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <span className="text-gray-400 font-semibold block">Kategori Tiket</span>
                <p className="font-bold text-[#111d5e] text-sm flex items-center gap-1.5">
                  <TicketIcon className="w-3.5 h-3.5 text-[#111d5e]" />
                  {validationResult.ticket_category}
                </p>
                {validationResult.invoice_code && (
                  <p className="text-gray-500 font-mono text-[11px]">
                    Invoice: {validationResult.invoice_code}
                  </p>
                )}
              </div>

              <div className="space-y-1 sm:col-span-2 pt-2 border-t border-gray-100">
                <span className="text-gray-400 font-semibold block">Event Konser</span>
                <p className="font-bold text-gray-900 text-sm">{validationResult.event_name}</p>
                <p className="text-gray-500 flex items-center gap-2 flex-wrap">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-gray-400" />
                    {formatDate(validationResult.event_date)}
                  </span>
                  {validationResult.event_time && (
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-gray-400" />
                      {validationResult.event_time}
                    </span>
                  )}
                  {validationResult.venue && (
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-gray-400" />
                      {validationResult.venue}{" "}
                      {validationResult.city ? `(${validationResult.city})` : ""}
                    </span>
                  )}
                </p>
              </div>
            </div>

            {validationResult.is_valid ? (
              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleProcessCheckin(validationResult.ticket_code)}
                  disabled={loadingCheckin}
                  className="w-full py-3.5 px-6 rounded-xl font-black text-sm bg-emerald-600 hover:bg-emerald-700 text-white transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                >
                  {loadingCheckin ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <UserCheck className="w-5 h-5" />
                  )}
                  Check-in Pengunjung Sekarang (Izinkan Masuk)
                </button>
                <p className="text-[11px] text-center text-gray-500">
                  Menekan tombol ini akan menandai tiket sebagai sudah digunakan.
                </p>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleReset}
                className="w-full py-3 px-4 rounded-xl font-bold text-xs bg-gray-200 hover:bg-gray-300 text-gray-800 transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Cek Kode Tiket Pengunjung Lainnya
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
