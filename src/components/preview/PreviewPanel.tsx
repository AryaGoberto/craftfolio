"use client";

import dynamic from "next/dynamic";
import { useDeferredValue, useEffect, useRef, useState } from "react";
import { AlertTriangle, Eye, EyeOff, FileSearch, Minus, Plus } from "lucide-react";
import { useResumeStore } from "@/store/use-resume-store";
import { PAPER_DIMENSIONS } from "@/lib/template-tokens";
import { ResumeHtmlRenderer } from "@/components/preview/ResumeHtmlRenderer";

const AtsXRayView = dynamic(
  () =>
    import("@/components/preview/AtsXRayView").then((mod) => mod.AtsXRayView),
  {
    ssr: false,
    loading: () => (
      <div className="w-full max-w-[794px] bg-ui-card border border-ui-border rounded-lg shadow-sm p-6 text-[12px] text-ui-text-secondary">
        Memuat ATS X-Ray Mode...
      </div>
    ),
  }
);

function computeFitZoom(containerWidth: number, paperWidthPx: number): number {
  const horizontalPadding = containerWidth < 640 ? 24 : 48;
  const availableWidth = containerWidth - horizontalPadding;
  const fitScale = Math.min(1, Math.max(0.32, availableWidth / paperWidthPx));
  return Number(fitScale.toFixed(2));
}

interface PreviewPanelProps {
  onPageStatsChange?: (pageCount: number, lastPageFillRatio: number) => void;
}

export function PreviewPanel({ onPageStatsChange }: PreviewPanelProps) {
  const doc = useResumeStore((s) => s.documents[s.activeDocumentId]);
  const previewZoom = useResumeStore((s) => s.previewZoom);
  const previewMode = useResumeStore((s) => s.previewMode);
  const showGhostPreview = useResumeStore((s) => s.showGhostPreview);
  const setPreviewZoom = useResumeStore((s) => s.setPreviewZoom);
  const setPreviewMode = useResumeStore((s) => s.setPreviewMode);
  const toggleGhostPreview = useResumeStore((s) => s.toggleGhostPreview);
  const updateConfig = useResumeStore((s) => s.updateConfig);

  const deferredDoc = useDeferredValue(doc);
  const containerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const onPageStatsChangeRef = useRef(onPageStatsChange);

  useEffect(() => {
    onPageStatsChangeRef.current = onPageStatsChange;
  }, [onPageStatsChange]);

  const [pageCount, setPageCount] = useState(1);
  const [lastPageFillRatio, setLastPageFillRatio] = useState(1);
  const [isAutoFit, setIsAutoFit] = useState(true);

  const paper = doc ? PAPER_DIMENSIONS[doc.config.paperSize] : PAPER_DIMENSIONS.A4;
  const hasDoc = Boolean(doc);

  useEffect(() => {
    const el = contentRef.current;
    if (!el || !hasDoc || previewMode !== "visual") return;

    const measure = () => {
      const scrollH = el.scrollHeight;
      const pages = Math.max(1, Math.ceil(scrollH / paper.heightPx));
      const remainder = scrollH % paper.heightPx;
      const fill =
        pages === 1
          ? scrollH / paper.heightPx
          : remainder === 0
            ? 1
            : remainder / paper.heightPx;
      setPageCount(pages);
      setLastPageFillRatio(fill);
      onPageStatsChangeRef.current?.(pages, fill);
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasDoc, previewMode, paper.heightPx]);

  useEffect(() => {
    const wrapper = containerRef.current;
    if (!wrapper || !hasDoc || !isAutoFit || previewMode !== "visual") return;

    let rafId = 0;
    const applyFit = () => {
      if (wrapper.clientWidth <= 0) return;
      setPreviewZoom(computeFitZoom(wrapper.clientWidth, paper.widthPx));
    };

    rafId = requestAnimationFrame(applyFit);
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(applyFit);
    });
    observer.observe(wrapper);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [hasDoc, isAutoFit, previewMode, paper.widthPx, setPreviewZoom]);

  const handleFit = () => {
    setIsAutoFit(true);
    const wrapper = containerRef.current;
    if (!wrapper || wrapper.clientWidth <= 0) return;
    setPreviewZoom(computeFitZoom(wrapper.clientWidth, paper.widthPx));
  };

  if (!doc) return null;

  const isOverflow =
    pageCount > doc.config.targetPages ||
    (pageCount > 1 && lastPageFillRatio > 0 && lastPageFillRatio < 0.15);

  return (
    <section className="flex-1 flex flex-col bg-ui-canvas h-full min-h-0 overflow-hidden">
      {/* Preview Top Strip */}
      <div className="min-h-11 py-1.5 px-3 sm:px-4 border-b border-ui-border bg-ui-panel flex flex-wrap items-center justify-between gap-2 shrink-0">
        {/* Segmented Mode Switch */}
        <div className="inline-flex items-center bg-ui-subtle p-0.5 rounded-lg border border-ui-border">
          <button
            type="button"
            onClick={() => setPreviewMode("visual")}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[12px] font-medium rounded-md transition-colors ${
              previewMode === "visual"
                ? "bg-ui-card text-ui-text shadow-xs"
                : "text-ui-text-secondary hover:text-ui-text"
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="sm:hidden">Visual</span>
            <span className="hidden sm:inline">Visual Preview</span>
          </button>
          <button
            type="button"
            onClick={() => setPreviewMode("xray")}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[12px] font-medium rounded-md transition-colors ${
              previewMode === "xray"
                ? "bg-ui-card text-ui-text shadow-xs"
                : "text-ui-text-secondary hover:text-ui-text"
            }`}
          >
            <FileSearch className="w-3.5 h-3.5" />
            <span className="sm:hidden">X-Ray</span>
            <span className="hidden sm:inline">ATS X-Ray Mode</span>
          </button>
        </div>

        {/* Right Controls: Ghost Guide, Paper, Zoom, Page Counter */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-[12px]">
          {previewMode === "visual" && (
            <button
              type="button"
              onClick={() => toggleGhostPreview()}
              aria-pressed={showGhostPreview}
              title="Tampilkan/sembunyikan teks contoh panduan (abu-abu) pada bagian kosong. Teks panduan tidak pernah ikut terekspor ke PDF."
              className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[12px] font-medium transition-colors ${
                showGhostPreview
                  ? "bg-ui-card border-ui-border-strong text-ui-text"
                  : "bg-ui-subtle border-ui-border text-ui-text-secondary hover:text-ui-text"
              }`}
            >
              {showGhostPreview ? (
                <Eye className="w-3.5 h-3.5 text-ui-text-muted" />
              ) : (
                <EyeOff className="w-3.5 h-3.5 text-ui-text-muted" />
              )}
              <span>Panduan: {showGhostPreview ? "ON" : "OFF"}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              updateConfig({
                paperSize: doc.config.paperSize === "A4" ? "LETTER" : "A4",
              })
            }
            title="Klik untuk ganti ukuran kertas (A4 / Letter)"
            className="px-2.5 py-1 rounded-lg bg-ui-card border border-ui-border font-medium text-ui-text hover:bg-ui-subtle transition-colors"
          >
            {paper.label}
          </button>

          <div className="inline-flex items-center bg-ui-subtle p-0.5 rounded-lg border border-ui-border">
            <button
              type="button"
              onClick={() => {
                setIsAutoFit(false);
                setPreviewZoom(
                  Math.max(0.3, Number((previewZoom - 0.1).toFixed(2)))
                );
              }}
              className="p-1 text-ui-text-secondary hover:text-ui-text"
              aria-label="Perkecil preview"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="px-1.5 sm:px-2 text-[12px] font-mono tabular-nums text-ui-text">
              {Math.round(previewZoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => {
                setIsAutoFit(false);
                setPreviewZoom(
                  Math.min(1.5, Number((previewZoom + 0.1).toFixed(2)))
                );
              }}
              className="p-1 text-ui-text-secondary hover:text-ui-text"
              aria-label="Perbesar preview"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            <span className="h-4 w-px bg-ui-border mx-0.5" />
            <button
              type="button"
              onClick={handleFit}
              className={`px-2 py-0.5 text-[12px] font-medium rounded-md transition-colors ${
                isAutoFit
                  ? "bg-ui-card text-ui-text shadow-xs"
                  : "text-ui-text-secondary hover:text-ui-text"
              }`}
            >
              Fit
            </button>
          </div>

          <span className="text-[12px] font-mono tabular-nums text-ui-text-secondary whitespace-nowrap">
            <span className="sm:hidden">
              Hal. {pageCount}/{doc.config.targetPages}
            </span>
            <span className="hidden sm:inline">
              Halaman {pageCount} / {doc.config.targetPages}
            </span>
          </span>
        </div>
      </div>

      {/* Overflow Banner */}
      {isOverflow && previewMode === "visual" && (
        <div className="mx-3 sm:mx-4 mt-3 px-3 py-2 rounded-lg bg-ui-warning-bg border border-ui-warning-border flex flex-wrap items-center justify-between gap-2 sm:gap-3 text-[12px] text-ui-warning-text shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 text-ui-warning shrink-0" />
            <span>
              Konten meluber ke {pageCount} halaman (target {doc.config.targetPages} halaman).
            </span>
          </div>
          {doc.config.density !== "compact" && (
            <button
              type="button"
              onClick={() => updateConfig({ density: "compact" })}
              className="px-2.5 py-1 rounded bg-ui-primary text-white text-[11px] font-medium hover:bg-ui-primary-hover shrink-0"
            >
              Ubah ke Compact
            </button>
          )}
        </div>
      )}

      {/* Scrollable Canvas */}
      <div
        ref={containerRef}
        className="flex-1 overflow-auto p-3 sm:p-5 lg:p-6"
      >
        {previewMode === "xray" ? (
          <div className="w-full max-w-[794px] mx-auto">
            <AtsXRayView doc={deferredDoc ?? doc} />
          </div>
        ) : (
          <div
            style={{
              width: `${paper.widthPx * previewZoom}px`,
              minHeight: `${paper.heightPx * previewZoom}px`,
            }}
            className="relative mx-auto shrink-0"
          >
            <div
              ref={contentRef}
              style={{
                width: `${paper.widthPx}px`,
                transform: `scale(${previewZoom})`,
                transformOrigin: "top left",
              }}
              className="relative shadow-[0_12px_32px_rgba(0,0,0,0.2)] border border-[#E4E4E7] bg-white"
            >
              <ResumeHtmlRenderer
                doc={deferredDoc ?? doc}
                showGhostPlaceholders={showGhostPreview}
              />

              {/* Page Break Indicators */}
              {Array.from({ length: Math.max(0, pageCount - 1) }).map((_, idx) => (
                <div
                  key={idx}
                  style={{ top: `${paper.heightPx * (idx + 1)}px` }}
                  className="absolute left-0 right-0 border-t border-dashed border-ui-border-strong pointer-events-none flex justify-end"
                >
                  <span className="bg-ui-subtle text-ui-text-secondary text-[10px] px-1.5 py-0.5 rounded-b border border-t-0 border-ui-border">
                    Batas Halaman {idx + 1}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
