"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";

export interface CustomSelectOption {
  value: string;
  label: string;
  description?: string;
  badge?: string;
  disabled?: boolean;
}

interface CustomSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: CustomSelectOption[];
  placeholder?: string;
  icon?: React.ReactNode;
  size?: "sm" | "md";
  searchable?: boolean;
  searchPlaceholder?: string;
  disabled?: boolean;
  className?: string;
  menuClassName?: string;
  menuAlign?: "left" | "right";
  variant?: "default" | "pill";
}

export default function CustomSelect({
  value,
  onChange,
  options,
  placeholder = "Pilih opsi...",
  icon,
  size = "md",
  searchable = false,
  searchPlaceholder = "Cari...",
  disabled = false,
  className = "",
  menuClassName = "",
  menuAlign = "left",
  variant = "default",
}: CustomSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery("");
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setQuery("");
      }
    };
    document.addEventListener("mousedown", onOutside);
    window.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      window.removeEventListener("keydown", onEsc);
    };
  }, []);

  const selectedOption = useMemo(
    () => options.find((o) => String(o.value) === String(value)),
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) =>
        o.label.toLowerCase().includes(q) ||
        (o.description && o.description.toLowerCase().includes(q))
    );
  }, [options, query]);

  const radiusClass = variant === "pill" ? "rounded-full" : "rounded-xl";
  const paddingClass =
    size === "sm"
      ? "px-3 py-1.5 text-xs min-h-[34px]"
      : "px-3.5 py-2.5 text-sm min-h-[42px]";

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          if (!disabled) setOpen((v) => !v);
        }}
        className={`w-full flex items-center justify-between gap-2.5 border text-left transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${radiusClass} ${paddingClass} ${
          open
            ? "bg-white border-[#111d5e] ring-2 ring-[#111d5e]/15 shadow-xs"
            : "bg-white border-gray-200 hover:border-[#111d5e]/50 hover:bg-slate-50/60"
        }`}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {icon && <span className="shrink-0 text-[#111d5e]">{icon}</span>}
          <span
            className={`truncate font-semibold ${
              selectedOption ? "text-gray-900" : "text-gray-400"
            }`}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </div>

        <ChevronDown
          className={`w-4 h-4 shrink-0 text-gray-500 transition-transform duration-200 ${
            open ? "rotate-180 text-[#111d5e]" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className={`absolute ${
            menuAlign === "right" ? "right-0" : "left-0"
          } mt-1.5 min-w-full w-max max-w-[min(92vw,340px)] z-50 bg-white rounded-2xl border border-gray-200 shadow-xl overflow-hidden animate-in fade-in duration-150 ${menuClassName}`}
        >
          {searchable && (
            <div className="p-2 border-b border-gray-100 bg-slate-50/70">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={searchPlaceholder}
                  autoFocus
                  className="w-full pl-8 pr-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs text-gray-800 focus:outline-none focus:border-[#111d5e]"
                />
              </div>
            </div>
          )}

          <div className="max-h-64 overflow-y-auto py-1.5 px-1.5 space-y-0.5">
            {filteredOptions.length === 0 ? (
              <p className="py-4 px-3 text-center text-xs text-gray-400">
                Tidak ada opsi yang cocok
              </p>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = String(opt.value) === String(value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    disabled={opt.disabled}
                    onClick={() => {
                      if (opt.disabled) return;
                      onChange(opt.value);
                      setOpen(false);
                      setQuery("");
                    }}
                    className={`w-full px-3 py-2 rounded-xl text-left flex items-center justify-between gap-3 transition-colors ${
                      opt.disabled
                        ? "opacity-45 cursor-not-allowed bg-gray-50"
                        : isSelected
                        ? "bg-[#111d5e]/[0.07] text-[#111d5e] cursor-pointer"
                        : "text-gray-700 hover:bg-slate-50 cursor-pointer"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-xs truncate ${
                            isSelected ? "font-bold text-[#111d5e]" : "font-semibold"
                          }`}
                        >
                          {opt.label}
                        </span>
                        {opt.badge && (
                          <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-gray-100 text-gray-600 shrink-0">
                            {opt.badge}
                          </span>
                        )}
                      </div>
                      {opt.description && (
                        <p className="text-[11px] text-gray-500 truncate mt-0.5">
                          {opt.description}
                        </p>
                      )}
                    </div>

                    {isSelected && (
                      <span className="w-5 h-5 rounded-full bg-[#111d5e] text-white flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
