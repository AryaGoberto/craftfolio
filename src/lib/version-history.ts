import type {
  BuiltinSectionKey,
  ResumeDocument,
  TemplateId,
} from "@/lib/schemas/resume";
import { sanitizeResumeForFirestore } from "@/lib/firebase/firestore-sync";

export interface ResumeVersionEntry {
  id: string;
  resumeId: string;
  userId: string;
  createdAt: string;
  label?: string;
  snapshot: ResumeDocument;
}

export interface BuildResumeVersionInput {
  versionId: string;
  uid: string;
  resume: ResumeDocument;
  label?: string;
  createdAt?: string;
}

const TEMPLATE_DISPLAY_NAMES: Record<TemplateId, string> = {
  "classic-latex": "Classic Academic",
  "modern-minimal": "Modern Minimalist",
  compact: "Compact",
  executive: "Executive Standard",
};

const SECTION_DIFF_LABELS: Record<BuiltinSectionKey, string> = {
  experience: "Pengalaman Kerja",
  education: "Pendidikan",
  projects: "Proyek",
  skills: "Keahlian",
  certifications: "Sertifikasi",
  awards: "Penghargaan",
  volunteering: "Relawan",
  languages: "Bahasa",
};

const BUILTIN_SECTION_KEYS: BuiltinSectionKey[] = [
  "experience",
  "education",
  "projects",
  "skills",
  "certifications",
  "awards",
  "volunteering",
  "languages",
];

/**
 * Constructs a `ResumeVersionEntry` payload strictly satisfying `isValidResumeVersion`
 * in `firestore.rules` (sanitized snapshot, optional trimmed label <= 200 chars, ISO date).
 */
export function buildResumeVersionPayload({
  versionId,
  uid,
  resume,
  label,
  createdAt,
}: BuildResumeVersionInput): ResumeVersionEntry {
  const sanitizedSnapshot = sanitizeResumeForFirestore(resume, uid);
  const trimmedLabel =
    typeof label === "string" ? label.trim().slice(0, 200) : "";

  return {
    id: versionId.slice(0, 128),
    resumeId: sanitizedSnapshot.id,
    userId: uid,
    createdAt: createdAt ?? new Date().toISOString(),
    ...(trimmedLabel.length > 0 ? { label: trimmedLabel } : {}),
    snapshot: sanitizedSnapshot,
  };
}

/**
 * Produces a concise list of human-readable differences between `currentDoc`
 * and `targetDoc` (snapshot) so users can quickly tell what a version changes.
 */
export function summarizeResumeDiff(
  currentDoc: ResumeDocument,
  targetDoc: ResumeDocument
): string[] {
  const changes: string[] = [];

  if (currentDoc.title !== targetDoc.title) {
    changes.push("Judul CV diubah");
  }

  if (currentDoc.config.templateId !== targetDoc.config.templateId) {
    const fromName =
      TEMPLATE_DISPLAY_NAMES[currentDoc.config.templateId] ??
      currentDoc.config.templateId;
    const toName =
      TEMPLATE_DISPLAY_NAMES[targetDoc.config.templateId] ??
      targetDoc.config.templateId;
    changes.push(`Template: ${fromName} → ${toName}`);
  }

  if (
    currentDoc.config.density !== targetDoc.config.density ||
    currentDoc.config.fontFamily !== targetDoc.config.fontFamily ||
    currentDoc.config.paperSize !== targetDoc.config.paperSize
  ) {
    changes.push("Pengaturan tata letak/font diubah");
  }

  if (
    currentDoc.basics.fullName !== targetDoc.basics.fullName ||
    (currentDoc.basics.headline ?? "") !== (targetDoc.basics.headline ?? "") ||
    currentDoc.basics.email !== targetDoc.basics.email ||
    (currentDoc.basics.phone ?? "") !== (targetDoc.basics.phone ?? "") ||
    (currentDoc.basics.location ?? "") !== (targetDoc.basics.location ?? "") ||
    JSON.stringify(currentDoc.basics.links) !==
      JSON.stringify(targetDoc.basics.links)
  ) {
    changes.push("Info Pribadi diubah");
  }

  if (
    currentDoc.basics.summary.text !== targetDoc.basics.summary.text ||
    currentDoc.basics.summary.isVisible !== targetDoc.basics.summary.isVisible
  ) {
    changes.push("Ringkasan Profil diubah");
  }

  for (const key of BUILTIN_SECTION_KEYS) {
    const currentItems = currentDoc.sections[key].items;
    const targetItems = targetDoc.sections[key].items;
    const delta = targetItems.length - currentItems.length;

    if (delta !== 0) {
      const sign = delta > 0 ? `+${delta}` : `${delta}`;
      changes.push(`${SECTION_DIFF_LABELS[key]}: ${sign} item`);
    } else if (
      JSON.stringify(currentItems) !== JSON.stringify(targetItems) ||
      currentDoc.sections[key].isVisible !== targetDoc.sections[key].isVisible
    ) {
      changes.push(`${SECTION_DIFF_LABELS[key]} diperbarui`);
    }
  }

  const customDelta =
    targetDoc.sections.customSections.length -
    currentDoc.sections.customSections.length;
  if (customDelta !== 0) {
    const sign = customDelta > 0 ? `+${customDelta}` : `${customDelta}`;
    changes.push(`Section Kustom: ${sign} section`);
  } else if (
    JSON.stringify(currentDoc.sections.customSections) !==
    JSON.stringify(targetDoc.sections.customSections)
  ) {
    changes.push("Section Kustom diperbarui");
  }

  return changes.length > 0 ? changes : ["Tidak ada perbedaan konten utama"];
}
