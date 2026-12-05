"use client";

import type { AppLanguage } from "@/lib/i18n";
import type { ResumeDocument } from "@/lib/schemas/resume";
import { postAuthenticatedAiJson } from "@/lib/ai/client-fetch";
import { emitFoldyEvent } from "@/lib/foldy-events";
import { useResumeStore } from "@/store/use-resume-store";

export type TranslateDocumentActionResult =
  | { ok: true; newDocId: string; newTitle: string }
  | { ok: false; needsAuth?: boolean; error: string };

/**
 * Translates an entire CV copy (`_id` / `_en`) via `/api/ai/translate-cv`
 * and opens the duplicated translated document without overwriting the source CV.
 */
export async function translateAndDuplicateDocument(
  sourceDoc: ResumeDocument,
  targetLanguage: AppLanguage
): Promise<TranslateDocumentActionResult> {
  const { authUser, addTranslatedDocument } = useResumeStore.getState();
  if (!authUser) {
    return {
      ok: false,
      needsAuth: true,
      error:
        "Masuk atau buat akun gratis untuk menggunakan fitur terjemahan CV otomatis dengan AI Gemini.",
    };
  }

  emitFoldyEvent({ type: "ai-start", docId: sourceDoc.id });
  try {
    const { ok, status, data } = await postAuthenticatedAiJson<{
      document?: ResumeDocument;
    }>("/api/ai/translate-cv", {
      document: sourceDoc,
      targetLanguage,
    });

    if (status === 401) {
      return {
        ok: false,
        needsAuth: true,
        error:
          data.error ||
          "Sesi login berakhir. Silakan masuk kembali untuk menerjemahkan CV.",
      };
    }

    if (!ok || !data.document) {
      return {
        ok: false,
        error:
          data.error ||
          "Gagal menerjemahkan CV saat ini. Silakan coba lagi beberapa saat.",
      };
    }

    const newDocId = addTranslatedDocument(sourceDoc.id, data.document);
    emitFoldyEvent({ type: "cv-imported", docId: newDocId });
    return { ok: true, newDocId, newTitle: data.document.title };
  } catch {
    return {
      ok: false,
      error: "Gagal menghubungi server AI. Periksa koneksi Anda lalu coba lagi.",
    };
  } finally {
    emitFoldyEvent({ type: "ai-end", docId: sourceDoc.id });
  }
}
