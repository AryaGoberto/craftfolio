import Link from "next/link";
import { ArrowRight } from "lucide-react";

const TEMPLATES = [
  {
    id: "classic",
    name: "Classic Academic",
    fontLabel: "Computer Modern · LaTeX",
    audience: "Tech & Akademisi",
    description:
      "Header small-caps dengan garis tipis penuh untuk pengalaman riset dan rekayasa perangkat lunak.",
    fontClass: "font-[family-name:var(--font-serif-academic)]",
    alignClass: "text-center",
    subline: "Jakarta · raka@email.com · github.com/raka",
    sectionTitle: "EXPERIENCE",
    line1: "PT Teknologi Nusantara — Frontend Engineer",
    line2: "Meningkatkan kecepatan render dashboard sebesar 40%.",
  },
  {
    id: "modern",
    name: "Modern Minimalist",
    fontLabel: "Inter · Sans-serif",
    audience: "Product & Startup",
    description:
      "Tipografi rata kiri yang bersih agar perekrut memindai pencapaian utama dalam hitungan detik.",
    fontClass: "font-sans",
    alignClass: "text-left",
    subline: "Frontend Engineer · Jakarta, Indonesia",
    sectionTitle: "Work Experience",
    line1: "PT Teknologi Nusantara · Jan 2023 – Sekarang",
    line2: "Membangun design system modular untuk 4 tim produk.",
  },
  {
    id: "compact",
    name: "Compact",
    fontLabel: "Inter · Spasi hemat",
    audience: "Pengalaman padat",
    description:
      "Margin dan jarak baris rapat agar banyak proyek dan organisasi tetap muat dalam satu halaman A4.",
    fontClass: "font-sans",
    alignClass: "text-left",
    subline: "Jakarta | raka@email.com | +62 812-3456-7890",
    sectionTitle: "EXPERIENCE & PROJECTS",
    line1: "PT Teknologi Nusantara (2023–Sekarang) · Frontend",
    line2: "Asisten Lab Basis Data (2021–2022) · SQL & Postgres",
    line3: "Skills: TypeScript, React, Next.js, Tailwind, SQL",
  },
  {
    id: "executive",
    name: "Executive Standard",
    fontLabel: "Merriweather · Serif",
    audience: "Bisnis & Manajemen",
    description:
      "Nuansa editorial serif formal dengan judul posisi yang tegas tepat di bawah nama lengkap.",
    fontClass: "font-[family-name:var(--font-merriweather)]",
    alignClass: "text-left",
    roleTitle: "Senior Product & Frontend Lead",
    subline: "Jakarta, Indonesia · raka@email.com",
    sectionTitle: "Executive Summary",
    line1: "Memimpin transformasi web & standar aksesibilitas lintas tim.",
    line2: "Berpengalaman 5+ tahun pada produk SaaS skala regional.",
  },
];

export function TemplateStripSection() {
  return (
    <section
      id="template"
      aria-labelledby="templates-heading"
      className="bg-ui-canvas scroll-mt-24 py-16 sm:py-24 lg:py-28"
    >
      <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <h2
              id="templates-heading"
              className="font-display font-medium text-[28px] sm:text-[38px] lg:text-[46px] leading-[1.08] tracking-[-0.03em] text-ui-text text-balance"
            >
              Empat template satu kolom untuk setiap bidang.
            </h2>
            <p className="mt-4 text-[15.5px] sm:text-[18px] text-ui-text-secondary leading-[1.6] max-w-[54ch] text-pretty">
              Semua preset memakai tata letak linear bebas tabel dan grafik batang. Ganti gaya template kapan saja tanpa mengetik ulang isi CV.
            </p>
          </div>

          <Link
            href="/templates"
            className="taste-nav-link inline-flex items-center gap-2 py-2 text-[15px] font-medium text-ui-text shrink-0 self-start md:self-auto rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus"
          >
            <span>Buka galeri template</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-10 sm:mt-12 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 lg:gap-6">
          {TEMPLATES.map((tpl) => (
            <Link
              key={tpl.id}
              href="/templates"
              className="taste-card group bg-ui-card border border-ui-border rounded-[20px] p-4 flex flex-col justify-between gap-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ui-focus"
            >
              {/* Authentic Micro-Typeset Paper Specimen (Paper Isolation Rule: pure #FFFFFF) */}
              <div className="rounded-xl bg-ui-panel border border-ui-divider p-3 overflow-hidden">
                <div
                  className={`taste-card-zoom bg-white border border-[#E4E4E7] rounded-xs text-[#09090B] ${
                    tpl.fontClass
                  } ${tpl.id === "compact" ? "p-3 space-y-1.5" : "p-3.5 space-y-2"}`}
                  aria-hidden="true"
                >
                  <div className={tpl.alignClass}>
                    <p
                      className={`font-bold tracking-tight leading-tight ${
                        tpl.id === "executive" ? "text-[13px]" : "text-[12px]"
                      }`}
                    >
                      RAKA PRATAMA
                    </p>
                    {"roleTitle" in tpl && tpl.roleTitle && (
                      <p className="text-[9.5px] font-semibold text-[#18181B] mt-0.5">
                        {tpl.roleTitle}
                      </p>
                    )}
                    <p className="text-[9px] text-[#52525B] leading-snug mt-0.5">
                      {tpl.subline}
                    </p>
                  </div>
                  <div className="border-t border-[#09090B]/30 pt-1.5 space-y-1">
                    <p className="text-[8.5px] font-bold uppercase tracking-wider text-[#09090B]">
                      {tpl.sectionTitle}
                    </p>
                    <p className="text-[9px] font-medium text-[#18181B] leading-snug">
                      {tpl.line1}
                    </p>
                    <p className="text-[8.5px] text-[#3F3F46] leading-snug">
                      {tpl.line2}
                    </p>
                    {"line3" in tpl && tpl.line3 && (
                      <p className="text-[8.5px] text-[#52525B] leading-snug border-t border-[#E4E4E7] pt-1">
                        {tpl.line3}
                      </p>
                    )}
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
                  <p className="mt-2 text-[14.5px] text-ui-text-secondary leading-[1.55] text-pretty">
                    {tpl.description}
                  </p>
                </div>

                <p className="pt-3 border-t border-ui-divider text-[12.5px] font-mono text-ui-text-muted">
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
