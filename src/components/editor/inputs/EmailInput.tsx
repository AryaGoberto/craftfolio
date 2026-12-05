"use client";

import { useState } from "react";
import {
  getEmailDomainSuggestions,
  validateEmailInput,
} from "@/lib/guided-inputs";

interface EmailInputProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export function EmailInput({
  id = "basics-email-input",
  value,
  onChange,
  placeholder = "nama@gmail.com",
}: EmailInputProps) {
  const [touched, setTouched] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const suggestions = isFocused ? getEmailDomainSuggestions(value) : [];
  const validation = validateEmailInput(value);
  const showError = touched && !validation.valid;
  const showTypoHint = touched && Boolean(validation.suggestedFix);

  const applySuggestion = (nextEmail: string) => {
    onChange(nextEmail);
    setTouched(true);
  };

  return (
    <div className="space-y-1.5">
      <input
        id={id}
        type="email"
        inputMode="email"
        autoComplete="email"
        spellCheck={false}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setIsFocused(true)}
        onBlur={() => {
          setIsFocused(false);
          setTouched(true);
        }}
        placeholder={placeholder}
        aria-invalid={showError || undefined}
        aria-describedby={
          showError
            ? `${id}-error`
            : showTypoHint
              ? `${id}-typo`
              : undefined
        }
        className={`w-full h-9 px-3 text-[13px] text-ui-text bg-ui-card border rounded-lg focus:outline-none focus:ring-1 placeholder:text-ui-text-placeholder ${
          showError
            ? "border-ui-error focus:ring-ui-error"
            : "border-ui-border focus:ring-ui-focus"
        }`}
      />

      {suggestions.length > 0 && (
        <div
          className="flex flex-wrap items-center gap-1"
          role="group"
          aria-label="Saran domain email"
        >
          {suggestions.map((candidate) => (
            <button
              key={candidate}
              type="button"
              onMouseDown={(e) => {
                // Apply before input onBlur fires
                e.preventDefault();
                applySuggestion(candidate);
              }}
              onClick={() => applySuggestion(candidate)}
              className="px-2 py-0.5 rounded bg-ui-subtle hover:bg-ui-primary-soft border border-ui-border text-[11px] font-mono text-ui-text-secondary hover:text-ui-primary-soft-text transition-colors"
            >
              @{candidate.split("@")[1]}
            </button>
          ))}
        </div>
      )}

      {showError && validation.error && (
        <p id={`${id}-error`} className="text-[11px] text-ui-error-text leading-snug">
          {validation.error}
        </p>
      )}

      {showTypoHint && validation.suggestedFix && (
        <div
          id={`${id}-typo`}
          className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-ui-warning-bg border border-ui-warning-border text-[11px] text-ui-warning-text"
        >
          <span>
            Maksud Anda{" "}
            <strong className="font-mono">{validation.suggestedFix}</strong>?
          </span>
          <button
            type="button"
            onClick={() => applySuggestion(validation.suggestedFix!)}
            className="font-medium underline hover:no-underline shrink-0"
          >
            Perbaiki
          </button>
        </div>
      )}
    </div>
  );
}
