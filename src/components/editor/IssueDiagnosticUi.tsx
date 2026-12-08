"use client";

import { AlertCircle, AlertTriangle, CheckCircle2, X } from "lucide-react";
import type {
  FieldHighlightMatch,
  IssueHighlightTone,
} from "@/lib/issue-focus";

export function getHighlightControlClasses(
  tone?: IssueHighlightTone | null
): string {
  if (tone === "fix") {
    return "border-ui-error ring-2 ring-ui-error/20 focus:ring-ui-error";
  }
  if (tone === "review") {
    return "border-ui-warning ring-2 ring-ui-warning/20 focus:ring-ui-warning";
  }
  return "";
}

export function getHighlightCardClasses(
  tone?: IssueHighlightTone | null,
  resolved = false
): string {
  if (resolved) {
    return "border-ui-success-border ring-2 ring-ui-success/15";
  }
  if (tone === "fix") {
    return "border-ui-error ring-2 ring-ui-error/15";
  }
  if (tone === "review") {
    return "border-ui-warning ring-2 ring-ui-warning/15";
  }
  return "border-ui-border";
}

export function FieldIssueHint({
  match,
}: {
  match: FieldHighlightMatch | null;
}) {
  if (!match?.message) return null;
  const isFix = match.tone === "fix";
  const Icon = isFix ? AlertCircle : AlertTriangle;

  return (
    <p
      role="status"
      className={`mt-1 inline-flex items-start gap-1 text-[11px] font-medium leading-snug ${
        isFix ? "text-ui-error-text" : "text-ui-warning-text"
      }`}
    >
      <Icon className="w-3 h-3 mt-0.5 shrink-0" aria-hidden="true" />
      <span>{match.message}</span>
    </p>
  );
}

interface SectionIssueBannerProps {
  tone: IssueHighlightTone;
  resolved: boolean;
  title: string;
  description: string;
  sectionMessage?: string;
  issueCount?: number;
  onDismiss: () => void;
}

export function SectionIssueBanner({
  tone,
  resolved,
  title,
  description,
  sectionMessage,
  issueCount = 0,
  onDismiss,
}: SectionIssueBannerProps) {
  const toneStyles = resolved
    ? "bg-ui-success-bg border-ui-success-border text-ui-success-text"
    : tone === "fix"
      ? "bg-ui-error-bg border-ui-error-border text-ui-error-text"
      : "bg-ui-warning-bg border-ui-warning-border text-ui-warning-text";

  const Icon = resolved
    ? CheckCircle2
    : tone === "fix"
      ? AlertCircle
      : AlertTriangle;

  return (
    <div
      role={resolved || tone === "review" ? "status" : "alert"}
      className={`mb-3 rounded-lg border px-3 py-2 text-[11.5px] flex items-start justify-between gap-2 ${toneStyles}`}
    >
      <div className="flex items-start gap-2 min-w-0">
        <Icon className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true" />
        <div className="min-w-0 space-y-0.5">
          <div className="font-semibold leading-snug flex flex-wrap items-center gap-1.5">
            <span>{resolved ? `Sudah diperbaiki: ${title}` : title}</span>
            {!resolved && issueCount > 0 && (
              <span className="px-1.5 py-0.2 rounded bg-black/8 dark:bg-white/10 text-[10px] font-medium">
                {issueCount} perlu diperiksa
              </span>
            )}
          </div>
          <p className="opacity-90 leading-snug">
            {resolved
              ? "Bagian ini sudah memenuhi syarat pemeriksaan ATS terkait."
              : sectionMessage || description}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onDismiss}
        aria-label="Tutup sorotan peringatan"
        title="Tutup sorotan"
        className="p-0.5 rounded opacity-75 hover:opacity-100 shrink-0"
      >
        <X className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
