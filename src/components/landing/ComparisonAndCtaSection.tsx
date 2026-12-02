import Link from "next/link";
import { ArrowRight, Check, Minus } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { LandingFoldyCtaBadge } from "@/components/landing/LandingFoldyCtaBadge";

const COMPARISON_ROWS = [
  {
    criterion: "Menyusun CV tanpa menulis kode markup",
    craftfolio: "Formulir terstruktur",
    overleaf: "Kode LaTeX manual",
    canva: "Ya",
  },
  {
    criterion: "Tipografi rapat presisi sekelas LaTeX",
    craftfolio: "4 preset terkurasi",
    overleaf: "Ya",
    canva: "Atur kotak teks manual",
  },
  {
    criterion: "Urutan baca PDF linear dan 100% selectable",
    craftfolio: "Ya dengan ATS X-Ray",
    overleaf: "Ya",
    canva: "Sering terpecah atau acak",
  },
  {
    criterion: "Tampilkan atau sembunyikan item per lowongan",
    craftfolio: "Saklar Master Profile",
    overleaf: "Komentar kode manual",
    canva: "Hapus dan salin manual",
  },
  {
    criterion: "Pakai langsung tanpa akun plus backup JSON",
    craftfolio: "Lokal + Cloud opsional",
    overleaf: "Wajib akun",
    canva: "Wajib akun",
  },
];

export function ComparisonAndCtaSection() {
  return (
    <>
      {/* Screen 5: Honest Comparison Table */}
      <section
        id="perbandingan"
        aria-labelledby="comparison-heading"
        className="bg-ui-panel min-h-[100svh] flex items-center py-24 sm:py-32"
      >
        <div className="w-full max-w-[1280px] mx-auto px-6 sm:px-10 lg:px-16">
          <div className="max-w-2xl">
            <h2
              id="comparison-heading"
              className="font-display font-medium text-[30px] sm:text-[40px] lg:text-[48px] leading-[1.08] tracking-[-0.03em] text-ui-text"
            >
              Presisi LaTeX tanpa menulis kode.
            </h2>
            <p className="mt-4 text-[16px] sm:text-[18px] text-ui-text-secondary leading-[1.6] max-w-[56ch]">
              Bandingkan alur kerja Craftfolio dengan editor LaTeX dan alat desain umum sebelum memilih cara tercepat menyiapkan lamaran Anda.
            </p>
          </div>

          <div className="mt-10 bg-ui-card border border-ui-border rounded-[20px] overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[640px]">
              <thead>
                <tr className="border-b border-ui-border bg-ui-subtle/50 text-[14px] text-ui-text-secondary">
                  <th scope="col" className="py-4 px-6 font-medium text-ui-text">
                    Kriteria
                  </th>
                  <th scope="col" className="py-4 px-6 font-medium text-ui-text">
                    Craftfolio
                  </th>
                  <th scope="col" className="py-4 px-6 font-medium">
                    Overleaf (LaTeX)
                  </th>
                  <th scope="col" className="py-4 px-6 font-medium">
                    Word / Canva
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ui-divider text-[15px]">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.criterion}>
                    <th
                      scope="row"
                      className="py-4 px-6 font-medium text-ui-text"
                    >
                      {row.criterion}
                    </th>
                    <td className="py-4 px-6 font-medium text-ui-text">
                      <span className="inline-flex items-center gap-2">
                        <Check
                          className="w-4 h-4 text-ui-success shrink-0"
                          aria-hidden="true"
                        />
                        {row.craftfolio}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-ui-text-secondary">
                      {row.overleaf}
                    </td>
                    <td className="py-4 px-6 text-ui-text-secondary">
                      <span className="inline-flex items-center gap-2">
                        <Minus
                          className="w-3.5 h-3.5 text-ui-text-muted shrink-0"
                          aria-hidden="true"
                        />
                        {row.canva}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Screen 5: Combined Close + Footer (footer.closing with soft sage horizon glow) */}
      <footer className="relative overflow-hidden bg-ui-canvas min-h-[100svh] flex flex-col justify-between pt-24 sm:pt-32 pb-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[900px] h-[360px] rounded-full bg-ui-primary/15 blur-[110px]"
        />
        <div className="w-full max-w-[1280px] mx-auto px-6 sm:px-10 lg:px-16 flex-1 flex flex-col justify-between gap-20">
          {/* Row 1: close-type (left-aligned display close + pill actions) */}
          <div className="max-w-3xl space-y-6">
            <LandingFoldyCtaBadge />
            <h2
              id="final-cta-heading"
              className="font-display font-medium text-[34px] sm:text-[48px] lg:text-[56px] leading-[1.06] tracking-[-0.035em] text-ui-text"
            >
              Susun CV ATS pertama Anda hari ini.
            </h2>
            <p className="text-[16px] sm:text-[19px] text-ui-text-secondary leading-[1.6] max-w-[54ch]">
              Buka editor sekarang tanpa registrasi. Simpan draf otomatis di perangkat atau masuk dengan Google dan Email kapan saja untuk sinkronisasi Cloud.
            </p>
            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <Link
                href="/editor"
                className="taste-btn inline-flex items-center justify-center gap-2 h-12 px-7 rounded-full bg-ui-primary text-white text-[16px] font-medium hover:bg-ui-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus"
              >
                <span>Buka Editor</span>
                <ArrowRight className="w-4 h-4 taste-arrow" aria-hidden="true" />
              </Link>
              <Link
                href="/templates"
                className="taste-btn inline-flex items-center justify-center gap-2 h-12 px-7 rounded-full bg-ui-card border border-ui-border-strong text-ui-text text-[16px] font-medium hover:bg-ui-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus"
              >
                <span>Lihat 4 Template</span>
              </Link>
            </div>
          </div>

          {/* Row 2: footer-statement directory & transparency line */}
          <div className="pt-10 border-t border-ui-border grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-6 space-y-3">
              <div className="flex items-center gap-2.5 text-ui-text font-display font-medium text-[18px]">
                <BrandLogo className="h-6 w-auto shrink-0" />
                <span>Craftfolio</span>
              </div>
              <p className="text-[14px] text-ui-text-secondary leading-[1.6] max-w-[52ch]">
                Berfokus pada struktur CV satu kolom konvensional dan PDF selectable text, bukan klaim instan &ldquo;100% lolos semua ATS&rdquo;.
              </p>
            </div>

            <nav
              aria-label="Navigasi footer"
              className="md:col-span-6 grid grid-cols-2 sm:grid-cols-3 gap-6 text-[14px]"
            >
              <div className="space-y-2.5">
                <h3 className="text-[13px] font-medium text-ui-text-muted">
                  Produk
                </h3>
                <ul className="space-y-2 text-ui-text-secondary">
                  <li>
                    <Link href="/editor" className="taste-nav-link hover:text-ui-text">
                      Editor CV
                    </Link>
                  </li>
                  <li>
                    <Link href="/templates" className="taste-nav-link hover:text-ui-text">
                      Galeri Template
                    </Link>
                  </li>
                  <li>
                    <Link href="/dashboard" className="taste-nav-link hover:text-ui-text">
                      Dashboard
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="space-y-2.5">
                <h3 className="text-[13px] font-medium text-ui-text-muted">
                  Bagian halaman
                </h3>
                <ul className="space-y-2 text-ui-text-secondary">
                  <li>
                    <a href="#workspace" className="taste-nav-link hover:text-ui-text">
                      Ruang Kerja
                    </a>
                  </li>
                  <li>
                    <a href="#alur" className="taste-nav-link hover:text-ui-text">
                      Alur Kerja
                    </a>
                  </li>
                  <li>
                    <a href="#perbandingan" className="taste-nav-link hover:text-ui-text">
                      Perbandingan
                    </a>
                  </li>
                </ul>
              </div>

              <div className="space-y-2.5">
                <h3 className="text-[13px] font-medium text-ui-text-muted">
                  Akun &amp; Data
                </h3>
                <ul className="space-y-2 text-ui-text-secondary">
                  <li>
                    <Link href="/settings" className="taste-nav-link hover:text-ui-text">
                      Pengaturan
                    </Link>
                  </li>
                  <li>
                    <span className="text-ui-text-muted">
                      © 2026 Craftfolio
                    </span>
                  </li>
                </ul>
              </div>
            </nav>
          </div>
        </div>
      </footer>
    </>
  );
}
