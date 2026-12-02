# Issue — Task 12: Halaman Pengaturan Akun, Ekspor Massal & Hapus Akun Permanen (`/settings`)

| Atribut | Detail |
| :--- | :--- |
| **Task Referensi** | Task 12 (`tasks/todo.md` — Phase 3B) |
| **Branch Git** | `feat/settings-page` *(buat dari `main` terbaru)* |
| **Status** | Implemented (`feat/settings-page`) |
| **Target Pembaca** | Junior Developer (panduan langkah demi langkah lengkap) |
| **Dokumen Terkait** | `tasks/todo.md`, `agents-md/DESIGN.md`, `agents-md/brand-guideline.md`, `CONTRIBUTING.md`, `firestore.rules` |

---

## 1. Tujuan & Gambaran Fitur

Membangun halaman **`/settings`** sebagai pusat pengelolaan preferensi tampilan, cadangan (*backup*) seluruh data CV, informasi privasi, dan penghapusan akun beserta data Cloud Firestore secara permanen.

### Siapa yang Bisa Membuka `/settings`?
Halaman ini **harus bisa dibuka oleh semua pengguna** (baik **Guest Mode** maupun **pengguna yang sudah login**) — **jangan** melakukan *redirect* paksa ke halaman lain jika pengguna belum login:

| Seksi di `/settings` | Saat Guest Mode (Belum Login) | Saat Sudah Login (Cloud Mode) |
| :--- | :--- | :--- |
| **1. Akun & Status Cloud** | Menampilkan info *Guest Mode* + tombol **"Masuk / Daftar"** (membuka `AuthModal`). | Menampilkan Avatar inisial, Nama, Email, Provider login (`Google` / `Email & Password`), status sync Firestore + tombol **"Sinkronkan Sekarang"** & **"Keluar"**. |
| **2. Tampilan & Asisten Foldy** | Aktif penuh: Tema Light/Dark, Mode Foldy (`Penuh` / `Tenang` / `Sembunyikan`), dan tombol **"Reset Progres Foldy"**. | Aktif penuh (sama). |
| **3. Cadangan Data & Privasi** | Aktif penuh: **Export Semua CV (`.json`)**, **Import Backup (`.json`)**, ringkasan cara penyimpanan data, dan **"Hapus Data Sesi Lokal"**. | Aktif penuh (sama; *Export Semua CV* mengunduh seluruh CV di workspace aktif yang tersinkron). |
| **4. Zona Berbahaya** | Tidak menampilkan tombol hapus akun cloud (cukup tombol *Hapus Data Sesi Lokal* di seksi 3). | Menampilkan kartu merah lembut (**Zona Berbahaya**) dengan tombol **"Hapus Akun & Data Cloud Permanen"** yang membuka dialog konfirmasi + *re-authentication*. |

---

## 2. Peta File (*File Map*)

Gunakan daftar ini agar kamu tahu persis file mana yang **dibuat baru**, **diedit**, dan **tidak perlu disentuh**.

### A. File Baru (*CREATE*)
| File | Tanggung Jawab |
| :--- | :--- |
| `src/lib/settings-backup.ts` | Fungsi murni (*pure functions*) untuk membentuk bundel JSON seluruh CV (`buildAllResumesBackupJson`), validasi & parsing saat import bundel/single CV (`parseBackupBundleJson` memakai Zod), dan helper unduh file `.json`. |
| `src/components/settings/DeleteAccountDialog.tsx` | Modal `<dialog className="craftfolio-dialog">` konfirmasi penghapusan akun permanen + alur *re-authentication* (Google popup atau input password untuk akun Email/Password) + input konfirmasi ketik `HAPUS`. |
| `src/app/settings/page.tsx` | Halaman utama `/settings` lengkap dengan `<CloudSyncManager />`, header konsisten seperti `/dashboard`, dan 4 seksi kartu rapi. |
| `src/lib/__tests__/settings-backup.test.ts` | Unit test Vitest untuk backup/restore JSON, fungsi `chunkArray` batch delete Firestore, `resetFoldyPrefs()`, dan mapping error auth (`auth/requires-recent-login`, `auth/user-mismatch`). |

### B. File yang Dimodifikasi (*EDIT*)
| File | Perubahan yang Dilakukan |
| :--- | :--- |
| `src/lib/foldy-prefs.ts` | Menambahkan export `resetFoldyPrefs()` untuk mereset preferensi & milestone Foldy ke `DEFAULT_FOLDY_PREFS`. |
| `src/store/types.ts` | Menambahkan signature action `importBackupDocuments` pada `DocumentSliceActions`. |
| `src/store/slices/document-slice.ts` | Mengimplementasikan `importBackupDocuments(docs: ResumeDocument[]): number` untuk memasukkan banyak CV sekaligus dari file backup bundel tanpa menimpa CV lama. |
| `src/lib/firebase/auth.ts` | Menambahkan `getCurrentUserAuthProviders()`, `reauthenticateWithGoogle()`, `reauthenticateWithPassword(password)`, `deleteCurrentAuthAccount()`, serta mapping error `auth/requires-recent-login` & `auth/user-mismatch` di `mapFirebaseAuthError`. |
| `src/lib/firebase/firestore-sync.ts` | Menambahkan helper murni `chunkArray<T>(items, size)` dan `deleteAllUserCloudData(uid)` untuk menghapus seluruh subkoleksi `versions`, `resumes`, dan dokumen `users/{uid}` dengan aman (chunked batch ≤ 450 ops). |
| `src/components/editor/EditorTopBar.tsx` | Menambahkan menu link **`Pengaturan`** (`/settings`, ikon `Settings`) di menu overflow (`⋯`) untuk semua user dan di dropdown akun user saat login. |
| `src/app/dashboard/page.tsx` | Menambahkan link tombol **`Pengaturan`** (`/settings`, ikon `Settings`) di top header kanan. |

### C. File yang TIDAK Perlu Diubah (*DO NOT TOUCH*)
* **`firestore.rules`** — **Sudah lengkap!** Aturan `allow delete: if isOwner(userId);` sudah tersedia pada `users/{userId}` (baris 314), `users/{userId}/resumes/{resumeId}` (baris 324), dan `users/{userId}/resumes/{resumeId}/versions/{versionId}` (baris 335).
* **`src/components/auth/CloudSyncManager.tsx`** — Tidak perlu diubah, asalkan urutan langkah hapus akun pada Bagian 3 diikuti persis.

---

## 3. Peringatan Jebakan Umum (*Gotchas* — WAJIB BACA Sebelum Ngoding!)

Bacalah 5 poin ini dengan teliti agar tidak terkena bug tersembunyi:

1. **Urutan Hapus Akun WAJIB Benar (Jangan Terbalik!):**
   * **SALAH jika hapus Firestore dulu baru `deleteUser` tanpa re-auth:** Jika sesi login user sudah lama (> 5 menit), Firebase akan menolak `deleteUser` dengan error `auth/requires-recent-login`. Akibatnya data CV di Firestore sudah terlanjur terhapus, padahal akunnya masih aktif.
   * **SALAH jika `deleteUser` dulu baru hapus Firestore:** Begitu akun terhapus, `request.auth` langsung menjadi `null` sehingga Firestore akan menolak operasi delete dengan `permission-denied`.
   * **URUTAN YANG BENAR:**
     ```text
     (1) Re-authenticate user (Google popup / Email+Password)
           ↓
     (2) Hapus semua data Firestore: deleteAllUserCloudData(uid)
           ↓
     (3) Hapus akun Firebase Auth: deleteCurrentAuthAccount()
           ↓
     (4) Bersihkan storage lokal: clearAllResumeStorages() + resetGuestWorkspace() + resetFoldyPrefs()
           ↓
     (5) Tampilkan notifikasi sukses / arahkan ke "/"
     ```

2. **Jangan Ubah Store Zustand Sebelum `deleteCurrentAuthAccount()` Selesai:**
   * `CloudSyncManager` mendengarkan setiap perubahan pada `useResumeStore` saat user sedang login dan akan otomatis meng-upload ulang ke Firestore 1,5 detik kemudian.
   * Karena itu, **jangan** memanggil `resetGuestWorkspace()` sebelum `deleteCurrentAuthAccount()` sukses. Setelah `deleteCurrentAuthAccount()` sukses, `onAuthStateChanged` akan menerima `null` dan memutus sinkronisasi cloud dengan aman.

3. **Firestore Tidak Otomatis Menghapus Subkoleksi & Batas 500 Operasi per `writeBatch`:**
   * Menghapus dokumen `users/{uid}` saja **tidak** ikut menghapus `users/{uid}/resumes/*` dan `users/{uid}/resumes/*/versions/*`.
   * Kamu wajib mengambil semua `DocumentReference` dari `versions`, lalu `resumes`, lalu `users/{uid}`, memecahnya dengan `chunkArray(refs, 450)`, lalu melakukan `await batch.commit()` untuk setiap chunk.

4. **Wajib Pakai Token Tema `ui-*` (Bukan Hardcoded Hex):**
   * Sesuai `CONTRIBUTING.md` dan `src/app/globals.css`, **jangan** menulis `bg-white`, `bg-[#FAFAFA]`, `text-zinc-900`, atau warna hex statis di halaman `/settings`.
   * Gunakan token Tailwind v4 yang sudah tersedia:
     * Permukaan: `bg-ui-canvas`, `bg-ui-card`, `bg-ui-panel`, `bg-ui-subtle`
     * Garis: `border-ui-border`, `border-ui-divider`, `border-ui-border-strong`
     * Teks: `text-ui-text`, `text-ui-text-secondary`, `text-ui-text-muted`
     * Aksi Utama: `bg-ui-primary`, `hover:bg-ui-primary-hover`, `text-ui-link`
     * Status Sukses / Error / Warning: `bg-ui-success-bg`, `border-ui-success-border`, `text-ui-success-text`, `bg-ui-error-bg`, `border-ui-error-border`, `text-ui-error`, `text-ui-error-text`.

5. **Hindari Hydration Mismatch & Bundle Membengkak:**
   * Jangan membaca `window.localStorage` langsung di body komponen saat render awal. Pakai hook yang sudah ada: `useFoldyPrefs()`, `ColorSchemeToggle`, dan `useResumeStore((s) => s.hasHydrated)`.
   * Muat `CloudSyncManager`, `AuthModal`, dan `DeleteAccountDialog` menggunakan `next/dynamic(..., { ssr: false })` (lihat contoh di `src/app/dashboard/page.tsx` baris 44–63).
   * Panggil fungsi Firebase (`@/lib/firebase/auth` & `@/lib/firebase/firestore-sync`) memakai dynamic `await import(...)` di dalam event handler agar ukuran JS awal halaman tetap ringan.

---

## 4. Panduan Implementasi Langkah demi Langkah

### Langkah 1 — Buat Branch Baru
Pastikan mulai dari `main` terbaru:
```bash
git checkout main
git pull origin main
git checkout -b feat/settings-page
```

---

### Langkah 2 — Buat Helper Backup & Restore di `src/lib/settings-backup.ts`

Buat file baru `src/lib/settings-backup.ts`. File ini **tidak boleh** mengimpor React/Firebase agar 100% murni dan mudah di-unit test di Vitest.

**Kontrak Skema & Fungsi yang Harus Dibuat:**
```typescript
import { z } from "zod";
import { ResumeDocumentSchema, type ResumeDocument } from "@/lib/schemas/resume";

export const CRAFTFOLIO_BACKUP_FORMAT = "craftfolio-backup" as const;
export const CRAFTFOLIO_BACKUP_VERSION = 1 as const;
export const MAX_BACKUP_DOCUMENTS = 100;

export const CraftfolioBackupBundleSchema = z.object({
  format: z.literal(CRAFTFOLIO_BACKUP_FORMAT),
  schemaVersion: z.literal(CRAFTFOLIO_BACKUP_VERSION),
  exportedAt: z.string(),
  documents: z.array(ResumeDocumentSchema).max(MAX_BACKUP_DOCUMENTS),
});

export type CraftfolioBackupBundle = z.infer<typeof CraftfolioBackupBundleSchema>;

export type ParseBackupResult =
  | { ok: true; documents: ResumeDocument[]; sourceType: "bundle" | "single" }
  | { ok: false; error: string };
```

**Detail perilaku fungsi yang diekspor:**
1. `buildAllResumesBackupJson(documents: ResumeDocument[], exportedAt?: string): string`
   * Membuat objek `CraftfolioBackupBundle` dengan `format: "craftfolio-backup"`, `schemaVersion: 1`, `exportedAt: exportedAt ?? new Date().toISOString()`, dan `documents`.
   * Mengembalikan `JSON.stringify(bundle, null, 2)`.
2. `parseBackupBundleJson(rawJson: string): ParseBackupResult`
   * Parse JSON dalam `try/catch`; jika bukan JSON valid, kembalikan `{ ok: false, error: "File bukan JSON yang valid." }`.
   * Coba validasi dengan `CraftfolioBackupBundleSchema.safeParse(parsed)`:
     * Jika sukses dan `documents.length === 0`, kembalikan `{ ok: false, error: "File backup tidak berisi dokumen CV apa pun." }`.
     * Jika sukses dan ada dokumen, kembalikan `{ ok: true, documents: result.data.documents, sourceType: "bundle" }`.
   * Jika bukan bundel, coba fallback validasi 1 CV dengan `ResumeDocumentSchema.safeParse(parsed)`:
     * Jika sukses, kembalikan `{ ok: true, documents: [single.data], sourceType: "single" }`.
   * Jika keduanya gagal, kembalikan `{ ok: false, error: "Format file tidak dikenali sebagai backup CV Craftfolio." }`.
3. `downloadJsonFile(content: string, filename: string): void`
   * Helper browser-only (cek `typeof document === "undefined"`) untuk membuat `Blob([content], { type: "application/json" })`, memicu klik `<a download={filename}>`, lalu membersihkan `URL.revokeObjectURL(url)`.
4. `buildBackupFilename(date?: Date): string`
   * Mengembalikan nama file bersih, contoh: `craftfolio-backup-2026-12-01.json` (format `YYYY-MM-DD`).

---

### Langkah 3 — Tambah `resetFoldyPrefs()` di `src/lib/foldy-prefs.ts`

Buka `src/lib/foldy-prefs.ts`. Di file ini sudah ada fungsi privat `writeFoldyPrefs` (baris 70) dan konstanta `DEFAULT_FOLDY_PREFS` (baris 13).

Tambahkan fungsi export baru di bawah `recordFoldyMilestone`:
```typescript
export function resetFoldyPrefs(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(FOLDY_PREFS_STORAGE_KEY);
  } catch {
    // Ignore storage errors in restricted browsing modes
  }
  cachedRaw = null;
  cachedSnapshot = DEFAULT_FOLDY_PREFS;
  window.dispatchEvent(new Event(FOLDY_PREFS_CHANGE_EVENT));
}
```
> **Kenapa `removeItem` + set `cachedRaw = null`?** Karena `readFoldyPrefsSnapshot()` memakai cache modul `cachedRaw` dan `cachedSnapshot`. Mengatur keduanya lalu men-dispatch `FOLDY_PREFS_CHANGE_EVENT` memastikan semua komponen yang memakai `useFoldyPrefs()` langsung re-render ke nilai default (`visibility: "full"`, `hasExportedPdf: false`, `achievedMilestones: {}`).

---

### Langkah 4 — Tambah Action `importBackupDocuments` di Store Zustand

1. Buka `src/store/types.ts` dan tambahkan di `DocumentSliceActions` (sekitar baris 45):
   ```typescript
   importBackupDocuments: (docs: ResumeDocument[]) => number;
   ```
2. Buka `src/store/slices/document-slice.ts` dan tambahkan implementasinya di bawah `importResumeJson`:
   * Jika `docs.length === 0`, return `0`.
   * Untuk setiap `sourceDoc` di `docs`:
     * Buat ID baru dengan `generateId("cv")` (agar **tidak pernah menimpa** dokumen yang sedang ada di workspace).
     * Buat salinan bersih dengan `structuredClone(sourceDoc)`, set `id: newId`, `schemaVersion: 1`, `updatedAt: new Date().toISOString()`, dan hapus `userId` lama (`delete copy.userId` atau omit) agar aman saat nanti di-sync dengan `user.uid` yang aktif.
   * Tambahkan seluruh dokumen baru ke `state.documents`, tambahkan ID-nya ke `fileOrder` (`syncFileOrder`), jadikan dokumen pertama yang di-import sebagai `activeDocumentId` (dan masukkan ke `openTabIds` jika belum ada, agar tab bar tidak langsung penuh jika user meng-import 20 CV sekaligus — cukup buka 1 dokumen pertama di tab, sisanya tetap muncul rapi di File Tree & Dashboard).
   * Panggil `mutators.scheduleSaved()`.
   * Kembalikan jumlah dokumen yang berhasil dimasukkan (`importedIds.length`).

---

### Langkah 5 — Tambah Helper Re-Auth & Hapus Akun di `src/lib/firebase/auth.ts`

Buka `src/lib/firebase/auth.ts`:

1. Tambahkan import berikut dari `"firebase/auth"`:
   ```typescript
   import {
     EmailAuthProvider,
     GoogleAuthProvider,
     createUserWithEmailAndPassword,
     deleteUser,
     reauthenticateWithCredential,
     reauthenticateWithPopup,
     sendPasswordResetEmail,
     signInWithEmailAndPassword,
     signInWithPopup,
     signOut,
     updateProfile,
     type User,
   } from "firebase/auth";
   ```

2. Tambahkan 4 fungsi export baru sebelum `mapFirebaseAuthError`:
   ```typescript
   export type AuthProviderKind = "google" | "password";

   /** Mendeteksi metode login yang terhubung pada akun Firebase Auth saat ini. */
   export function getCurrentUserAuthProviders(): AuthProviderKind[] {
     const auth = getFirebaseAuth();
     const user = auth?.currentUser;
     if (!user) return [];

     const providers: AuthProviderKind[] = [];
     for (const info of user.providerData) {
       if (info.providerId === "google.com" && !providers.includes("google")) {
         providers.push("google");
       } else if (
         info.providerId === "password" &&
         !providers.includes("password")
       ) {
         providers.push("password");
       }
     }
     return providers;
   }

   /** Re-autentikasi via popup Google sebelum aksi sensitif (hapus akun). */
   export async function reauthenticateWithGoogle(): Promise<void> {
     const auth = requireAuth();
     const user = auth.currentUser;
     if (!user) {
       throw new Error("Sesi login tidak ditemukan. Silakan masuk kembali.");
     }
     const provider = new GoogleAuthProvider();
     provider.setCustomParameters({ prompt: "select_account" });
     await reauthenticateWithPopup(user, provider);
   }

   /** Re-autentikasi via Email & Password sebelum aksi sensitif (hapus akun). */
   export async function reauthenticateWithPassword(
     password: string
   ): Promise<void> {
     const auth = requireAuth();
     const user = auth.currentUser;
     if (!user || !user.email) {
       throw new Error("Akun email tidak ditemukan. Silakan masuk kembali.");
     }
     const credential = EmailAuthProvider.credential(user.email, password);
     await reauthenticateWithCredential(user, credential);
   }

   /** Menghapus akun Firebase Auth saat ini secara permanen. */
   export async function deleteCurrentAuthAccount(): Promise<void> {
     const auth = requireAuth();
     const user = auth.currentUser;
     if (!user) {
       throw new Error("Sesi login tidak ditemukan. Silakan masuk kembali.");
     }
     await deleteUser(user);
   }
   ```

3. Di dalam `switch (code)` pada `mapFirebaseAuthError(error: unknown)`, tambahkan 2 case baru:
   ```typescript
   case "auth/requires-recent-login":
     return "Demi keamanan, verifikasi ulang identitas Anda terlebih dahulu sebelum menghapus akun.";
   case "auth/user-mismatch":
     return "Akun Google yang dipilih tidak cocok dengan akun yang sedang masuk. Pilih akun yang sama.";
   ```

---

### Langkah 6 — Tambah `chunkArray` & `deleteAllUserCloudData` di `src/lib/firebase/firestore-sync.ts`

Buka `src/lib/firebase/firestore-sync.ts`.

1. Tambahkan fungsi pure helper `chunkArray` (ekspor agar bisa di-unit test):
   ```typescript
   const FIRESTORE_DELETE_BATCH_SIZE = 450;

   export function chunkArray<T>(items: T[], chunkSize: number): T[][] {
     if (chunkSize <= 0) return [items];
     const chunks: T[][] = [];
     for (let i = 0; i < items.length; i += chunkSize) {
       chunks.push(items.slice(i, i + chunkSize));
     }
     return chunks;
   }
   ```

2. Tambahkan fungsi `deleteAllUserCloudData(uid: string)` di bagian bawah file:
   ```typescript
   export async function deleteAllUserCloudData(
     uid: string
   ): Promise<{ deletedResumes: number; deletedVersions: number }> {
     const db = getFirebaseDb();
     if (!db) {
       throw new Error("Cloud Firestore belum dikonfigurasi.");
     }

     const resumesCol = collection(db, "users", uid, "resumes");
     const resumesSnap = await getDocs(resumesCol);

     const refsToDelete = [];
     let deletedVersions = 0;

     // 1. Kumpulkan semua snapshot versions di tiap resume
     for (const resumeDoc of resumesSnap.docs) {
       const versionsCol = collection(
         db,
         "users",
         uid,
         "resumes",
         resumeDoc.id,
         "versions"
       );
       const versionsSnap = await getDocs(versionsCol);
       for (const versionDoc of versionsSnap.docs) {
         refsToDelete.push(versionDoc.ref);
         deletedVersions += 1;
       }
       // 2. Kumpulkan dokumen resume-nya
       refsToDelete.push(resumeDoc.ref);
     }

     // 3. Kumpulkan dokumen metadata users/{uid}
     refsToDelete.push(doc(db, "users", uid));

     // 4. Hapus bertahap per 450 dokumen (batas Firestore writeBatch = 500)
     const chunks = chunkArray(refsToDelete, FIRESTORE_DELETE_BATCH_SIZE);
     for (const chunk of chunks) {
       const batch = writeBatch(db);
       for (const ref of chunk) {
         batch.delete(ref);
       }
       await batch.commit();
     }

     return {
       deletedResumes: resumesSnap.size,
       deletedVersions,
     };
   }
   ```
   > **Catatan:** Pastikan `type DocumentReference` diimpor dari `"firebase/firestore"` jika TypeScript meminta anotasi eksplisit pada `const refsToDelete: DocumentReference[] = [];`.

---

### Langkah 7 — Buat `DeleteAccountDialog.tsx` dan Halaman `/settings`

#### 7A. Buat `src/components/settings/DeleteAccountDialog.tsx`
Gunakan pola `<dialog className="craftfolio-dialog ...">` (native top-layer dialog yang styling animasinya sudah ada di `src/app/globals.css` baris 201–253, sama seperti `AuthModal.tsx`).

**Props:**
```typescript
interface DeleteAccountDialogProps {
  open: boolean;
  email: string | null;
  resumeCount: number;
  onClose: () => void;
  onDeleted: () => void;
}
```

**Alur UX di dalam Modal:**
1. Saat modal terbuka (`open === true`):
   * Panggil `getCurrentUserAuthProviders()` (via `await import("@/lib/firebase/auth")`) untuk mendeteksi apakah user login memakai `password`, `google`, atau keduanya.
   * Reset state input (`confirmText = ""`, `password = ""`, `error = null`, `step = "idle"`).
2. Tampilkan kotak peringatan merah lembut (`bg-ui-error-bg border border-ui-error-border text-ui-error-text`) yang menjelaskan secara jujur apa saja yang akan dihapus permanen:
   * Akun Firebase (`{email || "Akun Anda"}`)
   * Seluruh **{resumeCount} dokumen CV** beserta riwayat versinya di Cloud Firestore
   * Data cadangan sesi di browser ini (disarankan klik **Export Semua CV** dulu sebelum menghapus)
3. **Input Konfirmasi Eksplisit:**
   * Input teks: *"Ketik `HAPUS` untuk mengonfirmasi"* (tombol submit nonaktif jika `confirmText.trim().toUpperCase() !== "HAPUS"`).
   * Jika akun memiliki provider `"password"` (dan tidak memilih jalur Google): tampilkan input **Kata Sandi Saat Ini** (`type="password"`, wajib diisi).
   * Jika akun hanya memakai `"google"`: tampilkan catatan singkat *"Setelah mengklik tombol di bawah, jendela verifikasi Google akan muncul untuk memastikan identitas Anda."*
4. **Saat Submit Diklik (`handleConfirmDelete`):**
   * Set `isDeleting = true`, `error = null`.
   * Jalankan **urutan wajib** dalam `try/catch`:
     1. **Re-authenticate:**
        * Jika jalur `password`: `await reauthenticateWithPassword(password)`
        * Jika jalur `google`: `await reauthenticateWithGoogle()`
     2. **Hapus semua dokumen Cloud Firestore:**
        * Ambil `uid` dari `authUser.uid` (atau `getFirebaseAuth()?.currentUser?.uid`).
        * `await deleteAllUserCloudData(uid)`
     3. **Hapus akun Firebase Auth:**
        * `await deleteCurrentAuthAccount()`
     4. **Bersihkan storage lokal & reset state:**
        * `clearAllResumeStorages()` (dari `@/store/use-resume-store`)
        * `useResumeStore.temporal.getState().clear()`
        * `useResumeStore.getState().resetGuestWorkspace()`
        * `resetFoldyPrefs()`
     5. Panggil `onDeleted()`.
   * Di `catch (err)`: tampilkan pesan ramah menggunakan `mapFirebaseAuthError(err)` dalam kotak `bg-ui-error-bg text-ui-error-text`, lalu set `isDeleting = false` (modal jangan ditutup agar user bisa membaca error / coba lagi).
5. Saat `isDeleting === true`, nonaktifkan tombol **Batal**, tombol `×`, dan tombol `Escape` agar proses penghapusan tidak terpotong di tengah jalan.

---

#### 7B. Buat Halaman `src/app/settings/page.tsx`

Buat halaman Client Component (`"use client"`) yang tampil bersih, tenang, dan konsisten dengan `src/app/dashboard/page.tsx`:

**Layout Visual (`max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-10`):**
```text
┌──────────────────────────────────────────────────────────────────────┐
│ Header (sticky h-14 bg-ui-card border-b border-ui-border)            │
│ [Logo Craftfolio]          [Dashboard] [Buka Editor] | [ThemeToggle] │
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│ Pengaturan Akun & Privasi                                            │
│ Kelola preferensi tampilan, cadangan data CV, dan keamanan akun.     │
│                                                                      │
│ ┌──────────────────────────────────────────────────────────────────┐ │
│ │ 1. Akun & Sinkronisasi Cloud                                     │ │
│ │  - Jika Login: Avatar + Nama + Email + Badge Provider            │ │
│ │    + Status Firestore + [Sinkronkan Sekarang] + [Keluar]         │ │
│ │  - Jika Guest: Info Mode Tamu (sessionStorage) + [Masuk/Daftar]  │ │
│ └──────────────────────────────────────────────────────────────────┘ │
│                                                                      │
│ ┌──────────────────────────────────────────────────────────────────┐ │
│ │ 2. Tampilan & Asisten Foldy                                      │ │
│ │  - Tema Warna (Light / Dark) → pakai <ColorSchemeToggle /> + info│ │
│ │  - Mode Maskot Foldy (3 tombol segmented: Penuh | Tenang | Off)  │ │
│ │  - Reset Progres & Milestone Foldy → [Reset Foldy]               │ │
│ └──────────────────────────────────────────────────────────────────┘ │
│                                                                      │
│ ┌──────────────────────────────────────────────────────────────────┐ │
│ │ 3. Cadangan Data & Privasi                                       │ │
│ │  - Ringkasan jumlah CV di workspace saat ini (mis. "3 dokumen")  │ │
│ │  - [Export Semua CV (.json)]   [Import Backup (.json)]           │ │
│ │  - Banner hasil import/export (sukses hijau / error merah)       │ │
│ │  - Ringkasan Privasi (Guest vs Cloud vs AI Gemini)               │ │
│ │  - [Bersihkan Data Sesi Browser] (dengan konfirmasi 2-klik)      │ │
│ └──────────────────────────────────────────────────────────────────┘ │
│                                                                      │
│ ┌──────────────────────────────────────────────────────────────────┐ │
│ │ 4. Zona Berbahaya (tampil hanya jika authUser !== null)          │ │
│ │  Border ui-error-border + bg-ui-error-bg/40                      │ │
│ │  Hapus Akun & Seluruh Data Cloud Permanen                        │ │
│ │  [Hapus Akun Permanen] → membuka <DeleteAccountDialog />         │ │
│ └──────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────┘
```

**Detail perilaku penting di `src/app/settings/page.tsx`:**
* Pasang `<CloudSyncManager />` (via `next/dynamic(..., { ssr: false })`) tepat di dalam container terluar halaman agar status login & koleksi CV selalu tersinkron saat user membuka `/settings` langsung dari URL.
* Saat `!hasHydrated`: tampilkan skeleton sederhana (`animate-pulse` dengan `bg-ui-subtle`) agar tidak terjadi flash konten.
* **Tombol "Export Semua CV (`.json`)":**
  * Ambil daftar CV terurut memakai `syncFileOrder(fileOrder, documents).map((id) => documents[id]).filter(Boolean)`.
  * Jika `allDocs.length === 0`, nonaktifkan tombol dengan keterangan *"Belum ada CV untuk diekspor."*
  * Saat diklik: panggil `buildAllResumesBackupJson(allDocs)` dan `downloadJsonFile(json, buildBackupFilename())`, lalu tampilkan pesan sukses ringan *"Berhasil mengunduh cadangan N dokumen CV."*
* **Tombol "Import Backup (`.json`)":**
  * Membuka `<input type="file" accept="application/json,.json" className="hidden" />`.
  * Membaca teks file via `await file.text()`, memvalidasi dengan `parseBackupBundleJson(text)`.
  * Jika `ok: false`, tampilkan pesan error di kotak `bg-ui-error-bg`.
  * Jika `ok: true`, panggil `importBackupDocuments(result.documents)` dan tampilkan pesan sukses *"Berhasil mengimpor N dokumen CV ke workspace."* + link cepat **"Buka di Editor"**.
* **Tombol "Bersihkan Data Sesi Browser":**
  * Gunakan konfirmasi 2-klik aman (*"Bersihkan Data Lokal"* → *"Klik lagi untuk konfirmasi"*), hanya tersedia saat **Guest Mode** (atau beri catatan jelas bahwa pada mode login, data tetap aman di Cloud dan akan disinkronkan ulang saat login berikutnya). Untuk menghindari kebingungan saat sedang login, tombol *"Bersihkan Data Sesi Lokal"* cukup ditampilkan saat `!authUser` (Guest Mode), sedangkan saat login gunakan *"Keluar"* atau *"Hapus Akun Permanen"*.
  * Aksi saat dikonfirmasi (Guest Mode): panggil `clearAllResumeStorages()`, `useResumeStore.temporal.getState().clear()`, dan `resetGuestWorkspace()`, lalu tampilkan notifikasi sukses.
* **Setelah `DeleteAccountDialog` sukses (`onDeleted`):**
  * Tutup modal, tampilkan banner sukses di atas halaman (*"Akun dan seluruh data Cloud Anda telah dihapus secara permanen."*) atau arahkan ke `/` dengan query/toast bersih (tampilkan banner di `/settings` atau redirect `router.push("/")` — menampilkan banner sukses di `/settings` dengan tombol **"Kembali ke Beranda"** sangat jelas dan menghindari user bingung kenapa tiba-tiba terlempar!).

---

### Langkah 8 — Hubungkan Navigasi `/settings` di Editor & Dashboard

1. **`src/components/editor/EditorTopBar.tsx`:**
   * Impor ikon `Settings` dari `"lucide-react"`.
   * Di **Overflow Menu (`⋯`)** (tepat di bawah link `Galeri Template ATS`, sekitar baris 520): tambahkan `<Link href="/settings" onClick={() => setOpenMenu(null)} ...><Settings className="w-3.5 h-3.5 text-ui-text-secondary" /> Pengaturan & Privasi</Link>` (agar bisa diakses oleh Guest maupun user login).
   * Di **Dropdown Profil Akun** (tepat di bawah `Dashboard CV Saya`, sekitar baris 673): tambahkan `<Link href="/settings" onClick={() => setOpenMenu(null)} ...><Settings className="w-3.5 h-3.5 text-ui-text-secondary" /> Pengaturan & Privasi</Link>`.

2. **`src/app/dashboard/page.tsx`:**
   * Impor ikon `Settings` dari `"lucide-react"`.
   * Di top header kanan (sekitar baris 208, sebelum tombol `Keluar` dan `<ColorSchemeToggle />`): tambahkan link `<Link href="/settings" title="Pengaturan & Privasi" aria-label="Pengaturan & Privasi" className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md text-ui-text-secondary hover:text-ui-text hover:bg-ui-subtle text-[12px] font-medium transition-colors"><Settings className="w-3.5 h-3.5" aria-hidden="true" /><span className="hidden md:inline">Pengaturan</span></Link>`.

---

### Langkah 9 — Tulis Unit Test (`src/lib/__tests__/settings-backup.test.ts`)

Buat file unit test baru `src/lib/__tests__/settings-backup.test.ts` menggunakan **Vitest** untuk menguji seluruh logika inti tanpa membutuhkan koneksi Firebase asli:

1. **Test `buildAllResumesBackupJson` & `parseBackupBundleJson`:**
   * Round-trip bundel berisi 2 `ResumeDocument` valid → `parseBackupBundleJson` mengembalikan `{ ok: true, sourceType: "bundle", documents: [...] }` dengan 2 dokumen utuh.
   * Backward compatibility: mengimpor file single `ResumeDocument` (hasil *Export Backup `.json`* lama dari Editor) → `parseBackupBundleJson` mengembalikan `{ ok: true, sourceType: "single", documents: [doc] }`.
   * Bundel kosong (`documents: []`) → mengembalikan `{ ok: false, error: ... }`.
   * JSON rusak / skema tidak valid → mengembalikan `{ ok: false, error: ... }`.
2. **Test `buildBackupFilename`:**
   * Memastikan format `craftfolio-backup-YYYY-MM-DD.json`.
3. **Test `chunkArray` (dari `src/lib/firebase/firestore-sync.ts`):**
   * Array 1.000 item dengan `chunkSize = 450` terpecah menjadi 3 chunk berukuran `[450, 450, 100]`.
   * Array kosong `[]` mengembalikan `[]`.
4. **Test `mapFirebaseAuthError` (dari `src/lib/firebase/auth.ts`):**
   * `{ code: "auth/requires-recent-login" }` mengembalikan pesan Bahasa Indonesia yang menyebut verifikasi ulang.
   * `{ code: "auth/user-mismatch" }` mengembalikan pesan Bahasa Indonesia yang menyebut akun tidak cocok.
5. **Test `importBackupDocuments` di `useResumeStore`:**
   * Memastikan dokumen hasil import mendapatkan ID baru, tidak menimpa dokumen yang sudah ada, dan mengembalikan jumlah dokumen yang berhasil ditambahkan.

---

## 5. Yang TIDAK Dikerjakan (*Out of Scope*)

Agar fokus dan ukuran PR tetap ramping:
* **TIDAK** mengubah `firestore.rules` (izin `delete` sudah lengkap dan tervalidasi).
* **TIDAK** menambahkan fitur ubah email / ubah password langsung di `/settings` (*Reset Password* sudah tersedia melalui `AuthModal`).
* **TIDAK** membuat toggle bahasa UI global (pilihan bahasa `id`/`en` tetap berlaku per dokumen CV di `/editor`).
* **TIDAK** menggunakan Firebase Admin SDK atau menambahkan endpoint `/api/*` baru; seluruh operasi Auth & Firestore tetap menggunakan Firebase Client Modular SDK.

---

## 6. Checklist Verifikasi & Definition of Done

### A. Verifikasi Otomatis (WAJIB 0 Error)
Jalankan seluruh perintah berikut sebelum commit/PR:
```bash
npm test
npx tsc --noEmit
npm run lint
npm run build
```

### B. Checklist Pengujian Manual (*Manual QA*)
- [ ] **Guest Mode:** Buka `/settings` tanpa login → halaman tampil normal (tidak redirect), tombol Tema Light/Dark berfungsi, mode Foldy (`Penuh` / `Tenang` / `Sembunyikan`) langsung memengaruhi `/editor`, dan tombol **Reset Progres Foldy** bekerja.
- [ ] **Backup & Restore JSON:** Buat 2 CV di `/editor` → buka `/settings` → klik **Export Semua CV (`.json`)** → periksa isi file `.json` → klik **Import Backup (`.json`)** → verifikasi 2 CV baru masuk ke workspace tanpa menimpa CV lama.
- [ ] **Import Single CV JSON:** Uji import file `.json` tunggal hasil ekspor dari menu `⋯` di Editor → tetap diterima oleh `/settings`.
- [ ] **Hapus Data Sesi Lokal (Guest):** Klik konfirmasi 2x → cek `/editor` kembali ke 1 CV kosong baru.
- [ ] **Hapus Akun Permanen (Email/Password):** Login dengan akun test Email/Password → buat 1 CV → buka `/settings` → coba masukkan password salah (harus muncul error ramah & CV di Firestore **tidak** terhapus) → masukkan `HAPUS` + password benar → verifikasi dokumen di Firebase Console (`users/{uid}` & `resumes/*`) dan user di Firebase Authentication benar-benar terhapus.
- [ ] **Hapus Akun Permanen (Google):** Login dengan akun test Google → uji hapus akun → jika popup Google ditutup paksa, muncul pesan error ramah dan data Firestore **tidak** terhapus; jika verifikasi Google sukses, data Firestore & akun terhapus bersih.
- [ ] **Navigasi & Dark Mode:** Verifikasi link `/settings` dapat diklik dari `EditorTopBar` (menu `⋯` dan dropdown profil) serta header `/dashboard`, lalu cek tampilan **Light Mode**, **Dark Mode**, dan **layar mobile (`375px`)**.

---

## 7. Referensi Format Commit (*Conventional Commits*)

Contoh pemecahan *atomic commit* yang rapi di branch `feat/settings-page`:
1. `feat(settings): add backup bundle helper and bulk import store action`
2. `feat(firebase): add reauthentication and permanent account deletion helpers`
3. `feat(settings): build /settings page with delete account dialog and nav links`
4. `test(settings): add unit tests for backup bundle, chunking, and auth errors`
