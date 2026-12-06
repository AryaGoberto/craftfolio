# Issue UX — Audit & Perbaikan Copywriting Landing Page (Anti-AI Slop)

| Atribut | Detail |
| :--- | :--- |
| **Fokus** | Audit & perbaikan microcopy/copywriting landing page (`/`) |
| **Acuan Skill** | `.agents/skills/ux-writing/SKILL.md` (*Purposeful, Concise, Conversational, Clear*) |
| **Status** | Implemented (diterapkan ke kode; verifikasi lint, unit test & build lulus) |
| **Dokumen Terkait** | `PRODUCT.md`, `DESIGN.md`, `agents-md/brand-guideline.md`, `src/lib/ats-linter.ts`, `src/components/editor/EditorTopBar.tsx` |

---

## 1. Tujuan & Standar Kualitas

Memperbaiki seluruh teks di landing page Craftfolio agar terasa **natural, manusiawi, ringkas, dan tidak berpola "AI slop" / terjemahan kaku**, selaras dengan karakter brand Craftfolio (**tenang, editorial, jujur, dan praktis** seperti Notion / iA Writer).

Acuan evaluasi berdasarkan `.agents/skills/ux-writing/SKILL.md`:
1. **Purposeful** — Fokus ke manfaat pengguna, bukan sekadar daftar fitur teknis.
2. **Concise** — Setiap kata punya tugas; target kalimat ideal 8–14 kata (hindari >25 kata per kalimat).
3. **Conversational** — Enak dibaca lisan dalam Bahasa Indonesia sehari-hari yang semi-formal, kalimat aktif, tidak telegraphic.
4. **Clear** — Istilah konsisten di seluruh halaman, minim jargon terjemahan, label tombol memakai kata kerja aktif, dan sesuai fakta fitur di kode.

---

## 2. Pola "AI Slop" & Masalah Sistemik yang Ditemukan

1. **Bahasa terjemahan kaku (*translationese*)**: frasa seperti *"untuk pelamar kerja"*, *"kotak teks rumit"*, *"tipografi rapat"*, *"tata letak linear bebas tabel"*, *"dalam hitungan detik"*, *"untuk setiap bidang"*, *"hari ini"*, *"kode markup"*, *"saklar"*, *"jendela masuk"*, dan *"Bagian halaman"*.
2. **Pengulangan klise & nada defensif**:
   - Klaim `"100%"` diulang 5 kali (metadata, reaksi Foldy, checklist ATS, Step 03, tabel perbandingan).
   - Frasa `"tanpa menulis kode"` / `"tanpa menulis kode LaTeX"` diulang 4 kali (metadata, subheadline hero, heading perbandingan, tabel baris 1).
   - Penyangkalan soal ATS palsu diulang di 3 tempat (*"skor ATS palsu"*, *"Tanpa skor palsu"*, *"bukan klaim instan '100% lolos semua ATS'"*).
3. **Format *spec-sheet* robotik (*telegraphic*)**: daftar panjang berpemisah `·` tanpa kata hubung, termasuk pada balon dialog maskot Foldy.
4. **Kalimat terlalu padat**: subjudul hero 29 kata dalam satu kalimat dan menumpuk 5 fitur sekaligus.
5. **Ketidaksesuaian fakta & inkonsistensi istilah di kode**:
   - Label link menuju `/templates` tidak konsisten: `"Buka galeri template"` (`TemplateStripSection.tsx`), `"Lihat 4 Template"` (`ComparisonAndCtaSection.tsx`), dan `"Galeri Template"` (footer).
   - `HeroWorkspacePreview.tsx` (baris 524) menyebut `"Checklist 11 aturan struktur ATS"`, sedangkan `src/lib/ats-linter.ts` (baris 62–267) menjalankan 10 pemeriksaan aturan (ditambah 1 item status ringkasan `core-structure-ok`).
   - `LandingFoldyHero.tsx` (baris 105) hanya menyebut ekspor `PDF, .tex & .json`, padahal `src/components/editor/EditorTopBar.tsx` (baris 176) dan `src/components/dashboard/CvDocumentCard.tsx` (baris 124) sudah mendukung ekspor `.docx`.

---

## 3. Peta File yang Perlu Diubah

1. `src/app/layout.tsx`
2. `src/app/page.tsx`
3. `src/components/auth/LandingAuthActions.tsx`
4. `src/components/landing/LandingMobileNav.tsx`
5. `src/components/landing/LandingFoldyHero.tsx`
6. `src/components/landing/HeroWorkspacePreview.tsx`
7. `src/components/landing/WordHighlightMoment.tsx`
8. `src/components/landing/TemplateStripSection.tsx`
9. `src/components/landing/ComparisonAndCtaSection.tsx`

---

## 4. Daftar Copywriting yang Perlu Diubah (Per File & Baris)

### 4.1 `src/app/layout.tsx`

- [x] **Baris 55 — Metadata `title`**
  - **Sekarang:** `Craftfolio: Pembuat CV ATS sekelas LaTeX untuk pelamar kerja`
  - **Masalah:** Terasa terjemahan harfiah; *"untuk pelamar kerja"* mubazir karena pembuat CV sudah pasti untuk melamar kerja.
  - **Saran Revisi:**
    - `Craftfolio — Buat CV ATS serapi LaTeX tanpa ngoding`
    - *Alternatif:* `Craftfolio — Editor CV ATS satu kolom serapi LaTeX`

- [x] **Baris 57 — Metadata `description`**
  - **Sekarang:** `Susun CV satu kolom dengan Master Profile, ATS X-Ray asli, dan PDF 100% selectable text langsung di browser tanpa menulis kode LaTeX.`
  - **Masalah:** Campur istilah Inggris (*selectable text*), klise `"100%"`, dan menumpuk nama fitur internal (*Master Profile*, *ATS X-Ray*) tanpa konteks manfaat.
  - **Saran Revisi:** `Buat CV satu kolom serapi LaTeX langsung di browser. Atur isi CV per lamaran, cek keterbacaan PDF lewat ATS X-Ray, dan unduh tanpa perlu daftar.`

---

### 4.2 `src/app/page.tsx`

- [x] **Baris 51 — Link navigasi header**
  - **Sekarang:** `Alur Kerja`
  - **Masalah:** Terlalu formal/korporat (*workflow*).
  - **Saran Revisi:** `Cara Kerja`

- [x] **Baris 79 — Hero `<h1>`**
  - **Sekarang:** `Pembuat CV ATS sekelas LaTeX untuk pelamar kerja`
  - **Masalah:** Terjemahan kaku; frasa *"untuk pelamar kerja"* tidak menambah makna (*every word must have a job*).
  - **Saran Revisi:**
    - `CV ATS serapi LaTeX, tanpa perlu ngoding.`
    - *Alternatif lebih formal:* `Buat CV ATS serapi LaTeX tanpa menulis kode.`
    - *Alternatif berbasis format:* `CV satu kolom serapi LaTeX, langsung dari browser.`

- [x] **Baris 83 — Hero subheadline `<p>`**
  - **Sekarang:** `Isi Master Profile sekali saja, impor CV lama dari PDF/DOCX jika sudah ada, sesuaikan untuk lowongan Bahasa Indonesia maupun Inggris, lalu unduh PDF satu kolom tanpa menulis kode LaTeX.`
  - **Masalah:** 29 kata dalam 1 kalimat panjang (menurunkan keterbacaan); menjejali 5 fitur sekaligus, mengulang frasa *"tanpa menulis kode LaTeX"*, dan menyebut *Master Profile* sebelum dijelaskan.
  - **Saran Revisi:** `Isi riwayat Anda sekali, impor CV lama jika sudah ada, lalu sesuaikan isinya untuk tiap lowongan. Hasilnya PDF satu kolom yang rapi dan mudah dibaca mesin ATS.`

---

### 4.3 `src/components/auth/LandingAuthActions.tsx` & `src/components/landing/LandingMobileNav.tsx`

- [x] **`LandingAuthActions.tsx` Baris 25 — Status loading modal auth**
  - **Sekarang:** `Memuat jendela masuk...`
  - **Masalah:** *"Jendela masuk"* terjemahan kaku dari *sign-in window*.
  - **Saran Revisi:** `Menyiapkan formulir masuk...` *(atau `Membuka halaman masuk...`)*

- [x] **`LandingAuthActions.tsx` Baris 102 — Tooltip tombol keluar**
  - **Sekarang:** `title="Keluar (Sign Out)"`
  - **Masalah:** Campur bahasa yang tidak perlu; `aria-label` di baris 103 hanya `"Keluar"`.
  - **Saran Revisi:** `Keluar dari akun` (seragamkan untuk `title` dan `aria-label`).

- [x] **`LandingMobileNav.tsx` Baris 10 — Menu navigasi mobile**
  - **Sekarang:** `Alur Kerja`
  - **Masalah:** Sama dengan header desktop.
  - **Saran Revisi:** `Cara Kerja`

- [x] **`LandingMobileNav.tsx` Baris 125 — Tombol login mobile**
  - **Sekarang:** `Masuk / Sinkronisasi Cloud`
  - **Masalah:** Panjang dan menggabungkan dua aksi dengan garis miring; di desktop hanya `"Masuk"`.
  - **Saran Revisi:** `Masuk untuk sinkronisasi` *(atau samakan `Masuk`)*

- [x] **`LandingMobileNav.tsx` Baris 131 — Label pengubah tema**
  - **Sekarang:** `Tema Tampilan`
  - **Masalah:** Agak bertele-tele.
  - **Saran Revisi:** `Tampilan` *(atau `Mode warna`)*

---

### 4.4 `src/components/landing/LandingFoldyHero.tsx`

- [x] **Baris 58 — Tombol CTA utama Hero**
  - **Sekarang:** `Buka Editor`
  - **Masalah:** Cocok di navbar yang sempit, tetapi sebagai CTA utama Hero kurang mengundang dan berorientasi sistem (*system-oriented*) dibanding tujuan pengguna (*Purposeful*).
  - **Saran Revisi:** `Mulai Buat CV` *(atau `Buat CV Sekarang` — tetap 3 kata, biarkan tombol navbar tetap `Buka Editor`).*

- [x] **Baris 16–31 — 4 teks reaksi Foldy (`HERO_REACTIONS`)**
  - **Sekarang:**
    1. `1 kolom linear · teks PDF 100% bisa disalin`
    2. `Sembunyikan item per lowongan tanpa hapus data asli`
    3. `Cocokkan kata kunci lowongan langsung di browser`
    4. `Tersimpan otomatis di perangkat · sinkronisasi Cloud opsional`
  - **Masalah:** Poin 1 & 4 ditulis bergaya *spec-sheet* berpemisah `·`, bukan ucapan maskot yang hangat dan *conversational*; poin 2 masih memakai kata *"item"*.
  - **Saran Revisi:**
    1. `Format satu kolom lurus, teks PDF bisa diblok dan disalin.`
    2. `Sembunyikan pengalaman yang tidak relevan tanpa menghapus aslinya.`
    3. `Cek kecocokan kata kunci lowongan langsung di browser.`
    4. `Draf otomatis tersimpan di browser; simpan ke Cloud kalau mau.`

- [x] **Baris 98 — Teks aksesibilitas (`sr-only`) tombol Foldy**
  - **Sekarang:** ` (Klik untuk lihat keunggulan berikutnya)`
  - **Masalah:** Kata *"keunggulan"* terasa seperti brosur promosi dan memakai tanda kurung di `sr-only`.
  - **Saran Revisi:** `, lihat tips berikutnya`

- [x] **Baris 105 — Baris kepercayaan di bawah CTA**
  - **Sekarang:** `Gratis · Tanpa wajib buat akun · Format Indonesia & Inggris · Impor PDF/DOCX · Ekspor PDF, .tex & .json`
  - **Masalah:** Terlalu *telegraphic* (5 frasa dipisah `·`), ada dua kata negatif beruntun (*Tanpa wajib*), dan belum mencantumkan ekspor `.docx`.
  - **Saran Revisi:** `Gratis dan bisa langsung dipakai tanpa akun. Mendukung impor PDF/DOCX, bahasa Indonesia & Inggris, serta ekspor ke PDF, DOCX, .tex, dan JSON.`

---

### 4.5 `src/components/landing/HeroWorkspacePreview.tsx`

- [x] **Baris 24 — Label tab ke-4 (`TABS`)**
  - **Sekarang:** `4 Template`
  - **Masalah:** 3 tab lainnya memakai nama fitur (`Master Profile`, `ATS X-Ray`, `JD Matcher`), hanya tab ini yang menyisipkan angka.
  - **Saran Revisi:** `Template` *(atau `Pilih Template`)*

- [x] **Baris 28–32 — Daftar checklist ATS (`ATS_CHECKS`)**
  - **Sekarang:**
    - Baris 28: `Alur baca satu kolom linear`
    - Baris 29: `Teks PDF 100% bisa disalin (bukan gambar)`
    - Baris 31: `Tanpa tabel layout atau grafik batang`
    - Baris 32: `Kepadatan pas 1 halaman A4`
  - **Masalah:** *"Alur baca... linear"*, *"100%"*, *"tabel layout"*, dan *"Kepadatan"* terasa kaku dan berbau terjemahan.
  - **Saran Revisi:**
    - Baris 28: `Susunan satu kolom berurutan`
    - Baris 29: `Teks PDF bisa diblok dan disalin`
    - Baris 31: `Tanpa tabel atau grafik skill`
    - Baris 32: `Muat rapi dalam 1 halaman A4`

- [x] **Baris 343 — Petunjuk di tab Template**
  - **Sekarang:** `Klik salah satu template untuk langsung menerapkannya pada pratinjau CV di tab Master Profile.`
  - **Masalah:** Birokratis dan agak panjang (*"menerapkannya pada pratinjau CV di tab..."*).
  - **Saran Revisi:** `Pilih template untuk langsung melihat pratinjaunya.`

- [x] **Baris 434 — Header panel kontrol kiri (`master` tab)**
  - **Sekarang:** `Kontrol visibilitas per lamaran`
  - **Masalah:** Istilah teknis *software engineering* (*visibility control*).
  - **Saran Revisi:** `Atur isi CV untuk lamaran ini`

- [x] **Baris 490–492 — Subjudul tombol toggle item**
  - **Sekarang:** `Tampil di CV — klik untuk sembunyikan` / `Tersembunyi — klik untuk tampilkan di CV`
  - **Masalah:** Memakai em-dash dan *"klik untuk..."* yang kurang ringkas.
  - **Saran Revisi:** `Ditampilkan di CV · Sembunyikan` / `Disembunyikan · Tampilkan di CV`

- [x] **Baris 524 & 527 — Header tab ATS X-Ray**
  - **Sekarang:** `Checklist 11 aturan struktur ATS` · `Tanpa skor palsu`
  - **Masalah:** Angka `11` tidak persis sama dengan 10 aturan di `src/lib/ats-linter.ts`; *"Tanpa skor palsu"* terdengar defensif.
  - **Saran Revisi:** `Pemeriksaan struktur ATS` · `Cek aturan nyata, bukan tebakan`

- [x] **Baris 552 & 579 — Header & subcard tab JD Matcher**
  - **Sekarang:** `Pemetaan kata kunci lowongan` · `Ditemukan di Master Profile (tersembunyi)`
  - **Masalah:** *"Pemetaan"* terasa kaku (*keyword mapping*).
  - **Saran Revisi:** `Kecocokan kata kunci lowongan` · `Ada di Master Profile (sedang disembunyikan)`

- [x] **Baris 604 — Catatan kaki panel kontrol**
  - **Sekarang:** `A4 · 210 × 297 mm · Diproses 100% di browser`
  - **Masalah:** Mengulang kata `"100%"`.
  - **Saran Revisi:** `A4 (210 × 297 mm) · Diproses langsung di browser`

- [x] **Baris 613 — Baris komentar di panel kanan ATS X-Ray**
  - **Sekarang:** `# Urutan baca linear dari file PDF asli (ATS X-Ray)`
  - **Masalah:** *"Urutan baca linear"* terlalu teknis bagi pelamar non-teknis.
  - **Saran Revisi:** `# Urutan teks yang dibaca mesin dari file PDF (ATS X-Ray)`

---

### 4.6 `src/components/landing/WordHighlightMoment.tsx`

- [x] **Baris 10–40 — Kalimat scroll word-highlight (`STATEMENT_WORDS`)** *(paling terasa AI slop)*
  - **Sekarang:** `CV yang baik tidak butuh kotak teks rumit atau skor ATS palsu. Struktur satu kolom, tipografi rapat, dan urutan baca linear memastikan rekruter dan mesin membaca hal yang sama.`
  - **Masalah:** Pola retorika klise AI (*"X yang baik tidak butuh A atau B. [Tiga frasa] memastikan [subjek 1] dan [subjek 2] melakukan hal yang sama"*). *"Kotak teks rumit"* (*fussy text boxes*) dan *"tipografi rapat"* (*tight typography*) terasa seperti terjemahan literal dan memberi kesan sesak.
  - **Saran Revisi:** `CV yang efektif tidak perlu desain rumit atau skor ATS tebakan. Susunan satu kolom yang rapi membuat isi CV mudah dipindai oleh perekrut maupun mesin.` *(aksen hijau dapat dipasang pada frasa `satu kolom` dan `mudah dipindai`)*

- [x] **Baris 121 — Heading tersembunyi `<h2>` (`sr-only`)**
  - **Sekarang:** `Prinsip struktur CV satu kolom dan alur kerja Craftfolio`
  - **Masalah:** Terlalu panjang dan kaku untuk pembaca layar.
  - **Saran Revisi:** `Prinsip dan cara kerja Craftfolio`

- [x] **Baris 45–47 — Langkah 01**
  - **Sekarang:** `Isi Master Profile sekali` / `Simpan pendidikan, pengalaman, proyek, dan keahlian di satu formulir terstruktur tanpa menggeser margin manual.`
  - **Masalah:** *"formulir terstruktur"* terasa kaku dan sistem-sentris.
  - **Saran Revisi:** `Isi riwayat kerja sekali saja` / `Masukkan pendidikan, pengalaman, proyek, dan keahlian di satu Master Profile—tanpa repot mengatur margin manual.`

- [x] **Baris 51–53 — Langkah 02**
  - **Sekarang:** `Sesuaikan per lowongan` / `Nyalakan atau sembunyikan pengalaman dan bullet tertentu untuk tiap posisi tanpa menghapus data asli Anda.`
  - **Masalah:** *"Nyalakan"* kurang natural dipasangkan dengan *"pengalaman"*; kata *"bullet"* bisa dibuat lebih umum.
  - **Saran Revisi:** `Pilih bagian sesuai lowongan` / `Tampilkan atau sembunyikan pengalaman dan poin kerja tertentu untuk tiap lamaran tanpa menghapus data asli Anda.`

- [x] **Baris 57–59 — Langkah 03**
  - **Sekarang:** `Periksa urutan teks PDF asli` / `Periksa urutan teks asli dari file PDF Anda di ATS X-Ray sebelum mengunduh dokumen A4 yang 100% bisa diblok dan disalin.`
  - **Masalah:** Mengulang kata `"Periksa"` di judul dan isi, kalimat panjang (22 kata), serta mengulang `"100% bisa diblok dan disalin"`.
  - **Saran Revisi:** `Cek hasil baca PDF di ATS X-Ray` / `Lihat urutan teks yang terbaca dari PDF sebelum diunduh, untuk memastikan semua tulisan rapi dan bisa disalin.`

---

### 4.7 `src/components/landing/TemplateStripSection.tsx`

- [x] **Baris 79 — Heading `<h2>`**
  - **Sekarang:** `Empat template satu kolom untuk setiap bidang.`
  - **Masalah:** *"untuk setiap bidang"* adalah klise generik AI (*"for every field"*).
  - **Saran Revisi:** `Empat pilihan template satu kolom yang rapi.` *(atau `Pilih dari empat template satu kolom.`)*

- [x] **Baris 82 — Subjudul section**
  - **Sekarang:** `Semua preset memakai tata letak linear bebas tabel dan grafik batang. Ganti gaya template kapan saja tanpa mengetik ulang isi CV.`
  - **Masalah:** *"tata letak linear bebas tabel dan grafik batang"* sangat kaku; mencampur istilah `preset` dan `template`.
  - **Saran Revisi:** `Semua template disusun satu kolom tanpa tabel atau grafik skill. Anda bisa berganti gaya kapan saja tanpa mengetik ulang isi CV.`

- [x] **Baris 90 — Link kanan header**
  - **Sekarang:** `Buka galeri template`
  - **Masalah:** Tidak seragam dengan CTA penutup (`Lihat 4 Template`).
  - **Saran Revisi:** `Lihat semua template` *(seragamkan dengan CTA bawah)*.

- [x] **Baris 11 — Deskripsi *Classic Academic***
  - **Sekarang:** `Header small-caps dengan garis tipis penuh untuk pengalaman riset dan rekayasa perangkat lunak.`
  - **Masalah:** *"rekayasa perangkat lunak"* terasa terjemahan textbook; *"garis tipis penuh"* kurang menjelaskan manfaat praktis.
  - **Saran Revisi:** `Gaya akademik ala LaTeX dengan garis pemisah bersih, cocok untuk posisi engineering, IT, dan riset.`

- [x] **Baris 25 — Deskripsi *Modern Minimalist***
  - **Sekarang:** `Tipografi rata kiri yang bersih agar perekrut memindai pencapaian utama dalam hitungan detik.`
  - **Masalah:** *"dalam hitungan detik"* adalah klise AI marketing.
  - **Saran Revisi:** `Susunan rata kiri yang bersih agar perekrut langsung menangkap poin pengalaman Anda.`

- [x] **Baris 36 & 39 — Tag & deskripsi *Compact***
  - **Sekarang:** `Inter · Spasi hemat` / `Margin dan jarak baris rapat agar banyak proyek dan organisasi tetap muat dalam satu halaman A4.`
  - **Masalah:** *"Spasi hemat"* terasa agak janggal; kata *"rapat"* di deskripsi berisiko terkesan sesak.
  - **Saran Revisi:** `Inter · Muat lebih banyak` / `Margin dan jarak baris dibuat efisien agar banyak proyek dan organisasi tetap muat dalam satu halaman A4.`

- [x] **Baris 54 — Deskripsi *Executive Standard***
  - **Sekarang:** `Nuansa editorial serif formal dengan judul posisi yang tegas tepat di bawah nama lengkap.`
  - **Masalah:** *"Nuansa editorial..."* dan *"...yang tegas"* bernada puitis khas AI.
  - **Saran Revisi:** `Gaya serif formal yang menampilkan jabatan Anda tepat di bawah nama.`

- [x] **Baris 60 — Contoh teks CV di kartu *Executive Standard***
  - **Sekarang:** `Memimpin transformasi web & standar aksesibilitas lintas tim.`
  - **Masalah:** *"Memimpin transformasi..."* dan *"lintas tim"* termasuk buzzword CV buatan AI.
  - **Saran Revisi:** `Memimpin pengembangan web dan standar aksesibilitas di 4 tim produk.`

---

### 4.8 `src/components/landing/ComparisonAndCtaSection.tsx`

- [x] **Baris 54 — Heading `<h2>` Perbandingan**
  - **Sekarang:** `Presisi LaTeX tanpa menulis kode.`
  - **Masalah:** Mengulang frasa hero (*"tanpa menulis kode"*).
  - **Saran Revisi:** `Bedanya menyusun CV di Craftfolio.` *(atau `Rapi seperti LaTeX, semudah mengisi formulir.`)*

- [x] **Baris 57 — Subjudul Perbandingan**
  - **Sekarang:** `Bandingkan alur kerja Craftfolio dengan editor LaTeX dan alat desain umum sebelum memilih cara tercepat menyiapkan lamaran Anda.`
  - **Masalah:** Anak kalimat *"sebelum memilih cara tercepat menyiapkan lamaran Anda"* terlalu bertele-tele.
  - **Saran Revisi:** `Lihat perbandingannya dengan editor LaTeX dan aplikasi desain biasa.`

- [x] **Baris 8–36 — Isi baris tabel perbandingan (`COMPARISON_ROWS`)**
  - **Baris 8–9:** `Menyusun CV tanpa menulis kode markup` → `Formulir terstruktur`
    - **Masalah:** Orang awam tidak memakai istilah *"kode markup"*, dan *"Formulir terstruktur"* kaku.
    - **Saran Revisi:** `Buat CV tanpa menulis kode` → `Tinggal isi formulir`
  - **Baris 14 & 17:** `Tipografi rapat presisi sekelas LaTeX + ekspor .tex` *(Canva: `Atur kotak teks manual`)*
    - **Masalah:** Menumpuk 3 kata sifat (*"rapat presisi sekelas"*).
    - **Saran Revisi:** `Tipografi rapi ala LaTeX + ekspor .tex` *(Canva: `Atur posisi manual`)*
  - **Baris 20–23:** `Urutan baca PDF linear dan 100% bisa disalin` → `Ya dengan ATS X-Ray` *(Canva: `Sering terpecah atau acak`)*
    - **Masalah:** Mengulang `"100%"` dan istilah *"linear"*.
    - **Saran Revisi:** `Urutan teks PDF rapi & bisa disalin` → `Ya, dicek dengan ATS X-Ray` *(Canva: `Sering berantakan` atau `Sering terpotong/acak`)*
  - **Baris 27–28:** Craftfolio `Saklar Master Profile` · Overleaf `Komentar kode manual`
    - **Masalah:** *"Saklar"* terjemahan kaku dari *toggle/switch*; *"Komentar kode"* dapat disalahpahami sebagai komentar ulasan kode, bukan menonaktifkan baris `.tex`.
    - **Saran Revisi:** Craftfolio `Tombol tampil/sembunyi` · Overleaf `Nonaktifkan baris kode manual`
  - **Baris 32–33:** `Impor CV lama (PDF/DOCX), tanpa akun, & backup JSON` → `Lokal + Cloud opsional`
    - **Masalah:** Menggabungkan 3 hal berbeda ke 1 baris sehingga jawaban `Lokal + Cloud opsional` tidak nyambung dengan impor PDF/DOCX maupun backup JSON.
    - **Saran Revisi:** Fokuskan satu kriteria yang sejajar dengan semua kolom, misalnya: `Langsung pakai tanpa daftar & simpan lokal` → `Tersimpan di browser (Cloud opsional)` *(atau pecah fitur impor/backup jika ingin ditampilkan terpisah).*

- [x] **Baris 200 — Heading CTA Penutup**
  - **Sekarang:** `Susun CV ATS pertama Anda hari ini.`
  - **Masalah:** Penambahan *"hari ini"* di ujung kalimat CTA adalah klise AI SaaS (*"Build your first X today"*).
  - **Saran Revisi:** `Siapkan CV ATS pertama Anda.` *(atau `Mulai susun CV Anda sekarang.`)*

- [x] **Baris 203 — Deskripsi CTA Penutup**
  - **Sekarang:** `Buka editor sekarang tanpa registrasi. Simpan draf otomatis di perangkat atau masuk dengan Google dan Email kapan saja untuk sinkronisasi Cloud.`
  - **Masalah:** *"tanpa registrasi"* terasa kaku; *"Google dan Email"* semestinya memakai *"atau"* (user memilih salah satu metode) dan `"email"` huruf kecil.
  - **Saran Revisi:** `Langsung buka editor tanpa perlu buat akun. Draf otomatis tersimpan di browser, atau masuk pakai Google atau email kalau ingin sinkronisasi ke Cloud.`

- [x] **Baris 210 & 217 — Tombol CTA Penutup**
  - **Sekarang:** `Buka Editor` & `Lihat 4 Template`
  - **Saran Revisi:** `Mulai Buat CV` & `Lihat semua template` *(seragam dengan Hero dan section Template).*

- [x] **Baris 230 — Pernyataan Transparansi Footer**
  - **Sekarang:** `Berfokus pada struktur CV satu kolom konvensional dan PDF selectable text, bukan klaim instan “100% lolos semua ATS”.`
  - **Masalah:** Kalimat pasif tanpa subjek, memakai kata *"konvensional"*, mencampur istilah Inggris (*selectable text*), dan bernada defensif.
  - **Saran Revisi:** `Craftfolio membantu Anda membuat CV satu kolom dengan teks PDF yang mudah dibaca mesin—tanpa janji palsu “pasti lolos ATS”.`

- [x] **Baris 272 & 288 — Judul kolom & tautan navigasi footer** (`Bagian halaman` → `Di Halaman Ini`, `Alur Kerja` → `Cara Kerja`)
  - **Sekarang:** `Bagian halaman`
  - **Masalah:** Terasa seperti terjemahan *"Page sections"*.
  - **Saran Revisi:** `Di Halaman Ini` *(atau `Navigasi`)*

---

## 5. Yang Tidak Dikerjakan (*Out of Scope* Audit Ini)

- **TIDAK** mengubah copy halaman internal aplikasi (`/editor`, `/dashboard`, `/templates`, `/settings`) di issue ini—hanya fokus pada landing page (`/`).
- **TIDAK** mengubah kode komponen sebelum daftar revisi di atas disetujui.

---

## 6. Checklist Implementasi (Saat Issue Dikerjakan)

- [x] Finalisasi pilihan kalimat di bagian 4 bersama pemilik produk.
- [x] Terapkan perubahan copy pada 9 file yang terdaftar di bagian 3.
- [ ] Pastikan tidak ada layout atau lebar container (`max-w-[...ch]`, `min-h-...`) yang patah pada viewport mobile (`375px`) dan desktop (`1280px`). *(perlu dicek visual di browser)*
- [x] Jalankan `npm run lint`, `npm run build`, dan test suite yang relevan setelah perubahan diterapkan.
