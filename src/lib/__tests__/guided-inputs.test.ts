import { describe, expect, it } from "vitest";
import indonesiaLocations from "@/data/indonesia-locations.json";
import {
  formatMonthYearValue,
  formatPhoneOnBlur,
  getEmailDomainSuggestions,
  localizeDateString,
  parseMonthYearValue,
  sanitizePhoneInput,
  searchIndonesianLocations,
  validateEmailInput,
  validatePhoneNumber,
  type RawIndonesiaLocationsDataset,
} from "@/lib/guided-inputs";

describe("Smart Guided Inputs (Paket A)", () => {
  describe("Phone filtering, formatting, and validation", () => {
    it("strips letters and disallowed symbols immediately", () => {
      expect(sanitizePhoneInput("abc0812def-3456!@#")).toBe("0812-3456");
      expect(sanitizePhoneInput("+62 812+3456   7890")).toBe("+62 8123456 7890");
    });

    it("formats local Indonesian numbers cleanly and preserves international numbers", () => {
      expect(formatPhoneOnBlur("081234567890", "+62")).toBe("+62 812-3456-7890");
      expect(formatPhoneOnBlur("+65 91234567", "+65")).toBe("+65 9123 4567");
    });

    it("validates reasonable digit lengths (9 to 15 digits)", () => {
      expect(validatePhoneNumber("").valid).toBe(true);
      expect(validatePhoneNumber("+62 812-3456-7890").valid).toBe(true);
      expect(validatePhoneNumber("0812").valid).toBe(false);
      expect(validatePhoneNumber("12345678901234567").valid).toBe(false);
    });
  });

  describe("Email domain validation, suggestions, and typo guard", () => {
    it("validates domain + TLD strictly without blocking valid custom/university domains", () => {
      expect(validateEmailInput("raka@gmail.com").valid).toBe(true);
      expect(validateEmailInput("mahasiswa@unhas.ac.id").valid).toBe(true);
      expect(validateEmailInput("raka@").valid).toBe(false);
      expect(validateEmailInput("raka@gmail").valid).toBe(false);
      expect(validateEmailInput("raka@gmail.com.").valid).toBe(false);
      expect(validateEmailInput("raka pratama@gmail.com").valid).toBe(false);
    });

    it("detects common domain typos with 1-click suggestion", () => {
      expect(validateEmailInput("budi@gmial.com").suggestedFix).toBe("budi@gmail.com");
      expect(validateEmailInput("budi@yaho.com").suggestedFix).toBe("budi@yahoo.com");
      expect(validateEmailInput("budi@gmail.com").suggestedFix).toBeUndefined();
    });

    it("provides matching domain chips once @ is typed", () => {
      expect(getEmailDomainSuggestions("budi")).toEqual([]);
      expect(getEmailDomainSuggestions("budi@")).toEqual([
        "budi@gmail.com",
        "budi@outlook.com",
        "budi@yahoo.com",
        "budi@icloud.com",
      ]);
      expect(getEmailDomainSuggestions("budi@g")).toEqual(["budi@gmail.com"]);
      expect(getEmailDomainSuggestions("budi@gmail.com")).toEqual([]);
    });
  });

  describe("Indonesian 38-province & 514-city dataset and search", () => {
    const dataset = indonesiaLocations as RawIndonesiaLocationsDataset;

    it("contains exact 38 provinces and 514 Kabupaten/Kota entries", () => {
      expect(dataset.provinces).toHaveLength(38);
      expect(dataset.items).toHaveLength(514);
    });

    it("formats Makassar in both Indonesian and English conventions", () => {
      const idResults = searchIndonesianLocations(dataset, "makassar", "id");
      const enResults = searchIndonesianLocations(dataset, "makassar", "en");

      expect(idResults[0]?.value).toBe("Makassar, Sulawesi Selatan");
      expect(enResults[0]?.value).toBe("Makassar, South Sulawesi, Indonesia");
    });

    it("supports Remote quick option and province search", () => {
      const remoteResults = searchIndonesianLocations(dataset, "remote", "id");
      expect(remoteResults[0]?.value).toBe("Remote");

      const sulselResults = searchIndonesianLocations(dataset, "south sulawesi", "en");
      expect(sulselResults.length).toBeGreaterThan(0);
    });
  });

  describe("Month-Year parsing, formatting, and localization", () => {
    it("parses and formats months, year-only, and Present/Sekarang cleanly", () => {
      expect(
        formatMonthYearValue({ isPresent: false, year: 2024, monthIndex: 7 }, "id")
      ).toBe("Agu 2024");
      expect(
        formatMonthYearValue({ isPresent: false, year: 2024, monthIndex: 7 }, "en")
      ).toBe("Aug 2024");
      expect(
        formatMonthYearValue({ isPresent: false, year: 2023, monthIndex: null }, "en")
      ).toBe("2023");
      expect(
        formatMonthYearValue({ isPresent: true, year: null, monthIndex: null }, "id")
      ).toBe("Sekarang");

      expect(parseMonthYearValue("Agu 2024")).toEqual({
        isPresent: false,
        year: 2024,
        monthIndex: 7,
      });
      expect(localizeDateString("Agu 2024", "en")).toBe("Aug 2024");
      expect(localizeDateString("Sekarang", "en")).toBe("Present");
      expect(localizeDateString("Present", "id")).toBe("Sekarang");
      expect(localizeDateString("05/2023", "id")).toBe("Mei 2023");
    });
  });
});
