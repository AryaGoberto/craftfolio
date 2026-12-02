# Idea Refinement: Smart Guided Inputs, 1-Click CV Translation & LinkedIn Import

- **Tanggal:** 2 Desember 2026
- **Metode:** `idea-refine` (Divergent Expansion → Stress-Test & Critique → Convergent MVP)
- **Status:** Refined & Disepakati — Siap Masuk Perencanaan / Implementasi (`tasks/todo.md`)
- **Konteks Codebase:** `BasicsForm.tsx`, `SectionForms.tsx`, `FileTreeSidebar.tsx`, `CvImportModal.tsx`, `ats-linter.ts`, `quota.ts`

---

## 1. Problem Statement (*How Might We*)

> **How might we** menjaga data CV pengguna tetap rapi, konsisten secara format ATS, dan siap melamar ke perusahaan lokal maupun internasional dalam hitungan detik — **tanpa** membuat form terasa kaku/menghalangi kasus nyata (seperti nomor internasional, posisi *Remote*, atau tahun pendidikan), serta **tanpa** melanggar batas keamanan/biaya scraping pihak ketiga?

### Siapa Target Utamanya (*Jobs to Be Done*)?
1. **Fresh Graduate & Pelamar Aktif di Indonesia:** Sering tidak sadar menulis format tidak seragam (`"makassar"` saja tanpa provinsi, `"Januari 2024"` dicampur `"02/2023"`, atau typo email `@gmial.com`) yang menurunkan kerapian CV dan memicu warning di `ats-linter.ts`.
2. **Pelamar Bilingual (Perusahaan Nasional & Multinasional/Remote):** Punya 1 CV utama tetapi butuh versi Bahasa Indonesia dan Bahasa Inggris secara cepat tanpa menerjemahkan puluhan *bullet point* satu per satu.
3. **Pengguna yang Sudah Punya Profil LinkedIn Lengkap:** Malas mengetik ulang pengalaman kerja dan sertifikasi dari nol saat pertama kali mencoba Craftfolio.

---

## 2. Evaluasi Jujur & Penyempurnaan per Ide (*Pushback & Sharpening*)

Sebagai *thinking partner*, beberapa ide mentah perlu dipertajam agar tidak menjadi bumerang UX di dunia nyata:

### 2.1 Input Nomor Telepon (`BasicsForm.tsx`)
* **Ide Awal:** Hanya bisa input angka, tidak bisa huruf sama sekali.
* **Kritik / Jebakan UX:** Jika **murni hanya karakter `0–9`**, pengguna tidak bisa mengetik tanda `+`, spasi, atau `-` (padahal standar ATS & placeholder Craftfolio saat ini adalah `+62 812-3456-7890`). Nomor `081234567890` tanpa pemisah lebih sulit dibaca mata HRD.
* **Versi Lebih Tajam:**
  * Gunakan `type="tel"` + `inputMode="numeric"` (memunculkan *numpad* di HP).
  * **Blokir instan semua huruf & simbol aneh** saat diketik maupun di-*paste*, namun izinkan karakter telepon valid (`0–9`, `+` di awal, spasi, `-`) **atau** sediakan selector kode negara ringkas (`+62` default, tetap bisa diganti negara lain) dengan *auto-formatting* rapi saat mengetik (`81234567890` → `+62 812-3456-7890`).
  * Validasi panjang wajar: 9–15 digit angka (standar internasional E.164).

### 2.2 Validasi & Asisten Domain Email (`BasicsForm.tsx`)
* **Ide Awal:** Harus diakhiri domain email seperti `@gmail.com`, `@yahoo.com`, atau domain lainnya.
* **Kritik / Jebakan UX:**
  1. **Jangan memblokir ketikan (`onChange`)**: kalau dikunci harus ada `@domain.com` sejak huruf pertama, user tidak akan bisa mulai mengetik! Validasi wajib muncul saat selesai mengetik (`onBlur`) atau setelah jeda singkat.
  2. **Jangan membatasi daftar domain tertentu saja**: mahasiswa memakai `@ui.ac.id`, `@unhas.ac.id`, profesional memakai domain perusahaan atau domain pribadi (`.id`, `.dev`, `.co.id`).
* **Versi Lebih Tajam (*10x UX*):**
  * Validasi struktur ketat `nama@domain.tld` (tanpa spasi, minimal 2 huruf TLD, tidak berakhir titik) langsung di bawah input `BasicsForm` (tidak perlu menunggu buka modal ATS Checker).
  * **Quick Domain Chips saat mengetik `@`:** Begitu user mengetik `budi@`, muncul chip kecil yang bisa diklik/`Tab`: `@gmail.com`, `@outlook.com`, `@yahoo.com`, `@icloud.com` (tetap bebas ketik domain kampus/kantor sendiri).
  * **Typo Guard Otomatis:** Deteksi salah ketik populer (`@gmial.com`, `@gamil.com`, `@gmail.con`, `@yaho.com`) dengan tombol 1-klik *"Maksud Anda `@gmail.com`?"*.

### 2.3 Dropdown Lokasi Kota & Provinsi Indonesia (`BasicsForm.tsx` & `SectionForms.tsx`)
* **Ide Awal:** Klik muncul dropdown semua kota & provinsi di Indonesia; ketik `"makassar"` langsung muncul pilihan `"Makassar, South Sulawesi"`.
* **Kritik / Jebakan UX:**
  1. **Konsistensi Bahasa CV (`id` vs `en`):** Kalau CV berbahasa Indonesia (`doc.language === "id"`), label `"Makassar, South Sulawesi"` jadi belang (campur Inggris). Sebaliknya untuk CV Inggris, `"Makassar, Sulawesi Selatan"` kurang familier bagi rekruter global.
  2. **Pelamar Remote & Luar Negeri:** Jika input dikunci hanya 514 Kab/Kota Indonesia, pelamar kerja *Remote* atau lulusan kampus luar negeri (`Singapore`, `Kuala Lumpur`, `Melbourne`) tidak bisa mengisi lokasinya.
* **Versi Lebih Tajam:**
  * Simpan dataset statis ringan seluruh **514 Kabupaten/Kota & 38 Provinsi Indonesia** (~25 KB JSON, dimuat *lazy* saat input difokuskan — **0 biaya API, instan, jalan offline di Guest Mode**).
  * **Format Otomatis Sesuai Bahasa CV Aktif:**
    * Jika `doc.language === "id"` → `Makassar, Sulawesi Selatan`
    * Jika `doc.language === "en"` → `Makassar, South Sulawesi, Indonesia`
  * **Searchable Combobox + Opsi `Remote` + Fallback Ketik Bebas:** Menyediakan saran cepat di atas (`Remote`, `Jakarta, ...`, `Surabaya, ...`, `Makassar, ...`), mendukung pencarian nama kota maupun provinsi, namun tetap mengizinkan teks kustom bila user bekerja di luar negeri.
  * Gunakan komponen yang sama di `BasicsForm` **dan** field `location` pada Experience/Education.

### 2.4 Pemilih Bulan & Tahun (*Month–Year Picker*) (`SectionForms.tsx`)
* **Ide Awal:** Field yang butuh bulan-tahun dipilih lewat picker daripada ketik manual.
* **Kritik / Jebakan UX:**
  1. **Jangan pakai `<input type="month">` bawaan browser!** Tampilannya tidak didukung penuh di Safari Desktop/Firefox lama, format bahasanya mengikuti OS laptop (bukan bahasa CV), dan tidak punya opsi **"Hanya Tahun"** atau **"Sekarang / Present"**.
  2. Beberapa section seperti `Education`, `Awards`, atau `Projects` sering hanya butuh **Tahun saja** (`2022`), bukan selalu Bulan + Tahun.
* **Versi Lebih Tajam:**
  * Bangun komponen **`MonthYearPicker` Popover** kustom yang tenang dan cepat:
    * Pilih **Tahun** (stepper `< 2026 >` atau dropdown cepat 1980–2030) + grid **12 Bulan (`Jan`–`Des`)**.
    * Tombol opsi **"Hanya Tahun"** (menyimpan `"2024"`).
    * Khusus field `endDate` (Pengalaman/Organisasi/Pendidikan): saklar 1-klik **"Masih Berjalan (`Sekarang` / `Present`)"**.
  * **Dampak Langsung ke ATS:** Otomatis menghapus hampir 100% error rule `inconsistent-dates` di `ats-linter.ts` karena seluruh tanggal tersimpan dalam format standar yang seragam!

### 2.5 Translate Full CV (`ID ↔ EN`) dari Menu `⋮` File Tree (`FileTreeSidebar.tsx`)
* **Ide Awal:** Di titik tiga (`⋮`) File Tree ada opsi translate full CV ke Bahasa Indonesia / Inggris, otomatis menduplikasi file menjadi `cv_nama_id` / `cv_nama_eng`.
* **Kritik / Jebakan Teknis:**
  1. **Risiko AI Menerjemahkan Nama Perusahaan / Tech Stack / Mengarang Angka:** Nama PT, universitas, nama proyek, URL, istilah teknis (`React`, `PostgreSQL`, ` Scrum`), dan angka metrik (`32%`, `$50K`) **harus tetap utuh** — hanya deskripsi jabatan, ringkasan, *bullet points*, kategori keahlian, bulan/tanggal berjalan (`Sekarang` ↔ `Present`), dan heading section yang diterjemahkan.
  2. **Biaya & Kuota API Gemini:** Menerjemahkan 1 CV penuh setara ukurannya dengan `parse-cv` (~1.500–3.000 token), sehingga wajib dilindungi Auth + kuota harian di `src/lib/ai/quota.ts`.
* **Versi Lebih Tajam:**
  * Di menu `⋮` `FileTreeSidebar.tsx` (dan sekalian menu `⋮` kartu di `/dashboard`!), tampilkan aksi kontekstual cerdas:
    * Jika `doc.language === "id"` → tampilkan **"Terjemahkan ke Bahasa Inggris (Buat Salinan)"**
    * Jika `doc.language === "en"` → tampilkan **"Terjemahkan ke Bahasa Indonesia (Buat Salinan)"**
    *(Atau submenu keduanya jika user menulis isi bahasa campuran).*
  * Endpoint baru `POST /api/ai/translate-cv` menggunakan Gemini *Structured Output* yang mengembalikan terjemahan terpetakan per ID item/bullet (sehingga `id`, `isVisible`, `config`, urutan section, URL, dan email **dijamin 100% tidak rusak** secara deterministik di kode, bukan menyerahkan seluruh JSON mentah ke AI!).
  * Hasilnya langsung dibuat sebagai dokumen baru di bawah CV asli dengan suffix bersih (mis. `${judul}_id` atau `${judul}_en`), otomatis mengatur `language` target & dibuka di tab baru.

### 2.6 Ekstrak dari Isi LinkedIn ke CV (`CvImportModal.tsx`)
* **Ide Awal:** Fitur ekstrak dari isi LinkedIn ke CV.
* **Kritik Jujur (*Dealbreaker Teknis & Legal*):**
  * Jika yang dibayangkan adalah **"User tempel URL `linkedin.com/in/username` lalu server kita nge-scrape otomatis"**: **JANGAN DILAKUKAN.** LinkedIn memblokir request server tanpa login dengan CAPTCHA/authwall ketat, melanggar ToS LinkedIn, dan API pihak ketiga resmi/scraper (Proxycurl/Apify) berbayar mahal per profil.
* **Versi Lebih Tajam (100% Gratis, Legal, Anti-Blokir, & Reuse Fondasi yang Sudah Ada!):**
  * LinkedIn sudah menyediakan fitur bawaan gratis di setiap profil: klik tombol **`More / Lainnya` → `Save to PDF / Simpan ke PDF`**!
  * Kita tambahkan tab/jalur khusus **"Dari LinkedIn"** di dalam `CvImportModal.tsx` yang sudah ada, lengkap dengan:
    1. **Panduan visual 3 langkah singkat** cara mengunduh PDF profil dari LinkedIn (kurang dari 10 detik) **atau** tempel teks langsung dari halaman profil LinkedIn.
    2. **LinkedIn PDF Pre-Processor di `cv-file-extractor.ts` & Prompt Khusus di `cv-importer.ts`:** Membersihkan artefak khas PDF ekspor LinkedIn (seperti nomor halaman `"Page 1 of 3"`, durasi ganda `"1 yr 4 mos"`, dan pemisahan kolom kiri *Contact / Top Skills / Certifications* vs kolom kanan *Experience / Education*) sebelum dipetakan ke `ResumeDocument`!

---

## 3. Pengelompokan Paket Eksekusi (*Clustering & Prioritization*)

Agar tidak menjadi 1 PR raksasa yang rawan bug, keenam ide ini paling ideal dibagi menjadi **2 Paket Mandiri**:

| Paket | Cakupan Fitur | Biaya Server / AI | Kompleksitas | Nilai User (*Painkiller*) |
| :--- | :--- | :--- | :--- | :--- |
| **Paket A: Smart Guided Inputs** | 1. Phone Filter & Formatter<br>2. Email Validation + Domain Chips + Typo Guard<br>3. Searchable Lokasi Kota/Provinsi ID (`id`/`en`) + `Remote`<br>4. Custom `MonthYearPicker` + Toggle `Sekarang/Present` | **$0** (100% Client-side, bekerja penuh di Guest Mode) | Medium | **Sangat Tinggi** (mencegah salah ketik kontak & menyeragamkan format ATS setiap user) |
| **Paket B: Global & LinkedIn AI Flow** | 5. 1-Click Translate CV (`ID ↔ EN` copy di File Tree `⋮` & Dashboard)<br>6. Tab/Mode **"Import dari LinkedIn"** (PDF LinkedIn & Paste Profil) di `CvImportModal` | Bucket kuota harian `translate` terpisah (`3x/hari`) & `import` (`2x/hari`), wajib Login | Medium | **Sangat Tinggi** (fitur pembeda kuat dibanding Overleaf/Word manual) |

---

## 4. Key Assumptions to Validate

### Must Be True (*Dealbreakers*)
- [ ] **Format input terpandu tidak mengunci kasus valid:** Pelamar dengan nomor luar negeri (`+65`, `+60`), lokasi `Remote` / luar negeri, atau tanggal `"Hanya Tahun"` (`2023`) tetap bisa mengisi data tanpa terhalang validasi.
- [ ] **Terjemahan AI tidak merusak struktur atau mengarang fakta:** Hanya teks naratif yang diterjemahkan; ID item, saklar `isVisible`, urutan section, URL, nama perusahaan, dan angka metrik wajib identik 100% dengan CV sumber.
- [ ] **Import LinkedIn berjalan tanpa scraping URL:** Pengguna mudah memahami alur `More → Save to PDF` di LinkedIn dan hasil ekstraksinya lebih bersih daripada upload PDF biasa.

### Should Be True (*Important*)
- [ ] **Dataset 514 Kab/Kota Indonesia ringan:** Dimuat secara *lazy* (`import()`) sehingga tidak menambah beban *initial bundle* `/editor`.
- [ ] **Format lokasi & bulan mengikuti `doc.language`:** Mengganti bahasa dokumen atau menerjemahkan CV ikut menyesuaikan format bulan (`Agu` vs `Aug`, `Sekarang` vs `Present`) dan nama provinsi (`Sulawesi Selatan` vs `South Sulawesi`).

---

## 5. Recommended MVP Scope

### Masuk ke MVP:
1. **`PhoneInput`:** Filter karakter non-telepon saat ketik/paste, auto-rapikan awalan `08...` atau `+62...`, tetap dukung kode negara lain, validasi 9–15 digit saat `onBlur`.
2. **`EmailInput`:** Validasi domain inline saat `onBlur`, saran chip domain populer saat ketik `@`, dan deteksi typo domain umum (`@gmial.com` → `@gmail.com`).
3. **`LocationCombobox`:** Pencarian instan 514 Kab/Kota + 38 Provinsi Indonesia (otomatis bilingual sesuai `doc.language`), opsi cepat `Remote`, plus tetap mengizinkan teks kustom luar negeri.
4. **`MonthYearPicker`:** Popover pilih Bulan & Tahun + mode *Hanya Tahun* + checkbox *Masih berlangsung (`Sekarang` / `Present`)* pada `endDate`.
5. **Menu `⋮` Translate CV (`ID ↔ EN`):** Duplikasi & terjemahkan seluruh CV via `/api/ai/translate-cv` menjadi file baru (`_id` / `_en`) menggunakan pemetaan ID deterministik + kuota AI harian.
6. **LinkedIn Import Mode di `CvImportModal`:** Tab/panduan khusus *LinkedIn Save-to-PDF / Copy Profile Text* dengan pembersih artefak PDF LinkedIn.

---

## 6. Not Doing (and Why)

* **TIDAK melakukan scraping URL `linkedin.com/in/...` langsung dari server** — Rawan blokir anti-bot/CAPTCHA, melanggar ToS LinkedIn, dan membutuhkan layanan pihak ketiga berbayar. Jalur resmi *LinkedIn Save to PDF* gratis, legal, dan 100% akurat.
* **TIDAK memblokir ketikan huruf demi huruf pada Email sebelum `@` muncul** — Menghancurkan pengalaman mengetik normal; gunakan validasi `onBlur` + saran chip `@domain`.
* **TIDAK membatasi lokasi hanya untuk wilayah Indonesia saja** — Pelamar kerja remote global atau diaspora tetap harus bisa mengetik misal `Singapore` atau `Remote`.
* **TIDAK menggunakan `<input type="month">` native HTML** — Inkonsisten lintas browser (terutama Safari Desktop) dan tidak mendukung opsi *Hanya Tahun* maupun *Present/Sekarang*.
* **TIDAK menimpa file CV asli saat Translate** — Selalu membuat salinan dokumen baru (`_id` / `_en`) agar CV sumber tetap utuh dan aman.

---

## 7. Keputusan Desain yang Telah Dikunci (*Confirmed Decisions*)

1. **Urutan Eksekusi:** Dikerjakan mulai dari **Paket A (*Smart Guided Inputs*: Nomor Telepon, Email, Lokasi, Bulan–Tahun)** terlebih dahulu, kemudian dilanjutkan ke **Paket B (*1-Click Translate CV & LinkedIn Import*)**.
2. **Format Lokasi Bahasa Inggris (`en`):** Menggunakan format lengkap dengan negara **`Kota, Province, Indonesia`** (contoh: `Makassar, South Sulawesi, Indonesia`) untuk `en`, dan **`Kota, Provinsi`** (contoh: `Makassar, Sulawesi Selatan`) untuk `id`.
3. **Format Nama File Hasil Translate:** Menggunakan akhiran kode bahasa ISO **`NamaCV_id`** dan **`NamaCV_en`** (jika judul sumber sudah berakhiran `_id` atau `_en`, otomatis diganti menjadi kode bahasa target agar tidak menumpuk seperti `CV_id_en`).
4. **Sistem Kuota AI Translate:** Menggunakan **bucket kuota harian terpisah `translate`** di `src/lib/ai/quota.ts` dengan batas default **`3x/hari` per user** (dapat di-override lewat env `AI_DAILY_TRANSLATE_LIMIT`).
