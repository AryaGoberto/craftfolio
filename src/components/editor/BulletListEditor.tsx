"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  FieldIssueHint,
  getHighlightControlClasses,
} from "@/components/editor/IssueDiagnosticUi";
import { getFieldHighlight, type ResolvedIssueFocus } from "@/lib/issue-focus";
import type { BulletPoint, BuiltinSectionKey } from "@/lib/schemas/resume";
import { postAuthenticatedAiJson } from "@/lib/ai/client-fetch";
import { emitFoldyEvent } from "@/lib/foldy-events";
import { useResumeStore } from "@/store/use-resume-store";

interface BulletListEditorProps {
  sectionKey: BuiltinSectionKey | `custom:${string}`;
  itemId: string;
  bullets: BulletPoint[];
  resolvedFocus?: ResolvedIssueFocus | null;
  roleContext?: {
    companyOrProject?: string;
    roleOrPosition?: string;
  };
}

interface BulletSuggestionState {
  bulletId: string;
  originalText: string;
  improvedText: string;
  reasoning: string;
  missingMetricsHint: string | null;
  inventedMetricsDetected: string[];
}

export function BulletListEditor({
  sectionKey,
  itemId,
  bullets,
  resolvedFocus = null,
  roleContext,
}: BulletListEditorProps) {
  const documents = useResumeStore((s) => s.documents);
  const activeDocumentId = useResumeStore((s) => s.activeDocumentId);
  const authUser = useResumeStore((s) => s.authUser);
  const aiQuota = useResumeStore((s) => s.aiQuota);
  const openAuthModal = useResumeStore((s) => s.openAuthModal);
  const addBullet = useResumeStore((s) => s.addBullet);
  const updateBullet = useResumeStore((s) => s.updateBullet);
  const removeBullet = useResumeStore((s) => s.removeBullet);
  const toggleBulletVisibility = useResumeStore(
    (s) => s.toggleBulletVisibility
  );

  const [loadingBulletId, setLoadingBulletId] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState<BulletSuggestionState | null>(
    null
  );
  const [aiError, setAiError] = useState<{
    bulletId: string;
    message: string;
  } | null>(null);

  const activeLanguage = documents[activeDocumentId]?.language ?? "en";

  const handleEnhance = async (bullet: BulletPoint) => {
    if (!authUser) {
      openAuthModal(
        "Masuk atau buat akun gratis untuk menggunakan fitur perbaikan kalimat dengan asisten AI Gemini."
      );
      return;
    }

    const trimmed = bullet.text.trim();
    if (trimmed.length < 3) {
      setAiError({
        bulletId: bullet.id,
        message: "Tulis minimal beberapa kata terlebih dahulu sebelum meminta saran AI.",
      });
      return;
    }

    setLoadingBulletId(bullet.id);
    setAiError(null);
    emitFoldyEvent({ type: "ai-start", docId: activeDocumentId });

    try {
      const { ok, status, data } = await postAuthenticatedAiJson<{
        improvedText?: string;
        reasoning?: string;
        missingMetricsHint?: string | null;
        inventedMetricsDetected?: string[];
      }>("/api/ai/enhance", {
        bulletText: trimmed,
        language: activeLanguage,
        tone: "impact",
        roleContext: {
          ...roleContext,
          sectionKey,
        },
      });

      if (status === 401) {
        openAuthModal(
          data.error ||
            "Masuk ke akun Craftfolio terlebih dahulu untuk menggunakan fitur AI."
        );
        return;
      }

      if (!ok || !data.improvedText) {
        setAiError({
          bulletId: bullet.id,
          message:
            data.error ||
            "Saran AI belum dapat diproses saat ini. Anda tetap bisa menyunting teks secara manual.",
        });
        return;
      }

      setSuggestion({
        bulletId: bullet.id,
        originalText: bullet.text,
        improvedText: data.improvedText,
        reasoning:
          data.reasoning ||
          "Struktur kalimat disesuaikan ke pola Action -> Context -> Result.",
        missingMetricsHint: data.missingMetricsHint ?? null,
        inventedMetricsDetected: data.inventedMetricsDetected ?? [],
      });
    } catch {
      setAiError({
        bulletId: bullet.id,
        message: "Gagal menghubungi server AI. Periksa koneksi lalu coba lagi.",
      });
    } finally {
      setLoadingBulletId(null);
      emitFoldyEvent({ type: "ai-end", docId: activeDocumentId });
    }
  };

  const handleApplySuggestion = () => {
    if (!suggestion) return;
    updateBullet(
      sectionKey,
      itemId,
      suggestion.bulletId,
      suggestion.improvedText
    );
    setSuggestion(null);
    emitFoldyEvent({
      type: "ai-applied",
      docId: activeDocumentId,
      detail: "Poin pencapaian hasil polesan AI berhasil diterapkan!",
    });
  };

  return (
    <div className="mt-2.5 space-y-2">
      {bullets.map((b) => {
        const isLoading = loadingBulletId === b.id;
        const activeSuggestion =
          suggestion?.bulletId === b.id ? suggestion : null;
        const bulletError = aiError?.bulletId === b.id ? aiError.message : null;
        const bulletHighlight = getFieldHighlight(resolvedFocus, {
          section: sectionKey,
          itemId,
          bulletId: b.id,
        });

        return (
          <div key={b.id} className="space-y-1.5">
            <div
              className={`flex items-start gap-1.5 bg-ui-panel border border-ui-border rounded-md px-2 py-1.5 ${getHighlightControlClasses(bulletHighlight?.tone)} ${
                b.isVisible ? "" : "opacity-40"
              }`}
            >
              <span className="text-ui-text-secondary text-[13px] leading-[22px] select-none">
                •
              </span>
              <textarea
                id={`bullet-${b.id}-input`}
                rows={2}
                value={b.text}
                onChange={(e) => {
                  updateBullet(sectionKey, itemId, b.id, e.target.value);
                  if (activeSuggestion) setSuggestion(null);
                }}
                placeholder="Tulis pencapaian dengan kata kerja aktif & dampak terukur..."
                aria-invalid={Boolean(bulletHighlight) || undefined}
                className="flex-1 bg-transparent text-[12px] text-ui-text leading-snug resize-none focus:outline-none placeholder:text-ui-text-placeholder"
              />
              <button
                type="button"
                onClick={() => handleEnhance(b)}
                disabled={
                  isLoading ||
                  loadingBulletId !== null ||
                  Boolean(authUser && aiQuota && aiQuota.enhance.remaining <= 0)
                }
                title={
                  !authUser
                    ? "Masuk untuk perbaiki dengan AI (Gemini)"
                    : aiQuota && aiQuota.enhance.remaining <= 0
                      ? "Kuota AI harian habis (reset 00.00 WIB)"
                      : aiQuota
                        ? `Perbaiki dengan AI · Sisa ${aiQuota.enhance.remaining}/${aiQuota.enhance.limit} hari ini`
                        : "Perbaiki dengan AI (Gemini)"
                }
                aria-label="Perbaiki poin ini dengan AI"
                className="p-1 text-ui-text-secondary hover:text-ui-text rounded hover:bg-ui-subtle disabled:opacity-50 transition-colors relative group/ai"
              >
                {isLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => toggleBulletVisibility(sectionKey, itemId, b.id)}
                title={b.isVisible ? "Sembunyikan poin" : "Tampilkan poin"}
                className="p-1 text-ui-text-secondary hover:text-ui-text rounded hover:bg-ui-subtle"
              >
                {b.isVisible ? (
                  <Eye className="w-3.5 h-3.5" />
                ) : (
                  <EyeOff className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (activeSuggestion) setSuggestion(null);
                  removeBullet(sectionKey, itemId, b.id);
                }}
                title="Hapus poin"
                className="p-1 text-ui-text-placeholder hover:text-ui-error rounded hover:bg-ui-subtle"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>

            <FieldIssueHint match={bulletHighlight} />

            {bulletError && (
              <div
                role="status"
                className="flex items-start justify-between gap-2 px-2.5 py-2 rounded-md bg-ui-warning-bg border border-ui-warning-border text-[11px] text-ui-warning-text"
              >
                <span>{bulletError}</span>
                <button
                  type="button"
                  onClick={() => setAiError(null)}
                  aria-label="Tutup pesan AI"
                  className="shrink-0 text-ui-warning-text/75 hover:text-ui-warning-text"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}

            {activeSuggestion && (
              <div className="rounded-lg border border-ui-border bg-ui-card p-3 shadow-xs space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-ui-subtle text-ui-text text-[10.5px] font-medium">
                    <Sparkles className="w-3 h-3" />
                    Saran AI · Gemini (Perlu Konfirmasi)
                  </span>
                  <button
                    type="button"
                    onClick={() => setSuggestion(null)}
                    aria-label="Tutup pratinjau saran AI"
                    className="p-0.5 text-ui-text-muted hover:text-ui-text"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="space-y-1.5 text-[11.5px]">
                  <div className="p-2 rounded bg-ui-panel border border-ui-divider text-ui-text-secondary">
                    <p className="text-[12px] font-medium text-ui-text-muted mb-0.5">
                      Teks asli
                    </p>
                    <p className="leading-snug">{activeSuggestion.originalText}</p>
                  </div>

                  <div className="p-2 rounded bg-ui-primary-soft/60 border border-ui-primary/25 text-ui-text">
                    <p className="text-[12px] font-medium text-ui-link mb-0.5">
                      Saran perbaikan
                    </p>
                    <p className="leading-snug font-medium">
                      {activeSuggestion.improvedText}
                    </p>
                  </div>
                </div>

                <p className="text-[11px] text-ui-text-secondary leading-snug">
                  {activeSuggestion.reasoning}
                </p>

                {activeSuggestion.missingMetricsHint && (
                  <div className="flex items-start gap-1.5 px-2 py-1.5 rounded bg-ui-warning-bg border border-ui-warning-border text-[10.5px] text-ui-warning-text leading-snug">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{activeSuggestion.missingMetricsHint}</span>
                  </div>
                )}

                <div className="flex items-center justify-end gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setSuggestion(null)}
                    className="h-7 px-2.5 rounded-md border border-ui-border bg-ui-card hover:bg-ui-subtle text-[11px] font-medium text-ui-text-secondary"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEnhance(b)}
                    disabled={isLoading}
                    className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md border border-ui-border bg-ui-panel hover:bg-ui-subtle text-[11px] font-medium text-ui-text"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Coba Ulang
                  </button>
                  <button
                    type="button"
                    onClick={handleApplySuggestion}
                    className="inline-flex items-center gap-1 h-7 px-3 rounded-md bg-ui-primary hover:bg-ui-primary-hover text-white text-[11px] font-medium"
                  >
                    <Check className="w-3 h-3" />
                    Terapkan
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })}

      <button
        type="button"
        onClick={() => addBullet(sectionKey, itemId)}
        className="inline-flex items-center gap-1 text-[11px] font-medium text-ui-text-secondary hover:text-ui-text pt-0.5"
      >
        <Plus className="w-3 h-3" />
        Tambah Poin
      </button>
    </div>
  );
}
