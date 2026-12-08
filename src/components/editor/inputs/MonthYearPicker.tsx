"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Calendar, ChevronLeft, ChevronRight, X } from "lucide-react";
import type { AppLanguage } from "@/lib/i18n";
import {
  formatMonthYearValue,
  MONTHS_EN,
  MONTHS_ID,
  parseMonthYearValue,
} from "@/lib/guided-inputs";

import type { IssueHighlightTone } from "@/lib/issue-focus";

interface MonthYearPickerProps {
  id?: string;
  value: string;
  language: AppLanguage;
  onChange: (value: string) => void;
  placeholder?: string;
  allowPresent?: boolean;
  align?: "left" | "right";
  highlightTone?: IssueHighlightTone | null;
}

const DEFAULT_FALLBACK_YEAR = 2026;
const YEAR_OPTIONS = Array.from({ length: 53 }, (_, idx) => 2032 - idx); // 2032 down to 1980

export function MonthYearPicker({
  id,
  value,
  language,
  onChange,
  placeholder,
  allowPresent = false,
  align = "left",
  highlightTone,
}: MonthYearPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const parsed = useMemo(() => parseMonthYearValue(value), [value]);
  const [viewYear, setViewYear] = useState<number>(
    () => parsed.year ?? DEFAULT_FALLBACK_YEAR
  );

  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [isOpen]);

  const monthLabels = language === "id" ? MONTHS_ID : MONTHS_EN;
  const presentText = language === "id" ? "Sekarang" : "Present";

  const openPopover = () => {
    setViewYear(parsed.year ?? DEFAULT_FALLBACK_YEAR);
    setIsOpen((prev) => !prev);
  };

  const pickMonth = (monthIndex: number) => {
    onChange(
      formatMonthYearValue(
        { isPresent: false, year: viewYear, monthIndex },
        language
      )
    );
    setIsOpen(false);
  };

  const pickYearOnly = () => {
    onChange(
      formatMonthYearValue(
        { isPresent: false, year: viewYear, monthIndex: null },
        language
      )
    );
    setIsOpen(false);
  };

  const togglePresent = () => {
    if (parsed.isPresent) {
      onChange("");
    } else {
      onChange(
        formatMonthYearValue(
          { isPresent: true, year: null, monthIndex: null },
          language
        )
      );
      setIsOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="relative flex items-center">
        <button
          id={id}
          type="button"
          onClick={openPopover}
          aria-expanded={isOpen}
          aria-haspopup="dialog"
          className={`w-full h-9 pl-8 pr-7 text-left text-[13px] bg-ui-card border rounded-lg transition-colors focus:outline-none focus:ring-1 ${
            highlightTone === "fix"
              ? "border-ui-error ring-2 ring-ui-error/20 focus:ring-ui-error"
              : highlightTone === "review"
                ? "border-ui-warning ring-2 ring-ui-warning/20 focus:ring-ui-warning"
                : isOpen
                  ? "border-ui-primary ring-1 ring-ui-focus"
                  : "border-ui-border hover:border-ui-border-strong focus:ring-ui-focus"
          } ${value ? "text-ui-text" : "text-ui-text-placeholder"}`}
        >
          <Calendar
            className="w-3.5 h-3.5 text-ui-text-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <span className="block truncate">
            {value || placeholder || "Pilih Bulan / Tahun"}
          </span>
        </button>

        {value && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange("");
            }}
            aria-label="Kosongkan tanggal"
            className="absolute right-1.5 p-1 rounded text-ui-text-placeholder hover:text-ui-text hover:bg-ui-subtle"
          >
            <X className="w-3 h-3" />
          </button>
        )}
      </div>

      {isOpen && (
        <div
          role="dialog"
          aria-label="Pilih bulan dan tahun"
          className={`absolute ${
            align === "right" ? "right-0" : "left-0"
          } z-40 mt-1 w-64 max-w-[calc(100vw-2rem)] bg-ui-card border border-ui-border-strong rounded-xl shadow-[0_8px_24px_rgba(0,0,0,0.12)] p-3 space-y-2.5`}
        >
          {/* Year Header Stepper + Quick Year Select */}
          <div className="flex items-center justify-between gap-1.5">
            <button
              type="button"
              onClick={() => setViewYear((y) => Math.max(1980, y - 1))}
              aria-label="Tahun sebelumnya"
              className="w-7 h-7 inline-flex items-center justify-center rounded border border-ui-border bg-ui-panel hover:bg-ui-subtle text-ui-text"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            <select
              aria-label="Pilih tahun"
              value={viewYear}
              onChange={(e) => setViewYear(Number.parseInt(e.target.value, 10))}
              className="h-7 px-2 text-[12.5px] font-semibold font-mono text-ui-text bg-ui-panel border border-ui-border rounded focus:outline-none focus:ring-1 focus:ring-ui-focus"
            >
              {YEAR_OPTIONS.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setViewYear((y) => Math.min(2032, y + 1))}
              aria-label="Tahun berikutnya"
              className="w-7 h-7 inline-flex items-center justify-center rounded border border-ui-border bg-ui-panel hover:bg-ui-subtle text-ui-text"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* 12-Month Grid */}
          <div className="grid grid-cols-3 gap-1.5">
            {monthLabels.map((label, idx) => {
              const isSelected =
                !parsed.isPresent &&
                parsed.year === viewYear &&
                parsed.monthIndex === idx;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => pickMonth(idx)}
                  className={`h-7 rounded text-[12px] font-medium transition-colors ${
                    isSelected
                      ? "bg-ui-primary text-white"
                      : "bg-ui-panel text-ui-text hover:bg-ui-subtle border border-ui-border"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {/* Footer Quick Actions: Year Only + Optional Present Toggle */}
          <div className="pt-2 border-t border-ui-divider flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-1.5">
              <button
                type="button"
                onClick={pickYearOnly}
                className={`flex-1 h-7 px-2 rounded text-[11.5px] font-medium border transition-colors ${
                  !parsed.isPresent &&
                  parsed.year === viewYear &&
                  parsed.monthIndex === null
                    ? "bg-ui-primary-soft border-ui-primary text-ui-primary-soft-text"
                    : "bg-ui-panel border-ui-border text-ui-text-secondary hover:text-ui-text hover:bg-ui-subtle"
                }`}
              >
                Hanya Tahun ({viewYear})
              </button>

              {allowPresent && (
                <button
                  type="button"
                  onClick={togglePresent}
                  className={`flex-1 h-7 px-2 rounded text-[11.5px] font-medium border transition-colors ${
                    parsed.isPresent
                      ? "bg-ui-primary text-white border-ui-primary"
                      : "bg-ui-panel border-ui-border text-ui-text hover:bg-ui-subtle"
                  }`}
                >
                  {presentText}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
