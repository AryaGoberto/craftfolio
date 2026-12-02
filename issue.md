# Issue — Task 13: Version History & Snapshot Restore

| Atribut | Detail |
| :--- | :--- |
| **Task Referensi** | Task 13 (`tasks/todo.md` — Phase 3B) |
| **Branch Git** | `feat/version-history` *(buat dari `main` terbaru)* |
| **Status** | Implemented (`feat/version-history`) |
| **Target Pembaca** | Junior Developer |
| **Dokumen Terkait** | `tasks/todo.md`, `firestore.rules`, `src/lib/firebase/firestore-sync.ts` |

---

## 1. Tujuan Fitur

Menambahkan fitur **Riwayat Versi (*Version History*)** di `/editor` untuk dokumen CV yang sedang aktif:
* Pengguna yang login bisa menyimpan **checkpoint manual berlabel** (mis. *"Sebelum revisi untuk Gojek"*).
* Melihat daftar versi tersimpan beserta **ringkasan perubahan** dibanding versi saat ini.
* Memulihkan (*restore*) versi lama ke editor (sistem otomatis menyimpan cadangan kondisi saat ini terlebih dahulu sebelum menimpa isi CV).
* Jika dibuka saat **Guest Mode** (`!authUser`), modal tampil normal dengan ajakan **Masuk / Daftar** untuk menyimpan riwayat versi ke Cloud (tidak crash dan tidak redirect paksa).

---

## 2. Peta File (*File Map*)

### File Baru (*CREATE*)
1. `src/lib/version-history.ts` — Fungsi murni (*pure functions*) untuk membentuk payload snapshot (`buildResumeVersionPayload`) dan menghitung ringkasan perbedaan antar 2 versi CV (`summarizeResumeDiff`).
2. `src/components/editor/VersionHistoryModal.tsx` — Modal `<dialog className="craftfolio-dialog">` berisi form simpan snapshot berlabel, daftar riwayat versi, ringkasan diff, tombol **Pulihkan**, dan tombol **Hapus**.
3. `src/lib/__tests__/version-history.test.ts` — Unit test Vitest untuk sanitasi payload snapshot, diff helper, dan action restore di store.

### File yang Dimodifikasi (*EDIT*)
1. `src/lib/firebase/firestore-sync.ts` — Menambahkan `createResumeVersionSnapshot`, `listResumeVersions`, dan `deleteResumeVersion`.
2. `src/store/types.ts` & `src/store/slices/document-slice.ts` — Menambahkan action `restoreActiveDocumentSnapshot(snapshot: ResumeDocument)`.
3. `src/components/editor/EditorTopBar.tsx` & `src/app/editor/page.tsx` — Menambahkan menu **Riwayat Versi** di overflow menu (`⋯`) dan me-render `VersionHistoryModal` via `next/dynamic(..., { ssr: false })`.

### File yang TIDAK Perlu Diubah (*DO NOT TOUCH*)
* `firestore.rules` — Aturan untuk `users/{userId}/resumes/{resumeId}/versions/{versionId}` sudah tersedia (baris 275–298 & 327–336).

---

## 3. Jebakan Penting (*Gotchas* — Wajib Diperhatikan)

1. **Parent Resume Harus Ada di Firestore Sebelum Simpan Version:**
   Di `firestore.rules` (baris 330), `create` pada `versions/{versionId}` memeriksa `existsAfter(.../resumes/$(resumeId))`. Jika user baru buat CV lalu langsung klik *Simpan Versi* sebelum auto-sync 1,5 detik selesai, Firestore akan menolak dengan `permission-denied`.
   * **Solusi:** Di `createResumeVersionSnapshot`, gunakan `writeBatch(db)` untuk menulis dokumen induk `resumes/{resumeId}` (pakai `sanitizeResumeForFirestore`) sekaligus dokumen baru `versions/{versionId}` dalam 1 batch.
2. **Validasi Ketat Field `versions` di `firestore.rules`:**
   Key yang diizinkan hanya: `id`, `resumeId`, `userId`, `createdAt`, `snapshot`, dan opsional `label` (string ≤ 200 karakter).
   * Gunakan `sanitizeResumeForFirestore(resume, uid)` untuk isi `snapshot` agar tidak ditolak rules, dan **hapus key `label`** jika kosong (`undefined`, jangan kirim `""` atau `null` jika tidak diisi, atau pastikan string ≤ 200).
   * `snapshot` bersifat *immutable* di rules (tidak boleh di-update), jadi cukup operasi **create**, **read**, dan **delete**.
3. **Jangan Timpa `id` & `createdAt` Dokumen Aktif Saat Restore:**
   Saat memulihkan snapshot ke editor, pertahankan `doc.id` dan `doc.createdAt` milik dokumen aktif saat ini, lalu update `updatedAt = new Date().toISOString()`. Gunakan `mutators.mutateActiveDoc(...)` agar fitur **Undo (`Ctrl+Z`)** tetap bekerja.
4. **Gunakan Token Tema `ui-*`:**
   Jangan gunakan warna hex statis; pakai `bg-ui-card`, `bg-ui-panel`, `border-ui-border`, `text-ui-text`, `bg-ui-primary`, dll. agar Light & Dark Mode tetap konsisten.

---

## 4. Langkah Implementasi

### Langkah 1 — Buat Branch Baru
```bash
git checkout main
git pull origin main
git checkout -b feat/version-history
```

### Langkah 2 — Buat Helper Murni di `src/lib/version-history.ts`
Buat interface dan 2 fungsi utama:
* `ResumeVersionEntry`: `{ id: string; resumeId: string; userId: string; createdAt: string; label?: string; snapshot: ResumeDocument }`
* `buildResumeVersionPayload({ versionId, uid, resume, label, createdAt })`:
  * Sanitasi `snapshot` dengan `sanitizeResumeForFirestore(resume, uid)`.
  * Pangkas `label` maksimal 200 karakter; jika kosong setelah `.trim()`, jangan sertakan key `label`.
  * Kembalikan objek lengkap `ResumeVersionEntry` yang 100% sesuai `isValidResumeVersion` di `firestore.rules`.
* `summarizeResumeDiff(currentDoc: ResumeDocument, targetDoc: ResumeDocument): string[]`:
  * Bandingkan secara sederhana dan kembalikan daftar ringkas (misal: `["Template: Classic Academic → Modern Minimalist", "Pengalaman Kerja: +1 item", "Ringkasan Profil diubah"]`). Jika identik, kembalikan `["Tidak ada perbedaan konten utama"]`.

### Langkah 3 — Tambah Operasi Firestore di `src/lib/firebase/firestore-sync.ts`
Tambahkan 3 fungsi (gunakan `withFirestoreRetry` seperti fungsi lain di file ini):
1. `createResumeVersionSnapshot(uid: string, resume: ResumeDocument, label?: string): Promise<ResumeVersionEntry>`
   * Buat `versionId = generateId("ver")` (dari `@/lib/default-resume`).
   * Pakai `writeBatch(db)` untuk `batch.set(resumeRef, sanitizeResumeForFirestore(resume, uid))` dan `batch.set(versionRef, buildResumeVersionPayload(...))`, lalu `await batch.commit()`.
2. `listResumeVersions(uid: string, resumeId: string): Promise<ResumeVersionEntry[]>`
   * Query `collection(db, "users", uid, "resumes", resumeId, "versions")` dengan `orderBy("createdAt", "desc")` dan `limit(30)`.
   * Validasi tiap `snap.data().snapshot` dengan `ResumeDocumentSchema.safeParse`; abaikan dokumen yang tidak valid.
3. `deleteResumeVersion(uid: string, resumeId: string, versionId: string): Promise<void>`
   * Panggil `deleteDoc(doc(db, "users", uid, "resumes", resumeId, "versions", versionId))`.

### Langkah 4 — Tambah Action Restore di Zustand Store
1. Di `src/store/types.ts` (`DocumentSliceActions`), tambahkan:
   ```typescript
   restoreActiveDocumentSnapshot: (snapshot: ResumeDocument) => void;
   ```
2. Di `src/store/slices/document-slice.ts`, implementasikan dengan `mutators.mutateActiveDoc((doc) => ({ ...structuredClone(snapshot), id: doc.id, userId: doc.userId, createdAt: doc.createdAt }))` (perhatikan `mutateActiveDoc` otomatis mengisi `updatedAt` dan memicu Undo stack + Cloud Sync).

### Langkah 5 — Buat `VersionHistoryModal.tsx` & Hubungkan ke Editor
1. **`src/components/editor/VersionHistoryModal.tsx`**:
   * Pakai `<dialog className="craftfolio-dialog ...">` (ikuti pola penutupan & aksesibilitas dari `AuthModal.tsx` / `DeleteAccountDialog.tsx`).
   * Jika `!authUser`: tampilkan pesan singkat bahwa riwayat versi memerlukan akun Cloud + tombol **"Masuk / Daftar"** (`onOpenAuthModal`).
   * Jika sudah login:
     * Input catatan versi (*opsional*, mis. `"Sebelum lamar Backend"`) + tombol **Simpan Versi Saat Ini**.
     * Daftar versi terurut terbaru (judul label/timestamp, badge diff dari `summarizeResumeDiff`, tombol **Pulihkan** & **Hapus**).
     * Saat klik **Pulihkan**: panggil `createResumeVersionSnapshot(uid, activeDoc, "Cadangan otomatis sebelum restore")` terlebih dahulu, lalu panggil `restoreActiveDocumentSnapshot(version.snapshot)` dan tutup modal / tampilkan notifikasi sukses.
2. **`src/components/editor/EditorTopBar.tsx` & `src/app/editor/page.tsx`**:
   * Tambah prop `onOpenVersionHistoryModal?: () => void` di `EditorTopBar` dan item menu **`Riwayat Versi`** (ikon `History` dari `lucide-react`) di overflow menu (`⋯`).
   * Di `src/app/editor/page.tsx`, muat `VersionHistoryModal` via `next/dynamic(..., { ssr: false })` dan kelola state `versionHistoryModalOpen`.

### Langkah 6 — Tulis Unit Test (`src/lib/__tests__/version-history.test.ts`)
Uji minimal skenario berikut dengan Vitest:
* `buildResumeVersionPayload` menghasilkan struktur sesuai `firestore.rules` (tanpa `label` jika kosong, `label` dipotong ≤ 200 karakter, `snapshot.userId === uid`).
* `summarizeResumeDiff` mendeteksi perubahan template, jumlah item section, dan ringkasan profil.
* `useResumeStore.getState().restoreActiveDocumentSnapshot(snapshot)` memulihkan konten CV tanpa mengubah `id` dan `createdAt` dokumen aktif, serta bisa dibatalkan dengan `useResumeStore.temporal.getState().undo()`.

---

## 5. Yang Tidak Dikerjakan (*Out of Scope*)
* **TIDAK** membuat auto-snapshot berkala per tiap ketikan (cukup snapshot manual + cadangan otomatis sebelum restore).
* **TIDAK** membuat *line-by-line text diff viewer* yang rumit; cukup ringkasan perubahan per section/config.
* **TIDAK** mengubah `firestore.rules`.

---

## 6. Checklist Verifikasi
```bash
npm test
npx tsc --noEmit
npm run lint
npm run build
```
* **Manual Check:** Login di `/editor`, buat 2 snapshot berlabel berbeda, ubah beberapa bullet & template, buka **Riwayat Versi**, klik **Pulihkan** pada snapshot pertama, lalu pastikan isi CV kembali ke versi tersebut dan cadangan otomatis kondisi sebelum restore ikut tersimpan.
