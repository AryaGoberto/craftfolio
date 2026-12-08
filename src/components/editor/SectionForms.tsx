"use client";

import { Plus } from "lucide-react";
import {
  FieldIssueHint,
  getHighlightControlClasses,
} from "@/components/editor/IssueDiagnosticUi";
import {
  getFieldHighlight,
  isItemHighlighted,
  type ResolvedIssueFocus,
} from "@/lib/issue-focus";
import type {
  BulletPoint,
  BuiltinSectionKey,
  SectionKey,
} from "@/lib/schemas/resume";
import { useResumeStore } from "@/store/use-resume-store";
import { BulletListEditor } from "@/components/editor/BulletListEditor";
import { ItemCardWrapper } from "@/components/editor/ItemCardWrapper";
import { SummaryEditor } from "@/components/editor/SummaryEditor";
import { LocationCombobox } from "@/components/editor/inputs/LocationCombobox";
import { MonthYearPicker } from "@/components/editor/inputs/MonthYearPicker";

const inputClass =
  "w-full h-9 px-3 text-[13px] text-ui-text bg-ui-card border border-ui-border rounded-lg focus:outline-none focus:ring-1 focus:ring-ui-focus placeholder:text-ui-text-placeholder";
const labelClass = "block text-[12px] font-medium text-ui-text-secondary mb-1.5";

interface FieldDef {
  key: string;
  label: string;
  placeholder?: string;
  fullWidth?: boolean;
  kind?: "text" | "location" | "monthYear" | "endMonthYear";
}

interface SectionFormConfig {
  fields: FieldDef[];
  addLabel: string;
  emptyText?: string;
  hasBullets?: boolean;
  getTitle: (item: Record<string, unknown>) => string;
  getSubtitle: (item: Record<string, unknown>) => string;
}

const EXPERIENCE_CONFIG: SectionFormConfig = {
  addLabel: "Tambah Pengalaman",
  emptyText: "Belum ada data pengalaman.",
  hasBullets: true,
  getTitle: (it) =>
    [it.company, it.position].filter(Boolean).join(" — ") as string,
  getSubtitle: (it) =>
    [it.startDate, it.endDate].filter(Boolean).join(" – ") as string,
  fields: [
    {
      key: "company",
      label: "Perusahaan / Organisasi",
      placeholder: "Nama Perusahaan / Organisasi",
    },
    {
      key: "position",
      label: "Posisi / Peran",
      placeholder: "Posisi / Jabatan Anda",
    },
    {
      key: "startDate",
      label: "Tanggal Mulai",
      placeholder: "Pilih Bulan / Tahun",
      kind: "monthYear",
    },
    {
      key: "endDate",
      label: "Tanggal Selesai",
      placeholder: "Sekarang / Bulan Tahun",
      kind: "endMonthYear",
    },
    {
      key: "location",
      label: "Lokasi (opsional)",
      placeholder: "Cari kota atau Remote",
      fullWidth: true,
      kind: "location",
    },
  ],
};

const SECTION_CONFIGS: Record<
  BuiltinSectionKey | "custom",
  SectionFormConfig
> = {
  experience: EXPERIENCE_CONFIG,
  volunteering: EXPERIENCE_CONFIG,
  education: {
    addLabel: "Tambah Pendidikan",
    getTitle: (it) =>
      [it.institution, it.degree].filter(Boolean).join(" — ") as string,
    getSubtitle: (it) =>
      [it.startDate, it.endDate].filter(Boolean).join(" – ") as string,
    fields: [
      {
        key: "institution",
        label: "Institusi / Universitas",
        placeholder: "Nama Universitas / Institusi",
      },
      {
        key: "degree",
        label: "Gelar & Jurusan",
        placeholder: "Gelar & Program Studi",
      },
      {
        key: "startDate",
        label: "Tahun Masuk",
        placeholder: "Pilih Bulan / Tahun",
        kind: "monthYear",
      },
      {
        key: "endDate",
        label: "Tahun Lulus",
        placeholder: "Pilih Bulan / Tahun",
        kind: "endMonthYear",
      },
      { key: "gpa", label: "IPK / GPA (opsional)", placeholder: "IPK (opsional)" },
      {
        key: "location",
        label: "Lokasi (opsional)",
        placeholder: "Cari kota atau luar negeri",
        kind: "location",
      },
    ],
  },
  projects: {
    addLabel: "Tambah Proyek",
    hasBullets: true,
    getTitle: (it) => String(it.name ?? ""),
    getSubtitle: (it) => String(it.techStack ?? ""),
    fields: [
      {
        key: "name",
        label: "Nama Proyek",
        placeholder: "Nama Proyek",
      },
      {
        key: "techStack",
        label: "Teknologi / Peran",
        placeholder: "Teknologi atau peralatan yang digunakan",
      },
      {
        key: "date",
        label: "Tahun / Tanggal",
        placeholder: "Pilih Bulan / Tahun",
        kind: "monthYear",
      },
      {
        key: "url",
        label: "Tautan (opsional)",
        placeholder: "tautan-proyek.com",
      },
    ],
  },
  skills: {
    addLabel: "Tambah Kategori Keahlian",
    getTitle: (it) => String(it.category || "Kategori Keahlian"),
    getSubtitle: (it) => String(it.skills ?? ""),
    fields: [
      {
        key: "category",
        label: "Kategori",
        placeholder: "Kategori Keahlian (mis. Teknis / Bahasa / Tools)",
        fullWidth: true,
      },
      {
        key: "skills",
        label: "Daftar Keahlian (pisahkan dengan koma)",
        placeholder: "Keahlian 1, Keahlian 2, Keahlian 3",
        fullWidth: true,
      },
    ],
  },
  certifications: {
    addLabel: "Tambah Sertifikasi",
    getTitle: (it) => String(it.name ?? ""),
    getSubtitle: (it) => String(it.issuer ?? ""),
    fields: [
      {
        key: "name",
        label: "Nama Sertifikasi",
        placeholder: "Nama Sertifikasi",
        fullWidth: true,
      },
      { key: "issuer", label: "Penerbit", placeholder: "Lembaga Penerbit" },
      {
        key: "date",
        label: "Tanggal / Tahun",
        placeholder: "Pilih Bulan / Tahun",
        kind: "monthYear",
      },
    ],
  },
  awards: {
    addLabel: "Tambah Penghargaan",
    getTitle: (it) => String(it.title ?? ""),
    getSubtitle: (it) => String(it.issuer ?? ""),
    fields: [
      {
        key: "title",
        label: "Nama Penghargaan",
        placeholder: "Judul Penghargaan",
        fullWidth: true,
      },
      { key: "issuer", label: "Pemberi", placeholder: "Penyelenggara" },
      {
        key: "date",
        label: "Tahun",
        placeholder: "Pilih Bulan / Tahun",
        kind: "monthYear",
      },
    ],
  },
  languages: {
    addLabel: "Tambah Bahasa",
    getTitle: (it) => String(it.language ?? ""),
    getSubtitle: (it) => String(it.proficiency ?? ""),
    fields: [
      { key: "language", label: "Bahasa", placeholder: "Nama Bahasa" },
      {
        key: "proficiency",
        label: "Tingkat Kemahiran",
        placeholder: "Tingkat Kemahiran (mis. Fasih / Aktif)",
      },
    ],
  },
  custom: {
    addLabel: "Tambah Item",
    emptyText: "Belum ada item di bagian ini.",
    hasBullets: true,
    getTitle: (it) => String(it.title ?? ""),
    getSubtitle: (it) => String(it.date ?? ""),
    fields: [
      {
        key: "title",
        label: "Judul Item / Sertifikasi",
        placeholder: "Judul Sertifikasi / Item",
      },
      {
        key: "subtitle",
        label: "Subjudul / Penerbit",
        placeholder: "Penerbit / Penyelenggara",
      },
      {
        key: "date",
        label: "Tanggal / Tahun",
        placeholder: "Pilih Bulan / Tahun",
        fullWidth: true,
        kind: "monthYear",
      },
    ],
  },
};

type GenericItem = {
  id: string;
  isVisible: boolean;
  bullets?: BulletPoint[];
  [key: string]: unknown;
};

export function SectionBodyForm({
  sectionKey,
  resolvedFocus = null,
}: {
  sectionKey: SectionKey;
  resolvedFocus?: ResolvedIssueFocus | null;
}) {
  const documents = useResumeStore((s) => s.documents);
  const activeDocumentId = useResumeStore((s) => s.activeDocumentId);
  const updateSectionTitle = useResumeStore((s) => s.updateSectionTitle);
  const addSectionItem = useResumeStore((s) => s.addSectionItem);
  const updateSectionItem = useResumeStore((s) => s.updateSectionItem);
  const removeSectionItem = useResumeStore((s) => s.removeSectionItem);
  const toggleItemVisibility = useResumeStore((s) => s.toggleItemVisibility);
  const reorderSectionItems = useResumeStore((s) => s.reorderSectionItems);

  const doc = documents[activeDocumentId];
  if (!doc) return null;

  if (sectionKey === "summary") {
    return <SummaryEditor resolvedFocus={resolvedFocus} />;
  }

  const isCustom = sectionKey.startsWith("custom:");
  const targetKey = sectionKey as BuiltinSectionKey | `custom:${string}`;
  const customSectionObj = isCustom
    ? doc.sections.customSections.find(
        (cs) => cs.id === sectionKey.replace("custom:", "")
      )
    : undefined;
  const config = isCustom
    ? SECTION_CONFIGS.custom
    : SECTION_CONFIGS[sectionKey as BuiltinSectionKey];

  const items: GenericItem[] = isCustom
    ? (customSectionObj?.items as GenericItem[] | undefined) ?? []
    : (doc.sections[sectionKey as BuiltinSectionKey].items as GenericItem[]);
  const customTitleHighlight = getFieldHighlight(resolvedFocus, {
    section: sectionKey,
    field: "sectionTitle",
  });

  return (
    <div className="space-y-3">
      {isCustom && customSectionObj && (
        <div>
          <label
            htmlFor={`section-title-${sectionKey}`}
            className={labelClass}
          >
            Judul Header Section
          </label>
          <input
            id={`section-title-${sectionKey}`}
            type="text"
            value={customSectionObj.title}
            onChange={(e) => updateSectionTitle(sectionKey, e.target.value)}
            placeholder="Misal: Sertifikasi / Penghargaan / Organisasi"
            aria-invalid={Boolean(customTitleHighlight) || undefined}
            className={`${inputClass} ${getHighlightControlClasses(customTitleHighlight?.tone)}`}
          />
          <FieldIssueHint match={customTitleHighlight} />
        </div>
      )}
      {items.length === 0 && config.emptyText ? (
        <div className="border border-dashed border-ui-border rounded-lg p-4 text-center text-[12px] text-ui-text-secondary">
          {config.emptyText}
        </div>
      ) : (
        items.map((item, idx) => (
          <ItemCardWrapper
            key={item.id}
            id={`editor-item-${item.id}`}
            highlightTone={isItemHighlighted(resolvedFocus, sectionKey, item.id)}
            title={config.getTitle(item)}
            subtitle={config.getSubtitle(item)}
            isVisible={item.isVisible}
            onToggleVisibility={() => toggleItemVisibility(targetKey, item.id)}
            onRemove={() => removeSectionItem(targetKey, item.id)}
            onMoveUp={() => reorderSectionItems(targetKey, idx, idx - 1)}
            onMoveDown={() => reorderSectionItems(targetKey, idx, idx + 1)}
            canMoveUp={idx > 0}
            canMoveDown={idx < items.length - 1}
          >
            <div className="@container">
              <div className="grid grid-cols-1 @[430px]:grid-cols-2 gap-2.5">
              {config.fields.map((field) => {
                const fieldValue = String(item[field.key] ?? "");
                const handleFieldChange = (nextVal: string) =>
                  updateSectionItem(targetKey, item.id, {
                    [field.key]: nextVal,
                  });
                const fieldInputId = `${item.id}-${field.key}`;
                const fieldHighlight = getFieldHighlight(resolvedFocus, {
                  section: sectionKey,
                  itemId: item.id,
                  field: field.key,
                });

                return (
                  <div
                    key={field.key}
                    className={field.fullWidth ? "@[430px]:col-span-2" : undefined}
                  >
                    <label htmlFor={fieldInputId} className={labelClass}>
                      {field.label}
                    </label>
                    {field.kind === "location" ? (
                      <LocationCombobox
                        id={fieldInputId}
                        value={fieldValue}
                        language={doc.language}
                        onChange={handleFieldChange}
                        placeholder={field.placeholder}
                        highlightTone={fieldHighlight?.tone}
                      />
                    ) : field.kind === "monthYear" ||
                      field.kind === "endMonthYear" ? (
                      <MonthYearPicker
                        id={fieldInputId}
                        value={fieldValue}
                        language={doc.language}
                        onChange={handleFieldChange}
                        placeholder={field.placeholder}
                        allowPresent={field.kind === "endMonthYear"}
                        align={field.kind === "endMonthYear" ? "right" : "left"}
                        highlightTone={fieldHighlight?.tone}
                      />
                    ) : (
                      <input
                        id={fieldInputId}
                        type="text"
                        value={fieldValue}
                        onChange={(e) => handleFieldChange(e.target.value)}
                        placeholder={field.placeholder}
                        aria-invalid={Boolean(fieldHighlight) || undefined}
                        className={`${inputClass} ${getHighlightControlClasses(fieldHighlight?.tone)}`}
                      />
                    )}
                    <FieldIssueHint match={fieldHighlight} />
                  </div>
                );
              })}
              </div>
            </div>
            {config.hasBullets && item.bullets ? (
              <BulletListEditor
                sectionKey={targetKey}
                itemId={item.id}
                bullets={item.bullets}
                resolvedFocus={resolvedFocus}
                roleContext={{
                  companyOrProject: String(
                    item.company ?? item.name ?? item.title ?? ""
                  ),
                  roleOrPosition: String(
                    item.position ?? item.subtitle ?? ""
                  ),
                }}
              />
            ) : null}
          </ItemCardWrapper>
        ))
      )}

      <button
        type="button"
        onClick={() => addSectionItem(targetKey)}
        className="w-full h-9 rounded-md border border-dashed border-ui-border-strong text-[12px] font-medium text-ui-text-secondary hover:text-ui-text hover:border-ui-border-strong inline-flex items-center justify-center gap-1.5 transition-colors"
      >
        <Plus className="w-3.5 h-3.5" />
        {config.addLabel}
      </button>
    </div>
  );
}
