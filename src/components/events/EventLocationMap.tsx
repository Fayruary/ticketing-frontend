"use client";

import React from "react";
import { ExternalLink, MapPin, Navigation } from "lucide-react";

interface EventLocationMapProps {
  venue?: string;
  address?: string;
  city?: string;
  latitude?: number | string | null;
  longitude?: number | string | null;
}

export default function EventLocationMap({
  venue,
  address,
  city,
  latitude,
  longitude,
}: EventLocationMapProps) {
  const latNum =
    latitude !== null && latitude !== undefined && String(latitude).trim() !== ""
      ? Number(latitude)
      : NaN;
  const lngNum =
    longitude !== null && longitude !== undefined && String(longitude).trim() !== ""
      ? Number(longitude)
      : NaN;

  const hasCoords = Number.isFinite(latNum) && Number.isFinite(lngNum);

  const locationParts = [venue, address, city].filter(
    (part): part is string => Boolean(part && part.trim().length > 0)
  );
  const textQuery = locationParts.join(", ");

  const mapQuery = hasCoords ? `${latNum},${lngNum}` : textQuery;
  const hasLocation = mapQuery.length > 0;

  const embedUrl = hasLocation
    ? `https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&z=15&output=embed`
    : null;
  const externalMapUrl = hasLocation
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`
    : null;

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#111d5e]/8 text-[#111d5e] flex items-center justify-center shrink-0">
              <MapPin className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base sm:text-lg font-bold text-slate-900">
                {venue || "Venue Belum Ditentukan"}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {address
                  ? `${address}${city ? `, ${city}` : ""}`
                  : city
                    ? `${city}, Indonesia`
                    : "Alamat lengkap lokasi belum dilampirkan oleh penyelenggara."}
              </p>
              {hasCoords && (
                <p className="text-xs text-slate-400 font-mono">
                  Koordinat: {latNum.toFixed(6)}, {lngNum.toFixed(6)}
                </p>
              )}
            </div>
          </div>

          {externalMapUrl && (
            <a
              href={externalMapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold text-[#111d5e] bg-slate-50 border border-slate-200 hover:bg-[#111d5e] hover:text-white hover:border-[#111d5e] transition-colors shrink-0"
            >
              <Navigation className="w-4 h-4" />
              <span>Buka di Google Maps</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>

        {embedUrl ? (
          <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
            <iframe
              title={`Peta lokasi ${venue || city || "event"}`}
              src={embedUrl}
              className="w-full h-[280px] sm:h-[360px] border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center space-y-2">
            <MapPin className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-sm font-semibold text-slate-700">
              Peta Lokasi Belum Tersedia
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Penyelenggara belum menambahkan nama venue atau alamat lengkap untuk event ini.
            </p>
          </div>
        )}
      </div>

      <p className="text-xs text-slate-500 leading-relaxed">
        Disarankan tiba lebih awal sebelum waktu acara dimulai untuk proses pemeriksaan tiket dan penukaran akses masuk di area venue.
      </p>
    </div>
  );
}
