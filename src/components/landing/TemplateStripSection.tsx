import Link from "next/link";
import { ArrowRight } from "lucide-react";

const TEMPLATES = [
  {
    name: "Classic Academic",
    fontLabel: "Computer Modern · LaTeX",
    audience: "Tech & Akademisi",
    description:
      "Header small-caps dengan garis hairline penuh untuk pengalaman riset dan rekayasa.",
    fontClass: "font-[family-name:var(--font-serif-academic)]",
    alignClass: "text-center",
  },
  {
    name: "Modern Minimalist",
    fontLabel: "Inter · Sans-serif",
    audience: "Product & Startup",
    description:
      "Tipografi rata kiri yang bersih agar perekrut memindai pencapaian dalam hitungan detik.",
    fontClass: "font-sans",
    alignClass: "text-left",
  },
  {
    name: "Compact",
    fontLabel: "Inter · Spasi hemat",
    audience: "Pengalaman padat",
    description:
      "Margin dan jarak baris rapat agar banyak proyek tetap muat rapi dalam satu halaman A4.",
    fontClass: "font-sans",
    alignClass: "text-left",
  },
  {
    name: "Executive Standard",
    fontLabel: "Merriweather · Serif",
    audience: "Bisnis & Manajemen",
    description:
      "Nuansa editorial serif formal dengan judul posisi yang tegas di bawah nama lengkap.",
    fontClass: "font-[family-name:var(--font-merriweather)]",
    alignClass: "text-left",
  },
];

export function TemplateStripSection() {
  return (
    <section
      id="template"
      aria-labelledby="templates-heading"
      className="bg-ui-canvas min-h-[100svh] flex items-center py-24 sm:py-32"
    >
      <div className="w-full max-w-[1280px] mx-auto px-6 sm:px-10 lg:px-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <h2
              id="templates-heading"
              className="font-display font-medium text-[30px] sm:text-[40px] lg:text-[48px] leading-[1.08] tracking-[-0.03em] text-ui-text"
            >
              Empat template satu kolom untuk setiap bidang.
            </h2>
            <p className="mt-4 text-[16px] sm:text-[18px] text-ui-text-secondary leading-[1.6] max-w-[54ch]">
              Semua preset menggunakan tata letak linear bebas tabel dan grafik batang. Ganti template kapan saja tanpa mengetik ulang isi CV.
            </p>
          </div>

          <Link
            href="/templates"
            className="taste-nav-link inline-flex items-center gap-2 text-[15px] font-medium text-ui-text shrink-0 self-start md:self-auto"
          >
            <span>Buka galeri template</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {TEMPLATES.map((tpl) => (
            <Link
              key={tpl.name}
              href="/templates"
              className="taste-card group bg-ui-card border border-ui-border rounded-[20px] p-4 flex flex-col justify-between gap-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus"
            >
              {/* Clipped Paper Specimen Frame (Paper Isolation Rule: pure #FFFFFF) */}
              <div className="rounded-xl bg-ui-panel border border-ui-divider p-3.5 overflow-hidden">
                <div
                  className={`taste-card-zoom bg-white border border-[#E4E4E7] rounded-xs p-4 space-y-2.5 ${tpl.fontClass}`}
                  aria-hidden="true"
                >
                  <div className={tpl.alignClass}>
                    <p className="text-[13px] font-bold text-[#09090B] tracking-tight">
                      RAKA PRATAMA
                    </p>
                    <p className="text-[10px] text-[#52525B]">
                      Frontend Engineer · Jakarta
                    </p>
                  </div>
                  <div className="border-t border-[#09090B]/30 pt-2 space-y-1.5">
                    <div className="h-1.5 w-16 bg-[#09090B]/70 rounded-xs" />
                    <div className="h-1 w-full bg-[#D4D4D8] rounded-xs" />
                    <div className="h-1 w-5/6 bg-[#D4D4D8] rounded-xs" />
                  </div>
                  <div className="pt-1 space-y-1.5">
                    <div className="h-1.5 w-12 bg-[#09090B]/70 rounded-xs" />
                    <div className="h-1 w-11/12 bg-[#D4D4D8] rounded-xs" />
                    <div className="h-1 w-4/5 bg-[#D4D4D8] rounded-xs" />
                  </div>
                </div>
              </div>

              <div className="px-1 pb-1 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display font-medium text-[18px] text-ui-text">
                      {tpl.name}
                    </h3>
                    <ArrowRight
                      className="w-4 h-4 text-ui-text-secondary group-hover:text-ui-text group-hover:translate-x-0.5 transition-transform shrink-0"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-2 text-[15px] text-ui-text-secondary leading-[1.55]">
                    {tpl.description}
                  </p>
                </div>

                <p className="pt-3 border-t border-ui-divider text-[13px] font-mono text-ui-text-muted">
                  {tpl.fontLabel} · {tpl.audience}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
