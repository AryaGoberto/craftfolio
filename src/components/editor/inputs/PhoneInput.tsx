"use client";

import { useState } from "react";
import {
  COUNTRY_DIAL_OPTIONS,
  detectDialCode,
  formatPhoneOnBlur,
  sanitizePhoneInput,
  validatePhoneNumber,
} from "@/lib/guided-inputs";

import { FieldIssueHint } from "@/components/editor/IssueDiagnosticUi";
import type { IssueHighlightTone } from "@/lib/issue-focus";

interface PhoneInputProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  highlightTone?: IssueHighlightTone | null;
  issueMessage?: string;
}

export function PhoneInput({
  id = "basics-phone-input",
  value,
  onChange,
  placeholder = "+62 812-3456-7890",
  highlightTone,
  issueMessage,
}: PhoneInputProps) {
  const [selectedDialCode, setSelectedDialCode] = useState<string>(() =>
    value.trim().startsWith("+") ? detectDialCode(value) : "+62"
  );
  const [touched, setTouched] = useState(false);

  const activeDialCode = value.trim().startsWith("+")
    ? detectDialCode(value)
    : selectedDialCode;

  const validation = validatePhoneNumber(value);
  const showError = touched && !validation.valid;
  const activeTone: IssueHighlightTone | null =
    highlightTone ?? (showError ? "fix" : null);
  const effectiveMessage =
    issueMessage ?? (showError ? validation.error : undefined);

  const handleDialCodeChange = (nextCode: string) => {
    setSelectedDialCode(nextCode);
    const trimmed = value.trim();
    if (!trimmed) return;
    onChange(formatPhoneOnBlur(trimmed.replace(/^\+\d+\s*/, ""), nextCode));
  };

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const cleaned = sanitizePhoneInput(e.target.value);
    onChange(cleaned);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Allow navigation/edit/copy-paste shortcuts
    if (
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      e.key.length > 1
    ) {
      return;
    }
    // Block alphabetic letters & invalid symbols immediately
    if (!/[\d+\s-]/.test(e.key)) {
      e.preventDefault();
    }
  };

  const handleBlur = () => {
    setTouched(true);
    const formatted = formatPhoneOnBlur(value, activeDialCode);
    if (formatted !== value) {
      onChange(formatted);
    }
  };

  return (
    <div className="space-y-1">
      <div className="flex items-stretch">
        <select
          aria-label="Kode negara telepon"
          value={activeDialCode}
          onChange={(e) => handleDialCodeChange(e.target.value)}
          className={`h-9 px-2 text-[12px] font-mono text-ui-text-secondary bg-ui-panel border border-r-0 rounded-l-lg focus:outline-none focus:ring-1 focus:ring-ui-focus shrink-0 ${
            activeTone === "fix"
              ? "border-ui-error"
              : activeTone === "review"
                ? "border-ui-warning"
                : "border-ui-border"
          }`}
        >
          {COUNTRY_DIAL_OPTIONS.map((opt) => (
            <option key={opt.code} value={opt.code}>
              {opt.flag} {opt.code}
            </option>
          ))}
        </select>
        <input
          id={id}
          type="tel"
          inputMode="numeric"
          autoComplete="tel"
          value={value}
          onChange={handleTextChange}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
          placeholder={placeholder}
          aria-invalid={Boolean(activeTone) || undefined}
          aria-describedby={effectiveMessage ? `${id}-error` : undefined}
          className={`flex-1 min-w-0 h-9 px-3 text-[13px] text-ui-text bg-ui-card border rounded-r-lg focus:outline-none focus:ring-1 placeholder:text-ui-text-placeholder ${
            activeTone === "fix"
              ? "border-ui-error ring-2 ring-ui-error/20 focus:ring-ui-error"
              : activeTone === "review"
                ? "border-ui-warning ring-2 ring-ui-warning/20 focus:ring-ui-warning"
                : "border-ui-border focus:ring-ui-focus"
          }`}
        />
      </div>

      {effectiveMessage && (
        <div id={`${id}-error`}>
          <FieldIssueHint
            match={{
              tone: activeTone ?? "fix",
              message: effectiveMessage,
            }}
          />
        </div>
      )}
    </div>
  );
}
