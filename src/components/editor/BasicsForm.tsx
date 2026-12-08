"use client";

import {
  FieldIssueHint,
  getHighlightControlClasses,
} from "@/components/editor/IssueDiagnosticUi";
import { getFieldHighlight, type ResolvedIssueFocus } from "@/lib/issue-focus";
import { Eye, EyeOff, Plus, Trash2 } from "lucide-react";
import { useResumeStore } from "@/store/use-resume-store";
import { EmailInput } from "@/components/editor/inputs/EmailInput";
import { LocationCombobox } from "@/components/editor/inputs/LocationCombobox";
import { PhoneInput } from "@/components/editor/inputs/PhoneInput";

export function BasicsForm({
  resolvedFocus = null,
}: {
  resolvedFocus?: ResolvedIssueFocus | null;
}) {
  const documents = useResumeStore((s) => s.documents);
  const activeDocumentId = useResumeStore((s) => s.activeDocumentId);
  const updateBasics = useResumeStore((s) => s.updateBasics);
  const addLink = useResumeStore((s) => s.addLink);
  const updateLink = useResumeStore((s) => s.updateLink);
  const removeLink = useResumeStore((s) => s.removeLink);

  const doc = documents[activeDocumentId];
  if (!doc) return null;

  const { basics } = doc;
  const fullNameHighlight = getFieldHighlight(resolvedFocus, {
    section: "basics",
    field: "fullName",
  });
  const emailHighlight = getFieldHighlight(resolvedFocus, {
    section: "basics",
    field: "email",
  });
  const phoneHighlight = getFieldHighlight(resolvedFocus, {
    section: "basics",
    field: "phone",
  });

  const inputClass =
    "w-full h-9 px-3 text-[13px] text-ui-text bg-ui-card border border-ui-border rounded-lg focus:outline-none focus:ring-1 focus:ring-ui-focus placeholder:text-ui-text-placeholder";
  const labelClass = "block text-[12px] font-medium text-ui-text-secondary mb-1.5";

  return (
    <div className="@container space-y-3">
      <div className="grid grid-cols-1 @[430px]:grid-cols-2 gap-3">
        <div>
          <label htmlFor="basics-fullName-input" className={labelClass}>
            Nama Lengkap
          </label>
          <input
            id="basics-fullName-input"
            type="text"
            value={basics.fullName}
            onChange={(e) => updateBasics({ fullName: e.target.value })}
            placeholder="Nama Lengkap Anda"
            aria-invalid={Boolean(fullNameHighlight) || undefined}
            className={`${inputClass} ${getHighlightControlClasses(fullNameHighlight?.tone)}`}
          />
          <FieldIssueHint match={fullNameHighlight} />
        </div>
        <div>
          <label htmlFor="basics-headline-input" className={labelClass}>
            Headline / Posisi
          </label>
          <input
            id="basics-headline-input"
            type="text"
            value={basics.headline ?? ""}
            onChange={(e) => updateBasics({ headline: e.target.value })}
            placeholder="Posisi / Bidang Keahlian"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="basics-email-input" className={labelClass}>
            Email
          </label>
          <EmailInput
            id="basics-email-input"
            value={basics.email}
            onChange={(nextEmail) => updateBasics({ email: nextEmail })}
            highlightTone={emailHighlight?.tone}
            issueMessage={emailHighlight?.message}
          />
        </div>
        <div>
          <label htmlFor="basics-phone-input" className={labelClass}>
            Nomor Telepon
          </label>
          <PhoneInput
            id="basics-phone-input"
            value={basics.phone ?? ""}
            onChange={(nextPhone) => updateBasics({ phone: nextPhone })}
            highlightTone={phoneHighlight?.tone}
            issueMessage={phoneHighlight?.message}
          />
        </div>
      </div>

      <div>
        <label htmlFor="basics-location-input" className={labelClass}>
          Lokasi (Kota, Provinsi / Remote)
        </label>
        <LocationCombobox
          id="basics-location-input"
          value={basics.location ?? ""}
          language={doc.language}
          onChange={(nextLoc) => updateBasics({ location: nextLoc })}
        />
      </div>

      {/* Links */}
      <div className="pt-1">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[12px] font-medium text-ui-text-secondary">
            Tautan (LinkedIn / GitHub / Portfolio)
          </span>
          <button
            type="button"
            onClick={addLink}
            className="inline-flex items-center gap-1 text-[12px] font-medium text-ui-link hover:underline"
          >
            <Plus className="w-3 h-3" />
            Tambah Tautan
          </button>
        </div>

        <div className="space-y-2">
          {basics.links.map((link) => (
            <div
              key={link.id}
              className={`flex items-center gap-1.5 ${
                link.isVisible ? "" : "opacity-45"
              }`}
            >
              <input
                type="text"
                value={link.label}
                onChange={(e) =>
                  updateLink(link.id, { label: e.target.value })
                }
                placeholder="Label"
                className="w-20 @[430px]:w-24 min-w-0 shrink-0 h-8 px-2.5 text-[12px] text-ui-text bg-ui-card border border-ui-border rounded-lg focus:outline-none focus:ring-1 focus:ring-ui-focus"
              />
              <input
                type="text"
                value={link.url}
                onChange={(e) => updateLink(link.id, { url: e.target.value })}
                placeholder="linkedin.com/in/username"
                className="flex-1 min-w-0 h-8 px-2.5 text-[12px] text-ui-text bg-ui-card border border-ui-border rounded-lg focus:outline-none focus:ring-1 focus:ring-ui-focus"
              />
              <button
                type="button"
                onClick={() =>
                  updateLink(link.id, { isVisible: !link.isVisible })
                }
                title={link.isVisible ? "Sembunyikan tautan" : "Tampilkan tautan"}
                className="p-1.5 text-ui-text-secondary hover:text-ui-text rounded hover:bg-ui-subtle"
              >
                {link.isVisible ? (
                  <Eye className="w-3.5 h-3.5" />
                ) : (
                  <EyeOff className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => removeLink(link.id)}
                title="Hapus tautan"
                className="p-1.5 text-ui-text-placeholder hover:text-ui-error rounded hover:bg-ui-subtle"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
