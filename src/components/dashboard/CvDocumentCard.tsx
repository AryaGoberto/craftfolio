"use client";

import { memo, useEffect, useMemo, useRef, useState } from "react";
import {
  Copy,
  Download,
  FileCode2,
  FileJson,
  FileText,
  Languages,
  Loader2,
  MoreVertical,
  Pencil,
  Trash2,
} from "lucide-react";
import type { AppLanguage } from "@/lib/i18n";
import type { ResumeDocument } from "@/lib/schemas/resume";
import {
  TEMPLATE_DISPLAY_NAMES,
  formatDashboardDate,
  getCvCompletionStatus,
} from "@/lib/dashboard-utils";
import { ResumeHtmlRenderer } from "@/components/preview/ResumeHtmlRenderer";

interface CvDocumentCardProps {
  doc: ResumeDocument;
  canDelete: boolean;
  isTranslating?: boolean;
  onOpenEditor: () => void;
  onRename: (newTitle: string) => void;
  onDuplicate: () => void;
  onTranslate?: (targetLanguage: AppLanguage) => void;
  onExportJson: () => void;
  onDelete: () => void;
}

export const CvDocumentCard = memo(function CvDocumentCard({
  doc,
  canDelete,
  isTranslating = false,
  onOpenEditor,
  onRename,
  onDuplicate,
  onTranslate,
  onExportJson,
  onDelete,
}: CvDocumentCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const [draftTitle, setDraftTitle] = useState(doc.title);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isDownloadingDocx, setIsDownloadingDocx] = useState(false);

  const menuRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const cancelledRef = useRef(false);

  const status = useMemo(() => getCvCompletionStatus(doc), [doc]);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
        setConfirmDelete(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        setConfirmDelete(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (isRenaming) {
      cancelledRef.current = false;
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [isRenaming]);

  const startRename = () => {
    setMenuOpen(false);
    setConfirmDelete(false);
    setDraftTitle(doc.title);
    setIsRenaming(true);
  };

  const commitRename = () => {
    const trimmed = draftTitle.trim();
    onRename(trimmed || "Tanpa Judul");
    setIsRenaming(false);
  };

  const handleDownloadPdf = async () => {
    if (isDownloading) return;
    setMenuOpen(false);
    setIsDownloading(true);
    try {
      const { downloadResumePdf } = await import("@/lib/pdf-download");
      await downloadResumePdf(doc);
    } catch (err) {
      console.error("Failed to download PDF from dashboard:", err);
      alert("Gagal mengunduh file PDF. Silakan coba lagi.");
    } finally {
      setIsDownloading(false);
    }
  };

  const handleDownloadDocx = async () => {
    if (isDownloadingDocx) return;
    setMenuOpen(false);
    setIsDownloadingDocx(true);
    try {
      const { downloadResumeDocx } = await import("@/lib/docx-generator");
      await downloadResumeDocx(doc);
    } catch (err) {
      console.error("Failed to download Word (.docx) from dashboard:", err);
      alert("Gagal mengunduh file Word (.docx). Silakan coba lagi.");
    } finally {
      setIsDownloadingDocx(false);
    }
  };

  return (
    <article
      style={{
        contentVisibility: "auto",
        containIntrinsicSize: "auto 400px",
      }}
      className="taste-card bg-ui-card border border-ui-border rounded-2xl flex flex-col justify-between"
    >
      {/* Top Miniature A4 Paper Preview (Paper Isolation Rule: pure #FFFFFF specimen) */}
      <button
        type="button"
        onClick={onOpenEditor}
        aria-label={`Buka ${doc.title || "CV"} di Editor`}
        className="group relative w-full bg-ui-panel border-b border-ui-divider p-4 flex justify-center overflow-hidden rounded-t-2xl cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-focus"
      >
        <div className="taste-card-zoom w-[216px] h-[272px] bg-white border border-[#E4E4E7] shadow-[0_8px_20px_-12px_rgba(9,9,11,0.2)] rounded-xs overflow-hidden relative pointer-events-none select-none">
          <div
            style={{
              width: "794px",
              transform: "scale(0.272)",
              transformOrigin: "top left",
            }}
          >
            <ResumeHtmlRenderer doc={doc} />
          </div>
        </div>

        {/* Quiet Status Chip */}
        <span
          className={`absolute top-3 right-3 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium border ${
            status === "ready"
              ? "bg-ui-success-bg text-ui-success-text border-ui-success-border"
              : "bg-ui-warning-bg text-ui-warning-text border-ui-warning-border"
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              status === "ready" ? "bg-ui-success" : "bg-ui-warning"
            }`}
            aria-hidden="true"
          />
          {status === "ready" ? "Siap" : "Draf"}
        </span>

        {/* Subtle Hover Hint */}
        <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-md bg-ui-primary/92 text-white text-[11px] font-medium opacity-0 group-hover:opacity-100 transition-opacity">
          Buka Editor →
        </span>
      </button>

      {/* Bottom Metadata & Actions */}
      <div className="p-4 space-y-3">
        <div>
          {isRenaming ? (
            <input
              ref={inputRef}
              type="text"
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  commitRename();
                } else if (e.key === "Escape") {
                  e.preventDefault();
                  cancelledRef.current = true;
                  setIsRenaming(false);
                }
              }}
              onBlur={() => {
                if (!cancelledRef.current) commitRename();
              }}
              aria-label="Ubah judul CV"
              className="w-full h-7 px-2 text-[14px] font-medium text-ui-text bg-ui-card border border-ui-primary rounded-md focus:outline-none"
            />
          ) : (
            <h2
              onDoubleClick={startRename}
              title="Klik ganda untuk ubah judul"
              className="font-display font-medium text-[15px] tracking-[-0.015em] text-ui-text truncate"
            >
              {doc.title || "Tanpa Judul"}
            </h2>
          )}

          <p className="mt-0.5 text-[12.5px] text-ui-text-secondary truncate">
            {doc.targetRole || doc.basics.fullName || "Belum ada target posisi"}
          </p>
          <p className="mt-1.5 text-[11px] font-mono text-ui-text-muted truncate">
            {TEMPLATE_DISPLAY_NAMES[doc.config.templateId]} ·{" "}
            {formatDashboardDate(doc.updatedAt)}
          </p>
        </div>

        {/* Action Strip: Direct PDF Download + Edit + ⋮ Context Menu */}
        <div className="pt-3 border-t border-ui-divider flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isDownloading}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-ui-primary hover:bg-ui-primary-hover disabled:opacity-60 text-white text-[12px] font-medium transition-colors"
            >
              {isDownloading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>{isDownloading ? "Menyiapkan..." : "Download PDF"}</span>
            </button>

            <button
              type="button"
              onClick={onOpenEditor}
              className="inline-flex items-center h-8 px-2.5 rounded-lg bg-ui-card border border-ui-border hover:bg-ui-subtle text-[12px] font-medium text-ui-text transition-colors"
            >
              Edit
            </button>
          </div>

          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setMenuOpen((v) => !v);
                setConfirmDelete(false);
              }}
              aria-label={`Menu aksi untuk ${doc.title || "CV"}`}
              aria-expanded={menuOpen}
              className={`w-8 h-8 inline-flex items-center justify-center rounded-lg transition-colors ${
                menuOpen
                  ? "bg-ui-subtle text-ui-text"
                  : "text-ui-text-secondary hover:text-ui-text hover:bg-ui-subtle"
              }`}
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                aria-label={`Menu aksi ${doc.title || "CV"}`}
                className="absolute right-0 bottom-full mb-1.5 w-64 max-w-[calc(100vw-2rem)] bg-ui-card border border-ui-border-strong rounded-xl shadow-[0_12px_32px_rgba(0,0,0,0.14)] p-2 z-40 text-[12px]"
              >
                <div className="space-y-0.5">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={startRename}
                    className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-ui-subtle flex items-center gap-2 text-ui-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-focus"
                  >
                    <Pencil className="w-3.5 h-3.5 text-ui-text-secondary shrink-0" />
                    <span>Ubah Nama</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onDuplicate();
                    }}
                    className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-ui-subtle flex items-center gap-2 text-ui-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-focus"
                  >
                    <Copy className="w-3.5 h-3.5 text-ui-text-secondary shrink-0" />
                    <span>Duplikasi CV</span>
                  </button>
                  {onTranslate && (
                    <div className="px-2 py-1.5 rounded-lg flex items-center justify-between gap-2 text-ui-text">
                      <span className="inline-flex items-center gap-2 min-w-0">
                        {isTranslating ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-ui-link shrink-0" />
                        ) : (
                          <Languages className="w-3.5 h-3.5 text-ui-link shrink-0" />
                        )}
                        <span className="truncate">
                          {isTranslating ? "Menerjemahkan..." : "Terjemahkan"}
                        </span>
                      </span>
                      <div className="inline-flex items-center gap-1 shrink-0">
                        {(doc.language === "id"
                          ? (["en", "id"] as const)
                          : (["id", "en"] as const)
                        ).map((targetLang) => (
                          <button
                            key={targetLang}
                            type="button"
                            role="menuitem"
                            disabled={isTranslating}
                            onClick={() => {
                              setMenuOpen(false);
                              onTranslate(targetLang);
                            }}
                            title={
                              targetLang === "en"
                                ? "Terjemahkan ke English (_en)"
                                : "Terjemahkan ke Indonesia (_id)"
                            }
                            aria-label={
                              targetLang === "en"
                                ? "Terjemahkan ke English (_en)"
                                : "Terjemahkan ke Indonesia (_id)"
                            }
                            className={`h-6 px-2 rounded-md border text-[11px] font-medium uppercase transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-focus ${
                              doc.language === targetLang
                                ? "bg-ui-subtle border-ui-border text-ui-text-secondary hover:text-ui-text"
                                : "bg-ui-panel border-ui-border-strong text-ui-text hover:bg-ui-subtle"
                            }`}
                          >
                            {targetLang}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="my-1.5 border-t border-ui-divider" />

                <div>
                  <div className="px-2 pb-1 text-[11px] font-medium text-ui-text-muted">
                    Ekspor dokumen
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      role="menuitem"
                      disabled={isDownloading}
                      onClick={handleDownloadPdf}
                      title="Download PDF (.pdf)"
                      className="text-left px-2 py-1.5 rounded-lg hover:bg-ui-subtle disabled:opacity-50 flex items-center gap-1.5 text-ui-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-focus"
                    >
                      {isDownloading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-ui-text-secondary shrink-0" />
                      ) : (
                        <Download className="w-3.5 h-3.5 text-ui-text-secondary shrink-0" />
                      )}
                      <span className="truncate">
                        PDF{" "}
                        <span className="text-[10.5px] text-ui-text-muted">
                          .pdf
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      disabled={isDownloadingDocx}
                      onClick={() => void handleDownloadDocx()}
                      title="Export Word (.docx)"
                      className="text-left px-2 py-1.5 rounded-lg hover:bg-ui-subtle disabled:opacity-50 flex items-center gap-1.5 text-ui-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-focus"
                    >
                      {isDownloadingDocx ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-ui-text-secondary shrink-0" />
                      ) : (
                        <FileText className="w-3.5 h-3.5 text-ui-text-secondary shrink-0" />
                      )}
                      <span className="truncate">
                        {isDownloadingDocx ? (
                          "Menyiapkan..."
                        ) : (
                          <>
                            Word{" "}
                            <span className="text-[10.5px] text-ui-text-muted">
                              .docx
                            </span>
                          </>
                        )}
                      </span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        void import("@/lib/pdf-download").then(
                          ({ downloadResumeTex }) => downloadResumeTex(doc)
                        );
                      }}
                      title="Export LaTeX (.tex)"
                      className="text-left px-2 py-1.5 rounded-lg hover:bg-ui-subtle flex items-center gap-1.5 text-ui-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-focus"
                    >
                      <FileCode2 className="w-3.5 h-3.5 text-ui-text-secondary shrink-0" />
                      <span className="truncate">
                        LaTeX{" "}
                        <span className="text-[10.5px] text-ui-text-muted">
                          .tex
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onExportJson();
                      }}
                      title="Export Backup (.json)"
                      className="text-left px-2 py-1.5 rounded-lg hover:bg-ui-subtle flex items-center gap-1.5 text-ui-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-focus"
                    >
                      <FileJson className="w-3.5 h-3.5 text-ui-text-secondary shrink-0" />
                      <span className="truncate">
                        Backup{" "}
                        <span className="text-[10.5px] text-ui-text-muted">
                          .json
                        </span>
                      </span>
                    </button>
                  </div>
                </div>

                <div className="my-1.5 border-t border-ui-divider" />

                <button
                  type="button"
                  role="menuitem"
                  disabled={!canDelete}
                  onClick={() => {
                    if (!confirmDelete) {
                      setConfirmDelete(true);
                      return;
                    }
                    setMenuOpen(false);
                    setConfirmDelete(false);
                    onDelete();
                  }}
                  className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-ui-error-bg disabled:opacity-40 disabled:hover:bg-transparent flex items-center gap-2 text-ui-error transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-focus"
                >
                  <Trash2 className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {confirmDelete ? "Klik lagi untuk hapus" : "Hapus CV"}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
});
