import type {
  AtsLintReport,
  LintStatus,
  LintTarget,
} from "@/lib/ats-linter";
import { isSampleStarterResume } from "@/lib/foldy-coach";
import type { ResumeDocument, SectionKey } from "@/lib/schemas/resume";

export type IssueHighlightTone = "fix" | "review";

export interface ActiveIssueFocus {
  docId?: string;
  issueId: string;
  status: LintStatus;
  title: string;
  description: string;
  source: "lint" | "coach";
  targetSection?: SectionKey | "basics";
  targets: LintTarget[];
  nonce: number;
}

export interface ResolvedIssueFocus {
  issueId: string;
  status: LintStatus;
  tone: IssueHighlightTone;
  title: string;
  description: string;
  resolved: boolean;
  targets: LintTarget[];
  primarySection: SectionKey | "basics" | null;
  sections: Set<SectionKey | "basics">;
}

export interface FieldHighlightMatch {
  tone: IssueHighlightTone;
  message?: string;
}

function getEffectiveCoachTargets(
  issueId: string,
  doc: ResumeDocument
): { resolved: boolean; targets: LintTarget[] } {
  if (issueId === "replace-sample-profile") {
    if (!isSampleStarterResume(doc)) {
      return { resolved: true, targets: [] };
    }
    return {
      resolved: false,
      targets: [
        {
          section: "basics",
          field: "fullName",
          message: "Ganti nama contoh dengan Nama Lengkap Anda.",
        },
        {
          section: "basics",
          field: "email",
          message: "Ganti email contoh dengan Email pribadi Anda.",
        },
      ],
    };
  }

  if (issueId === "add-first-experience") {
    const hasCore =
      doc.sections.experience.items.some(
        (i) => i.isVisible && (i.company.trim() || i.position.trim())
      ) ||
      doc.sections.education.items.some(
        (i) => i.isVisible && (i.institution.trim() || i.degree.trim())
      ) ||
      doc.sections.projects.items.some((i) => i.isVisible && i.name.trim()) ||
      doc.sections.skills.items.some((i) => i.isVisible && i.skills.trim());
    return {
      resolved: hasCore,
      targets: hasCore
        ? []
        : [
            {
              section: "experience",
              message:
                "Tambahkan minimal 1 pengalaman kerja atau proyek agar struktur CV terbentuk.",
            },
          ],
    };
  }

  return { resolved: false, targets: [] };
}

/**
 * Resolves live targets for the currently focused ATS/Foldy issue against the active `doc`
 * and `report` so highlighted fields clear dynamically as the user fixes them.
 */
export function resolveLiveIssueFocus(
  focus: ActiveIssueFocus | null,
  doc: ResumeDocument | undefined,
  report: AtsLintReport
): ResolvedIssueFocus | null {
  if (!focus || !doc) return null;
  if (focus.docId && focus.docId !== doc.id) return null;

  const tone: IssueHighlightTone = focus.status === "fix" ? "fix" : "review";
  let targets: LintTarget[] = focus.targets;
  let title = focus.title;
  let description = focus.description;
  let resolved = false;

  if (focus.source === "lint") {
    const liveItem = report.items.find((item) => item.id === focus.issueId);
    if (!liveItem) {
      resolved = true;
      targets = [];
    } else {
      title = liveItem.title;
      description = liveItem.description;
      if (liveItem.targets && liveItem.targets.length > 0) {
        targets = liveItem.targets;
      } else if (liveItem.targetSection) {
        targets = [{ section: liveItem.targetSection }];
      }
    }
  } else if (
    focus.issueId === "replace-sample-profile" ||
    focus.issueId === "add-first-experience"
  ) {
    const coachState = getEffectiveCoachTargets(focus.issueId, doc);
    resolved = coachState.resolved;
    targets = coachState.targets;
  } else {
    const liveLint = report.items.find((item) => item.id === focus.issueId);
    if (!liveLint && focus.status !== "good") {
      resolved = true;
      targets = [];
    } else if (liveLint?.targets && liveLint.targets.length > 0) {
      targets = liveLint.targets;
    }
  }

  if (targets.length === 0 && focus.targetSection && !resolved) {
    targets = [{ section: focus.targetSection }];
  }

  const sections = new Set<SectionKey | "basics">();
  for (const t of targets) {
    sections.add(t.section);
  }
  if (sections.size === 0 && focus.targetSection) {
    sections.add(focus.targetSection);
  }

  const primarySection =
    targets[0]?.section ?? focus.targetSection ?? null;

  return {
    issueId: focus.issueId,
    status: focus.status,
    tone,
    title,
    description,
    resolved,
    targets,
    primarySection,
    sections,
  };
}

export function getSectionHighlight(
  resolvedFocus: ResolvedIssueFocus | null,
  section: SectionKey | "basics"
): {
  tone: IssueHighlightTone;
  resolved: boolean;
  title: string;
  description: string;
  fieldMessages: string[];
  sectionMessage?: string;
} | null {
  if (!resolvedFocus) return null;
  if (!resolvedFocus.sections.has(section)) return null;

  const matching = resolvedFocus.targets.filter((t) => t.section === section);
  const sectionTarget = matching.find(
    (t) => !t.itemId && !t.bulletId && !t.field
  );
  const fieldMessages = Array.from(
    new Set(
      matching
        .filter((t) => Boolean(t.message))
        .map((t) => t.message as string)
    )
  );

  return {
    tone: resolvedFocus.tone,
    resolved: resolvedFocus.resolved,
    title: resolvedFocus.title,
    description: resolvedFocus.description,
    fieldMessages,
    sectionMessage: sectionTarget?.message,
  };
}

export function getFieldHighlight(
  resolvedFocus: ResolvedIssueFocus | null,
  query: {
    section: SectionKey | "basics";
    itemId?: string;
    bulletId?: string;
    field?: string;
  }
): FieldHighlightMatch | null {
  if (!resolvedFocus || resolvedFocus.resolved) return null;

  const match = resolvedFocus.targets.find((t) => {
    if (t.section !== query.section) return false;
    if (query.bulletId !== undefined) {
      return t.bulletId === query.bulletId;
    }
    if (query.itemId !== undefined && t.itemId !== query.itemId) {
      return false;
    }
    if (query.field !== undefined && t.field !== query.field) {
      return false;
    }
    return Boolean(t.field || t.bulletId || t.itemId);
  });

  if (!match) return null;
  return {
    tone: resolvedFocus.tone,
    message: match.message,
  };
}

export function isItemHighlighted(
  resolvedFocus: ResolvedIssueFocus | null,
  section: SectionKey,
  itemId: string
): IssueHighlightTone | null {
  if (!resolvedFocus || resolvedFocus.resolved) return null;
  const hasMatch = resolvedFocus.targets.some(
    (t) => t.section === section && t.itemId === itemId
  );
  return hasMatch ? resolvedFocus.tone : null;
}

/**
 * Returns ordered DOM IDs to try scrolling/focusing when jumping to an issue.
 */
export function getIssueTargetDomIds(target: LintTarget): string[] {
  const ids: string[] = [];
  if (target.bulletId) {
    ids.push(`bullet-${target.bulletId}-input`);
  }
  if (target.itemId && target.field) {
    ids.push(`${target.itemId}-${target.field}`);
  }
  if (target.section === "basics") {
    if (target.field === "fullName") ids.push("basics-fullName-input");
    else if (target.field === "email") ids.push("basics-email-input");
    else if (target.field === "phone") ids.push("basics-phone-input");
  }
  if (target.section === "summary" && target.field === "summary") {
    ids.push("summary-text-input");
  }
  if (target.field === "sectionTitle") {
    ids.push(`section-title-${target.section}`);
  }
  if (target.itemId) {
    ids.push(`editor-item-${target.itemId}`);
  }
  ids.push(`editor-section-${target.section}`);
  return ids;
}
