import type { AppLanguage } from "@/lib/i18n";

/* ==========================================================================
   1. Phone Input Filter, Country Codes & Formatting
   ========================================================================== */

export interface CountryDialOption {
  code: string;
  label: string;
  flag: string;
}

export const COUNTRY_DIAL_OPTIONS: CountryDialOption[] = [
  { code: "+62", label: "Indonesia (+62)", flag: "ID" },
  { code: "+65", label: "Singapura (+65)", flag: "SG" },
  { code: "+60", label: "Malaysia (+60)", flag: "MY" },
  { code: "+1", label: "AS / Kanada (+1)", flag: "US" },
  { code: "+44", label: "Inggris (+44)", flag: "UK" },
  { code: "+61", label: "Australia (+61)", flag: "AU" },
  { code: "+81", label: "Jepang (+81)", flag: "JP" },
  { code: "+49", label: "Jerman (+49)", flag: "DE" },
];

/**
 * Strips all alphabetic characters and disallowed symbols from a phone string.
 * Keeps only digits `0-9`, optional leading `+`, single spaces, and single hyphens.
 */
export function sanitizePhoneInput(raw: string): string {
  const trimmedLeading = raw.replace(/[^\d+\s-]/g, "");
  let result = "";
  let prevWasSeparator = false;

  for (let i = 0; i < trimmedLeading.length; i++) {
    const ch = trimmedLeading[i];
    if (ch === "+") {
      if (result.length === 0) {
        result += "+";
      }
      prevWasSeparator = false;
      continue;
    }
    if (ch === " " || ch === "-") {
      if (result.length === 0 || result === "+" || prevWasSeparator) continue;
      result += ch;
      prevWasSeparator = true;
      continue;
    }
    result += ch;
    prevWasSeparator = false;
  }

  return result;
}

export function extractPhoneDigits(raw: string): string {
  return raw.replace(/\D/g, "");
}

export function detectDialCode(raw: string): string {
  const compact = raw.replace(/\s+/g, "");
  const sorted = [...COUNTRY_DIAL_OPTIONS].sort(
    (a, b) => b.code.length - a.code.length
  );
  for (const opt of sorted) {
    if (compact.startsWith(opt.code)) {
      return opt.code;
    }
  }
  return "+62";
}

function groupIndonesianNationalDigits(national: string): string {
  if (!national) return "";
  if (national.length <= 3) return national;
  if (national.length <= 7) {
    return `${national.slice(0, 3)}-${national.slice(3)}`;
  }
  if (national.length <= 11) {
    return `${national.slice(0, 3)}-${national.slice(3, 7)}-${national.slice(7)}`;
  }
  return `${national.slice(0, 3)}-${national.slice(3, 7)}-${national.slice(7, 11)}-${national.slice(11)}`;
}

function groupGenericNationalDigits(national: string): string {
  if (!national) return "";
  const groups: string[] = [];
  for (let i = 0; i < national.length; i += 4) {
    groups.push(national.slice(i, i + 4));
  }
  return groups.join(" ");
}

/**
 * Formats a phone number nicely on blur (e.g. `081234567890` -> `+62 812-3456-7890`).
 * Preserves international numbers cleanly.
 */
export function formatPhoneOnBlur(
  raw: string,
  preferredDialCode: string = "+62"
): string {
  const sanitized = sanitizePhoneInput(raw).trim();
  if (!sanitized) return "";

  const digits = extractPhoneDigits(sanitized);
  if (!digits) return "";

  const hasExplicitPlus = sanitized.startsWith("+");
  const code = hasExplicitPlus ? detectDialCode(sanitized) : preferredDialCode;
  const codeDigits = code.replace("+", "");

  // Normalize Indonesian leading 08... or 62... when +62 is selected
  if (code === "+62") {
    let national = digits;
    if (digits.startsWith("62")) {
      national = digits.slice(2);
    } else if (digits.startsWith("0")) {
      national = digits.slice(1);
    }
    if (!national) return "+62";
    return `+62 ${groupIndonesianNationalDigits(national.slice(0, 13))}`;
  }

  if (hasExplicitPlus && digits.startsWith(codeDigits)) {
    const national = digits.slice(codeDigits.length);
    return national
      ? `${code} ${groupGenericNationalDigits(national.slice(0, 12))}`
      : code;
  }

  return `${code} ${groupGenericNationalDigits(digits.slice(0, 12))}`;
}

export function validatePhoneNumber(raw: string): {
  valid: boolean;
  error?: string;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: true };
  }
  const digits = extractPhoneDigits(trimmed);
  if (digits.length < 9) {
    return {
      valid: false,
      error: "Nomor telepon minimal 9 digit angka agar dapat dihubungi perekrut.",
    };
  }
  if (digits.length > 15) {
    return {
      valid: false,
      error: "Nomor telepon maksimal 15 digit sesuai standar internasional.",
    };
  }
  return { valid: true };
}

/* ==========================================================================
   2. Email Validation, Quick Domain Chips & Typo Guard
   ========================================================================== */

export const COMMON_EMAIL_DOMAINS = [
  "gmail.com",
  "outlook.com",
  "yahoo.com",
  "icloud.com",
] as const;

export const EMAIL_DOMAIN_TYPOS: Record<string, string> = {
  "gmial.com": "gmail.com",
  "gamil.com": "gmail.com",
  "gmal.com": "gmail.com",
  "gnail.com": "gmail.com",
  "gimail.com": "gmail.com",
  "gmail.con": "gmail.com",
  "gmail.cm": "gmail.com",
  "gmail.co": "gmail.com",
  "gmail.cpm": "gmail.com",
  "yaho.com": "yahoo.com",
  "yhoo.com": "yahoo.com",
  "yahoo.con": "yahoo.com",
  "yahoo.cm": "yahoo.com",
  "outlok.com": "outlook.com",
  "outllok.com": "outlook.com",
  "outlook.con": "outlook.com",
  "hotmal.com": "hotmail.com",
  "hotmial.com": "hotmail.com",
  "hotmail.con": "hotmail.com",
  "iclod.com": "icloud.com",
  "icoud.com": "icloud.com",
  "icloud.con": "icloud.com",
};

const STRICT_EMAIL_REGEX =
  /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;

export function validateEmailInput(raw: string): {
  valid: boolean;
  error?: string;
  suggestedFix?: string;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: true };
  }

  if (/\s/.test(trimmed)) {
    return {
      valid: false,
      error: "Alamat email tidak boleh mengandung spasi.",
    };
  }

  const atParts = trimmed.split("@");
  if (atParts.length !== 2 || !atParts[0] || !atParts[1]) {
    return {
      valid: false,
      error: "Masukkan domain email lengkap setelah @ (contoh: nama@gmail.com).",
    };
  }

  const [localPart, domainPartRaw] = atParts;
  const domainPart = domainPartRaw.toLowerCase();

  if (domainPart.endsWith(".") || domainPart.includes("..")) {
    return {
      valid: false,
      error: "Format domain email tidak valid (periksa titik di akhir domain).",
    };
  }

  if (!STRICT_EMAIL_REGEX.test(trimmed)) {
    return {
      valid: false,
      error:
        "Email harus menggunakan domain valid berakhiran ekstensi seperti @gmail.com atau @company.co.id.",
    };
  }

  const correctedDomain = EMAIL_DOMAIN_TYPOS[domainPart];
  if (correctedDomain) {
    return {
      valid: true,
      suggestedFix: `${localPart}@${correctedDomain}`,
    };
  }

  return { valid: true };
}

export function getEmailDomainSuggestions(raw: string): string[] {
  const atIndex = raw.indexOf("@");
  if (atIndex <= 0) return [];

  const localPart = raw.slice(0, atIndex).trim();
  if (!localPart || /\s/.test(localPart)) return [];

  const typedDomain = raw.slice(atIndex + 1).trim().toLowerCase();
  if ((COMMON_EMAIL_DOMAINS as readonly string[]).includes(typedDomain)) {
    return [];
  }

  // Hide suggestions once user clearly typed a full valid domain
  if (/^[a-z0-9.-]+\.[a-z]{2,}$/.test(typedDomain)) {
    return [];
  }

  return COMMON_EMAIL_DOMAINS.filter((d) =>
    typedDomain ? d.startsWith(typedDomain) : true
  ).map((d) => `${localPart}@${d}`);
}

/* ==========================================================================
   3. Indonesian Locations Dataset Search & Bilingual Formatting
   ========================================================================== */

export interface RawIndonesiaLocationsDataset {
  provinces: Array<[string, string]>; // [provinceId, provinceEn]
  items: Array<{ n: string; t: 0 | 1; p: number }>; // t=1 Kota, t=0 Kabupaten
}

export interface LocationOption {
  key: string;
  label: string;
  subtitle: string;
  value: string;
}

const CITY_ALIASES: Record<string, string[]> = {
  makassar: ["ujung pandang", "up"],
  yogyakarta: ["jogja", "jogjakarta", "yogya"],
  surabaya: ["sby"],
  bandung: ["bdg"],
  semarang: ["smg"],
  medan: ["mdn"],
  palembang: ["plg"],
  denpasar: ["bali"],
  badung: ["kuta", "canggu", "seminyak", "nusa dua"],
  sleman: ["jogja", "ugm"],
  bantul: ["jogja"],
  depok: ["ui"],
  "jakarta pusat": ["jakarta", "jkt"],
  "jakarta selatan": ["jaksel", "jakarta", "jkt"],
  "jakarta barat": ["jakbar", "jakarta", "jkt"],
  "jakarta timur": ["jaktim", "jakarta", "jkt"],
  "jakarta utara": ["jakut", "jakarta", "jkt"],
};

export function formatIndonesianLocationItem(
  item: { n: string; t: 0 | 1; p: number },
  provincePair: [string, string],
  language: AppLanguage
): string {
  const [provId, provEn] = provincePair;
  if (language === "en") {
    const cityEn = item.t === 1 ? item.n : `${item.n} Regency`;
    return `${cityEn}, ${provEn}, Indonesia`;
  }
  const cityId = item.t === 1 ? item.n : `Kab. ${item.n}`;
  return `${cityId}, ${provId}`;
}

export function getQuickLocationOptions(language: AppLanguage): LocationOption[] {
  const isEn = language === "en";
  return [
    {
      key: "quick-remote",
      label: "Remote",
      subtitle: isEn ? "Work from anywhere" : "Kerja jarak jauh",
      value: "Remote",
    },
    {
      key: "quick-jakarta",
      label: isEn ? "Jakarta, Indonesia" : "Jakarta, DKI Jakarta",
      subtitle: isEn ? "Capital Metropolitan" : "DKI Jakarta",
      value: isEn ? "Jakarta, Indonesia" : "Jakarta, DKI Jakarta",
    },
    {
      key: "quick-bandung",
      label: isEn ? "Bandung, West Java, Indonesia" : "Bandung, Jawa Barat",
      subtitle: isEn ? "West Java" : "Jawa Barat",
      value: isEn ? "Bandung, West Java, Indonesia" : "Bandung, Jawa Barat",
    },
    {
      key: "quick-surabaya",
      label: isEn ? "Surabaya, East Java, Indonesia" : "Surabaya, Jawa Timur",
      subtitle: isEn ? "East Java" : "Jawa Timur",
      value: isEn ? "Surabaya, East Java, Indonesia" : "Surabaya, Jawa Timur",
    },
    {
      key: "quick-yogyakarta",
      label: isEn ? "Yogyakarta, Indonesia" : "Yogyakarta, DI Yogyakarta",
      subtitle: isEn ? "Special Region of Yogyakarta" : "DI Yogyakarta",
      value: isEn ? "Yogyakarta, Indonesia" : "Yogyakarta, DI Yogyakarta",
    },
    {
      key: "quick-makassar",
      label: isEn
        ? "Makassar, South Sulawesi, Indonesia"
        : "Makassar, Sulawesi Selatan",
      subtitle: isEn ? "South Sulawesi" : "Sulawesi Selatan",
      value: isEn
        ? "Makassar, South Sulawesi, Indonesia"
        : "Makassar, Sulawesi Selatan",
    },
    {
      key: "quick-medan",
      label: isEn ? "Medan, North Sumatra, Indonesia" : "Medan, Sumatera Utara",
      subtitle: isEn ? "North Sumatra" : "Sumatera Utara",
      value: isEn ? "Medan, North Sumatra, Indonesia" : "Medan, Sumatera Utara",
    },
  ];
}

export function searchIndonesianLocations(
  dataset: RawIndonesiaLocationsDataset,
  query: string,
  language: AppLanguage,
  limit: number = 14
): LocationOption[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return getQuickLocationOptions(language);
  }

  const matches: Array<{ score: number; option: LocationOption }> = [];

  if ("remote".includes(q)) {
    matches.push({
      score: q === "remote" ? 100 : 80,
      option: {
        key: "opt-remote",
        label: "Remote",
        subtitle: language === "en" ? "Remote / Distributed" : "Kerja jarak jauh",
        value: "Remote",
      },
    });
  }

  for (let idx = 0; idx < dataset.items.length; idx++) {
    const item = dataset.items[idx];
    const provPair = dataset.provinces[item.p];
    if (!provPair) continue;

    const [provId, provEn] = provPair;
    const nameLower = item.n.toLowerCase();
    const provIdLower = provId.toLowerCase();
    const provEnLower = provEn.toLowerCase();
    const fullTypeLower =
      item.t === 1 ? `kota ${nameLower}` : `kabupaten ${nameLower} kab. ${nameLower}`;
    const aliases = CITY_ALIASES[nameLower] ?? [];

    let score = 0;
    if (nameLower === q) score = 100;
    else if (nameLower.startsWith(q)) score = item.t === 1 ? 92 : 84;
    else if (fullTypeLower.startsWith(q)) score = 78;
    else if (aliases.some((a) => a.startsWith(q) || a === q)) score = 75;
    else if (nameLower.includes(q)) score = item.t === 1 ? 70 : 62;
    else if (provIdLower.includes(q) || provEnLower.includes(q)) score = item.t === 1 ? 52 : 44;

    if (score > 0) {
      const formatted = formatIndonesianLocationItem(item, provPair, language);
      matches.push({
        score,
        option: {
          key: `${idx}-${item.t}-${item.p}`,
          label: formatted,
          subtitle:
            language === "en"
              ? item.t === 1
                ? "City"
                : "Regency"
              : item.t === 1
                ? "Kota"
                : "Kabupaten",
          value: formatted,
        },
      });
    }
  }

  matches.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.option.label.localeCompare(b.option.label);
  });

  return matches.slice(0, limit).map((m) => m.option);
}

/* ==========================================================================
   4. Month-Year Picker & Bilingual Date Helpers
   ========================================================================== */

export const MONTHS_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
] as const;

export const MONTHS_EN = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const MONTH_NAME_TO_INDEX: Record<string, number> = {
  jan: 0,
  januari: 0,
  january: 0,
  feb: 1,
  februari: 1,
  february: 1,
  mar: 2,
  maret: 2,
  march: 2,
  apr: 3,
  april: 3,
  mei: 4,
  may: 4,
  jun: 5,
  juni: 5,
  june: 5,
  jul: 6,
  juli: 6,
  july: 6,
  agu: 7,
  agt: 7,
  agustus: 7,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  okt: 9,
  oktober: 9,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  des: 11,
  desember: 11,
  dec: 11,
  december: 11,
};

export interface ParsedMonthYear {
  isPresent: boolean;
  year: number | null;
  monthIndex: number | null;
}

export function parseMonthYearValue(value: string): ParsedMonthYear {
  const trimmed = value.trim();
  if (!trimmed) {
    return { isPresent: false, year: null, monthIndex: null };
  }
  if (/^(present|sekarang|current|saat ini|now)$/i.test(trimmed)) {
    return { isPresent: true, year: null, monthIndex: null };
  }
  if (/^\d{4}$/.test(trimmed)) {
    return {
      isPresent: false,
      year: Number.parseInt(trimmed, 10),
      monthIndex: null,
    };
  }

  const mmyyyy = trimmed.match(/^(\d{1,2})[/-](\d{4})$/);
  if (mmyyyy) {
    const m = Number.parseInt(mmyyyy[1], 10);
    const y = Number.parseInt(mmyyyy[2], 10);
    if (m >= 1 && m <= 12) {
      return { isPresent: false, year: y, monthIndex: m - 1 };
    }
  }

  const yyyymm = trimmed.match(/^(\d{4})[/-](\d{1,2})$/);
  if (yyyymm) {
    const y = Number.parseInt(yyyymm[1], 10);
    const m = Number.parseInt(yyyymm[2], 10);
    if (m >= 1 && m <= 12) {
      return { isPresent: false, year: y, monthIndex: m - 1 };
    }
  }

  const textYear = trimmed.match(/^([A-Za-z]+)\.?\s+(\d{4})$/);
  if (textYear) {
    const mIdx = MONTH_NAME_TO_INDEX[textYear[1].toLowerCase()];
    const y = Number.parseInt(textYear[2], 10);
    if (mIdx !== undefined) {
      return { isPresent: false, year: y, monthIndex: mIdx };
    }
  }

  return { isPresent: false, year: null, monthIndex: null };
}

export function formatMonthYearValue(
  input: ParsedMonthYear,
  language: AppLanguage
): string {
  if (input.isPresent) {
    return language === "id" ? "Sekarang" : "Present";
  }
  if (input.year === null) {
    return "";
  }
  if (input.monthIndex === null || input.monthIndex < 0 || input.monthIndex > 11) {
    return String(input.year);
  }
  const monthLabel =
    language === "id"
      ? MONTHS_ID[input.monthIndex]
      : MONTHS_EN[input.monthIndex];
  return `${monthLabel} ${input.year}`;
}

/** Deterministically localizes standard dates (months & Present/Sekarang). */
export function localizeDateString(
  rawValue: string,
  targetLanguage: AppLanguage
): string {
  const trimmed = rawValue.trim();
  if (!trimmed) return rawValue;
  const parsed = parseMonthYearValue(trimmed);
  if (parsed.isPresent || parsed.year !== null) {
    return formatMonthYearValue(parsed, targetLanguage);
  }
  return rawValue;
}
