# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary — Fresh Graduates, Students & Interns (Indonesia & Bilingual ID/EN):** Final-year students and recent graduates across technical and non-technical fields who struggle with LaTeX syntax, want to avoid ATS-breaking Canva/Word layouts, and need guided structure without mandatory account signup.
- **Primary — Early-Career & Experienced Professionals (1–7 Years):** Job seekers applying across multiple roles who maintain a broad career history and need to tailor concise 1–2 page CVs quickly without deleting original entries.
- **Primary — Technical & Academic Users:** Engineers, developers, and academics who value LaTeX-level typography (Jake's Resume style) and JSON portability without editing raw `.tex` markup for routine updates.
- **Secondary — Career Centers & Student Organizations:** Advisors and student groups helping cohorts prepare industry-standard, ATS-readable resumes.

## Product Purpose

Craftfolio is a web-based, ATS-friendly CV builder that lets anyone create clean, single-column, LaTeX-grade resumes in minutes without writing LaTeX code or manually fixing margins, alignment, and spacing. Success means users can go from raw career history to a tailored, linearly readable, selectable-text PDF resume with zero signup friction, while keeping one structured Master Profile reusable across applications.

## Positioning

**"LaTeX-grade typography, as easy as filling out a Google Form."** (*"Kualitas tipografi sekelas LaTeX, semudah mengisi Google Form."*)

Craftfolio combines mechanisms neighboring builders do not pair together:
- **Data-First Master Profile:** Structured JSON resume model separating content from template layout, with non-destructive `isVisible` toggles down to individual bullet points and drag-and-drop/keyboard reordering.
- **Dual Vector PDF Engine:** Authentic server-side `pdflatex` compilation (Jake's Resume / Overleaf style) with automatic client-side `@react-pdf/renderer` fallback and `.tex` source export.
- **Honest, Deterministic ATS Intelligence:** Client-side rule-based readability linter (`Good` / `Review` / `Fix`), real PDF text-extraction **ATS X-Ray** (`pdfjs-dist`), and local Job Description keyword matching—without speculative predictive ATS scores.
- **Zero-Friction Guest Mode + Opt-In Cloud & AI:** Full core editing and PDF export work offline in `localStorage`, with optional Firebase Cloud Sync, version snapshots, and factuality-guarded Gemini AI assistance.

## Operating Context

- **Guest Mode by Default:** All local drafts auto-save to browser `localStorage` (`craftfolio-storage`) with 50-step Undo/Redo and portable `.json` export/import backup.
- **Optional Cloud Account:** Users may sign in via Google OAuth or Email/Password (Firebase Auth) to sync CVs and workspace state (`openTabIds`, `fileOrder`) to Cloud Firestore (`users/{userId}/resumes/{resumeId}`), manage multiple CVs in `/dashboard`, and store immutable version snapshots (`versions/{versionId}`).
- **IDE-Style Split-Screen Workspace:** Desktop workspace (`/editor`) pairs a collapsible File Tree sidebar, browser-style reorderable workspace tabs, structured section forms, and a live paper preview (A4 or US Letter, 1 or 2 pages); mobile/tablet switches cleanly between Edit and Preview tabs.
- **Bilingual Output (`id` / `en`):** Supports Indonesian and English UI and default resume section/date conventions (`Sekarang` / `Present`) for local and international/remote job applications.

## Capabilities and Constraints

- **Confirmed Core Capabilities:**
  - 4 curated single-column ATS templates (`classic-latex`, `modern-minimal`, `compact`, `executive`), paper sizes (`A4`, `LETTER`), density presets (`compact`, `normal`, `relaxed`), and 1–2 page overflow detection.
  - 9 standard sections (*Summary, Experience, Education, Projects, Skills, Certifications, Awards, Volunteering, Languages*) plus unlimited Custom Sections.
  - Rule-based ATS Linter, PDF-parsed ATS X-Ray, JD Keyword Matcher, LaTeX `.tex` export, and dual PDF export.
  - Opt-in auth- and quota-protected AI features: Bullet Enhancer (*Action → Context → Result*), Professional Summary generator/polisher, and PDF/DOCX CV Importer.
- **Durable Constraints (Non-Negotiable):**
  - **Strict ATS Structural Discipline:** Single-column layouts only; no layout tables, percentage skill bars, or rasterized image PDFs; PDF text must remain linear and selectable with clickable links.
  - **No Fake ATS Scores:** Never claim a universal "100% pass rate" or speculative ATS acceptance score; explain checks as deterministic heuristics.
  - **Guest Mode Privacy:** Core CV building, linting, JD matching, and local PDF/JSON export must work without login; local data is not sent to servers unless the user explicitly invokes AI or Cloud Sync.
  - **AI Factuality Guardrails:** AI must never invent experience, skills, or metrics not provided by the user, must flag newly introduced numbers, and must require explicit user confirmation before applying changes.
  - **Authentic Paper Surface:** The CV preview and exported PDF always render as dark ink on white paper regardless of UI Light/Dark mode.
- **Explicitly Open / Unimplemented Roadmap Items:**
  - Not yet built (`agents-md/FEATURES.md` & `new_idea.md`): Job Application Tracker (`/tracker`), Shareable Public Link (`/share/[shareId]`), `.docx` export, Playwright/Typst PDF upgrade, Smart Guided Inputs (phone/email/Indonesian city-province combobox/month-year picker), 1-click full-CV `ID ↔ EN` translation, LinkedIn Save-to-PDF import mode, AI Cover Letter, and Command Palette.

## Brand Commitments

- **Name & Identity:** **Craftfolio** — calm, utilitarian editorial productivity tone (inspired by Notion / iA Writer clarity), paired with the **Warm Forest Sage** Light/Dark theme (`agents-md/brand-guideline.md`).
- **Companion Mascot & Mark:** **Foldy** (origami paper companion, `BrandLogo` and `FoldyMascot`), always embedded cleanly within existing UI surfaces (never a floating widget covering forms or the CV paper).
- **Anti-Slop Commitment:** Avoid decorative neon gradients, sci-fi glows, or unrequested visual ornament.

## Evidence on Hand

- **Product & Technical Documentation:** `agents-md/PRD.md`, `agents-md/FEATURES.md`, `agents-md/DESIGN.md`, `agents-md/brand-guideline.md`, `firestore.rules`, and `README.md`.
- **Implemented Code & Tests:** Next.js App Router codebase under `src/` (`/`, `/editor`, `/templates`, `/dashboard`, `/settings`), local font assets under `public/fonts/`, sample resume fixture (`src/lib/default-resume.ts`), and Vitest test suites under `src/lib/__tests__/`.
- **Absences (Do Not Fabricate):** No customer testimonials, user counts, placement benchmarks, case studies, press coverage, pricing tiers, or third-party ATS vendor certifications currently exist in the repository.

## Product Principles

1. **Data-First & Master Profile Tailoring:** Separate structured career data from template styling so users can tailor CVs per role non-destructively.
2. **Zero-Friction Privacy by Default:** Deliver full core CV authoring and PDF export locally without login; treat Cloud Sync and AI as explicit, transparent opt-ins.
3. **Honest ATS Transparency:** Guarantee clean linear PDF structure and deterministic checks rather than misleading predictive scores.
4. **Factuality Before Fluency in AI:** Ground every AI suggestion strictly in user-provided facts and keep the user in final control before saving.
5. **Calm Craftsmanship Over Visual Noise:** Keep the workspace focused, keyboard-accessible, and faithful to physical white-paper output.

## Accessibility & Inclusion

- Bilingual support (`id` and `en`) across UI controls and default resume section headings.
- Keyboard-accessible workflows, explicit ARIA labels, high-contrast focus indicators, and non-drag move up/down controls alongside drag-and-drop.
- Motion sensitivity: respect `prefers-reduced-motion` and allow users to set the Foldy companion to `Aktif`, `Tenang`, or `Sembunyikan`.
