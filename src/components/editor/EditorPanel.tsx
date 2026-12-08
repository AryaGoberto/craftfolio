"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowDown,
  ArrowUp,
  Briefcase,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  FileText,
  FolderGit2,
  GraduationCap,
  GripVertical,
  Plus,
  Redo2,
  Trash2,
  Undo2,
  User,
  Wrench,
} from "lucide-react";
import { useStore } from "zustand";
import { runAtsLint } from "@/lib/ats-linter";
import {
  getHighlightCardClasses,
  SectionIssueBanner,
} from "@/components/editor/IssueDiagnosticUi";
import {
  getIssueTargetDomIds,
  getSectionHighlight,
  resolveLiveIssueFocus,
  type IssueHighlightTone,
} from "@/lib/issue-focus";
import type { SectionKey } from "@/lib/schemas/resume";
import { EDITOR_SECTION_LABELS } from "@/lib/i18n";
import { useResumeStore } from "@/store/use-resume-store";
import { BasicsForm } from "@/components/editor/BasicsForm";
import { SectionBodyForm } from "@/components/editor/SectionForms";

function SectionIcon({ sectionKey }: { sectionKey: SectionKey }) {
  if (sectionKey === "summary") return <FileText className="w-4 h-4" />;
  if (sectionKey === "experience" || sectionKey === "volunteering")
    return <Briefcase className="w-4 h-4" />;
  if (sectionKey === "education")
    return <GraduationCap className="w-4 h-4" />;
  if (sectionKey === "projects") return <FolderGit2 className="w-4 h-4" />;
  if (sectionKey === "skills") return <Wrench className="w-4 h-4" />;
  return <FileText className="w-4 h-4" />;
}

function SortableSectionCard({
  sectionKey,
  title,
  subtitle,
  isVisible,
  isExpanded,
  highlightTone,
  highlightResolved,
  onToggleExpand,
  onToggleVisibility,
  onMoveUp,
  onMoveDown,
  canMoveUp,
  canMoveDown,
  onRemoveCustom,
  badge,
  children,
}: {
  sectionKey: SectionKey;
  title: string;
  subtitle?: string;
  isVisible: boolean;
  isExpanded: boolean;
  highlightTone?: IssueHighlightTone | null;
  highlightResolved?: boolean;
  onToggleExpand: () => void;
  onToggleVisibility: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onRemoveCustom?: () => void;
  badge?: React.ReactNode;
  children: React.ReactNode;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: sectionKey });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      id={`editor-section-${sectionKey}`}
      ref={setNodeRef}
      style={style}
      className={`bg-ui-card border rounded-xl transition-all ${getHighlightCardClasses(
        highlightTone,
        highlightResolved
      )} ${isDragging ? "shadow-md z-20" : ""} ${isVisible ? "" : "opacity-60"}`}
    >
      <div className="px-4 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <button
            type="button"
            {...attributes}
            {...listeners}
            title="Seret untuk ubah urutan"
            className="text-ui-text-placeholder hover:text-ui-text-secondary cursor-grab active:cursor-grabbing p-0.5 shrink-0"
          >
            <GripVertical className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onToggleExpand}
            className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
          >
            <span className="w-5 h-5 text-ui-text-muted flex items-center justify-center shrink-0">
              <SectionIcon sectionKey={sectionKey} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[13.5px] font-medium text-ui-text truncate">
                  {title}
                </span>
                {badge}
              </div>
              {!isExpanded && subtitle && (
                <p className="text-[12px] text-ui-text-secondary truncate">
                  {subtitle}
                </p>
              )}
            </div>
            {isExpanded ? (
              <ChevronUp className="w-4 h-4 text-ui-text-secondary shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 text-ui-text-secondary shrink-0" />
            )}
          </button>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            disabled={!canMoveUp}
            onClick={onMoveUp}
            title="Pindah ke atas"
            className="p-1 text-ui-text-placeholder hover:text-ui-text disabled:opacity-25 rounded hover:bg-ui-subtle"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={!canMoveDown}
            onClick={onMoveDown}
            title="Pindah ke bawah"
            className="p-1 text-ui-text-placeholder hover:text-ui-text disabled:opacity-25 rounded hover:bg-ui-subtle"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onToggleVisibility}
            title={isVisible ? "Sembunyikan bagian" : "Tampilkan bagian"}
            className="p-1 text-ui-text-secondary hover:text-ui-text rounded hover:bg-ui-subtle"
          >
            {isVisible ? (
              <Eye className="w-3.5 h-3.5" />
            ) : (
              <EyeOff className="w-3.5 h-3.5" />
            )}
          </button>
          {onRemoveCustom && (
            <button
              type="button"
              onClick={onRemoveCustom}
              title="Hapus section kustom"
              className="p-1 text-ui-text-placeholder hover:text-ui-error rounded hover:bg-ui-subtle"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {isExpanded && (
        <div className="px-3.5 pb-3.5 pt-2 border-t border-ui-divider">
          {children}
        </div>
      )}
    </div>
  );
}

export function EditorPanel() {
  const documents = useResumeStore((s) => s.documents);
  const activeDocumentId = useResumeStore((s) => s.activeDocumentId);
  const activeSection = useResumeStore((s) => s.activeSection);
  const setActiveSection = useResumeStore((s) => s.setActiveSection);
  const activeIssueFocus = useResumeStore((s) => s.activeIssueFocus);
  const clearIssueFocus = useResumeStore((s) => s.clearIssueFocus);
  const reorderSections = useResumeStore((s) => s.reorderSections);
  const moveSection = useResumeStore((s) => s.moveSection);
  const toggleSectionVisibility = useResumeStore(
    (s) => s.toggleSectionVisibility
  );
  const addCustomSection = useResumeStore((s) => s.addCustomSection);
  const removeCustomSection = useResumeStore((s) => s.removeCustomSection);

  const pastStates = useStore(useResumeStore.temporal, (s) => s.pastStates);
  const futureStates = useStore(useResumeStore.temporal, (s) => s.futureStates);
  const undo = useStore(useResumeStore.temporal, (s) => s.undo);
  const redo = useStore(useResumeStore.temporal, (s) => s.redo);

  const [basicsExpanded, setBasicsExpanded] = useState(true);
  const [expandedSections, setExpandedSections] = useState<
    Record<string, boolean>
  >({
    experience: true,
  });

  const doc = documents[activeDocumentId];
  const lintReport = useMemo(
    () => (doc ? runAtsLint(doc) : { summary: { good: 0, review: 0, fix: 0 }, items: [] }),
    [doc]
  );
  const resolvedFocus = useMemo(
    () => resolveLiveIssueFocus(activeIssueFocus, doc, lintReport),
    [activeIssueFocus, doc, lintReport]
  );

  const focusNonce = activeIssueFocus?.nonce ?? 0;
  const [prevFocusNonce, setPrevFocusNonce] = useState(focusNonce);
  const [prevActiveSection, setPrevActiveSection] = useState(activeSection);

  if (focusNonce !== prevFocusNonce) {
    setPrevFocusNonce(focusNonce);
    if (resolvedFocus) {
      if (resolvedFocus.sections.has("basics")) {
        setBasicsExpanded(true);
      }
      const sectionsToExpand = Array.from(resolvedFocus.sections).filter(
        (s): s is SectionKey => s !== "basics"
      );
      if (sectionsToExpand.length > 0) {
        setExpandedSections((prev) => {
          const next = { ...prev };
          for (const sec of sectionsToExpand) {
            next[sec] = true;
          }
          return next;
        });
      }
    }
  } else if (activeSection !== prevActiveSection) {
    setPrevActiveSection(activeSection);
    if (activeSection === "basics") {
      setBasicsExpanded(true);
    } else {
      setExpandedSections((prev) => ({ ...prev, [activeSection]: true }));
    }
  }

  const latestResolvedFocusRef = useRef(resolvedFocus);
  useEffect(() => {
    latestResolvedFocusRef.current = resolvedFocus;
  });

  useEffect(() => {
    if (!focusNonce || !activeIssueFocus) return;
    let raf1 = 0;
    let raf2 = 0;

    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        const live = latestResolvedFocusRef.current;
        const firstTarget =
          live?.targets[0] ??
          activeIssueFocus.targets[0] ??
          (activeIssueFocus.targetSection
            ? { section: activeIssueFocus.targetSection }
            : null);
        if (!firstTarget) return;

        const candidateIds = getIssueTargetDomIds(firstTarget);
        for (const id of candidateIds) {
          const el = document.getElementById(id);
          if (!el) continue;
          el.scrollIntoView({ behavior: "smooth", block: "center" });
          if (
            el instanceof HTMLInputElement ||
            el instanceof HTMLTextAreaElement ||
            el instanceof HTMLSelectElement ||
            el instanceof HTMLButtonElement
          ) {
            el.focus({ preventScroll: true });
          }
          break;
        }
      });
    });

    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, [focusNonce, activeIssueFocus]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  if (!doc) return null;

  const isSectionExpanded = (key: SectionKey) =>
    expandedSections[key] ?? activeSection === key;

  const toggleExpand = (key: SectionKey) => {
    setExpandedSections((prev) => ({
      ...prev,
      [key]: !(prev[key] ?? activeSection === key),
    }));
    setActiveSection(key);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const order = doc.config.sectionOrder;
    const oldIdx = order.indexOf(active.id as SectionKey);
    const newIdx = order.indexOf(over.id as SectionKey);
    if (oldIdx !== -1 && newIdx !== -1) {
      reorderSections(arrayMove(order, oldIdx, newIdx));
    }
  };

  const getSectionMeta = (key: SectionKey) => {
    if (key === "summary") {
      const words = doc.basics.summary.text.trim()
        ? doc.basics.summary.text.trim().split(/\s+/).length
        : 0;
      const isIdeal = words >= 30 && words <= 60;
      return {
        title: "Ringkasan Profesional",
        subtitle: doc.basics.summary.text.slice(0, 60),
        isVisible: doc.basics.summary.isVisible,
        badge: (
          <span
            className={`text-[12px] font-mono tabular-nums whitespace-nowrap shrink-0 ${
              isIdeal ? "text-ui-success-text" : "text-ui-text-muted"
            }`}
          >
            {words} kata{isIdeal ? " · ideal" : ""}
          </span>
        ),
      };
    }

    if (key.startsWith("custom:")) {
      const id = key.replace("custom:", "");
      const custom = doc.sections.customSections.find((c) => c.id === id);
      if (custom) {
        return {
          title: custom.title.trim() || "Sertifikasi",
          subtitle: custom.items[0]?.title || "",
          isVisible: custom.isVisible,
        };
      }
      return {
        title: "Sertifikasi",
        subtitle: "",
        isVisible: true,
      };
    }

    const builtinKey = key as Exclude<SectionKey, `custom:${string}` | "summary">;
    const label = EDITOR_SECTION_LABELS[builtinKey];
    const group = doc.sections[builtinKey];
    let subtitle = "";
    if (builtinKey === "experience" || builtinKey === "volunteering") {
      const first = doc.sections[builtinKey].items[0];
      if (first) subtitle = `${first.company} — ${first.position}`;
    } else if (builtinKey === "education") {
      const first = doc.sections.education.items[0];
      if (first) subtitle = `${first.institution} — ${first.degree}`;
    } else if (builtinKey === "projects") {
      const first = doc.sections.projects.items[0];
      if (first) subtitle = first.name;
    } else if (builtinKey === "skills") {
      subtitle = doc.sections.skills.items.map((s) => s.category).join(", ");
    }

    return {
      title: label,
      subtitle,
      isVisible: group.isVisible,
    };
  };

  const activeCount =
    1 +
    doc.config.sectionOrder.filter((k) => getSectionMeta(k).isVisible).length;
  const basicsHighlight = getSectionHighlight(resolvedFocus, "basics");

  return (
    <aside className="w-full lg:w-[440px] xl:w-[480px] 2xl:w-[530px] shrink-0 bg-ui-panel lg:border-r border-ui-border h-full min-h-0 overflow-y-auto p-3 sm:p-5">
      <div className="max-w-2xl lg:max-w-none mx-auto space-y-3">
      {/* Header Bar */}
      <div className="flex items-center justify-between pb-1">
        <div className="flex items-baseline gap-2">
          <h2 className="text-[13px] font-medium text-ui-text">
            Struktur dokumen
          </h2>
          <span className="text-[12px] font-mono tabular-nums text-ui-text-muted">
            {activeCount} aktif
          </span>
        </div>
        <div className="inline-flex items-center gap-0.5">
          <button
            type="button"
            disabled={pastStates.length === 0}
            onClick={() => undo()}
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
            className="w-7 h-7 inline-flex items-center justify-center rounded-md text-ui-text-secondary hover:text-ui-text hover:bg-ui-border/60 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={futureStates.length === 0}
            onClick={() => redo()}
            title="Redo (Ctrl+Y)"
            aria-label="Redo"
            className="w-7 h-7 inline-flex items-center justify-center rounded-md text-ui-text-secondary hover:text-ui-text hover:bg-ui-border/60 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Personal Info Card (Fixed at top) */}
      <div
        id="editor-section-basics"
        className={`bg-ui-card border rounded-xl transition-all ${getHighlightCardClasses(
          basicsHighlight?.tone,
          basicsHighlight?.resolved
        )}`}
      >
        <button
          type="button"
          onClick={() => setBasicsExpanded((v) => !v)}
          className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left"
        >
          <div className="flex items-center gap-2.5">
            <span className="w-5 h-5 text-ui-text-muted flex items-center justify-center shrink-0">
              <User className="w-4 h-4" />
            </span>
            <span className="text-[13.5px] font-medium text-ui-text">
              Informasi Pribadi
            </span>
          </div>
          {basicsExpanded ? (
            <ChevronUp className="w-4 h-4 text-ui-text-secondary" />
          ) : (
            <ChevronDown className="w-4 h-4 text-ui-text-secondary" />
          )}
        </button>

        {basicsExpanded && (
          <div className="px-4 pb-4 pt-3 border-t border-ui-divider">
            {basicsHighlight && (
              <SectionIssueBanner
                tone={basicsHighlight.tone}
                resolved={basicsHighlight.resolved}
                title={basicsHighlight.title}
                description={basicsHighlight.description}
                sectionMessage={basicsHighlight.sectionMessage}
                issueCount={basicsHighlight.fieldMessages.length}
                onDismiss={clearIssueFocus}
              />
            )}
            <BasicsForm resolvedFocus={resolvedFocus} />
          </div>
        )}
      </div>

      {/* Reorderable Section Cards */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={doc.config.sectionOrder}
          strategy={verticalListSortingStrategy}
        >
          <div className="space-y-2.5">
            {doc.config.sectionOrder.map((key, idx) => {
              const meta = getSectionMeta(key);
              const isCustom = key.startsWith("custom:");
              const sectionHighlight = getSectionHighlight(resolvedFocus, key);
              return (
                <SortableSectionCard
                  key={key}
                  sectionKey={key}
                  title={meta.title}
                  subtitle={meta.subtitle}
                  isVisible={meta.isVisible}
                  isExpanded={isSectionExpanded(key)}
                  highlightTone={sectionHighlight?.tone}
                  highlightResolved={sectionHighlight?.resolved}
                  onToggleExpand={() => toggleExpand(key)}
                  onToggleVisibility={() => toggleSectionVisibility(key)}
                  onMoveUp={() => moveSection(key, "up")}
                  onMoveDown={() => moveSection(key, "down")}
                  canMoveUp={idx > 0}
                  canMoveDown={idx < doc.config.sectionOrder.length - 1}
                  onRemoveCustom={
                    isCustom
                      ? () => removeCustomSection(key.replace("custom:", ""))
                      : undefined
                  }
                  badge={meta.badge}
                >
                  {sectionHighlight && (
                    <SectionIssueBanner
                      tone={sectionHighlight.tone}
                      resolved={sectionHighlight.resolved}
                      title={sectionHighlight.title}
                      description={sectionHighlight.description}
                      sectionMessage={sectionHighlight.sectionMessage}
                      issueCount={sectionHighlight.fieldMessages.length}
                      onDismiss={clearIssueFocus}
                    />
                  )}
                  <SectionBodyForm
                    sectionKey={key}
                    resolvedFocus={resolvedFocus}
                  />
                </SortableSectionCard>
              );
            })}
          </div>
        </SortableContext>
      </DndContext>

      {/* Add Custom Section Button */}
      <button
        type="button"
        onClick={() => addCustomSection("Sertifikasi")}
        className="w-full h-10 rounded-lg border border-dashed border-ui-border-strong bg-ui-card hover:border-ui-primary text-[12px] font-medium text-ui-text-secondary hover:text-ui-text inline-flex items-center justify-center gap-1.5 transition-colors"
      >
        <Plus className="w-3.5 h-3.5" />
        Tambah Section (Sertifikasi / Kustom)
      </button>
      </div>
    </aside>
  );
}
