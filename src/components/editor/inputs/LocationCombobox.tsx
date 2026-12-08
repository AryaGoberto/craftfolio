"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Globe, MapPin, X } from "lucide-react";
import type { AppLanguage } from "@/lib/i18n";
import {
  getQuickLocationOptions,
  searchIndonesianLocations,
  type RawIndonesiaLocationsDataset,
} from "@/lib/guided-inputs";

import type { IssueHighlightTone } from "@/lib/issue-focus";

interface LocationComboboxProps {
  id?: string;
  value: string;
  language: AppLanguage;
  onChange: (value: string) => void;
  placeholder?: string;
  highlightTone?: IssueHighlightTone | null;
}

let cachedLocationsDataset: RawIndonesiaLocationsDataset | null = null;
let loadingLocationsPromise: Promise<RawIndonesiaLocationsDataset> | null = null;

async function loadIndonesiaLocations(): Promise<RawIndonesiaLocationsDataset> {
  if (cachedLocationsDataset) return cachedLocationsDataset;
  if (!loadingLocationsPromise) {
    loadingLocationsPromise = import("@/data/indonesia-locations.json").then(
      (mod) => {
        const data = (mod.default ?? mod) as RawIndonesiaLocationsDataset;
        cachedLocationsDataset = data;
        return data;
      }
    );
  }
  return loadingLocationsPromise;
}

export function LocationCombobox({
  id = "location-combobox",
  value,
  language,
  onChange,
  placeholder,
  highlightTone,
}: LocationComboboxProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [dataset, setDataset] = useState<RawIndonesiaLocationsDataset | null>(
    () => cachedLocationsDataset
  );
  const [highlightIndex, setHighlightIndex] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);

  const ensureDatasetLoaded = () => {
    if (dataset) return;
    void loadIndonesiaLocations().then((loaded) => {
      setDataset(loaded);
    });
  };

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDownOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDownOutside);
    return () =>
      document.removeEventListener("mousedown", handlePointerDownOutside);
  }, [isOpen]);

  const options = useMemo(() => {
    if (!dataset) {
      return getQuickLocationOptions(language);
    }
    return searchIndonesianLocations(dataset, value, language, 14);
  }, [dataset, value, language]);

  const trimmed = value.trim();
  const hasExactMatch = options.some(
    (opt) => opt.value.toLowerCase() === trimmed.toLowerCase()
  );

  const handleSelectOption = (nextValue: string) => {
    onChange(nextValue);
    setIsOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      ensureDatasetLoaded();
      setIsOpen(true);
      setHighlightIndex(0);
      return;
    }

    if (!isOpen) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (options.length > 0) {
        setHighlightIndex((i) => (i + 1) % options.length);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (options.length > 0) {
        setHighlightIndex((i) => (i - 1 + options.length) % options.length);
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      const picked = options[highlightIndex];
      if (picked && trimmed) {
        handleSelectOption(picked.value);
      } else {
        setIsOpen(false);
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      setIsOpen(false);
    }
  };

  const defaultPlaceholder =
    language === "en"
      ? "Cari kota (contoh: Makassar) atau Remote"
      : "Cari kota (contoh: Makassar) atau Remote";

  return (
    <div ref={containerRef} className="relative">
      <div className="relative flex items-center">
        <MapPin
          className="w-3.5 h-3.5 text-ui-text-muted absolute left-2.5 pointer-events-none"
          aria-hidden="true"
        />
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={isOpen}
          aria-controls={`${id}-listbox`}
          aria-autocomplete="list"
          value={value}
          onFocus={() => {
            ensureDatasetLoaded();
            setIsOpen(true);
            setHighlightIndex(0);
          }}
          onChange={(e) => {
            ensureDatasetLoaded();
            onChange(e.target.value);
            setIsOpen(true);
            setHighlightIndex(0);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder || defaultPlaceholder}
          className={`w-full h-9 pl-8 pr-12 text-[13px] text-ui-text bg-ui-card border rounded-lg focus:outline-none focus:ring-1 placeholder:text-ui-text-placeholder ${
            highlightTone === "fix"
              ? "border-ui-error ring-2 ring-ui-error/20 focus:ring-ui-error"
              : highlightTone === "review"
                ? "border-ui-warning ring-2 ring-ui-warning/20 focus:ring-ui-warning"
                : "border-ui-border focus:ring-ui-focus"
          }`}
        />

        <div className="absolute right-1.5 flex items-center gap-0.5">
          {value && (
            <button
              type="button"
              onClick={() => {
                onChange("");
                setIsOpen(true);
              }}
              aria-label="Hapus lokasi"
              className="p-1 rounded text-ui-text-placeholder hover:text-ui-text hover:bg-ui-subtle"
            >
              <X className="w-3 h-3" />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              ensureDatasetLoaded();
              setIsOpen((prev) => !prev);
            }}
            aria-label="Buka daftar kota dan provinsi"
            className="p-1 rounded text-ui-text-secondary hover:text-ui-text hover:bg-ui-subtle"
          >
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${
                isOpen ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>
      </div>

      {isOpen && (
        <div
          id={`${id}-listbox`}
          role="listbox"
          aria-label="Pilihan lokasi kota dan provinsi"
          className="absolute z-40 mt-1 w-full max-h-60 overflow-y-auto bg-ui-card border border-ui-border-strong rounded-xl shadow-[0_8px_24px_rgba(0,0,0,0.12)] py-1 text-[12.5px]"
        >
          <div className="px-2.5 py-1 text-[10.5px] font-medium text-ui-text-muted border-b border-ui-divider flex items-center justify-between">
            <span>
              {trimmed
                ? "Hasil 38 Provinsi & 514 Kab/Kota"
                : "Saran cepat (ketik kota/provinsi mana saja)"}
            </span>
            <span className="font-mono uppercase">{language}</span>
          </div>

          {options.map((opt, idx) => {
            const isHighlighted = idx === highlightIndex;
            const isRemote = opt.value === "Remote";
            return (
              <button
                key={opt.key}
                type="button"
                role="option"
                aria-selected={opt.value === value}
                onMouseEnter={() => setHighlightIndex(idx)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleSelectOption(opt.value);
                }}
                onClick={() => handleSelectOption(opt.value)}
                className={`w-full text-left px-2.5 py-1.5 flex items-center justify-between gap-2 transition-colors ${
                  isHighlighted
                    ? "bg-ui-primary-soft text-ui-primary-soft-text"
                    : "text-ui-text hover:bg-ui-subtle"
                }`}
              >
                <span className="inline-flex items-center gap-1.5 min-w-0">
                  {isRemote ? (
                    <Globe className="w-3.5 h-3.5 text-ui-link shrink-0" />
                  ) : (
                    <MapPin className="w-3.5 h-3.5 text-ui-text-muted shrink-0" />
                  )}
                  <span className="truncate font-medium">{opt.label}</span>
                </span>
                <span className="text-[10.5px] text-ui-text-muted shrink-0">
                  {opt.subtitle}
                </span>
              </button>
            );
          })}

          {trimmed && !hasExactMatch && (
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                handleSelectOption(trimmed);
              }}
              onClick={() => handleSelectOption(trimmed)}
              className="w-full text-left px-2.5 py-1.5 border-t border-ui-divider text-ui-link hover:bg-ui-subtle flex items-center gap-1.5"
            >
              <Globe className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                Pakai lokasi kustom: <strong>&ldquo;{trimmed}&rdquo;</strong>
              </span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
