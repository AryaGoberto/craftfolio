import { z } from "zod";
import {
  ResumeDocumentSchema,
  type ResumeDocument,
} from "@/lib/schemas/resume";

export const CRAFTFOLIO_BACKUP_FORMAT = "craftfolio-backup" as const;
export const CRAFTFOLIO_BACKUP_VERSION = 1 as const;
export const MAX_BACKUP_DOCUMENTS = 100;

export const CraftfolioBackupBundleSchema = z.object({
  format: z.literal(CRAFTFOLIO_BACKUP_FORMAT),
  schemaVersion: z.literal(CRAFTFOLIO_BACKUP_VERSION),
  exportedAt: z.string(),
  documents: z.array(ResumeDocumentSchema).max(MAX_BACKUP_DOCUMENTS),
});

export type CraftfolioBackupBundle = z.infer<
  typeof CraftfolioBackupBundleSchema
>;

export type ParseBackupResult =
  | { ok: true; documents: ResumeDocument[]; sourceType: "bundle" | "single" }
  | { ok: false; error: string };

export function buildAllResumesBackupJson(
  documents: ResumeDocument[],
  exportedAt?: string
): string {
  const bundle: CraftfolioBackupBundle = {
    format: CRAFTFOLIO_BACKUP_FORMAT,
    schemaVersion: CRAFTFOLIO_BACKUP_VERSION,
    exportedAt: exportedAt ?? new Date().toISOString(),
    documents,
  };
  return JSON.stringify(bundle, null, 2);
}

export function parseBackupBundleJson(rawJson: string): ParseBackupResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: "File bukan JSON yang valid." };
  }

  // Detect bundle envelope explicitly so empty bundles give a specific message
  if (
    typeof parsed === "object" &&
    parsed !== null &&
    "format" in parsed &&
    (parsed as { format?: unknown }).format === CRAFTFOLIO_BACKUP_FORMAT
  ) {
    const bundleResult = CraftfolioBackupBundleSchema.safeParse(parsed);
    if (!bundleResult.success) {
      return {
        ok: false,
        error: "Struktur bundel backup tidak sesuai dengan skema Craftfolio.",
      };
    }
    if (bundleResult.data.documents.length === 0) {
      return {
        ok: false,
        error: "File backup tidak berisi dokumen CV apa pun.",
      };
    }
    return {
      ok: true,
      documents: bundleResult.data.documents,
      sourceType: "bundle",
    };
  }

  const singleResult = ResumeDocumentSchema.safeParse(parsed);
  if (singleResult.success) {
    return {
      ok: true,
      documents: [singleResult.data],
      sourceType: "single",
    };
  }

  return {
    ok: false,
    error: "Format file tidak dikenali sebagai backup CV Craftfolio.",
  };
}

export function buildBackupFilename(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `craftfolio-backup-${year}-${month}-${day}.json`;
}

export function downloadJsonFile(content: string, filename: string): void {
  if (typeof document === "undefined") return;
  const blob = new Blob([content], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
