# FEATURES.md — Daftar Lengkap Fitur & Tracker Progres (Craftfolio)

Dokumen ini merangkum seluruh fitur **Craftfolio** berdasarkan [PRD.md](./PRD.md), [DESIGN.md](./DESIGN.md), [brand-guideline.md](./brand-guideline.md), dan [todo.md](../tasks/todo.md). Gunakan checkbox di bawah untuk memantau fitur yang sudah selesai dibuat dan yang belum.

**Legenda Status:**
- `[x]` Sudah dibuat & terverifikasi di kode (`src/`)
- `[ ]` Belum dibuat / tahap berikutnya

---

## Fase 1 — MVP (Core CV Builder & Guest Mode)

### 1.1 Halaman & Navigasi Dasar
- [x] **Landing Page (`/`)**
  - **Penjelasan:** Halaman depan bergaya editorial monokromatis dengan penjelasan nilai produk dan tombol CTA langsung ke `/editor` (*Guest Mode*, tanpa login).
  - **File:** `src/app/page.tsx`
- [x] **Galeri Template (`/templates`)** — *Branch: `feat/templates-page`*
  - **Penjelasan:** Halaman untuk melihat pratinjau visual 4 template ATS sebelum memilih dan langsung masuk ke `/editor` dengan template terpilih.
  - **File:** `src/app/templates/page.tsx`

### 1.2 Split-Screen Workspace & State Management
- [x] **Split-Screen Live Editor (`/editor`)**
  - **Penjelasan:** Layar desktop terbagi dua: Panel Kiri (Form Editor) dan Panel Kanan (Live Preview dokumen). Pada layar mobile/tablet otomatis beralih menjadi tab **Edit** dan **Preview**, lengkap dengan skeleton loading saat hidrasi `localStorage`.
  - **File:** `src/app/editor/page.tsx`, `src/components/editor/EditorPanel.tsx`, `src/components/preview/PreviewPanel.tsx`
- [x] **Auto-Save Lokal & Migrasi Skema**
  - **Penjelasan:** Penyimpanan otomatis ke `localStorage` (`craftfolio-storage`) via Zustand `persist` dengan debounce 300ms, indikator status (`Menyimpan...` / `Disimpan`), serta `schemaVersion` untuk migrasi data aman.
  - **File:** `src/store/use-resume-store.ts`, `src/lib/schemas/resume.ts`
- [x] **Undo / Redo (50 Langkah)**
  - **Penjelasan:** Riwayat perubahan isi CV menggunakan `zundo` (`temporal`), hanya melacak perubahan konten CV tanpa mengikutsertakan state UI sementara.
  - **File:** `src/store/use-resume-store.ts`, `src/components/editor/EditorTopBar.tsx`
- [x] **Document Switcher & Manajemen Multi-CV Lokal** — *Branch: `feat/document-switcher`*
  - **Penjelasan:** Dropdown di top bar untuk melihat daftar CV di `localStorage`, membuat CV baru, mengganti CV aktif, menduplikasi CV, menghapus CV, mengisi data contoh, dan mengosongkan form aktif.
  - **File:** `src/components/editor/DocumentSwitcher.tsx`

### 1.3 Guided Section Builder & Master Profile Controls
- [x] **Form Informasi Pribadi & Tautan Dinamis**
  - **Penjelasan:** Input Nama Lengkap, Headline/Posisi, Email, Nomor Telepon, Lokasi, serta daftar tautan (LinkedIn, GitHub, Portfolio, Custom Link) yang masing-masing dapat disembunyikan/ditampilkan.
  - **File:** `src/components/editor/BasicsForm.tsx`
- [x] **Form Section Standar & Kustom**
  - **Penjelasan:** Mendukung *Ringkasan Profesional* (dengan penghitung kata & badge `Ideal` 30–60 kata), *Pengalaman Kerja*, *Pendidikan*, *Proyek*, *Keahlian*, *Sertifikasi*, *Penghargaan*, *Pengalaman Relawan*, *Bahasa*, dan *Section Kustom*.
  - **File:** `src/components/editor/SectionForms.tsx`
- [x] **Master Profile Controls (Toggle Visibilitas & Reorder)**
  - **Penjelasan:** Saklar `isVisible` (ikon mata) di level *section*, *item*, hingga masing-masing *bullet point* untuk menyesuaikan CV tanpa menghapus data asli. Urutan section dan item dapat diubah via *drag-and-drop* (`@dnd-kit`) maupun tombol naik/turun yang ramah keyboard.
  - **File:** `src/components/editor/EditorPanel.tsx`, `src/components/editor/SectionForms.tsx`

### 1.4 Template, Layout Engine & Preview
- [x] **4 Template ATS Single-Column (HTML & PDF)**
  - **Penjelasan:** *Classic Academic* (gaya LaTeX / Jake's Resume), *Modern Minimalist*, *Compact*, dan *Executive Standard* — seluruhnya satu kolom, bebas tabel layout dan *skill bar*.
  - **File:** `src/components/preview/ResumeHtmlRenderer.tsx`, `src/components/pdf/PdfDocument.tsx`
- [x] **Pengaturan Layout, Ukuran Kertas, Font & Bahasa (`id` / `en`)**
  - **Penjelasan:** Popover pengaturan untuk memilih template, kerapatan spasi (`Compact` / `Normal` / `Relaxed`), font (`Inter`, `Roboto`, `EB Garamond`, `Merriweather`), ukuran kertas (`A4` / `Letter`), target halaman (`1` / `2`), dan bahasa label CV (`Indonesia` / `English`).
  - **File:** `src/components/editor/EditorTopBar.tsx`, `src/lib/template-tokens.ts`, `src/lib/i18n.ts`
- [x] **Kontrol Zoom, Batas Halaman & Peringatan Overflow**
  - **Penjelasan:** Zoom `- / + / Fit`, garis batas halaman putus-putus, penghitung `Halaman X / Y`, serta banner peringatan otomatis jika konten meluber (`> targetPages` atau halaman terakhir terisi `< 15%`) dengan tombol cepat ke `Compact`.
  - **File:** `src/components/preview/PreviewPanel.tsx`

### 1.5 ATS Checker, Ekspor & Backup
- [x] **Rule-Based ATS Readability Checker**
  - **Penjelasan:** Pemeriksaan deterministik 100% di browser (tanpa klaim skor prediktif palsu) dengan status `Good`, `Review`, dan `Fix` (kelengkapan kontak, teks placeholder, panjang summary, format tanggal seragam, panjang bullet `> 220` karakter, kata ganti orang pertama, dan overflow).
  - **File:** `src/lib/ats-linter.ts`, `src/components/editor/AtsCheckerModal.tsx`
- [x] **ATS X-Ray Mode (Simulasi Urutan Teks Preview)**
  - **Penjelasan:** Tab di panel preview untuk melihat ekstraksi teks linear dari atas ke bawah sesuai urutan pembacaan parser ATS.
  - **File:** `src/components/preview/AtsXRayView.tsx`
- [x] **Ekspor PDF Vector (`pdflatex` Overleaf Engine + `@react-pdf/renderer` Fallback) & Export `.tex`** — *Branch: `feat/overleaf-latex-pdf`*
  - **Penjelasan:** Men-generate kode sumber `.tex` bergaya Overleaf (*Jake's Resume*: Computer Modern Roman, *True Small Caps* `\scshape`, `\titlerule`, dan makro `\resumeSubheading` dengan escaping keamanan penuh), mengompilasinya via endpoint `POST /api/pdf/latex` (`pdflatex -no-shell-escape` di dalam container TeX Live), dilengkapi *graceful fallback* otomatis ke `@react-pdf/renderer` bila dijalankan di mesin lokal tanpa `pdflatex`, serta tombol **Export LaTeX (`.tex`)** langsung di Editor & Dashboard.
  - **File:** `src/lib/latex-generator.ts`, `src/lib/latex-compiler.ts`, `src/app/api/pdf/latex/route.ts`, `src/lib/pdf-download.tsx`, `src/components/pdf/PdfDocument.tsx`, `src/components/pdf/PdfExportButton.tsx`, `Dockerfile`
- [x] **Export & Import Backup `.json`**
  - **Penjelasan:** Mengunduh seluruh data CV ke file `.json` dan mengimpornya kembali dengan validasi ketat Zod agar aman antar perangkat.
  - **File:** `src/components/editor/EditorTopBar.tsx`, `src/store/use-resume-store.ts`

### 1.6 Penyempurnaan & Pengujian MVP (Belum Dikerjakan)
- [x] **Registrasi Font Lokal `.ttf` untuk PDF** — *Branch: `feat/pdf-font-sync`*
  - **Penjelasan:** Menyimpan file `.ttf` (*Inter, Roboto, EB Garamond, Merriweather*) di `public/fonts/` dan mendaftarkannya via `Font.register` + menonaktifkan *hyphenation* agar tampilan font PDF 100% identik dengan HTML Preview, serta memperbarui tautan PDF menjadi *clickable* `<Link>`.
  - **File:** `public/fonts/`, `src/lib/pdf-fonts.ts`, `src/lib/url-utils.ts`, `src/lib/template-tokens.ts`, `src/app/layout.tsx`, `src/components/pdf/PdfDocument.tsx`
- [x] **Unit Test `ats-linter.ts` & Verifikasi Ekstraksi PDF** — *Branch: `test/ats-linter`*
  - **Penjelasan:** Pengujian otomatis via Vitest untuk seluruh 11 aturan `ats-linter.ts`, fungsi `extractLinearResumeText`, dan helper `url-utils.ts` (35 test cases lulus).
  - **File:** `vitest.config.ts`, `src/lib/__tests__/ats-linter.test.ts`, `src/lib/__tests__/url-utils.test.ts`

---

## Fase 2 — ATS Intelligence, Tailoring & AI

- [x] **ATS X-Ray Berbasis Ekstraksi File PDF Asli** — *Branch: `feat/pdf-xray-parser`*
  - **Penjelasan:** Meningkatkan *ATS X-Ray Mode* agar membaca teks langsung dari hasil generate PDF (menggunakan `pdfjs-dist`), bukan hanya dari JSON state, lengkap dengan fallback simulasi linear dan unit test.
  - **File:** `src/lib/pdf-text-extractor.ts`, `src/components/preview/AtsXRayView.tsx`, `src/lib/__tests__/pdf-text-extractor.test.ts`
- [x] **Job Description (JD) Keyword Matcher** — *Branch: `feat/jd-keyword-matcher`*
  - **Penjelasan:** Panel modal untuk menempelkan teks lowongan kerja, mengekstrak *hard skills* & kata kunci secara deterministik di browser, memisahkan 3 kategori (`matchedActive`, `matchedHiddenInMaster` dengan tombol 1-klik **Tampilkan**, dan `missing`), serta tombol **Duplikasi CV untuk Lowongan Ini**.
  - **File:** `src/lib/jd-matcher.ts`, `src/lib/__tests__/jd-matcher.test.ts`, `src/components/editor/JdMatcherModal.tsx`, `src/components/editor/EditorTopBar.tsx`, `src/app/editor/page.tsx`
- [x] **Collapsible File Tree Sidebar & Reorderable Workspace Tabs** — *Branch: `feat/workspace-tabs-filetree`*
  - **Penjelasan:** Sidebar *File Tree* di sisi luar editor (terinspirasi Overleaf/VS Code) untuk mengelola seluruh dokumen CV (*New File, Rename, Duplicate, Download `.json`, Upload/Import `.json`, Reorder, Delete*), dipadukan dengan *Workspace Tab Bar* bergaya tab browser di atas area kerja yang dapat diurutkan dengan *drag-and-drop* (`@dnd-kit/sortable`) dan ditutup (`×`) tanpa menghapus file CV.
  - **File:** `src/components/editor/FileTreeSidebar.tsx`, `src/components/editor/WorkspaceTabBar.tsx`, `src/store/use-resume-store.ts`, `src/components/editor/EditorTopBar.tsx`, `src/app/editor/page.tsx`, `src/lib/__tests__/workspace-tabs.test.ts`
- [x] **AI Bullet-Point Enhancer (dengan Factuality Guardrails)** — *Branch: `feat/gemini-ai-enhancer-import`*
  - **Penjelasan:** Tombol *"Perbaiki dengan AI"* di tiap bullet untuk mengubah kalimat pasif menjadi format **Action → Context → Result (XYZ / STAR)** dalam ID/EN via Google Gemini (`@ai-sdk/google`). Dilengkapi *factuality guardrails* (dilarang mengarang angka/pengalaman + deteksi angka baru otomatis), label saran AI, dan wajib konfirmasi user sebelum diterapkan.
  - **File:** `src/lib/ai/gemini.ts`, `src/lib/ai/bullet-enhancer.ts`, `src/app/api/ai/enhance/route.ts`, `src/components/editor/BulletListEditor.tsx`
- [x] **Import CV Lama (PDF / DOCX → Form JSON)** — *Branch: `feat/gemini-ai-enhancer-import`*
  - **Penjelasan:** Unggah PDF, DOCX, atau teks CV lama, ekstrak teks di browser (`pdfjs-dist` & parser ZIP/XML DOCX), lalu petakan ke skema `ResumeDocument` menggunakan Gemini *Structured Output* (`Output.object`) dengan modal review peringatan & konfirmasi sebelum dibuat menjadi dokumen baru.
  - **File:** `src/lib/cv-file-extractor.ts`, `src/lib/ai/cv-importer.ts`, `src/app/api/ai/parse-cv/route.ts`, `src/components/editor/CvImportModal.tsx`

---

## Fase 3 — Cloud Sync (Firebase Auth & Firestore), Multi-CV & Scaling

- [x] **Autentikasi Firebase (Google & Email/Password) + Cloud Firestore Sync** — *Branch: `feat/firebase-auth-firestore`*
  - **Penjelasan:** Login/Register opsional dengan **Google** (`GoogleAuthProvider`) maupun **Email & Password** biasa (+ *Reset Password*). Dilengkapi *Smart Merge* otomatis data `localStorage` (*Guest Mode*) ke Cloud Firestore (`users/{uid}/resumes/{docId}` dan metadata workspace `openTabIds` & `fileOrder`), auto-sync debounced `1500ms`, aturan keamanan `firestore.rules`, serta fallback aman bila env Firebase belum diisi.
  - **File:** `src/lib/firebase/config.ts`, `src/lib/firebase/auth.ts`, `src/lib/firebase/firestore-sync.ts`, `src/components/auth/AuthModal.tsx`, `src/components/auth/CloudSyncManager.tsx`, `firestore.rules`, `.env.example`, `src/lib/__tests__/firestore-sync.test.ts`
- [x] **Dashboard Multi-CV Pengguna (`/dashboard`)** — *Branch: `feat/user-cv-dashboard`*
  - **Penjelasan:** Halaman dashboard untuk pengguna yang sudah login guna mengelola seluruh CV yang sedang dibuat maupun draf dalam bentuk **kartu visual** (pratinjau kertas A4 mini, status otomatis *Siap / Draf*, pencarian & filter), dilengkapi tombol **Download PDF langsung tanpa masuk editor** serta menu aksi **`⋮`** (*Buka di Editor, Rename, Duplikasi, Download PDF, Export `.json`, Hapus*).
  - **File:** `src/app/dashboard/page.tsx`, `src/components/dashboard/CvDocumentCard.tsx`, `src/components/dashboard/DashboardStates.tsx`, `src/lib/pdf-download.tsx`, `src/lib/dashboard-utils.ts`, `src/lib/__tests__/dashboard-utils.test.ts`
- [x] **Version History & Snapshot Restore** — *Branch: `feat/version-history`*
  - **Penjelasan:** Memanfaatkan subkoleksi `versions` di `firestore.rules` (`users/{uid}/resumes/{resumeId}/versions/{versionId}`) untuk menyimpan checkpoint manual berlabel, melihat ringkasan perubahan antar versi, dan melakukan *restore* 1 klik (disertai cadangan otomatis sebelum restore & dukungan Undo `Ctrl+Z`).
  - **File:** `src/lib/version-history.ts`, `src/lib/firebase/firestore-sync.ts`, `src/components/editor/VersionHistoryModal.tsx`, `src/store/slices/document-slice.ts`, `src/lib/__tests__/version-history.test.ts`
- [x] **Pengaturan Akun & Privasi (`/settings`)** — *Branch: `feat/settings-page`*
  - **Penjelasan:** Halaman pengaturan skema warna UI, preferensi maskot Foldy, ekspor & impor massal seluruh data CV (`.json`), informasi privasi, dan penghapusan akun serta data Cloud Firestore secara permanen dengan re-autentikasi.
  - **File:** `src/app/settings/page.tsx`, `src/components/settings/DeleteAccountDialog.tsx`, `src/lib/settings-backup.ts`, `src/lib/firebase/auth.ts`, `src/lib/firebase/firestore-sync.ts`, `src/lib/foldy-prefs.ts`, `src/lib/__tests__/settings-backup.test.ts`
- [ ] **Job Application Tracker (`/tracker`)** — *Branch: `feat/job-tracker`*
  - **Penjelasan:** Pencatatan lamaran kerja yang terhubung langsung ke versi `resumeId` yang dikirim (Perusahaan, Posisi, Tautan lowongan, Tanggal lamar, Status: *Draft / Applied / Interview / Rejected / Offer*, Catatan).
- [ ] **Shareable Public Link (`/share/[shareId]`)** — *Branch: `feat/public-share`*
  - **Penjelasan:** Tautan web publik baca-saja untuk dibagikan ke perekrut lengkap dengan tombol unduh PDF serta kontrol aktif/nonaktif (*revoke*) oleh pemilik.
- [ ] **Ekspor Format `.docx` (Microsoft Word)** — *Branch: `feat/docx-export`*
  - **Penjelasan:** Ekspor dokumen CV satu kolom yang rapi dan ramah ATS ke format Microsoft Word (`.docx`) untuk pengguna yang membutuhkan penyuntingan lanjutan atau persyaratan rekruter.
- [ ] **Upgrade Mesin PDF ke Playwright / Typst (Opsional)** — *Branch: `feat/playwright-pdf`*
  - **Penjelasan:** Opsi migrasi/ekstensi mesin render PDF jika diperlukan kesamaan *pixel-perfect* 100% antara semantic HTML/CSS preview dan hasil cetak.

---

## Fase 4 — Ekstensi Lanjutan: AI Tailoring, Produktivitas Editor & Tipografi

### 4.1 Upgrade Fitur AI & Job Tailoring
- [ ] **AI Cover Letter & Email Lamaran Generator (`/api/ai/cover-letter`)** — *Branch: `feat/ai-cover-letter`*
  - **Penjelasan:** Menghasilkan draf surat lamaran (*cover letter*) dan email lamaran ke HRD dalam bahasa Indonesia/Inggris berdasarkan isi CV aktif dan teks *Job Description*, tetap dengan *factuality guardrails* (dilarang mengarang pengalaman/angka) serta fitur salin & unduh PDF senada.
- [ ] **Perluasan JD Matcher untuk Bidang Non-Tech & Custom Keywords** — *Branch: `feat/jd-matcher-non-tech`*
  - **Penjelasan:** Memperluas `SKILL_CATALOG` di `src/lib/jd-matcher.ts` untuk peran non-IT (Finance, HR, Marketing, Legal, Operations, Produk) serta ekstraksi frasa kata kunci kustom dari teks JD secara deterministik di browser.
- [ ] **AI Tailoring Advisor per Lowongan (`/api/ai/tailor-advisor`)** — *Branch: `feat/ai-tailor-advisor`*
  - **Penjelasan:** Menganalisis relevansi item pengalaman/proyek/bullet terhadap teks JD yang ditempel, menyarankan item yang layak ditampilkan/disembunyikan (`isVisible`) dan urutan *section* optimal dengan pratinjau konfirmasi 1 klik.

### 4.2 Produktivitas Editor, Tipografi & Ergonomi
- [ ] **Inline Bold Ringan (`**teks**`) di Bullet Point** — *Branch: `feat/inline-bold-bullets`*
  - **Penjelasan:** Dukungan penanda tebal sederhana pada angka atau pencapaian kunci di `BulletListEditor.tsx` yang dirender konsisten di `ResumeHtmlRenderer.tsx`, `PdfDocument.tsx` (`@react-pdf/renderer`), dan `\textbf{}` di `latex-generator.ts` tanpa merusak struktur pembacaan teks ATS.
- [ ] **Bank Kata Kerja Aktif (ID/EN) & Deteksi Frasa Pasif Deterministik** — *Branch: `feat/action-verb-library`*
  - **Penjelasan:** Daftar kata kerja aktif terkurasi berdasarkan kategori (*Kepemimpinan, Teknis, Analitis, Komunikasi*) di `BulletListEditor.tsx` plus aturan deterministik di `ats-linter.ts` untuk mendeteksi frasa pasif/klise (*"Bertanggung jawab atas"*, *"Responsible for"*) tanpa memakan kuota AI.
- [ ] **Click-to-Jump (Preview ↔ Form Editor) & One-Page Fit Helper** — *Branch: `feat/preview-jump-fit-helper`*
  - **Penjelasan:** Klik bagian/item pada Live Preview otomatis menggulir dan menyorot form terkait di panel editor, disertai asisten *One-Page Fit Helper* yang mengidentifikasi bullet > 2 baris atau item berprioritas rendah saat terjadi *page overflow* tipis.
- [ ] **Command Palette (`Cmd/Ctrl + K`)** — *Branch: `feat/command-palette`*
  - **Penjelasan:** Palet perintah cepat dari keyboard untuk berpindah antar dokumen CV, pindah *section*, menyalakan ATS X-Ray, membuka JD Matcher / ATS Checker, atau memicu ekspor PDF/LaTeX.
