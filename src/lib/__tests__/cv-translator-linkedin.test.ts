import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSampleResume } from "@/lib/default-resume";
import {
  applyTranslatedSegments,
  buildTranslatedDocTitle,
  handleTranslateCvPost,
  localizeLocationString,
} from "@/lib/ai/cv-translator";
import { handleParseCvPost } from "@/lib/ai/cv-importer";
import { getAiQuotaSnapshot, resetAiQuotaStoreForTests } from "@/lib/ai/quota";
import {
  cleanLinkedInExtractedText,
  MAX_CV_UPLOAD_BYTES,
  MAX_JSON_IMPORT_BYTES,
  validateImportFileForMode,
} from "@/lib/cv-file-extractor";
import { ResumeDocumentSchema } from "@/lib/schemas/resume";

describe("1-Click CV Translation & LinkedIn Pre-processor (Paket B)", () => {
  beforeEach(() => {
    resetAiQuotaStoreForTests();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    resetAiQuotaStoreForTests();
  });

  describe("Title suffixing & deterministic field localization", () => {
    it("formats _id and _en suffixes cleanly without stacking", () => {
      expect(buildTranslatedDocTitle("CV Raka", "en")).toBe("CV Raka_en");
      expect(buildTranslatedDocTitle("CV Raka_en", "id")).toBe("CV Raka_id");
      expect(buildTranslatedDocTitle("CV_Raka_id", "en")).toBe("CV_Raka_en");
      expect(buildTranslatedDocTitle("CV_Raka_eng", "id")).toBe("CV_Raka_id");
    });

    it("localizes Indonesian provinces and leaves overseas cities intact", () => {
      expect(localizeLocationString("Makassar, Sulawesi Selatan", "en")).toBe(
        "Makassar, South Sulawesi, Indonesia"
      );
      expect(
        localizeLocationString("Makassar, South Sulawesi, Indonesia", "id")
      ).toBe("Makassar, Sulawesi Selatan");
      expect(localizeLocationString("Singapore", "id")).toBe("Singapore");
      expect(localizeLocationString("Remote", "en")).toBe("Remote");
    });
  });

  describe("applyTranslatedSegments & POST /api/ai/translate-cv", () => {
    it("preserves IDs, visibility switches, company names, URLs, and dates while applying narrative translations", () => {
      const source = createSampleResume();
      source.title = "CV_Budi_id";
      source.language = "id";
      source.basics.location = "Makassar, Sulawesi Selatan";
      source.sections.experience.items[0].isVisible = false;
      source.sections.experience.items[0].startDate = "Agu 2023";
      source.sections.experience.items[0].endDate = "Sekarang";
      source.sections.experience.items[0].location = "Jakarta, DKI Jakarta";

      const expItem = source.sections.experience.items[0];
      const firstBullet = expItem.bullets[0];

      const translated = applyTranslatedSegments(
        source,
        {
          headline: "Senior Frontend Engineer",
          summary: "Engineered accessible TypeScript web platforms.",
          items: [
            {
              id: expItem.id,
              position: "Lead Frontend Developer",
              bullets: [
                {
                  id: firstBullet.id,
                  text: "Reduced dashboard render latency by 40% with Next.js.",
                },
              ],
            },
          ],
        },
        "en"
      );

      expect(ResumeDocumentSchema.safeParse(translated).success).toBe(true);
      expect(translated.title).toBe("CV_Budi_en");
      expect(translated.language).toBe("en");
      expect(translated.basics.location).toBe("Makassar, South Sulawesi, Indonesia");
      expect(translated.basics.email).toBe(source.basics.email);
      expect(translated.basics.links).toEqual(source.basics.links);
      expect(translated.sections.experience.items[0].id).toBe(expItem.id);
      expect(translated.sections.experience.items[0].isVisible).toBe(false);
      expect(translated.sections.experience.items[0].company).toBe(
        expItem.company
      );
      expect(translated.sections.experience.items[0].position).toBe(
        "Lead Frontend Developer"
      );
      expect(translated.sections.experience.items[0].startDate).toBe("Aug 2023");
      expect(translated.sections.experience.items[0].endDate).toBe("Present");
      expect(translated.sections.experience.items[0].location).toBe(
        "Jakarta, Indonesia"
      );
      expect(translated.sections.experience.items[0].bullets[0].text).toBe(
        "Reduced dashboard render latency by 40% with Next.js."
      );
    });

    it("enforces auth, quota reservation/refund, and returns translated document via handleTranslateCvPost", async () => {
      vi.stubEnv("GOOGLE_GENERATIVE_AI_API_KEY", "test-key");
      const doc = createSampleResume();

      const unauthReq = new Request("http://localhost:3000/api/ai/translate-cv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ document: doc, targetLanguage: "en" }),
      });
      const unauthRes = await handleTranslateCvPost(unauthReq);
      expect(unauthRes.status).toBe(401);

      const failReq = new Request("http://localhost:3000/api/ai/translate-cv", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer valid",
        },
        body: JSON.stringify({ document: doc, targetLanguage: "en" }),
      });
      const failRes = await handleTranslateCvPost(failReq, {
        verifyIdToken: async () => ({ uid: "uid-tr-1", email: "a@b.com" }),
        translateSegments: async () => {
          throw new DOMException("Timeout", "TimeoutError");
        },
      });
      expect(failRes.status).toBe(504);
      expect(getAiQuotaSnapshot("uid-tr-1").translate.used).toBe(0);

      const okReq = new Request("http://localhost:3000/api/ai/translate-cv", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer valid",
        },
        body: JSON.stringify({ document: doc, targetLanguage: "en" }),
      });
      const okRes = await handleTranslateCvPost(okReq, {
        verifyIdToken: async () => ({ uid: "uid-tr-1", email: "a@b.com" }),
        translateSegments: async () => ({
          headline: "Frontend Engineer",
          items: [],
        }),
      });
      expect(okRes.status).toBe(200);
      const okJson = (await okRes.json()) as {
        document: { language: string; title: string };
        quota: { translate: { used: number; remaining: number } };
      };
      expect(okJson.document.language).toBe("en");
      expect(okJson.quota.translate.used).toBe(1);
      expect(okJson.quota.translate.remaining).toBe(2);
    });
  });

  describe("LinkedIn PDF artifact cleaner & parse-cv LinkedIn mode", () => {
    it("removes Page X of Y footers and rejoins split LinkedIn URLs", () => {
      const dirtyLinkedIn = [
        "Contact",
        "www.linkedin.com/in/",
        "rakapratama",
        "(LinkedIn)",
        "Top Skills",
        "TypeScript",
        "Page 1 of 2",
        "Summary",
        "Frontend Engineer focused on web accessibility.",
        "Halaman 2 dari 2",
      ].join("\n");

      const cleaned = cleanLinkedInExtractedText(dirtyLinkedIn);
      expect(cleaned).not.toContain("Page 1 of 2");
      expect(cleaned).not.toContain("Halaman 2 dari 2");
      expect(cleaned).toContain("www.linkedin.com/in/rakapratama (LinkedIn)");
      expect(cleaned).toContain("\n\nTop Skills");
      expect(cleaned).toContain("\n\nSummary");
    });

    it("passes source: linkedin cleanly through handleParseCvPost", async () => {
      vi.stubEnv("GOOGLE_GENERATIVE_AI_API_KEY", "test-key");
      const req = new Request("http://localhost:3000/api/ai/parse-cv", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer valid",
        },
        body: JSON.stringify({
          rawText:
            "Raka Pratama\nExperience\nPT Nusantara Tech\nFrontend Engineer\nJan 2023 - Present",
          preferredLanguage: "en",
          source: "linkedin",
        }),
      });

      let receivedSource: string | undefined;
      const res = await handleParseCvPost(req, {
        verifyIdToken: async () => ({ uid: "uid-li", email: "r@n.com" }),
        extractStructuredCv: async (input) => {
          receivedSource = input.source;
          return {
            documentTitle: "CV Raka Pratama",
            language: "en",
            fullName: "Raka Pratama",
            email: "",
            links: [],
            summary: "",
            experience: [],
            education: [],
            projects: [],
            skills: [],
            certifications: [],
            awards: [],
            volunteering: [],
            languages: [],
            customSections: [],
          };
        },
      });

      expect(res.status).toBe(200);
      expect(receivedSource).toBe("linkedin");
    });
  });

  describe("Import File Drag & Drop Mode Validation", () => {
    it("accepts PDF/DOCX/TXT in 'file' mode and guides .json to the Backup JSON tab", () => {
      expect(
        validateImportFileForMode(
          { name: "cv.pdf", type: "application/pdf", size: 1024 },
          "file"
        )
      ).toBeNull();
      expect(
        validateImportFileForMode(
          {
            name: "cv.docx",
            type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            size: 1024,
          },
          "file"
        )
      ).toBeNull();
      expect(
        validateImportFileForMode(
          { name: "backup.json", type: "application/json", size: 512 },
          "file"
        )
      ).toContain("Backup JSON");
      expect(
        validateImportFileForMode(
          { name: "huge.pdf", type: "application/pdf", size: MAX_CV_UPLOAD_BYTES + 1 },
          "file"
        )
      ).toContain("10 MB");
    });

    it("restricts 'linkedin' mode strictly to PDF files", () => {
      expect(
        validateImportFileForMode(
          { name: "Profile.pdf", type: "", size: 2048 },
          "linkedin"
        )
      ).toBeNull();
      expect(
        validateImportFileForMode(
          {
            name: "cv.docx",
            type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            size: 1024,
          },
          "linkedin"
        )
      ).toContain("PDF");
    });

    it("restricts 'json' mode strictly to .json files within 2 MB", () => {
      expect(
        validateImportFileForMode(
          { name: "craftfolio.json", type: "", size: 1024 },
          "json"
        )
      ).toBeNull();
      expect(
        validateImportFileForMode(
          { name: "cv.pdf", type: "application/pdf", size: 1024 },
          "json"
        )
      ).toContain(".json");
      expect(
        validateImportFileForMode(
          {
            name: "huge.json",
            type: "application/json",
            size: MAX_JSON_IMPORT_BYTES + 1,
          },
          "json"
        )
      ).toContain("2 MB");
    });
  });
});
