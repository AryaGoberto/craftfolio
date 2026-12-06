# Task Breakdown & Todo List — Craftfolio

Dokumen ini adalah satu-satunya daftar tugas (*single source of truth* task list) yang disusun menggunakan skill `planning-and-task-breakdown` berdasarkan spesifikasi di `agents-md/` (`PRD.md`, `DESIGN.md`, `FEATURES.md`, `GIT_RULES.md`, dan `brand-guideline.md`).

---

## Phase 1: Penyelesaian & Verifikasi MVP (Prioritas Utama)

### Task 1: Halaman Galeri Template (`/templates`) & Navigasi Landing Page ✅

**Description:** Merapikan perubahan working tree saat ini lalu membangun halaman Galeri Template (`/templates`, branch `feat/templates-page`) yang menampilkan pratinjau visual ke-4 template ATS single-column (*Classic Academic*, *Modern Minimalist*, *Compact*, *Executive Standard*). Pengguna dapat memilih salah satu template dan langsung diarahkan ke `/editor` dengan `config.templateId` serta `fontFamily` yang sesuai, ditambah tautan navigasi ke `/templates` dari Landing Page (`/`).

**Acceptance criteria:**
- [x] Halaman `/templates` menampilkan 4 kartu template ATS dengan karakteristik tipografi, rekomendasi pengguna, dan pratinjau mini bergaya monokromatis sesuai `brand-guideline.md`.
- [x] Mengklik tombol *"Pakai Template Ini"* pada salah satu template mengatur `config.templateId` pada dokumen aktif di `useResumeStore` dan mengarahkan pengguna ke `/editor`.
- [x] Landing Page (`src/app/page.tsx`) dan `EditorTopBar.tsx` memiliki navigasi yang bersih menuju `/templates`.

**Verification:**
- [x] Tests pass: `npx tsc --noEmit && npm run lint`
- [x] Build succeeds: `npm run build`
- [x] Manual check: Buka `/templates`, pilih template *Classic Academic* atau *Executive Standard*, dan pastikan `/editor` langsung merender CV dengan template tersebut.

**Dependencies:** None

**Files likely touched:**
- `src/app/templates/page.tsx`
- `src/app/page.tsx`
- `src/components/editor/EditorTopBar.tsx`
- `src/lib/default-resume.ts`

**Estimated scope:** Small (2-3 files)

---

### Task 2: Registrasi Font `.ttf` Lokal & Perbaikan Clickable Links pada Ekspor PDF ✅

**Description:** Menyelesaikan kesamaan tipografi antara Live HTML Preview dan hasil cetak `@react-pdf/renderer` (branch `feat/pdf-font-sync`). Menyimpan file font `.ttf` (*Inter, Roboto, EB Garamond, Merriweather*) di `public/fonts/`, mendaftarkannya via `Font.register` beserta penonaktifan *hyphenation* di `src/lib/pdf-fonts.ts`, memperbarui `PDF_FONT_FAMILIES` di `src/lib/template-tokens.ts`, serta mengganti elemen URL/email di `src/components/pdf/PdfDocument.tsx` menjadi komponen `<Link>` yang *clickable*.

**Acceptance criteria:**
- [x] `src/lib/pdf-fonts.ts` mendaftarkan font `.ttf` lokal untuk `Inter`, `Roboto`, `EB Garamond`, dan `Merriweather` serta menonaktifkan *auto-hyphenation* (`Font.registerHyphenationCallback((word) => [word])`).
- [x] `PDF_FONT_FAMILIES` di `src/lib/template-tokens.ts` memetakan ke-4 pilihan font ke keluarga font yang telah didaftarkan tanpa error saat mengekspor PDF.
- [x] Seluruh tautan kontak (`email`, `links`) dan URL proyek/sertifikasi di `src/components/pdf/PdfDocument.tsx` dirender dengan anotasi hyperlink aktif (`<Link src={...}>`).

**Verification:**
- [x] Tests pass: `npx tsc --noEmit && npm run lint`
- [x] Build succeeds: `npm run build`
- [x] Manual check: Ekspor PDF dengan keempat pilihan font (`inter`, `roboto`, `serif`, `georgia`) dan pastikan teks 100% *selectable*, tanpa pemenggalan kata otomatis, dan tautan dapat diklik.

**Dependencies:** None

**Files likely touched:**
- `public/fonts/` (16 aset `.ttf`)
- `src/lib/pdf-fonts.ts`
- `src/lib/url-utils.ts`
- `src/lib/template-tokens.ts`
- `src/app/layout.tsx`
- `src/components/pdf/PdfDocument.tsx`

**Estimated scope:** Medium (4 files)

---

### Task 3: Setup Vitest & Unit Test Lengkap untuk `ats-linter.ts` ✅

**Description:** Mengonfigurasi test runner `vitest` di proyek dan menulis rangkaian pengujian unit otomatis (branch `test/ats-linter`) untuk memverifikasi seluruh 11 aturan deterministik pada `runAtsLint` (`src/lib/ats-linter.ts`) serta fungsi ekstraksi teks linear `extractLinearResumeText` (`src/components/preview/AtsXRayView.tsx`).

**Acceptance criteria:**
- [x] Script `"test": "vitest run"` terdaftar di `package.json` dan dapat mengeksekusi file test TypeScript dengan alias `@/`.
- [x] `src/lib/__tests__/ats-linter.test.ts` menguji seluruh skenario aturan `fix` (`contact-completeness`, `placeholder-text`), `review` (`empty-section`, `missing-dates`, `inconsistent-dates`, `long-bullet`, `first-person-pronoun`, `summary-word-count`, `non-standard-heading`, `page-overflow`), dan `good` (`core-structure-ok`).
- [x] Pengujian mencakup verifikasi `extractLinearResumeText` bahwa item dan section dengan `isVisible: false` tidak bocor ke hasil teks linear ATS.

**Verification:**
- [x] Tests pass: `npm test && npx tsc --noEmit && npm run lint`
- [x] Build succeeds: `npm run build`
- [x] Manual check: Jalankan `npm test` di terminal dan pastikan seluruh test case hijau (2 files, 35 tests passed).

**Dependencies:** None

**Files likely touched:**
- `package.json`
- `package-lock.json`
- `vitest.config.ts`
- `src/lib/__tests__/ats-linter.test.ts`
- `src/lib/__tests__/url-utils.test.ts`

**Estimated scope:** Small (4-5 files)

---

## Checkpoint 1: After Tasks 1–3 (MVP Complete)
- [x] Seluruh unit test lulus (`npm test`)
- [x] Pengecekan tipe dan linter bersih (`npx tsc --noEmit && npm run lint`)
- [x] Aplikasi berhasil di-build untuk production (`npm run build`)
- [x] Alur inti MVP (*Landing Page → Galeri Template → Split-Screen Editor → ATS Checker → Export PDF Vector & JSON Backup*) berjalan end-to-end tanpa error
- [ ] Cek responsivitas mobile (`Edit` / `Preview`) dan navigasi keyboard secara langsung
- [ ] Deploy MVP ke Vercel / container Docker production
- [x] Review dengan human sebelum lanjut ke Fase 2

---

## Phase 2: ATS Intelligence, Tailoring & AI

### Task 4: ATS X-Ray Mode Berbasis Ekstraksi Blob PDF Asli

**Description:** Meningkatkan `AtsXRayView.tsx` (branch `feat/pdf-xray-parser`) agar tidak hanya menyusun string dari state JSON, melainkan meng-generate blob PDF asli di memori menggunakan `pdf(<ResumePdfDocument doc={doc} />).toBlob()` dari `@react-pdf/renderer`, lalu mengekstrak urutan teks baris-demi-baris langsung dari biner PDF menggunakan `pdfjs-dist`.

**Acceptance criteria:**
- [x] `src/lib/pdf-text-extractor.ts` mampu menerima blob/buffer PDF hasil render `@react-pdf/renderer` dan mengembalikan teks linear per halaman menggunakan `pdfjs-dist`.
- [x] `AtsXRayView.tsx` menampilkan hasil ekstraksi teks langsung dari file PDF yang di-generate lengkap dengan indikator jumlah halaman & status pembacaan linear.
- [x] Jika ekstraksi PDF sedang dimuat atau berada di environment non-worker, UI menampilkan indikator loading yang tenang dan fallback ke `extractLinearResumeText(doc)`.

**Verification:**
- [x] Tests pass: `npm test && npx tsc --noEmit && npm run lint`
- [x] Build succeeds: `npm run build`
- [ ] Manual check: Buka tab **ATS X-Ray** di panel preview pada CV 1 halaman dan 2 halaman, lalu verifikasi teks yang tampil berasal dari hasil parsing PDF asli.

**Dependencies:** Task 2

**Files likely touched:**
- `package.json`
- `package-lock.json`
- `src/lib/pdf-text-extractor.ts`
- `src/components/preview/AtsXRayView.tsx`
- `src/lib/__tests__/pdf-text-extractor.test.ts`

**Estimated scope:** Small (3 files)

---

### Task 5: Job Description (JD) Keyword Matcher & Deteksi Master Profile Tersembunyi

**Description:** Membangun fitur pencocokan kata kunci lowongan kerja (branch `feat/jd-keyword-matcher`). Pengguna dapat menempelkan teks *Job Description* (JD); sistem mengekstrak *hard skills* & kata kunci teknis, lalu membandingkannya dengan isi CV aktif dan membedakan secara jelas antara: (1) **"Sudah tertulis di CV aktif"**, (2) **"Ada di Master Profile tapi masih disembunyikan (`isVisible: false`)"**, dan (3) **"Belum ada di CV"**.

**Acceptance criteria:**
- [x] `src/lib/jd-matcher.ts` mengekstrak kata kunci penting dari teks JD dan mengklasifikasikannya ke dalam 3 kategori (`matchedActive`, `matchedHiddenInMaster`, `missing`) beserta unit test-nya.
- [x] `src/components/editor/JdMatcherModal.tsx` menyediakan input teks JD, menampilkan daftar keyword per kategori (tanpa klaim palsu "100% lolos ATS"), serta tombol cepat untuk mengaktifkan item tersembunyi atau menduplikasi CV untuk lowongan tersebut.
- [x] Tombol akses **JD Matcher** terintegrasi rapi di `EditorTopBar.tsx`.

**Verification:**
- [x] Tests pass: `npm test && npx tsc --noEmit && npm run lint`
- [x] Build succeeds: `npm run build`
- [ ] Manual check: Sembunyikan salah satu proyek/pengalaman yang memuat kata `"Docker"`, tempelkan JD yang membutuhkan `"Docker"`, dan pastikan sistem mendeteksinya sebagai *"Ada di Master Profile (Tersembunyi)"*.

**Dependencies:** Task 3

**Files likely touched:**
- `src/lib/jd-matcher.ts`
- `src/lib/__tests__/jd-matcher.test.ts`
- `src/components/editor/JdMatcherModal.tsx`
- `src/components/editor/EditorTopBar.tsx`
- `src/app/editor/page.tsx`

**Estimated scope:** Medium (4 files)

---

### Task 6: Collapsible File Tree Sidebar & Reorderable Workspace Tabs (`feat/workspace-tabs-filetree`) ✅

**Description:** Mengembangkan manajemen multi-CV bergaya IDE/Overleaf di luar area form editor CV (branch `feat/workspace-tabs-filetree`). Menambahkan **Collapsible File Tree Sidebar** di sisi paling kiri layar untuk mengelola seluruh dokumen CV (*New File, Inline Rename, Duplicate, Download `.json`, Upload/Import `.json`, Sort/Reorder, Delete*) serta **Workspace Tab Bar** bergaya tab browser di atas area kerja (*Split-Screen Editor + Preview*) yang memungkinkan pengguna membuka beberapa CV sekaligus sebagai tab, mengurutkan posisi tab dengan *drag-and-drop* (`@dnd-kit/sortable`), dan menutup tab (`×`) tanpa menghapus dokumen dari File Tree.

**Acceptance criteria:**
- [x] `useResumeStore` mendukung state `openTabIds: string[]`, `fileOrder: string[]`, dan `isFileTreeOpen: boolean` beserta action `openTab`, `closeTab`, `reorderTabs`, `reorderFiles`, dan `toggleFileTree` (tanpa mencemari riwayat Undo/Redo `zundo` saat hanya berpindah/menutup tab).
- [x] `src/components/editor/FileTreeSidebar.tsx` menampilkan panel sidebar kiri yang dapat dibuka/tutup (*collapsible*, lebar `~240px` di desktop dan drawer di mobile) dengan header aksi (`+` CV Baru, Sortir, Tutup Sidebar), daftar seluruh file CV yang dapat diurutkan, serta menu konteks `⋮` per file (*Rename, Duplikasi, Download `.json`, Delete*) dan aksi *Upload/Import `.json`*.
- [x] `src/components/editor/WorkspaceTabBar.tsx` menampilkan barisan tab dokumen CV yang sedang dibuka di atas area kerja, mendukung *drag-and-drop* urutan tab via `@dnd-kit/sortable`, klik ganda untuk *inline rename*, tombol `×` untuk menutup tab (dokumen tetap aman di File Tree), dan tombol `+` untuk membuka/membuat tab CV baru.
- [x] Desain visual tetap mematuhi palet monokromatis terang di `brand-guideline.md` (`#F4F4F5` / `#FAFAFA` untuk sidebar & tab non-aktif, `#FFFFFF` untuk tab aktif, border `#E4E4E7`) dan tidak mempersempit area *Split-Screen Editor + Live Preview* saat sidebar ditutup.

**Verification:**
- [x] Tests pass: `npm test && npx tsc --noEmit && npm run lint`
- [x] Build succeeds: `npm run build`
- [ ] Manual check: Buat 3 file CV di File Tree, buka ketiganya sebagai tab, geser urutan tab dengan *drag-and-drop*, tutup salah satu tab dengan `×` (pastikan file masih ada di File Tree), lalu uji *Rename*, *Download*, dan *Delete* dari menu `⋮` di File Tree.

**Dependencies:** Task 3

**Files likely touched:**
- `src/store/use-resume-store.ts`
- `src/components/editor/FileTreeSidebar.tsx`
- `src/components/editor/WorkspaceTabBar.tsx`
- `src/components/editor/EditorTopBar.tsx`
- `src/app/editor/page.tsx`
- `src/lib/__tests__/workspace-tabs.test.ts`

**Estimated scope:** Medium (5-6 files)

---

### Task 7: AI Bullet-Point Enhancer dengan Factuality Guardrails (`/api/ai/enhance`) ✅

**Description:** Mengimplementasikan fitur *"Perbaiki dengan AI"* pada `BulletListEditor.tsx` menggunakan Gemini API (`@ai-sdk/google` + `ai`) (branch `feat/gemini-ai-enhancer-import`). Mengubah kalimat pasif atau catatan kasar menjadi pola **Action → Context → Result (XYZ / STAR)** sesuai bahasa dokumen (`id` / `en`) dengan *factuality guardrails* ketat: dilarang mengarang angka/metrik yang tidak ada di input pengguna, ditandai badge AI, dan wajib dikonfirmasi pengguna sebelum menggantikan teks asli.

**Acceptance criteria:**
- [x] Endpoint `src/app/api/ai/enhance/route.ts` memvalidasi input dengan Zod dan memanggil model AI dengan aturan sistem yang melarang penambahan metrik/pengalaman fiktif.
- [x] `BulletListEditor.tsx` menampilkan tombol aksi AI per bullet yang membuka pratinjau perbandingan (*Teks Asli* vs *Saran AI*) dengan label penanda AI yang jelas.
- [x] Teks bullet di `useResumeStore` hanya berubah setelah pengguna mengklik tombol **"Terapkan"**, dan dapat dibatalkan dengan Undo (`Ctrl+Z`).

**Verification:**
- [x] Tests pass: `npm test && npx tsc --noEmit && npm run lint`
- [x] Build succeeds: `npm run build`
- [ ] Manual check: Masukkan bullet tanpa angka (misal *"Membuat halaman dashboard admin"*), jalankan AI Enhancer, dan pastikan saran AI menggunakan kata kerja aktif tanpa mengarang persentase palsu.

**Dependencies:** Task 3

**Files likely touched:**
- `package.json`
- `src/app/api/ai/enhance/route.ts`
- `src/components/editor/BulletListEditor.tsx`

**Estimated scope:** Small (3 files)

---

### Task 8: Import CV Lama (PDF / DOCX → Form JSON) dengan Langkah Review (`/api/ai/parse-cv`) ✅

**Description:** Membangun fitur impor CV lama dari file PDF atau teks/DOCX ke struktur `ResumeDocument` (branch `feat/gemini-ai-enhancer-import`). Mengekstrak teks mentah dari file yang diunggah, memetakannya ke skema Zod `ResumeDocumentSchema` menggunakan LLM *Structured Output*, dan menampilkan modal pratinjau & konfirmasi kepada pengguna sebelum menyimpannya sebagai dokumen baru di `useResumeStore` (otomatis muncul di File Tree dan dibuka di tab baru).

**Acceptance criteria:**
- [x] Endpoint `src/app/api/ai/parse-cv/route.ts` menerima teks hasil ekstraksi CV dan mengembalikan objek JSON yang valid sesuai `ResumeDocumentSchema`.
- [x] `src/components/editor/CvImportModal.tsx` memungkinkan unggah file PDF/DOCX, menampilkan ringkasan hasil ekstraksi (Nama, Jumlah Pengalaman, Pendidikan, Keahlian) beserta peringatan field yang perlu ditinjau pengguna.
- [x] Pengguna harus mengklik **"Konfirmasi & Buat CV"** sebelum data hasil ekstraksi dimasukkan sebagai dokumen baru di File Tree & tab kerja.

**Verification:**
- [x] Tests pass: `npm test && npx tsc --noEmit && npm run lint`
- [x] Build succeeds: `npm run build`
- [ ] Manual check: Unggah file PDF CV contoh melalui modal Import, tinjau ringkasan hasil ekstraksi, klik konfirmasi, dan pastikan seluruh section terisi di editor tanpa merusak dokumen yang sudah ada.

**Dependencies:** Task 4, Task 6, Task 7

**Files likely touched:**
- `src/app/api/ai/parse-cv/route.ts`
- `src/components/editor/CvImportModal.tsx`
- `src/components/editor/FileTreeSidebar.tsx`

**Estimated scope:** Small (3 files)

---

## Checkpoint 2: After Tasks 4–8 (Phase 2 Complete)
- [x] Seluruh unit test lulus (`npm test`), tipe & lint bersih (`npx tsc --noEmit && npm run lint`), dan build sukses (`npm run build`)
- [x] Manajemen multi-CV via File Tree Sidebar & Reorderable Tabs berjalan mulus tanpa merusak state Undo/Redo dokumen
- [x] Guardrails AI terverifikasi: tidak ada perubahan teks otomatis tanpa konfirmasi pengguna dan tidak ada klaim metrik fiktif
- [x] Mode Guest tetap berfungsi penuh meskipun env API AI belum diisi (fitur AI menampilkan pesan konfigurasi yang sopan tanpa membuat aplikasi crash)
- [ ] Review dengan human sebelum lanjut ke Fase 3

---

## Phase 3: Firebase Auth, Cloud Firestore Sync & Multi-CV Dashboard

### Task 9: Autentikasi Firebase (Google & Email/Password) + Sinkronisasi Cloud Firestore (`feat/firebase-auth-firestore`) ✅

**Description:** Mengintegrasikan **Firebase Authentication** (*Sign In / Sign Up with Google* serta *Email & Password* biasa + *Reset Password*) dan **Cloud Firestore** (branch `feat/firebase-auth-firestore`) agar seluruh dokumen CV (`documents`) serta tata letak lembar kerja (`fileOrder`, `openTabIds`, `activeDocumentId`) milik pengguna tersimpan aman di cloud dan tersinkronisasi lintas perangkat. Fitur ini bersifat **opt-in (Local-First Hybrid)**: pengguna *Guest Mode* tetap dapat memakai `/editor` dan mengunduh PDF 100% tanpa login, dan ketika mereka memutuskan untuk daftar/login, draf CV lokal di `localStorage` otomatis digabungkan (*two-way timestamp merge*) ke Cloud Firestore tanpa kehilangan data yang sudah diketik.

#### Hasil Penyempurnaan Ide (*Idea Refine*)
- **Problem Statement (*How Might We*):** Bagaimana kita memungkinkan pengguna menyimpan dan menyinkronkan seluruh dokumen CV serta workspace mereka ke Cloud menggunakan Firebase Auth (Google & Email/Password) dan Cloud Firestore—tanpa mengorbankan kecepatan ketik instan (`< 100ms`), tanpa menghapus *zero-friction Guest Mode*, dan tanpa menimpa draf lokal saat pengguna baru pertama kali login?
- **Keputusan Arsitektur Utama (*Local-First + Debounced Firestore Sync*):**
  1. **Zustand + `localStorage` Tetap Menjadi Buffer UI Instan:** Mengetik di form tetap memperbarui Zustand secara sinkron (`< 100ms`). Sinkronisasi ke Firestore dijalankan di latar belakang dengan **debounce `1500ms`** agar hemat kuota *write* Firestore.
  2. **Algoritma *Guest-to-Cloud Smart Merge* Saat Login:** Saat pengguna masuk ke akun Firebase, sistem **dilarang** langsung menimpa `localStorage` dengan data cloud secara buta. Sistem membandingkan `doc.id` dan `updatedAt` antara dokumen lokal dan dokumen di koleksi `users/{uid}/resumes`:
     - Dokumen lokal baru yang belum ada di Firestore (dan bukan sekadar sample bawaan yang belum pernah diedit jika di cloud sudah ada CV) langsung di-upload ke Firestore.
     - Dokumen yang hanya ada di Firestore ditarik ke store lokal.
     - Jika `doc.id` sama-sama ada di lokal dan Firestore, dokumen dengan timestamp `updatedAt` paling baru yang dipakai.
  3. **Graceful Fallback Tanpa `.env.local`:** Jika variabel environment `NEXT_PUBLIC_FIREBASE_*` belum diisi (misal saat testing lokal, CI build, atau mode Guest murni), aplikasi **tidak boleh crash**. Helper `isFirebaseConfigured()` akan menonaktifkan inisialisasi SDK dan menampilkan informasi konfigurasi yang sopan saat modal login dibuka.
- **Yang TIDAK Dikerjakan (*Not Doing*):**
  - **TIDAK** memaksa login (*hard auth wall*) untuk mengakses `/editor` atau mengunduh PDF.
  - **TIDAK** menggunakan Firebase Admin SDK / SSR session cookies yang rumit; seluruh autentikasi dan baca/tulis Firestore menggunakan Firebase Client Modular SDK (`firebase/app`, `firebase/auth`, `firebase/firestore`).
  - **TIDAK** menulis ke Firestore pada setiap ketikan huruf tanpa debounce (wajib debounce `1500ms`).
  - **TIDAK** membuat halaman `/login` terpisah yang membuat pengguna keluar dari `/editor`; gunakan modal `AuthModal.tsx` langsung di atas editor.

#### Panduan Implementasi Langkah demi Langkah (Untuk Junior Developer / AI Model Ringan)

1. **Langkah 1 — Install Dependensi & Buat `.env.example`:**
   - Install Firebase Web SDK:
     ```bash
     npm install firebase
     ```
   - Buat/perbarui file `.env.example` di root proyek dengan daftar variabel publik Firebase:
     ```env
     NEXT_PUBLIC_FIREBASE_API_KEY=
     NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
     NEXT_PUBLIC_FIREBASE_PROJECT_ID=
     NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
     NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
     NEXT_PUBLIC_FIREBASE_APP_ID=
     ```

2. **Langkah 2 — Buat Inisialisasi Firebase Aman di `src/lib/firebase/config.ts`:**
   - Buat fungsi `isFirebaseConfigured(): boolean` yang mengembalikan `true` hanya jika `process.env.NEXT_PUBLIC_FIREBASE_API_KEY` dan `process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID` terisi string non-kosong.
   - Jika `isFirebaseConfigured() === true`, inisialisasi Firebase App menggunakan singleton pattern (`getApps().length ? getApp() : initializeApp(firebaseConfig)`), lalu ekspor instance `auth = getAuth(app)` dan `db = getFirestore(app)`.
   - Jika `false`, ekspor `app = null`, `auth = null`, dan `db = null` agar `npm test` dan `npm run build` tidak pernah gagal meskipun env kosong.

3. **Langkah 3 — Buat Helper Auth di `src/lib/firebase/auth.ts`:**
   - Bungkus fungsi modular `firebase/auth`:
     - `signInWithGoogle()` → menggunakan `new GoogleAuthProvider()` dan `signInWithPopup(auth, provider)`.
     - `signUpWithEmail(email, password, displayName?)` → `createUserWithEmailAndPassword(auth, email, password)` dilanjutkan `updateProfile(userCredential.user, { displayName })` bila ada nama.
     - `signInWithEmail(email, password)` → `signInWithEmailAndPassword(auth, email, password)`.
     - `resetPassword(email)` → `sendPasswordResetEmail(auth, email)`.
     - `logOut()` → `signOut(auth)`.
   - Buat fungsi `mapFirebaseAuthError(error: unknown): string` yang menerjemahkan kode error Firebase (`auth/invalid-credential`, `auth/user-not-found`, `auth/wrong-password`, `auth/email-already-in-use`, `auth/weak-password`, `auth/popup-closed-by-user`, `auth/too-many-requests`) ke pesan Bahasa Indonesia yang jelas dan ramah pengguna.

4. **Langkah 4 — Desain Skema Cloud Firestore & Helper Sync di `src/lib/firebase/firestore-sync.ts`:**
   - **Struktur Dokumen di Firestore:**
     - Dokumen Metadata Workspace User: `users/{uid}`
       ```typescript
       interface UserWorkspaceMeta {
         uid: string;
         email: string | null;
         displayName: string | null;
         activeDocumentId: string;
         openTabIds: string[];
         fileOrder: string[];
         updatedAt: string; // ISO timestamp
       }
       ```
     - Subkoleksi Dokumen CV: `users/{uid}/resumes/{docId}`
       - Menyimpan objek `ResumeDocument` penuh (divalidasi dengan `ResumeDocumentSchema.safeParse` saat dibaca dari Firestore).
   - **Fungsi Murni yang Mudah Di-Unit Test (Ekspor untuk Vitest):**
     - `mergeLocalAndCloudDocuments(localDocs: Record<string, ResumeDocument>, cloudDocs: Record<string, ResumeDocument>): { mergedDocs: Record<string, ResumeDocument>; toUploadIds: string[] }`
       - Menggabungkan dokumen lokal & cloud. Jika suatu `id` ada di keduanya, pilih yang memiliki `new Date(doc.updatedAt).getTime()` lebih besar. Jika dokumen lokal lebih baru atau belum ada di `cloudDocs`, masukkan `id`-nya ke `toUploadIds`.
   - **Fungsi Operasi Firestore:**
     - `fetchUserCloudWorkspace(uid: string)` → membaca `users/{uid}` dan seluruh dokumen di `users/{uid}/resumes`.
     - `saveUserWorkspaceToCloud(uid: string, state: PersistedResumeState, docIdsToSave?: string[])` → menggunakan `writeBatch(db)` untuk menyimpan metadata `users/{uid}` dan dokumen CV yang berubah ke `users/{uid}/resumes/{docId}`.
     - `deleteResumeFromCloud(uid: string, docId: string)` → memanggil `deleteDoc(doc(db, "users", uid, "resumes", docId))` saat pengguna menghapus file CV di File Tree.

5. **Langkah 5 — Tambahkan File Aturan Keamanan `firestore.rules` di Root Proyek:**
   - Tulis aturan keamanan Firestore agar setiap pengguna hanya bisa membaca/menulis dokumennya sendiri:
     ```text
     rules_version = '2';
     service cloud.firestore {
       match /databases/{database}/documents {
         match /users/{userId} {
           allow read, write: if request.auth != null && request.auth.uid == userId;
           match /resumes/{resumeId} {
             allow read, write: if request.auth != null && request.auth.uid == userId;
           }
         }
       }
     }
     ```

6. **Langkah 6 — Perbarui State & Buat Hook/Manager Sinkronisasi (`src/store/use-resume-store.ts` & `src/components/auth/CloudSyncManager.tsx`):**
   - Tambahkan state ephemeral (tidak masuk `zundo` dan tidak disimpan ke `localStorage`) di `useResumeStore`:
     - `authUser: { uid: string; email: string | null; displayName: string | null; photoURL: string | null } | null`
     - `cloudSyncStatus: "idle" | "syncing" | "synced" | "error" | "offline"`
     - `applyCloudWorkspace: (payload: PersistedResumeState) => void` *(memperbarui `documents`, `activeDocumentId`, `openTabIds`, `fileOrder` dari hasil merge cloud tanpa memicu loop upload berulang)*.
   - Buat komponen `src/components/auth/CloudSyncManager.tsx` yang dipasang di `src/app/editor/page.tsx`:
     - Mendengarkan `onAuthStateChanged(auth, ...)`.
     - Saat user baru login: jalankan `fetchUserCloudWorkspace(user.uid)`, gabungkan dengan `mergeLocalAndCloudDocuments`, panggil `applyCloudWorkspace`, dan upload dokumen lokal yang ada di `toUploadIds`.
     - Saat user sedang login dan ada perubahan pada `documents` / `openTabIds` / `fileOrder`: jadwalkan penyimpanan ke Firestore dengan debounce `1500ms` (dan panggil `deleteResumeFromCloud` jika ada ID dokumen yang dihapus).

7. **Langkah 7 — Buat Modal Login/Register `src/components/auth/AuthModal.tsx` & Integrasikan di `EditorTopBar.tsx`:**
   - Desain `AuthModal.tsx` dengan palet monokromatis sesuai `agents-md/brand-guideline.md`:
     - Memiliki tab switch: **"Masuk (Sign In)"** dan **"Daftar Akun (Sign Up)"**.
     - Tombol utama **"Lanjutkan dengan Google"** (ikon Google SVG bersih + `signInWithGoogle()`).
     - Form **Email & Password** (ditambah input **Nama Lengkap** saat tab *Daftar Akun*, validasi password minimal 6 karakter, dan tombol **"Lupa Password?"** yang memanggil `resetPassword(email)`).
     - Menampilkan pesan error dalam kotak merah lembut (`#FEF2F2` / `#EF4444`) atau pesan sukses reset password dalam kotak hijau (`#ECFDF5` / `#10B981`).
     - Jika pengguna sudah login, klik tombol profil di `EditorTopBar.tsx` membuka popover ringkas berisi Nama/Email pengguna, status sinkronisasi Cloud Firestore (`Tersinkron ke Cloud` / `Menyinkronkan...`), tombol **"Sinkronkan Sekarang"**, dan tombol **"Keluar (Sign Out)"**.

8. **Langkah 8 — Buat Unit Test di `src/lib/__tests__/firestore-sync.test.ts`:**
   - Uji fungsi `mergeLocalAndCloudDocuments`:
     - Draf lokal baru + cloud kosong → semua draf lokal dipertahankan dan masuk `toUploadIds`.
     - Dokumen dengan ID sama di lokal dan cloud → versi dengan `updatedAt` lebih baru yang menang.
     - Dokumen yang hanya ada di cloud → otomatis masuk ke `mergedDocs` tanpa perlu di-upload ulang.
   - Uji fungsi `mapFirebaseAuthError` untuk seluruh kode error umum (`auth/invalid-credential`, `auth/email-already-in-use`, `auth/weak-password`, dll.).
   - Uji `isFirebaseConfigured()` mengembalikan `false` secara aman ketika env kosong.

**Acceptance criteria:**
- [x] `src/lib/firebase/config.ts` menginisialisasi Firebase Auth & Firestore secara aman dan tidak crash bila variabel environment `.env.local` belum diisi (`isFirebaseConfigured()`).
- [x] `src/components/auth/AuthModal.tsx` mendukung **Sign In / Sign Up with Google** maupun **Email & Password** (beserta *Reset Password* dan *Sign Out*) dengan pesan error Bahasa Indonesia yang jelas dan desain monokromatis sesuai `brand-guideline.md`.
- [x] `src/lib/firebase/firestore-sync.ts` dan `CloudSyncManager.tsx` menggabungkan draf `localStorage` (*Guest Mode*) ke koleksi Firestore `users/{uid}/resumes/{docId}` saat login tanpa menghilangkan draf yang baru diketik, serta menyinkronkan perubahan berikutnya secara otomatis (debounced `1500ms`).
- [x] `EditorTopBar.tsx` menampilkan tombol **"Masuk / Simpan Cloud"** saat Guest Mode, dan menampilkan avatar/email pengguna beserta indikator status sinkronisasi Firestore saat sudah login.
- [x] File `firestore.rules` dan `.env.example` tersedia di root proyek, serta unit test di `src/lib/__tests__/firestore-sync.test.ts` lulus seluruhnya.

**Verification:**
- [x] Tests pass: `npm test && npx tsc --noEmit && npm run lint`
- [x] Build succeeds: `npm run build`
- [ ] Manual check: Buat CV di *Guest Mode*, klik **"Masuk / Simpan Cloud"**, daftar/masuk dengan Google atau Email & Password, lalu verifikasi di Firebase Console bahwa dokumen otomatis tersimpan di koleksi `users/{uid}/resumes/{docId}` dan tetap muncul saat halaman di-refresh.

**Dependencies:** Task 3, Task 6

**Files likely touched:**
- `package.json`
- `.env.example`
- `firestore.rules`
- `src/lib/firebase/config.ts`
- `src/lib/firebase/auth.ts`
- `src/lib/firebase/firestore-sync.ts`
- `src/components/auth/AuthModal.tsx`
- `src/components/auth/CloudSyncManager.tsx`
- `src/store/use-resume-store.ts`
- `src/components/editor/EditorTopBar.tsx`
- `src/app/editor/page.tsx`
- `src/lib/__tests__/firestore-sync.test.ts`

**Estimated scope:** Medium (8-10 files)

---

### Task 10: Dashboard Multi-CV Pengguna (`/dashboard`) dengan Kartu Visual, Menu `⋮` & Direct PDF Download (`feat/user-cv-dashboard`) ✅

**Description:** Membangun halaman **Dashboard Pengguna (`/dashboard`)** (branch `feat/user-cv-dashboard`) khusus untuk mengelola seluruh CV yang sedang dibuat maupun yang masih berupa draf. Setiap dokumen CV ditampilkan sebagai **kartu visual (*CV Card*)** berisi miniatur pratinjau kertas A4 nyata, indikator status otomatis (**Siap** vs **Draf**), informasi waktu ubah terakhir, tombol **Download PDF langsung dari kartu** tanpa harus masuk ke `/editor`, serta tombol **menu titik tiga (`⋮`)** untuk aksi cepat (*Buka di Editor, Rename, Duplikasi, Download PDF, Export `.json`, dan Hapus*).

#### Hasil Penyempurnaan Ide (*Idea Refine*)
- **Problem Statement (*How Might We*):** Bagaimana kita menyediakan ruang kendali terpusat (`/dashboard`) bagi pengguna yang sudah login agar mereka dapat memantau seluruh CV & draf mereka secara visual, mengunduh file PDF siap kirim dalam 1 klik tanpa membuka editor, serta merapikan banyak versi lamaran lewat kartu bermenu `⋮` yang tersinkronisasi langsung dengan Cloud Firestore?
- **Keputusan Desain & Arsitektur Utama:**
  1. **Kartu CV dengan Pratinjau Miniatur Kertas Nyata + Menu `⋮` (Gaya Google Docs / Notion):**
     - Bagian atas kartu menampilkan pratinjau proporsional `ResumeHtmlRenderer` (skala kecil `pointer-events-none`) sesuai template & font masing-masing CV sehingga pengguna langsung mengenali dokumennya secara visual.
     - Bagian bawah kartu menampilkan judul CV, `targetRole` / nama lengkap, badge status, waktu terakhir diubah (*mis. "Diubah 2 jam lalu"*), tombol cepat **Download PDF**, serta tombol **`⋮` (`MoreVertical`)**.
  2. **Deteksi Status Otomatis (`Draf` vs `Siap`) Tanpa Input Manual:**
     - Memanfaatkan `runAtsLint(doc)` yang sudah ada: jika masih terdapat temuan berstatus `fix` (mis. kontak wajib kosong atau masih memakai teks placeholder contoh bawaan), kartu otomatis ditandai badge **`Draf`**; jika lolos pemeriksaan dasar (`fix === 0`), ditandai **`Siap`**.
  3. **On-Demand PDF Generation (Anti-Freeze Performa):**
     - **Dilarang** me-render biner `@react-pdf/renderer` untuk semua kartu sekaligus saat halaman `/dashboard` dibuka. PDF hanya di-generate *on-demand* (`await pdf(<ResumePdfDocument doc={item} />).toBlob()` lewat dynamic import) tepat saat pengguna mengklik **Download PDF** pada kartu tertentu, dengan indikator spinner hanya pada kartu tersebut.
  4. **Sinkronisasi Penuh dengan Cloud Firestore & Navigasi Pasca-Login:**
     - Memasang `<CloudSyncManager />` di `/dashboard` agar daftar CV selalu menarik data terbaru dari `users/{uid}/resumes` dan setiap aksi *Buat Baru / Rename / Duplikasi / Hapus* di Dashboard otomatis tersinkron ke Firestore.
     - Saat pengguna berhasil login dari Landing Page (`/`), arahkan ke `/dashboard`, serta tambahkan tautan **"Dashboard"** pada navbar Landing Page dan menu akun di `EditorTopBar.tsx`.
- **Yang TIDAK Dikerjakan di Task Ini (*Not Doing*):**
  - **TIDAK** merender instance `<PDFDownloadLink>` aktif di setiap kartu secara bersamaan saat mount (wajib *on-demand click* agar buka halaman `< 100ms`).
  - **TIDAK** menggabungkan fitur kompleks *version diff viewer* baris-demi-baris di dalam task ini agar implementasi tetap fokus dan bersih (variasi CV per lowongan dikelola lewat fitur **Duplikasi CV**).
  - **TIDAK** melempar (*redirect* paksa) pengguna saat Firebase Auth masih dalam proses pengecekan sesi awal (`authLoading`); tampilkan *skeleton cards* terlebih dahulu, lalu tampilkan kartu ajakan login (`AuthModal`) yang sopan jika memang belum login.

#### Panduan Implementasi Langkah demi Langkah (Untuk Junior Developer / AI Model Ringan)

1. **Langkah 1 — Buat Helper Download PDF On-Demand di `src/lib/pdf-download.ts`:**
   - Ekstrak logika unduh PDF dari `PdfExportButton.tsx` menjadi fungsi async reusable `downloadResumePdf(doc: ResumeDocument): Promise<void>` yang melakukan dynamic import `@react-pdf/renderer` (`pdf`) dan `@/components/pdf/PdfDocument` (`ResumePdfDocument`), membuat `Blob`, lalu men-trigger unduhan `${safeName}_CV.pdf`.
   - Gunakan helper ini baik di `PdfExportButton.tsx` maupun di kartu Dashboard agar tidak ada duplikasi logika.

2. **Langkah 2 — Buat Komponen Kartu CV `src/components/dashboard/CvDocumentCard.tsx`:**
   - Props: `doc: ResumeDocument`, `isActiveInEditor: boolean`, `onOpenEditor: () => void`, `onRename: (newTitle: string) => void`, `onDuplicate: () => void`, `onDelete: () => void`, `canDelete: boolean`.
   - **Bagian Atas (Thumbnail Kertas):** Container rasio kertas dengan `overflow-hidden bg-[#FAFAFA] border-b border-[#E4E4E7]` yang me-render `<ResumeHtmlRenderer doc={doc} />` menggunakan `transform: scale(0.28)` (`transformOrigin: "top left"`, `width: "794px"`). Klik pada area pratinjau langsung membuka CV tersebut di `/editor` (`openTab(doc.id)` → `router.push("/editor")`).
   - **Badge Status Otomatis:** Hitung `const lint = useMemo(() => runAtsLint(doc), [doc])`. Tampilkan badge **`Draf`** (`bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]`) jika `lint.summary.fix > 0`, atau **`Siap`** (`bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]`) jika `lint.summary.fix === 0`.
   - **Bagian Bawah (Metadata & Aksi):**
     - Judul CV (mendukung *inline rename* saat dipilih dari menu `⋮` atau klik ganda), subteks `doc.targetRole || doc.basics.fullName || "Belum ada nama"`, nama template, serta waktu relatif/tanggal `updatedAt`.
     - Tombol cepat **Download PDF** (ikon `Download`, berubah jadi spinner `Menyiapkan...` selama proses `downloadResumePdf(doc)`).
     - Tombol **Menu Titik Tiga (`⋮` / `MoreVertical`)** dengan penutupan *click-outside* & `Escape`:
       1. **Buka di Editor** (`openTab(doc.id)` + navigasi ke `/editor`)
       2. **Ubah Nama (Rename)** (mengaktifkan input *inline rename* pada judul kartu)
       3. **Duplikasi CV** (`duplicateDocument(doc.id)`)
       4. **Download PDF** (`downloadResumePdf(doc)`)
       5. **Export Backup `.json`** (`exportResumeJson(doc.id)`)
       6. **Hapus CV** (`deleteDocument(doc.id)` dengan konfirmasi klik kedua *"Yakin hapus?"* agar aman; nonaktif bila hanya tersisa 1 dokumen).

3. **Langkah 3 — Buat Halaman Dashboard `src/app/dashboard/page.tsx`:**
   - Pasang `<CloudSyncManager />` agar sesi Firebase Auth dan koleksi Firestore `users/{uid}/resumes` langsung tersinkron saat halaman dibuka.
   - **Header Dashboard:** Logo `Craftfolio`, indikator status Cloud (`Tersinkron ke Cloud` / `Menyinkronkan...`), tombol navigasi ke **Galeri Template** & **Buka Editor**, serta menu akun (**Keluar**).
   - **State Loading & Belum Login:**
     - Saat `!hasHydrated || authLoading`: tampilkan skeleton 3 kartu CV yang rapi.
     - Saat `!authUser`: tampilkan panel informasi bersih bahwa Dashboard Cloud diperuntukkan bagi pengguna yang masuk akun, lengkap dengan tombol **"Masuk / Daftar Akun"** (membuka `AuthModal`) serta opsi **"Lanjut ke Editor (Guest Mode)"**.
   - **Toolbar Pencarian, Filter & Aksi Utama (Saat Login):**
     - Input pencarian berdasarkan `title`, `targetRole`, atau `basics.fullName`.
     - Filter tab: **`Semua`**, **`Siap`**, **`Draf`**, serta pengurutan (*Terbaru Diubah* / *Nama A–Z*).
     - Tombol utama **`+ Buat CV Baru`** (membuat dokumen baru dan membukanya di `/editor` atau langsung menambahkannya ke daftar) serta tombol **`Import .json`**.
   - **Grid Kartu CV:**
     - Kartu aksi cepat `+ Buat CV Baru` + daftar `<CvDocumentCard />` responsif (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5`).

4. **Langkah 4 — Hubungkan Navigasi ke `/dashboard`:**
   - Di `src/components/auth/LandingAuthActions.tsx`:
     - Saat pengguna sudah login, tampilkan tombol **"Dashboard"** di navbar Landing Page, dan ubah redirect `onAuthSuccess` setelah Sign In / Sign Up menjadi `router.push("/dashboard")`.
   - Di `src/components/editor/EditorTopBar.tsx`:
     - Tambahkan item menu **"Dashboard CV Saya"** (mengarah ke `/dashboard`) di bagian atas dropdown profil pengguna saat sedang login, dan pada menu `⋯`.

5. **Langkah 5 — Tambahkan Unit Test Helper Dashboard:**
   - Buat unit test `src/lib/__tests__/dashboard-utils.test.ts` untuk memverifikasi helper penentu status kartu (`getCvCompletionStatus`: `draft` vs `ready`), pemfilteran pencarian (`title` / `targetRole`), serta pengurutan daftar CV di Dashboard.

**Acceptance criteria:**
- [x] Halaman `/dashboard` memuat dan menyinkronkan seluruh CV pengguna yang login dari Cloud Firestore (`<CloudSyncManager />`), lengkap dengan penanganan state loading skeleton dan tampilan ajakan login bila belum autentikasi.
- [x] Setiap CV dirender sebagai kartu visual (`CvDocumentCard.tsx`) dengan pratinjau miniatur kertas A4, badge otomatis **Draf** / **Siap**, tombol **Download PDF langsung** (*on-demand* tanpa perlu masuk ke `/editor`), serta menu **`⋮`** (*Buka di Editor, Rename, Duplikasi, Download PDF, Export `.json`, Hapus dengan konfirmasi*).
- [x] Tersedia fitur pencarian CV, filter status (*Semua / Siap / Draf*), sortir, serta tombol **Buat CV Baru** & **Import `.json`**.
- [x] Navigasi menuju `/dashboard` terhubung rapi dari navbar Landing Page (`LandingAuthActions.tsx`) dan dropdown akun di `EditorTopBar.tsx`.
- [x] Desain mematuhi palet monokromatis netral di `brand-guideline.md` dan seluruh unit test lulus.

**Verification:**
- [x] Tests pass: `npm test && npx tsc --noEmit && npm run lint`
- [x] Build succeeds: `npm run build`
- [ ] Manual check: Login, buka `/dashboard`, coba unduh PDF salah satu CV langsung dari kartu tanpa masuk `/editor`, uji *Rename / Duplikasi / Hapus* lewat menu `⋮`, lalu pastikan perubahannya tersimpan di Cloud Firestore.

**Dependencies:** Task 9

**Files likely touched:**
- `src/lib/pdf-download.ts`
- `src/components/pdf/PdfExportButton.tsx`
- `src/components/dashboard/CvDocumentCard.tsx`
- `src/app/dashboard/page.tsx`
- `src/components/auth/LandingAuthActions.tsx`
- `src/components/editor/EditorTopBar.tsx`
- `src/lib/__tests__/dashboard-utils.test.ts`

**Estimated scope:** Medium (6-7 files)

---

## Checkpoint 3: After Tasks 9–10 (Phase 3 Complete)
- [x] Semua tes lulus (`npm test`), build production bersih (`npm run build`)
- [x] Aturan keamanan `firestore.rules` (`request.auth.uid == userId`) dan alur kelola CV dari `/dashboard` maupun `/editor` tersinkron mulus dengan Cloud Firestore
- [x] **Task 11 (Issue #16): Overleaf-Grade `.tex` Generator & `pdflatex` PDF Compiler Engine (`feat/overleaf-latex-pdf`)** selesai diimplementasikan (`src/lib/latex-generator.ts`, `src/app/api/pdf/latex/route.ts`, `Dockerfile` TeX Live, fallback otomatis `@react-pdf/renderer` bebas bug overlap/section kosong, serta aksi **Export LaTeX `.tex`** di Editor & Dashboard)
- [x] Lanjut ke Phase 3B (Sisa Backlog Cloud & Ekspor) dan Phase 4 (AI Tailoring & Produktivitas Editor)

---

## Phase 3B: Penyempurnaan Cloud, Privasi & Ekosistem Lamaran

### Task 12: Pengaturan Akun, Ekspor Massal & Hapus Akun Permanen (`/settings`) ✅
**Branch:** `feat/settings-page`

**Description:** Membangun halaman `/settings` untuk mengelola preferensi UI dan maskot Foldy, mengekspor seluruh dokumen CV pengguna sekaligus dalam satu bundel cadangan `.json`, meninjau ringkasan privasi data lokal vs Cloud Firestore, serta menyediakan alur penghapusan akun Firebase beserta seluruh dokumen `users/{uid}` di Cloud Firestore secara aman (termasuk *re-authentication* bila diminta Firebase Auth).

**Acceptance criteria:**
- [x] Halaman `src/app/settings/page.tsx` menyediakan kontrol tema (`ColorSchemeToggle`), pengaturan visibilitas Foldy (`full` / `quiet` / `hidden`), dan tombol **Export Semua CV (`.json`)**.
- [x] Pengguna yang login dapat memicu **"Hapus Akun & Data Cloud Permanen"** dengan dialog konfirmasi eksplisit yang menghapus subkoleksi `resumes` (dan `versions`) di Firestore serta akun Firebase Auth dengan penanganan error `auth/requires-recent-login`.
- [x] Tautan menuju `/settings` terakses rapi dari menu akun di `EditorTopBar.tsx` dan header `/dashboard`.

**Verification:**
- [x] Tests pass: `npm test && npx tsc --noEmit && npm run lint`
- [x] Build succeeds: `npm run build`
 6fc- [ ] Manual check: Buka `/settings` dalam *Guest Mode* dan mode login; uji ekspor seluruh data `.json` serta ubah preferensi tampilan.

**Dependencies:** Task 9, Task 10

**Files likely touched:**
- `src/app/settings/page.tsx`
- `src/lib/firebase/auth.ts`
- `src/lib/firebase/firestore-sync.ts`
- `src/components/editor/EditorTopBar.tsx`
- `src/app/dashboard/page.tsx`

**Estimated scope:** Medium (4-5 files)

---

### Task 13: Version History & Snapshot Restore (`users/{uid}/resumes/{resumeId}/versions`) ✅
**Branch:** `feat/version-history`

**Description:** Mengimplementasikan penyimpanan dan pemulihan riwayat versi dokumen CV di Cloud Firestore dengan memanfaatkan skema aturan keamanan subkoleksi `versions` yang sudah disiapkan di `firestore.rules`. Pengguna dapat membuat *snapshot* manual berlabel (misal *"Sebelum revisi untuk Gojek"*), meninjau daftar riwayat versi beserta ringkasan perbedaan dasar, dan memulihkan (*restore*) versi lama ke editor (dengan cadangan *snapshot* otomatis kondisi saat ini terlebih dahulu agar aman).

**Acceptance criteria:**
- [x] `src/lib/firebase/firestore-sync.ts` menyediakan helper `createResumeVersionSnapshot`, `listResumeVersions`, dan validasi `ResumeDocumentSchema` saat membaca snapshot.
- [x] `src/components/editor/VersionHistoryModal.tsx` menampilkan daftar snapshot terurut terbaru, label catatan versi, ringkasan perubahan antar versi, dan tombol **Pulihkan Versi Ini**.
- [x] Unit test memverifikasi sanitasi payload snapshot dan alur pemulihan versi tanpa merusak `id` dan `userId` dokumen aktif.

**Verification:**
- [x] Tests pass: `npm test && npx tsc --noEmit && npm run lint`
- [x] Build succeeds: `npm run build`
- [ ] Manual check: Login, simpan 2 snapshot berlabel di editor, ubah beberapa bullet, lalu pulihkan snapshot pertama dari `VersionHistoryModal`.

**Dependencies:** Task 9

**Files likely touched:**
- `src/lib/firebase/firestore-sync.ts`
- `src/components/editor/VersionHistoryModal.tsx`
- `src/components/editor/EditorTopBar.tsx`
- `src/app/editor/page.tsx`
- `src/lib/__tests__/version-history.test.ts`

**Estimated scope:** Medium (4-5 files)

---

### Task 14: Ekspor Format `.docx` Single-Column ATS-Friendly ✅
**Branch:** `feat/docx-export`

**Description:** Menambahkan kemampuan ekspor CV ke format Microsoft Word (`.docx`) menggunakan tata letak satu kolom bersih tanpa tabel layout maupun *text box* melayang, agar kompatibel bagi pelamar yang harus mengunggah CV berformat Word ke portal rekrutmen atau agensi headhunter.

**Acceptance criteria:**
- [x] `src/lib/docx-generator.ts` mengonversi `ResumeDocument` (hanya *section*, *item*, dan *bullet* dengan `isVisible: true`) menjadi `Blob` `.docx` valid berstruktur satu kolom dengan hierarki heading dan hyperlink aktif.
- [x] Opsi **Export Word (`.docx`)** tersedia di menu ekspor `EditorTopBar.tsx` dan menu kartu `CvDocumentCard.tsx` (`/dashboard`) dengan dynamic import agar tidak membebani bundle awal `/editor`.
- [x] Unit test di `src/lib/__tests__/docx-generator.test.ts` memverifikasi file `.docx` hasil generasi dapat diekstrak kembali oleh `extractTextFromDocxBuffer` di `src/lib/cv-file-extractor.ts` dengan urutan linear yang benar.

**Verification:**
- [x] Tests pass: `npm test && npx tsc --noEmit && npm run lint`
- [x] Build succeeds: `npm run build`
- [ ] Manual check: Unduh `.docx` dari editor, buka di Microsoft Word / Google Docs / LibreOffice, dan pastikan tata letak rapi serta tidak ada item tersembunyi yang bocor.

**Dependencies:** Task 8, Task 10

**Files likely touched:**
- `package.json`
- `src/lib/docx-generator.ts`
- `src/components/editor/EditorTopBar.tsx`
- `src/components/dashboard/CvDocumentCard.tsx`
- `src/lib/__tests__/docx-generator.test.ts`

**Estimated scope:** Medium (4-5 files)

---

### Task 15: Shareable Public Link (`/share/[shareId]`)
**Branch:** `feat/public-share`

**Description:** Menyediakan fitur berbagi tautan publik baca-saja untuk CV yang sudah siap kirim. Karena dokumen di `users/{uid}/resumes` bersifat privat, publikasi membuat salinan terpisah di koleksi `publicShares/{shareId}` di Cloud Firestore lengkap dengan aturan keamanan ketat di `firestore.rules` (publik hanya bisa `get`, hanya pemilik `ownerUid` yang dapat membuat, memperbarui, atau mencabut tautan).

**Acceptance criteria:**
- [ ] `firestore.rules` menambahkan aturan untuk koleksi `publicShares/{shareId}` dengan validasi kepemilikan `ownerUid == request.auth.uid`, larangan `list` publik (hanya `get` by ID), dan validasi skema `ResumeDocument`.
- [ ] `src/components/editor/ShareResumeModal.tsx` memungkinkan pengguna yang login mengaktifkan, menyalin URL `/share/[shareId]`, memperbarui snapshot publik ke versi terbaru, atau mencabut (*revoke*) tautan kapan saja.
- [ ] Halaman `src/app/share/[shareId]/page.tsx` menampilkan CV di atas kertas `#FFFFFF` (*Paper Isolation Rule*) lengkap dengan tombol **Download PDF**, serta tampilan status sopan bila tautan dicabut atau tidak ditemukan.

**Verification:**
- [ ] Tests pass: `npm test && npx tsc --noEmit && npm run lint`
- [ ] Build succeeds: `npm run build`
- [ ] Manual check: Publikasikan CV, buka URL `/share/[shareId]` di mode Incognito, unduh PDF, lalu cabut tautan dan pastikan halaman publik langsung tidak tersedia.

**Dependencies:** Task 9, Task 10

**Files likely touched:**
- `firestore.rules`
- `src/lib/firebase/public-share.ts`
- `src/components/editor/ShareResumeModal.tsx`
- `src/app/share/[shareId]/page.tsx`
- `src/components/editor/EditorTopBar.tsx`

**Estimated scope:** Medium (4-5 files)

---

### Task 16: Job Application Tracker Terintegrasi Versi CV (`/tracker`)
**Branch:** `feat/job-tracker`

**Description:** Membangun halaman `/tracker` agar pengguna yang login dapat mencatat lamaran pekerjaan (Perusahaan, Posisi, Tautan lowongan, Tanggal lamar, Status: `draft` | `applied` | `interview` | `offer` | `rejected`, dan Catatan) yang tertaut langsung ke `resumeId` CV versi spesifik yang dikirim, sehingga pengguna tidak pernah bingung versi CV mana yang dipakai saat dipanggil wawancara.

**Acceptance criteria:**
- [ ] `src/lib/schemas/job-application.ts` dan `firestore.rules` mendefinisikan skema serta aturan isolasi pemilik untuk subkoleksi `users/{userId}/jobApplications/{appId}`.
- [ ] `src/app/tracker/page.tsx` menampilkan daftar/tabel lamaran dengan filter status, tambah/edit/hapus lamaran, tautan cepat membuka CV terkait di `/editor`, serta ringkasan statistik sederhana.
- [ ] Unit test memvalidasi skema Zod lamaran kerja dan pemetaan label status di `src/lib/__tests__/job-tracker.test.ts`.

**Verification:**
- [ ] Tests pass: `npm test && npx tsc --noEmit && npm run lint`
- [ ] Build succeeds: `npm run build`
- [ ] Manual check: Tambah 2 catatan lamaran di `/tracker` dengan versi CV berbeda, ubah status ke *Interview*, refresh halaman, dan pastikan data tersinkron di Firestore.

**Dependencies:** Task 9, Task 10

**Files likely touched:**
- `firestore.rules`
- `src/lib/schemas/job-application.ts`
- `src/lib/firebase/job-tracker.ts`
- `src/app/tracker/page.tsx`
- `src/lib/__tests__/job-tracker.test.ts`

**Estimated scope:** Medium (4-5 files)

---

## Checkpoint 4: After Tasks 12–16 (Phase 3B Complete)
- [ ] Seluruh unit test lulus (`npm test`), tipe & lint bersih (`npx tsc --noEmit && npm run lint`), dan build sukses (`npm run build`)
- [ ] Aturan keamanan `firestore.rules` (`versions`, `publicShares`, `jobApplications`) terverifikasi aman dan terisolasi per pemilik
- [ ] Ekspor `.docx`, Version History, `/settings`, `/share/[shareId]`, dan `/tracker` berjalan mulus tanpa mengganggu *Guest Mode*

---

## Phase 4: AI Tailoring Lanjutan, Produktivitas Editor & Tipografi

### Task 17: Inline Bold Ringan (`**teks**`) di HTML Preview, `@react-pdf/renderer` & LaTeX
**Branch:** `feat/inline-bold-bullets`

**Description:** Menambahkan parser token inline ringan (`**teks tebal**`) pada teks *bullet point* agar pengguna dapat menyorot angka metrik atau pencapaian kunci tanpa mengorbankan kebersihan skema string polos dan kompatibilitas ATS. Token diterjemahkan seragam di HTML Preview, PDF `@react-pdf/renderer`, generator LaTeX (`\textbf{...}`), dan diekstrak kembali sebagai teks polos pada ATS X-Ray serta linter.

**Acceptance criteria:**
- [ ] `src/lib/inline-markdown.ts` menyediakan fungsi murni `parseInlineBoldSegments(text)` dan `stripInlineBoldSyntax(text)` yang aman terhadap penulisan bintang tunggal (misal `C++` atau `4*5`).
- [ ] `ResumeHtmlRenderer.tsx`, `PdfDocument.tsx`, dan `latex-generator.ts` merender segmen bold secara konsisten (termasuk escaping LaTeX yang aman di dalam `\textbf{}`).
- [ ] `ats-linter.ts` dan `extractLinearResumeText` menghitung panjang karakter dan kata dari teks polos tanpa karakter `**`.

**Verification:**
- [ ] Tests pass: `npm test && npx tsc --noEmit && npm run lint`
- [ ] Build succeeds: `npm run build`
- [ ] Manual check: Tulis bullet `"Meningkatkan retensi sebesar **28%** dalam **3 bulan**"` dan verifikasi tampil tebal di Live Preview, PDF `@react-pdf/renderer`, serta PDF `pdflatex`.

**Dependencies:** Task 2, Task 11

**Files likely touched:**
- `src/lib/inline-markdown.ts`
- `src/components/preview/ResumeHtmlRenderer.tsx`
- `src/components/pdf/PdfDocument.tsx`
- `src/lib/latex-generator.ts`
- `src/lib/__tests__/inline-markdown.test.ts`

**Estimated scope:** Medium (4-5 files)

---

### Task 18: Bank Kata Kerja Aktif (ID/EN) & Deteksi Frasa Pasif Deterministik
**Branch:** `feat/action-verb-library`

**Description:** Menambahkan pustaka kata kerja aktif terkurasi dalam bahasa Indonesia dan Inggris (dikelompokkan per kategori: *Kepemimpinan, Teknis, Analitis, Pencapaian, Komunikasi*) langsung di `BulletListEditor.tsx` sehingga pengguna bisa menyisipkan/mengganti awal kalimat dengan 1 klik tanpa kuota AI, serta menambahkan aturan deterministik di `ats-linter.ts` untuk mendeteksi frasa pasif atau klise (*"Bertanggung jawab atas"*, *"Membantu"*, *"Responsible for"*, *"Duties included"*).

**Acceptance criteria:**
- [ ] `src/lib/action-verbs.ts` menyimpan daftar kata kerja aktif `id` & `en` berdasarkan kategori beserta contoh pola penggunaan ringkas.
- [ ] `BulletListEditor.tsx` menyediakan popover ringan **"Kata Kerja Aktif"** per item/editor yang menyisipkan atau mengganti kata pembuka bullet yang dipilih (tetap kompatibel dengan Undo/Redo).
- [ ] `ats-linter.ts` menambahkan rule `weak-passive-phrase` berstatus `review` dengan unit test di `src/lib/__tests__/ats-linter.test.ts`.

**Verification:**
- [ ] Tests pass: `npm test && npx tsc --noEmit && npm run lint`
- [ ] Build succeeds: `npm run build`
- [ ] Manual check: Ketik bullet `"Bertanggung jawab atas pengelolaan database"`, pastikan ATS Checker menandainya untuk ditinjau, lalu ganti kata pembukanya lewat popover Bank Kata Kerja Aktif.

**Dependencies:** Task 3

**Files likely touched:**
- `src/lib/action-verbs.ts`
- `src/lib/ats-linter.ts`
- `src/components/editor/BulletListEditor.tsx`
- `src/lib/__tests__/ats-linter.test.ts`

**Estimated scope:** Small (3-4 files)

---

### Task 19: Perluasan JD Keyword Matcher untuk Bidang Non-Tech & Custom Keywords
**Branch:** `feat/jd-matcher-non-tech`

**Description:** Memperluas engine `src/lib/jd-matcher.ts` agar tidak hanya akurat untuk peran *Software/Data*, tetapi juga mendukung kategori lowongan non-tech (Finance/Accounting, HR/Recruitment, Marketing/Growth, Legal/Compliance, Operations/Supply Chain, Product/Project Management) serta mendukung input atau ekstraksi kata kunci kustom dari JD secara deterministik di browser.

**Acceptance criteria:**
- [ ] `SKILL_CATALOG` di `src/lib/jd-matcher.ts` diperluas dengan istilah & sinonim lintas domain non-tech (ID & EN) tanpa menimbulkan false positive pada kata umum.
- [ ] `JdMatcherModal.tsx` mendukung penambahan kata kunci target manual (*custom keyword chips*) oleh pengguna di luar deteksi otomatis katalog.
- [ ] `src/lib/__tests__/jd-matcher.test.ts` menguji pencocokan JD non-tech (misal *Financial Modeling*, *Recruitment*, *SEO/SEM*) dan custom keywords.

**Verification:**
- [ ] Tests pass: `npm test && npx tsc --noEmit && npm run lint`
- [ ] Build succeeds: `npm run build`
- [ ] Manual check: Tempelkan JD posisi *Finance Analyst* dan *Digital Marketing* di `JdMatcherModal`, lalu pastikan kata kunci domain terdeteksi akurat.

**Dependencies:** Task 5

**Files likely touched:**
- `src/lib/jd-matcher.ts`
- `src/components/editor/JdMatcherModal.tsx`
- `src/lib/__tests__/jd-matcher.test.ts`

**Estimated scope:** Small (3 files)

---

### Task 20: AI Cover Letter / Email Lamaran Generator (`/api/ai/cover-letter`)
**Branch:** `feat/ai-cover-letter`

**Description:** Membangun endpoint dan modal generator surat lamaran (*Cover Letter*) serta body email lamaran singkat berbasis Gemini AI yang memadukan fakta dari `ResumeDocument` aktif dengan teks *Job Description*. Tetap dilindungi autentikasi Firebase, `verifySameOriginRequest`, sistem kuota harian AI (`quota.ts`), dan *factuality guardrails* ketat agar draf surat tidak pernah mengklaim pengalaman yang tidak ada di CV.

**Acceptance criteria:**
- [ ] `src/lib/ai/cover-letter.ts` dan `src/app/api/ai/cover-letter/route.ts` memvalidasi input via Zod, mengecek `auth-guard` + `executeWithAiQuota`, serta menghasilkan variasi formal surat lamaran & email singkat (`id` / `en`) via `Output.object`.
- [ ] Guardrail otomatis mendeteksi angka/metrik baru yang tidak muncul di fakta CV (`inventedMetricsDetected`) dan menampilkan label peringatan peninjauan di UI.
- [ ] `src/components/editor/CoverLetterModal.tsx` memungkinkan edit teks hasil draf, salin ke clipboard dalam 1 klik, dan ekspor PDF ringkas dengan header kontak yang selaras dengan CV aktif.

**Verification:**
- [ ] Tests pass: `npm test && npx tsc --noEmit && npm run lint`
- [ ] Build succeeds: `npm run build`
- [ ] Manual check: Login, masukkan teks JD di `CoverLetterModal`, generate draf email lamaran berbahasa Indonesia, tinjau keakuratan fakta CV, dan salin teks.

**Dependencies:** Task 7, Task 9

**Files likely touched:**
- `src/lib/ai/cover-letter.ts`
- `src/app/api/ai/cover-letter/route.ts`
- `src/components/editor/CoverLetterModal.tsx`
- `src/components/editor/EditorTopBar.tsx`
- `src/lib/__tests__/ai-cover-letter.test.ts`

**Estimated scope:** Medium (4-5 files)

---

### Task 21: AI Tailoring Advisor per Lowongan (`/api/ai/tailor-advisor`)
**Branch:** `feat/ai-tailor-advisor`

**Description:** Menghubungkan kemampuan *Master Profile* (`isVisible` pada item/bullet & `sectionOrder`) dengan analisis kecerdasan AI terhadap *Job Description*. Ketika pengguna menempelkan JD, advisor menyarankan item/bullet mana yang sebaiknya dinyalakan atau disembunyikan serta urutan section paling relevan untuk lowongan tersebut, dengan pratinjau perubahan yang hanya diterapkan setelah konfirmasi eksplisit pengguna.

**Acceptance criteria:**
- [ ] `src/lib/ai/tailor-advisor.ts` dan `src/app/api/ai/tailor-advisor/route.ts` menerima ringkasan struktur item `ResumeDocument` (beserta ID item/bullet) + teks JD dan mengembalikan daftar rekomendasi `show` / `hide` / `reorder` beserta alasan singkat.
- [ ] UI di `JdMatcherModal.tsx` menampilkan kartu rekomendasi tailoring AI dengan tombol **"Terapkan Pilihan"** yang mengubah visibilitas/urutan lewat action `useResumeStore` (dapat di-Undo `Ctrl+Z`).
- [ ] Unit test memverifikasi validasi ID item agar respons AI tidak pernah merujuk ID fiktif atau memodifikasi teks isi CV secara diam-diam.

**Verification:**
- [ ] Tests pass: `npm test && npx tsc --noEmit && npm run lint`
- [ ] Build succeeds: `npm run build`
- [ ] Manual check: Jalankan AI Tailoring Advisor dengan JD spesifik pada CV yang memiliki 4+ proyek/pengalaman, tinjau rekomendasi hide/show, lalu klik terapkan dan verifikasi Undo bekerja.

**Dependencies:** Task 5, Task 7, Task 9

**Files likely touched:**
- `src/lib/ai/tailor-advisor.ts`
- `src/app/api/ai/tailor-advisor/route.ts`
- `src/components/editor/JdMatcherModal.tsx`
- `src/lib/__tests__/ai-tailor-advisor.test.ts`

**Estimated scope:** Medium (4 files)

---

### Task 22: Click-to-Jump (Live Preview ↔ Form Editor) & One-Page Fit Helper
**Branch:** `feat/preview-jump-fit-helper`

**Description:** Meningkatkan kecepatan navigasi dan pengendalian jumlah halaman pada CV panjang. Pengguna dapat mengklik *section* atau item di Live Preview untuk langsung membuka dan menggulir panel editor ke input terkait, serta memanfaatkan asisten deterministik *One-Page Fit Helper* ketika CV meluber tipis ke halaman berikutnya guna mengetahui bullet mana yang melewati 2 baris atau item mana yang memakan ruang berlebih.

**Acceptance criteria:**
- [ ] `ResumeHtmlRenderer.tsx` menerima callback opsional `onSelectTarget(sectionKey, itemId?)` (hanya aktif di `/editor`, tetap non-interaktif pada thumbnail `/dashboard`, `/templates`, dan `/share`).
- [ ] Mengklik section/item di `PreviewPanel.tsx` otomatis mengaktifkan section di `EditorPanel.tsx`, membuka kartu item bila terlipat, dan memberi sorotan fokus sementara (`ui-focus`).
- [ ] `src/lib/page-fit-helper.ts` menghitung daftar kandidat penyesuaian (bullet terpanjang > 2 baris, kepadatan spasi, item paling tua) saat terjadi *page overflow*, lengkap dengan tombol aksi cepat dan unit test.

**Verification:**
- [ ] Tests pass: `npm test && npx tsc --noEmit && npm run lint`
- [ ] Build succeeds: `npm run build`
- [ ] Manual check: Klik item pengalaman ke-2 di Live Preview dan pastikan form editor menggulir ke item tersebut; tambahkan teks hingga meluber 3 baris ke halaman 2 lalu cek saran *One-Page Fit Helper*.

**Dependencies:** Task 1

**Files likely touched:**
- `src/lib/page-fit-helper.ts`
- `src/components/preview/ResumeHtmlRenderer.tsx`
- `src/components/preview/PreviewPanel.tsx`
- `src/components/editor/EditorPanel.tsx`
- `src/lib/__tests__/page-fit-helper.test.ts`

**Estimated scope:** Medium (4-5 files)

---

### Task 23: Command Palette (`Cmd/Ctrl + K`) untuk Navigasi & Aksi Cepat Editor
**Branch:** `feat/command-palette`

**Description:** Menghadirkan *Command Palette* aksesibel berbasis keyboard (`Cmd/Ctrl + K`) di `/editor` untuk melengkapi konsep workspace bergaya IDE. Pengguna dapat mencari dan mengeksekusi aksi cepat—seperti berpindah dokumen CV, melompat ke *section*, mengganti tema Light/Dark, menyalakan mode ATS X-Ray, membuka ATS Checker / JD Matcher / Cover Letter, atau mengunduh PDF/LaTeX—tanpa melepas tangan dari keyboard.

**Acceptance criteria:**
- [ ] `src/components/editor/CommandPaletteModal.tsx` terbuka dengan shortcut `Cmd/Ctrl + K`, mendukung navigasi panah atas/bawah, `Enter` untuk eksekusi, dan `Escape` untuk menutup (serta atribut ARIA dialog/listbox aksesibel).
- [ ] Daftar perintah mencakup navigasi dokumen aktif di `useResumeStore`, lompat ke seluruh section (termasuk *Custom Sections*), toggle sidebar File Tree, mode Preview/ATS X-Ray, dan aksi ekspor.
- [ ] Shortcut tidak membajak input jika browser sedang memproses IME composition dan tetap aman bagi pengguna screen reader.

**Verification:**
- [ ] Tests pass: `npm test && npx tsc --noEmit && npm run lint`
- [ ] Build succeeds: `npm run build`
- [ ] Manual check: Tekan `Cmd/Ctrl + K` di `/editor`, ketik `"xray"` atau nama dokumen CV lain, tekan `Enter`, dan pastikan aksi langsung berjalan.

**Dependencies:** Task 6, Task 22

**Files likely touched:**
- `src/components/editor/CommandPaletteModal.tsx`
- `src/components/editor/EditorTopBar.tsx`
- `src/app/editor/page.tsx`

**Estimated scope:** Small (3 files)

---

## Checkpoint 5: After Tasks 17–23 (Phase 4 Complete)
- [ ] Seluruh unit test lulus (`npm test`), tipe & lint bersih (`npx tsc --noEmit && npm run lint`), dan build production sukses (`npm run build`)
- [ ] Fitur AI baru (`Cover Letter` & `Tailor Advisor`) mematuhi *factuality guardrails*, auth guard, dan kuota harian tanpa merusak *Guest Mode*
- [ ] Format `**teks**` terender konsisten di HTML Preview, `@react-pdf/renderer`, dan `pdflatex` dengan teks PDF tetap 100% *selectable* & bebas artefak ATS
- [ ] Review akhir UX keyboard (`Cmd/Ctrl + K`, Click-to-Jump, Action Verb Library) serta kepatuhan tema *Warm Forest Sage* Light & Dark Mode
