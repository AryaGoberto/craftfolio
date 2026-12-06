import type { ResumeDocument } from "@/lib/schemas/resume";

/**
 * Computes a sanitized filename base from candidate name or document title.
 */
export function getSafeResumeFilenameBase(doc: ResumeDocument): string {
  const safeName = (doc.basics.fullName.trim() || doc.title.trim() || "CV")
    .replace(/[^a-zA-Z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return safeName || "CV";
}

/**
 * Triggers a browser file download for an arbitrary in-memory Blob and cleans up the object URL.
 */
export function triggerBrowserDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
