"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowUpDown,
  ChevronDown,
  Copy,
  Download,
  FilePlus,
  FileText,
  FileUp,
  GripVertical,
  Languages,
  Loader2,
  MoreVertical,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { translateAndDuplicateDocument } from "@/lib/ai/translate-client";
import type { AppLanguage } from "@/lib/i18n";
import {
  syncFileOrder,
  syncOpenTabs,
  useResumeStore,
  type FileSortBy,
} from "@/store/use-resume-store";

interface ContextMenuState {
  docId: string;
  top: number;
  left: number;
}

function SortableFileRow({
  docId,
  title,
  isActive,
  isOpenInTab,
  isRenaming,
  draftTitle,
  onDraftTitleChange,
  onCommitRename,
  onCancelRename,
  onSelect,
  onStartRename,
  onOpenMenu,
}: {
  docId: string;
  title: string;
  isActive: boolean;
  isOpenInTab: boolean;
  isRenaming: boolean;
  draftTitle: string;
  onDraftTitleChange: (value: string) => void;
  onCommitRename: () => void;
  onCancelRename: () => void;
  onSelect: () => void;
  onStartRename: () => void;
  onOpenMenu: (e: React.MouseEvent<HTMLButtonElement>) => void;
}) {
  const cancelledRef = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: docId, disabled: isRenaming });

  useEffect(() => {
    if (isRenaming) {
      cancelledRef.current = false;
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [isRenaming]);

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group flex items-center gap-1 rounded-lg px-2 py-1.5 text-[13px] transition-colors ${
        isDragging ? "shadow-md z-20 opacity-90" : ""
      } ${
        isActive
          ? "bg-ui-subtle text-ui-text font-medium border border-ui-border-strong/70"
          : "text-ui-text-secondary hover:bg-ui-subtle/60 hover:text-ui-text border border-transparent"
      }`}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        aria-label={`Seret urutan ${title || "Tanpa Judul"}`}
        title="Seret untuk ubah urutan file"
        className={`p-0.5 rounded cursor-grab active:cursor-grabbing shrink-0 transition-opacity ${
          isActive
            ? "text-ui-text-muted hover:text-ui-text opacity-70 group-hover:opacity-100"
            : "text-ui-text-placeholder hover:text-ui-text-secondary opacity-0 group-hover:opacity-100 focus:opacity-100"
        }`}
      >
        <GripVertical className="w-3 h-3" />
      </button>

      {isRenaming ? (
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <FileText
            className={`w-3.5 h-3.5 shrink-0 ${
              isActive ? "text-ui-link" : "text-ui-text-secondary"
            }`}
          />
          <input
            ref={inputRef}
            type="text"
            value={draftTitle}
            onChange={(e) => onDraftTitleChange(e.target.value)}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                onCommitRename();
              } else if (e.key === "Escape") {
                e.preventDefault();
                cancelledRef.current = true;
                onCancelRename();
              }
            }}
            onBlur={() => {
              if (!cancelledRef.current) {
                onCommitRename();
              }
            }}
            aria-label="Ubah nama file CV"
            className="w-full h-6 px-1.5 text-[12px] font-normal text-ui-text bg-ui-card border border-ui-primary rounded focus:outline-none"
          />
        </div>
      ) : (
        <button
          type="button"
          onClick={onSelect}
          onDoubleClick={(e) => {
            e.stopPropagation();
            onStartRename();
          }}
          onKeyDown={(e) => {
            if (e.key === "F2") {
              e.preventDefault();
              onStartRename();
            }
          }}
          className="flex items-center gap-1.5 min-w-0 flex-1 text-left"
          title={title || "Tanpa Judul"}
        >
          <FileText
            className={`w-3.5 h-3.5 shrink-0 ${
              isActive ? "text-ui-link" : "text-ui-text-muted"
            }`}
          />
          <span className="truncate flex-1">{title || "Tanpa Judul"}</span>
          {isOpenInTab && !isActive && (
            <span
              className="w-1.5 h-1.5 rounded-full bg-ui-text-muted shrink-0"
              title="Terbuka di tab lembar kerja"
            />
          )}
        </button>
      )}

      {!isRenaming && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenMenu(e);
          }}
          aria-label={`Menu aksi untuk ${title || "Tanpa Judul"}`}
          title="Aksi file"
          className={`p-1 rounded shrink-0 transition-colors ${
            isActive
              ? "text-ui-text-secondary hover:text-ui-text hover:bg-ui-card/80"
              : "text-ui-text-placeholder hover:text-ui-text hover:bg-ui-card/80 opacity-0 group-hover:opacity-100 focus:opacity-100"
          }`}
        >
          <MoreVertical className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

export function FileTreeSidebar({
  onOpenImportCvModal,
}: {
  onOpenImportCvModal?: () => void;
}) {
  const isFileTreeOpen = useResumeStore((s) => s.isFileTreeOpen);
  const toggleFileTree = useResumeStore((s) => s.toggleFileTree);
  const documents = useResumeStore((s) => s.documents);
  const activeDocumentId = useResumeStore((s) => s.activeDocumentId);
  const openTabIds = useResumeStore((s) => s.openTabIds);
  const fileOrder = useResumeStore((s) => s.fileOrder);
  const openTab = useResumeStore((s) => s.openTab);
  const createDocument = useResumeStore((s) => s.createDocument);
  const duplicateDocument = useResumeStore((s) => s.duplicateDocument);
  const renameDocument = useResumeStore((s) => s.renameDocument);
  const deleteDocument = useResumeStore((s) => s.deleteDocument);
  const reorderFiles = useResumeStore((s) => s.reorderFiles);
  const sortFiles = useResumeStore((s) => s.sortFiles);
  const exportResumeJson = useResumeStore((s) => s.exportResumeJson);
  const importResumeJson = useResumeStore((s) => s.importResumeJson);
  const authUser = useResumeStore((s) => s.authUser);
  const openAuthModal = useResumeStore((s) => s.openAuthModal);

  const [sortBy, setSortBy] = useState<FileSortBy>("updatedAt");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [translatingDocId, setTranslatingDocId] = useState<string | null>(null);

  const menuRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const errorTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const orderedIds = useMemo(
    () => syncFileOrder(fileOrder, documents),
    [fileOrder, documents]
  );

  const openTabSet = useMemo(
    () => new Set(syncOpenTabs(openTabIds, documents, activeDocumentId)),
    [openTabIds, documents, activeDocumentId]
  );

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  useEffect(() => {
    return () => {
      if (errorTimerRef.current) clearTimeout(errorTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!contextMenu) return;

    const handleMouseDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setContextMenu(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setContextMenu(null);
    };
    const handleClose = () => setContextMenu(null);

    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleClose);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleClose);
    };
  }, [contextMenu]);

  const totalDocs = orderedIds.length;
  const menuTargetDoc =
    isFileTreeOpen && contextMenu ? documents[contextMenu.docId] : undefined;

  const showError = (message: string) => {
    setImportError(message);
    if (errorTimerRef.current) clearTimeout(errorTimerRef.current);
    errorTimerRef.current = setTimeout(() => setImportError(null), 4000);
  };

  const handleToggleSort = () => {
    const nextSort: FileSortBy = sortBy === "title" ? "updatedAt" : "title";
    setSortBy(nextSort);
    sortFiles(nextSort);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIdx = orderedIds.indexOf(String(active.id));
    const newIdx = orderedIds.indexOf(String(over.id));
    if (oldIdx !== -1 && newIdx !== -1) {
      reorderFiles(oldIdx, newIdx);
    }
  };

  const handleStartRename = (id: string) => {
    const doc = documents[id];
    if (!doc) return;
    setContextMenu(null);
    setRenamingId(id);
    setDraftTitle(doc.title);
  };

  const handleCommitRename = () => {
    if (!renamingId) return;
    const trimmed = draftTitle.trim();
    renameDocument(renamingId, trimmed || "Tanpa Judul");
    setRenamingId(null);
  };

  const handleDownloadJson = (id: string) => {
    const target = documents[id];
    if (!target) return;
    const json = exportResumeJson(id);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${target.title.replace(/[^a-zA-Z0-9_-]+/g, "_") || "cv"}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setContextMenu(null);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importResumeJson(text);
    if (!res.ok) {
      showError(res.error || "Gagal mengimpor file JSON.");
    }
    e.target.value = "";
    setContextMenu(null);
  };

  const handleOpenContextMenu = (
    docId: string,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    if (contextMenu?.docId === docId) {
      setContextMenu(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const menuHeight = 264;
    const menuWidth = 240;
    const top = Math.min(rect.bottom + 4, window.innerHeight - menuHeight - 8);
    const left = Math.min(rect.left, window.innerWidth - menuWidth - 8);
    setContextMenu({
      docId,
      top: Math.max(8, top),
      left: Math.max(8, left),
    });
  };

  const handleTranslateDoc = async (docId: string, targetLang: AppLanguage) => {
    const targetDoc = documents[docId];
    if (!targetDoc || translatingDocId) return;
    setContextMenu(null);

    if (!authUser) {
      openAuthModal(
        "Masuk atau buat akun gratis untuk menerjemahkan CV lengkap (ID ↔ EN) secara otomatis."
      );
      return;
    }

    setTranslatingDocId(docId);
    const res = await translateAndDuplicateDocument(targetDoc, targetLang);
    setTranslatingDocId(null);

    if (!res.ok) {
      if (res.needsAuth) {
        openAuthModal(res.error);
      } else {
        showError(res.error);
      }
    }
  };

  const handleSelectFile = (docId: string) => {
    openTab(docId);
    if (typeof window !== "undefined" && window.innerWidth < 1280) {
      toggleFileTree(false);
    }
  };

  return (
    <>
      {/* Mobile / Tablet / Small-Laptop Backdrop */}
      <div
        onClick={() => toggleFileTree(false)}
        aria-hidden="true"
        className={`fixed inset-0 bg-black/25 z-30 xl:hidden transition-opacity duration-200 ease-out motion-reduce:duration-100 ${
          isFileTreeOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
      />

      <aside
        aria-label="File Tree CV"
        aria-hidden={!isFileTreeOpen}
        inert={!isFileTreeOpen ? true : undefined}
        className={`fixed inset-y-0 left-0 z-40 xl:static xl:z-auto h-full shrink-0 select-none overflow-hidden bg-ui-subtle border-r border-ui-border shadow-lg xl:shadow-none transition-[width,opacity,transform,border-color] duration-200 ease-out motion-reduce:duration-100 ${
          isFileTreeOpen
            ? "w-60 opacity-100 translate-x-0 pointer-events-auto"
            : "w-60 xl:w-0 opacity-0 -translate-x-3 xl:translate-x-0 xl:border-r-0 pointer-events-none"
        }`}
      >
        <div className="w-60 h-full flex flex-col">
        {/* Header */}
        <div className="h-9 px-2.5 border-b border-ui-border bg-ui-panel flex items-center justify-between gap-1 shrink-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <ChevronDown className="w-3.5 h-3.5 text-ui-text-secondary shrink-0" />
            <span className="text-[12px] font-semibold text-ui-text tracking-tight truncate">
              File tree
            </span>
            <span className="text-[10.5px] font-medium text-ui-text-muted tabular-nums">
              ({totalDocs})
            </span>
          </div>

          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (!authUser && totalDocs >= 1) {
                  openAuthModal(
                    "Mode Guest dibatasi maksimal 1 file CV. Masuk atau buat akun gratis untuk membuat file CV tanpa batas dan tersinkron ke cloud."
                  );
                  return;
                }
                createDocument(`CV Baru ${totalDocs + 1}`);
              }}
              title={
                !authUser && totalDocs >= 1
                  ? "Masuk untuk membuat lebih dari 1 CV"
                  : "Buat file CV baru"
              }
              aria-label="Buat file CV baru"
              className="w-6 h-6 inline-flex items-center justify-center rounded text-ui-text-secondary hover:text-ui-text hover:bg-ui-border/70 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleToggleSort}
              title={
                sortBy === "title"
                  ? "Urutkan berdasarkan terbaru diubah"
                  : "Urutkan berdasarkan nama (A-Z)"
              }
              aria-label="Urutkan daftar file CV"
              className="w-6 h-6 inline-flex items-center justify-center rounded text-ui-text-secondary hover:text-ui-text hover:bg-ui-border/70 transition-colors"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
            </button>
            {onOpenImportCvModal && (
              <button
                type="button"
                onClick={onOpenImportCvModal}
                title="Import File CV (PDF / DOCX / Teks / .json)"
                aria-label="Import File CV"
                className="w-6 h-6 inline-flex items-center justify-center rounded text-ui-text-secondary hover:text-ui-text hover:bg-ui-border/70 transition-colors"
              >
                <FileUp className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Upload / Import file .json"
              aria-label="Upload file JSON CV"
              className="w-6 h-6 inline-flex items-center justify-center rounded text-ui-text-secondary hover:text-ui-text hover:bg-ui-border/70 transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => toggleFileTree(false)}
              title="Tutup File Tree (Ctrl+B)"
              aria-label="Tutup File Tree Sidebar"
              className="w-6 h-6 inline-flex items-center justify-center rounded text-ui-text-secondary hover:text-ui-text hover:bg-ui-border/70 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* File List */}
        <div
          className="flex-1 overflow-y-auto p-1.5 space-y-0.5"
          onScroll={() => {
            if (contextMenu) setContextMenu(null);
          }}
        >
          <DndContext
            id="file-tree-dnd"
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={orderedIds}
              strategy={verticalListSortingStrategy}
            >
              {orderedIds.map((id) => {
                const doc = documents[id];
                if (!doc) return null;
                return (
                  <SortableFileRow
                    key={id}
                    docId={id}
                    title={doc.title}
                    isActive={id === activeDocumentId}
                    isOpenInTab={openTabSet.has(id)}
                    isRenaming={renamingId === id}
                    draftTitle={draftTitle}
                    onDraftTitleChange={setDraftTitle}
                    onCommitRename={handleCommitRename}
                    onCancelRename={() => setRenamingId(null)}
                    onSelect={() => handleSelectFile(id)}
                    onStartRename={() => handleStartRename(id)}
                    onOpenMenu={(e) => handleOpenContextMenu(id, e)}
                  />
                );
              })}
            </SortableContext>
          </DndContext>
        </div>

        {/* Footer */}
        <div className="px-2.5 py-2 border-t border-ui-border bg-ui-panel shrink-0">
          {translatingDocId ? (
            <p className="text-[11px] text-ui-link leading-snug inline-flex items-center gap-1.5 font-medium">
              <Loader2 className="w-3 h-3 animate-spin shrink-0" />
              Menerjemahkan salinan CV...
            </p>
          ) : importError ? (
            <p className="text-[11px] text-ui-error leading-snug">
              {importError}
            </p>
          ) : (
            <div className="flex items-center justify-between text-[11px] text-ui-text-muted">
              <span>Klik ganda untuk rename</span>
              <kbd className="px-1.5 py-0.5 rounded border border-ui-border bg-ui-subtle font-mono text-[10.5px] text-ui-text-secondary">
                Ctrl+B
              </kbd>
            </div>
          )}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/json"
          onChange={handleImportFile}
          className="hidden"
        />
        </div>
      </aside>

      {/* Fixed Context Menu (prevents clipping by sidebar scroll container) */}
      {isFileTreeOpen && contextMenu && menuTargetDoc && (
        <div
          ref={menuRef}
          role="menu"
          aria-label={`Menu file ${menuTargetDoc.title || "CV"}`}
          style={{ top: contextMenu.top, left: contextMenu.left }}
          className="fixed w-60 max-w-[calc(100vw-1rem)] bg-ui-card border border-ui-border-strong rounded-xl shadow-[0_12px_32px_rgba(0,0,0,0.14)] p-2 z-50 text-[12px]"
        >
          <div className="space-y-0.5">
            <button
              type="button"
              role="menuitem"
              onClick={() => handleStartRename(menuTargetDoc.id)}
              className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-ui-subtle flex items-center gap-2 text-ui-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-focus"
            >
              <Pencil className="w-3.5 h-3.5 text-ui-text-secondary shrink-0" />
              Rename
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                if (!authUser && totalDocs >= 1) {
                  setContextMenu(null);
                  openAuthModal(
                    "Mode Guest dibatasi maksimal 1 file CV. Masuk atau buat akun gratis untuk menduplikasi file CV tanpa batas dan tersinkron ke cloud."
                  );
                  return;
                }
                duplicateDocument(menuTargetDoc.id);
                setContextMenu(null);
              }}
              className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-ui-subtle flex items-center gap-2 text-ui-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-focus"
            >
              <Copy className="w-3.5 h-3.5 text-ui-text-secondary shrink-0" />
              Duplikasi CV
            </button>
            <div className="px-2 py-1.5 rounded-lg flex items-center justify-between gap-2 text-ui-text">
              <span className="inline-flex items-center gap-2 min-w-0">
                {translatingDocId === menuTargetDoc.id ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-ui-link shrink-0" />
                ) : (
                  <Languages className="w-3.5 h-3.5 text-ui-link shrink-0" />
                )}
                <span className="truncate">
                  {translatingDocId === menuTargetDoc.id
                    ? "Menerjemahkan..."
                    : "Terjemahkan"}
                </span>
              </span>
              <div className="inline-flex items-center gap-1 shrink-0">
                {(menuTargetDoc.language === "id"
                  ? (["en", "id"] as const)
                  : (["id", "en"] as const)
                ).map((targetLang) => (
                  <button
                    key={targetLang}
                    type="button"
                    role="menuitem"
                    disabled={Boolean(translatingDocId)}
                    onClick={() => void handleTranslateDoc(menuTargetDoc.id, targetLang)}
                    title={
                      targetLang === "en"
                        ? "Terjemahkan ke English (_en)"
                        : "Terjemahkan ke Indonesia (_id)"
                    }
                    aria-label={
                      targetLang === "en"
                        ? "Terjemahkan ke English (_en)"
                        : "Terjemahkan ke Indonesia (_id)"
                    }
                    className={`h-6 px-2 rounded-md border text-[11px] font-medium uppercase transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-focus ${
                      menuTargetDoc.language === targetLang
                        ? "bg-ui-subtle border-ui-border text-ui-text-secondary hover:text-ui-text"
                        : "bg-ui-panel border-ui-border-strong text-ui-text hover:bg-ui-subtle"
                    }`}
                  >
                    {targetLang}
                  </button>
                ))}
              </div>
            </div>
            <button
              type="button"
              role="menuitem"
              onClick={() => handleDownloadJson(menuTargetDoc.id)}
              className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-ui-subtle flex items-center gap-2 text-ui-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-focus"
            >
              <Download className="w-3.5 h-3.5 text-ui-text-secondary shrink-0" />
              Download (.json)
            </button>
          </div>

          <div className="my-1.5 border-t border-ui-divider" />

          <div className="grid grid-cols-2 gap-1">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                if (!authUser && totalDocs >= 1) {
                  setContextMenu(null);
                  openAuthModal(
                    "Mode Guest dibatasi maksimal 1 file CV. Masuk atau buat akun gratis untuk membuat file CV baru tanpa batas dan tersinkron ke cloud."
                  );
                  return;
                }
                createDocument(`CV Baru ${totalDocs + 1}`);
                setContextMenu(null);
              }}
              className="text-left px-2 py-1.5 rounded-lg hover:bg-ui-subtle flex items-center gap-1.5 text-ui-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-focus"
            >
              <FilePlus className="w-3.5 h-3.5 text-ui-text-secondary shrink-0" />
              <span className="truncate">CV Baru</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setContextMenu(null);
                fileInputRef.current?.click();
              }}
              className="text-left px-2 py-1.5 rounded-lg hover:bg-ui-subtle flex items-center gap-1.5 text-ui-text transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-focus"
            >
              <Upload className="w-3.5 h-3.5 text-ui-text-secondary shrink-0" />
              <span className="truncate">Upload .json</span>
            </button>
          </div>

          <div className="my-1.5 border-t border-ui-divider" />

          <button
            type="button"
            role="menuitem"
            disabled={totalDocs <= 1}
            onClick={() => {
              deleteDocument(menuTargetDoc.id);
              setContextMenu(null);
            }}
            className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-ui-error-bg disabled:opacity-40 disabled:hover:bg-transparent flex items-center gap-2 text-ui-error transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ui-focus"
          >
            <Trash2 className="w-3.5 h-3.5 shrink-0" />
            Delete
          </button>
        </div>
      )}
    </>
  );
}
