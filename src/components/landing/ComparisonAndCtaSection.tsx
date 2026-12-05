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
    criterion: "Tipografi rapat presisi sekelas LaTeX + ekspor .tex",
    craftfolio: "4 preset + ekspor .tex",
    overleaf: "Ya",
    canva: "Atur kotak teks manual",
  },
  {
    criterion: "Urutan baca PDF linear dan 100% bisa disalin",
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
    criterion: "Impor CV lama (PDF/DOCX), tanpa akun, & backup JSON",
    craftfolio: "Lokal + Cloud opsional",
    overleaf: "Wajib akun",
    canva: "Wajib akun",
  },
];

export function ComparisonAndCtaSection() {
  return (
    <>
      {/* Screen 4: Honest Comparison Table */}
      <section
        id="perbandingan"
        aria-labelledby="comparison-heading"
        className="bg-ui-panel scroll-mt-24 py-16 sm:py-24 lg:py-28"
      >
        <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-16">
          <div className="max-w-2xl">
            <h2
              id="comparison-heading"
              className="font-display font-medium text-[28px] sm:text-[38px] lg:text-[46px] leading-[1.08] tracking-[-0.03em] text-ui-text text-balance"
            >
              Presisi LaTeX tanpa menulis kode.
            </h2>
            <p className="mt-4 text-[15.5px] sm:text-[18px] text-ui-text-secondary leading-[1.6] max-w-[56ch] text-pretty">
              Bandingkan alur kerja Craftfolio dengan editor LaTeX dan alat desain umum sebelum memilih cara tercepat menyiapkan lamaran Anda.
            </p>
          </div>

          {/* Mobile Stacked Comparison Cards (no horizontal scroll) */}
          <div className="mt-8 space-y-3 md:hidden">
            {COMPARISON_ROWS.map((row) => (
              <div
                key={row.criterion}
                className="bg-ui-card border border-ui-border rounded-2xl p-4 space-y-3"
              >
                <h3 className="text-[14.5px] font-semibold text-ui-text leading-snug text-balance">
                  {row.criterion}
                </h3>
                <dl className="space-y-2 text-[13.5px] pt-2 border-t border-ui-divider">
                  <div className="flex items-start justify-between gap-3">
                    <dt className="font-medium text-ui-text shrink-0">
                      Craftfolio
                    </dt>
                    <dd className="inline-flex items-center gap-1.5 font-medium text-ui-text text-right">
                      <Check
                        className="w-3.5 h-3.5 text-ui-success shrink-0"
                        aria-hidden="true"
                      />
                      <span>{row.craftfolio}</span>
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-3 text-ui-text-secondary">
                    <dt className="shrink-0">Overleaf (LaTeX)</dt>
                    <dd className="inline-flex items-center gap-1.5 text-right">
                      {row.overleaf === "Ya" && (
                        <Check
                          className="w-3.5 h-3.5 text-ui-success shrink-0"
                          aria-hidden="true"
                        />
                      )}
                      <span>{row.overleaf}</span>
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-3 text-ui-text-secondary">
                    <dt className="shrink-0">Word / Canva</dt>
                    <dd className="inline-flex items-center gap-1.5 text-right">
                      {row.canva === "Ya" ? (
                        <Check
                          className="w-3.5 h-3.5 text-ui-success shrink-0"
                          aria-hidden="true"
                        />
                      ) : (
                        <Minus
                          className="w-3.5 h-3.5 text-ui-text-muted shrink-0"
                          aria-hidden="true"
                        />
                      )}
                      <span>{row.canva}</span>
                    </dd>
                  </div>
                </dl>
              </div>
            ))}
          </div>

          {/* Tablet & Desktop Comparison Table */}
          <div className="hidden md:block mt-10 bg-ui-card border border-ui-border rounded-[20px] overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-ui-border bg-ui-subtle/50 text-[14px] text-ui-text-secondary">
                  <th scope="col" className="py-4 px-5 lg:px-6 font-medium text-ui-text">
                    Kriteria
                  </th>
                  <th scope="col" className="py-4 px-5 lg:px-6 font-medium text-ui-text">
                    Craftfolio
                  </th>
                  <th scope="col" className="py-4 px-5 lg:px-6 font-medium">
                    Overleaf (LaTeX)
                  </th>
                  <th scope="col" className="py-4 px-5 lg:px-6 font-medium">
                    Word / Canva
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ui-divider text-[14.5px] lg:text-[15px]">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.criterion}>
                    <th
                      scope="row"
                      className="py-4 px-5 lg:px-6 font-medium text-ui-text"
                    >
                      {row.criterion}
                    </th>
                    <td className="py-4 px-5 lg:px-6 font-medium text-ui-text">
                      <span className="inline-flex items-center gap-2">
                        <Check
                          className="w-4 h-4 text-ui-success shrink-0"
                          aria-hidden="true"
                        />
                        {row.craftfolio}
                      </span>
                    </td>
                    <td className="py-4 px-5 lg:px-6 text-ui-text-secondary">
                      <span className="inline-flex items-center gap-2">
                        {row.overleaf === "Ya" && (
                          <Check
                            className="w-4 h-4 text-ui-success shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        {row.overleaf}
                      </span>
                    </td>
                    <td className="py-4 px-5 lg:px-6 text-ui-text-secondary">
                      <span className="inline-flex items-center gap-2">
                        {row.canva === "Ya" ? (
                          <Check
                            className="w-4 h-4 text-ui-success shrink-0"
                            aria-hidden="true"
                          />
                        ) : (
                          <Minus
                            className="w-3.5 h-3.5 text-ui-text-muted shrink-0"
                            aria-hidden="true"
                          />
                        )}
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

      {/* Screen 5: Calm Closing CTA + Footer */}
      <footer className="relative overflow-hidden bg-ui-canvas pt-16 sm:pt-24 lg:pt-28 pb-12">
        <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-16 space-y-16 sm:space-y-20">
          {/* Row 1: Editorial closing CTA */}
          <div className="max-w-3xl space-y-5 sm:space-y-6">
            <LandingFoldyCtaBadge />
            <h2
              id="final-cta-heading"
              className="font-display font-medium text-[30px] sm:text-[44px] lg:text-[52px] leading-[1.08] tracking-[-0.032em] text-ui-text text-balance"
            >
              Susun CV ATS pertama Anda hari ini.
            </h2>
            <p className="text-[15.5px] sm:text-[18.5px] text-ui-text-secondary leading-[1.6] max-w-[54ch] text-pretty">
              Buka editor sekarang tanpa registrasi. Simpan draf otomatis di perangkat atau masuk dengan Google dan Email kapan saja untuk sinkronisasi Cloud.
            </p>
            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <Link
                href="/editor"
                className="taste-btn inline-flex items-center justify-center gap-2 h-12 px-7 rounded-full bg-ui-primary text-white text-[15.5px] sm:text-[16px] font-medium hover:bg-ui-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus"
              >
                <span>Buka Editor</span>
                <ArrowRight className="w-4 h-4 taste-arrow" aria-hidden="true" />
              </Link>
              <Link
                href="/templates"
                className="taste-btn inline-flex items-center justify-center gap-2 h-12 px-7 rounded-full bg-ui-card border border-ui-border-strong text-ui-text text-[15.5px] sm:text-[16px] font-medium hover:bg-ui-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus"
              >
                <span>Lihat 4 Template</span>
              </Link>
            </div>
          </div>

          {/* Row 2: Footer Directory & Transparency Statement */}
          <div className="pt-10 border-t border-ui-border grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            <div className="lg:col-span-5 space-y-3">
              <div className="flex items-center gap-2.5 text-ui-text font-display font-medium text-[18px]">
                <BrandLogo className="h-6 w-auto shrink-0" />
                <span>Craftfolio</span>
              </div>
              <p className="text-[14px] text-ui-text-secondary leading-[1.6] max-w-[52ch] text-pretty">
                Berfokus pada struktur CV satu kolom konvensional dan PDF selectable text, bukan klaim instan &ldquo;100% lolos semua ATS&rdquo;.
              </p>
            </div>

            <nav
              aria-label="Navigasi footer"
              className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-6 text-[14px]"
            >
              <div className="space-y-2">
                <h3 className="text-[13px] font-medium text-ui-text-muted">
                  Produk
                </h3>
                <ul className="space-y-0.5 text-ui-text-secondary">
                  <li>
                    <Link
                      href="/editor"
                      className="taste-nav-link inline-block py-1.5 hover:text-ui-text rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus"
                    >
                      Editor CV
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/templates"
                      className="taste-nav-link inline-block py-1.5 hover:text-ui-text rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus"
                    >
                      Galeri Template
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/dashboard"
                      className="taste-nav-link inline-block py-1.5 hover:text-ui-text rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus"
                    >
                      Dashboard
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="space-y-2">
                <h3 className="text-[13px] font-medium text-ui-text-muted">
                  Bagian halaman
                </h3>
                <ul className="space-y-0.5 text-ui-text-secondary">
                  <li>
                    <a
                      href="#workspace"
                      className="taste-nav-link inline-block py-1.5 hover:text-ui-text rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus"
                    >
                      Pratinjau
                    </a>
                  </li>
                  <li>
                    <a
                      href="#alur"
                      className="taste-nav-link inline-block py-1.5 hover:text-ui-text rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus"
                    >
                      Alur Kerja
                    </a>
                  </li>
                  <li>
                    <a
                      href="#template"
                      className="taste-nav-link inline-block py-1.5 hover:text-ui-text rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus"
                    >
                      Template
                    </a>
                  </li>
                  <li>
                    <a
                      href="#perbandingan"
                      className="taste-nav-link inline-block py-1.5 hover:text-ui-text rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus"
                    >
                      Perbandingan
                    </a>
                  </li>
                </ul>
              </div>

              <div className="col-span-2 sm:col-span-1 pt-4 sm:pt-0 border-t sm:border-t-0 border-ui-divider space-y-2">
                <h3 className="text-[13px] font-medium text-ui-text-muted">
                  Akun &amp; Data
                </h3>
                <ul className="flex flex-wrap sm:block items-center justify-between gap-4 sm:space-y-0.5 text-ui-text-secondary">
                  <li>
                    <Link
                      href="/settings"
                      className="taste-nav-link inline-block py-1.5 hover:text-ui-text rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus"
                    >
                      Pengaturan
                    </Link>
                  </li>
                  <li className="py-1.5">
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
