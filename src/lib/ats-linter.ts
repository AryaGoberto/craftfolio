import type { ResumeDocument, SectionKey } from "@/lib/schemas/resume";

export type LintStatus = "good" | "review" | "fix";

export interface LintTarget {
  section: SectionKey | "basics";
  itemId?: string;
  bulletId?: string;
  field?: string;
  message?: string;
}

export interface LintItem {
  id: string;
  status: LintStatus;
  title: string;
  description: string;
  targetSection?: SectionKey | "basics";
  targets?: LintTarget[];
}

export interface AtsLintReport {
  summary: { good: number; review: number; fix: number };
  items: LintItem[];
}

const STANDARD_HEADING_KEYWORDS = [
  "summary",
  "profile",
  "objective",
  "ringkasan",
  "profil",
  "experience",
  "work",
  "pengalaman",
  "education",
  "pendidikan",
  "project",
  "proyek",
  "skill",
  "keahlian",
  "certification",
  "sertifikasi",
  "award",
  "penghargaan",
  "volunteer",
  "relawan",
  "language",
  "bahasa",
];

function detectDatePattern(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (/^(present|sekarang|current)$/i.test(trimmed)) return null;
  if (/^\d{4}$/.test(trimmed)) return "YYYY";
  if (/^[A-Za-z]{3,9}\s+\d{4}$/.test(trimmed)) return "MMM YYYY";
  if (/^\d{2}\/\d{4}$/.test(trimmed)) return "MM/YYYY";
  if (/^\d{4}-\d{2}$/.test(trimmed)) return "YYYY-MM";
  return "OTHER";
}

function findPlaceholderMatch(text: string): string | null {
  const lower = text.toLowerCase();
  if (lower.includes("lorem ipsum")) return "lorem ipsum";
  if (lower.includes("[isi di sini]")) return "[isi di sini]";
  return null;
}

export function runAtsLint(
  doc: ResumeDocument,
  pageCount = 1,
  lastPageFillRatio = 1
): AtsLintReport {
  const items: LintItem[] = [];
  const { basics, sections, config } = doc;

  // 1. Contact completeness
  const emailTrimmed = basics.email.trim();
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed);
  const contactTargets: LintTarget[] = [];
  if (!basics.fullName.trim()) {
    contactTargets.push({
      section: "basics",
      field: "fullName",
      message: "Nama Lengkap belum diisi.",
    });
  }
  if (!emailValid) {
    contactTargets.push({
      section: "basics",
      field: "email",
      message: emailTrimmed
        ? "Format email tidak valid (contoh: nama@domain.com)."
        : "Email belum diisi.",
    });
  }
  if (!basics.phone?.trim()) {
    contactTargets.push({
      section: "basics",
      field: "phone",
      message: "Nomor Telepon belum diisi.",
    });
  }
  if (contactTargets.length > 0) {
    items.push({
      id: "contact-completeness",
      status: "fix",
      title: "Informasi kontak belum lengkap",
      description:
        "Pastikan Nama Lengkap, Email valid, dan Nomor Telepon terisi agar perekrut dapat menghubungi Anda.",
      targetSection: "basics",
      targets: contactTargets,
    });
  }

  // 2. Placeholder detection
  const placeholderTargets: LintTarget[] = [];
  const fullNamePlaceholder = findPlaceholderMatch(basics.fullName);
  if (fullNamePlaceholder) {
    placeholderTargets.push({
      section: "basics",
      field: "fullName",
      message: `Hapus teks placeholder "${fullNamePlaceholder}".`,
    });
  }
  const summaryPlaceholder = findPlaceholderMatch(basics.summary.text);
  if (summaryPlaceholder) {
    placeholderTargets.push({
      section: "summary",
      field: "summary",
      message: `Hapus teks placeholder "${summaryPlaceholder}" pada ringkasan.`,
    });
  }
  for (const expItem of sections.experience.items) {
    const companyPlaceholder = findPlaceholderMatch(expItem.company);
    if (companyPlaceholder) {
      placeholderTargets.push({
        section: "experience",
        itemId: expItem.id,
        field: "company",
        message: `Ganti teks placeholder "${companyPlaceholder}".`,
      });
    }
    for (const bullet of expItem.bullets) {
      const bulletPlaceholder = findPlaceholderMatch(bullet.text);
      if (bulletPlaceholder) {
        placeholderTargets.push({
          section: "experience",
          itemId: expItem.id,
          bulletId: bullet.id,
          message: `Ganti teks placeholder "${bulletPlaceholder}" dengan pencapaian nyata.`,
        });
      }
    }
  }
  if (placeholderTargets.length > 0) {
    items.push({
      id: "placeholder-text",
      status: "fix",
      title: "Masih ada teks placeholder",
      description:
        "Hapus atau ganti teks placeholder ('lorem ipsum' / '[isi di sini]') sebelum mengekspor CV.",
      targetSection: "basics",
      targets: placeholderTargets,
    });
  }

  // 3. Summary length check
  if (basics.summary.isVisible && basics.summary.text.trim()) {
    const wordCount = basics.summary.text.trim().split(/\s+/).length;
    if (wordCount < 15 || wordCount > 80) {
      items.push({
        id: "summary-word-count",
        status: "review",
        title: `Ringkasan ${wordCount} kata (disarankan 30–60 kata)`,
        description:
          "Ringkasan yang terlalu pendek atau terlalu panjang kurang efektif saat dipindai cepat oleh perekrut.",
        targetSection: "summary",
        targets: [
          {
            section: "summary",
            field: "summary",
            message:
              wordCount < 15
                ? `Baru ${wordCount} kata — tambahkan hingga 30–60 kata.`
                : `Saat ini ${wordCount} kata — ringkas menjadi 30–60 kata.`,
          },
        ],
      });
    }
  }

  // 4. Empty visible sections & non-standard headings
  const builtinKeys = [
    "experience",
    "education",
    "projects",
    "skills",
    "certifications",
    "awards",
    "volunteering",
    "languages",
  ] as const;

  for (const key of builtinKeys) {
    const group = sections[key];
    if (!group.isVisible) continue;
    const visibleItems = group.items.filter((it) => it.isVisible);
    if (visibleItems.length === 0) {
      items.push({
        id: `empty-section-${key}`,
        status: "review",
        title: `Bagian "${group.title}" aktif tetapi kosong`,
        description:
          "Tambahkan minimal satu item atau matikan visibilitas bagian ini agar tidak membingungkan.",
        targetSection: key,
        targets: [
          {
            section: key,
            message: `Bagian "${group.title}" belum memiliki item aktif. Tambah item atau sembunyikan bagian ini.`,
          },
        ],
      });
    }

    const lowerTitle = group.title.toLowerCase();
    const isStandard = STANDARD_HEADING_KEYWORDS.some((kw) =>
      lowerTitle.includes(kw)
    );
    if (!isStandard && group.title.trim()) {
      items.push({
        id: `non-standard-heading-${key}`,
        status: "review",
        title: `Judul "${group.title}" kurang konvensional`,
        description:
          "Gunakan judul standar (mis. Experience, Education, Skills) agar parser ATS mudah mengenali bagian ini.",
        targetSection: key,
        targets: [
          {
            section: key,
            field: "sectionTitle",
            message: `Judul "${group.title}" kurang umum untuk parser ATS.`,
          },
        ],
      });
    }
  }

  // 5. Missing dates & inconsistent date formats
  interface DateOccurrence {
    target: LintTarget;
    pattern: string;
  }
  const dateOccurrences: DateOccurrence[] = [];
  const patternCounts = new Map<string, number>();
  const missingDateTargets: LintTarget[] = [];

  for (const sectionKey of ["experience", "education"] as const) {
    for (const item of sections[sectionKey].items) {
      if (!item.isVisible) continue;
      if (!item.startDate.trim()) {
        missingDateTargets.push({
          section: sectionKey,
          itemId: item.id,
          field: "startDate",
          message: "Tanggal mulai belum diisi.",
        });
      }
      if (!item.endDate.trim()) {
        missingDateTargets.push({
          section: sectionKey,
          itemId: item.id,
          field: "endDate",
          message: "Tanggal selesai (atau 'Sekarang'/'Present') belum diisi.",
        });
      }

      const p1 = detectDatePattern(item.startDate);
      if (p1) {
        patternCounts.set(p1, (patternCounts.get(p1) ?? 0) + 1);
        dateOccurrences.push({
          pattern: p1,
          target: { section: sectionKey, itemId: item.id, field: "startDate" },
        });
      }
      const p2 = detectDatePattern(item.endDate);
      if (p2) {
        patternCounts.set(p2, (patternCounts.get(p2) ?? 0) + 1);
        dateOccurrences.push({
          pattern: p2,
          target: { section: sectionKey, itemId: item.id, field: "endDate" },
        });
      }
    }
  }

  if (missingDateTargets.length > 0) {
    items.push({
      id: "missing-dates",
      status: "review",
      title: "Ada tanggal yang belum lengkap",
      description:
        "Lengkapi tanggal mulai dan selesai (atau 'Present'/'Sekarang') pada Pengalaman Kerja dan Pendidikan.",
      targetSection: missingDateTargets[0].section,
      targets: missingDateTargets,
    });
  }

  if (patternCounts.size > 1) {
    let dominantPattern = "";
    let maxCount = -1;
    for (const [pattern, count] of patternCounts.entries()) {
      if (count > maxCount) {
        maxCount = count;
        dominantPattern = pattern;
      }
    }
    const outlierTargets = dateOccurrences
      .filter((entry) => entry.pattern !== dominantPattern)
      .map((entry) => ({
        ...entry.target,
        message: `Format "${entry.pattern}" berbeda dari mayoritas ("${dominantPattern}"). Seragamkan lewat pemilih tanggal.`,
      }));
    const finalDateTargets =
      outlierTargets.length > 0
        ? outlierTargets
        : dateOccurrences.map((entry) => ({
            ...entry.target,
            message: "Seragamkan format tanggal di seluruh CV.",
          }));

    items.push({
      id: "inconsistent-dates",
      status: "review",
      title: "Format tanggal tidak seragam",
      description:
        "Gunakan satu format tanggal yang konsisten di seluruh CV (misalnya 'Jan 2024' atau '2024').",
      targetSection: finalDateTargets[0]?.section ?? "experience",
      targets: finalDateTargets,
    });
  }

  // 6. Long bullets & first-person pronouns
  const longBulletTargets: LintTarget[] = [];
  const pronounTargets: LintTarget[] = [];
  const pronounRegex = /\b(saya|aku|kami|i|me|my|we)\b/i;

  if (basics.summary.isVisible) {
    const match = basics.summary.text.match(pronounRegex);
    if (match) {
      pronounTargets.push({
        section: "summary",
        field: "summary",
        message: `Hindari kata ganti "${match[0]}"; tulis langsung ringkasan profil secara objektif.`,
      });
    }
  }

  for (const sectionKey of [
    "experience",
    "projects",
    "volunteering",
  ] as const) {
    for (const item of sections[sectionKey].items) {
      if (!item.isVisible) continue;
      for (const bullet of item.bullets) {
        if (!bullet.isVisible) continue;
        const trimmed = bullet.text.trim();
        if (trimmed.length > 220) {
          longBulletTargets.push({
            section: sectionKey,
            itemId: item.id,
            bulletId: bullet.id,
            message: `Panjang ${trimmed.length} karakter (disarankan maks. 220). Padatkan agar mudah dipindai.`,
          });
        }
        const match = bullet.text.match(pronounRegex);
        if (match) {
          pronounTargets.push({
            section: sectionKey,
            itemId: item.id,
            bulletId: bullet.id,
            message: `Mengandung kata "${match[0]}". Ganti langsung dengan kata kerja aktif.`,
          });
        }
      }
    }
  }

  if (longBulletTargets.length > 0) {
    items.push({
      id: "long-bullet",
      status: "review",
      title: "Terdapat bullet point > 220 karakter",
      description:
        "Bullet yang terlalu panjang (> 2–3 baris) sulit dipindai cepat. Ringkas menjadi poin yang lebih padat.",
      targetSection: longBulletTargets[0].section,
      targets: longBulletTargets,
    });
  }

  if (pronounTargets.length > 0) {
    items.push({
      id: "first-person-pronoun",
      status: "review",
      title: "Terdeteksi kata ganti orang pertama",
      description:
        "Hindari kata 'Saya', 'Aku', 'I', atau 'My'. Mulai kalimat langsung dengan kata kerja aktif.",
      targetSection: pronounTargets[0].section,
      targets: pronounTargets,
    });
  }

  // 7. Page overflow
  if (
    pageCount > config.targetPages ||
    (pageCount > 1 && lastPageFillRatio > 0 && lastPageFillRatio < 0.15)
  ) {
    items.push({
      id: "page-overflow",
      status: "review",
      title: `Halaman (${pageCount}) melebihi target (${config.targetPages} halaman)`,
      description:
        "Pertimbangkan preset spasi 'Compact' atau sembunyikan beberapa poin yang kurang relevan.",
    });
  }

  // 8. Core structure OK
  const fixCount = items.filter((i) => i.status === "fix").length;
  const reviewCount = items.filter((i) => i.status === "review").length;

  if (fixCount === 0) {
    items.unshift({
      id: "core-structure-ok",
      status: "good",
      title: "Struktur dasar & keterbacaan ATS baik",
      description:
        "Layout satu kolom, teks dapat diseleksi, dan urutan baca linear. (Catatan: setiap sistem ATS memiliki parser berbeda).",
    });
  }

  return {
    summary: {
      good: items.filter((i) => i.status === "good").length,
      review: reviewCount,
      fix: fixCount,
    },
    items,
  };
}
