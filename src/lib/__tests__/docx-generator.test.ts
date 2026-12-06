import fs from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { createEmptyResume, createSampleResume } from "@/lib/default-resume";
import { extractTextFromDocxBuffer } from "@/lib/cv-file-extractor";
import {
  buildDocxFilename,
  generateResumeDocxBlob,
  generateResumeDocxBytes,
} from "@/lib/docx-generator";

/** Minimal central-directory ZIP entry reader to inspect generated OOXML files inside tests. */
async function readZipEntryText(
  bytes: Uint8Array,
  targetPath: string
): Promise<string | null> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const decoder = new TextDecoder("utf-8");

  let eocdOffset = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65_557); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) return null;

  let cursor = view.getUint32(eocdOffset + 16, true);
  const entryCount = view.getUint16(eocdOffset + 10, true);

  for (let idx = 0; idx < entryCount && cursor + 46 <= bytes.length; idx++) {
    if (view.getUint32(cursor, true) !== 0x02014b50) break;

    const method = view.getUint16(cursor + 10, true);
    const compressedSize = view.getUint32(cursor + 20, true);
    const nameLen = view.getUint16(cursor + 28, true);
    const extraLen = view.getUint16(cursor + 30, true);
    const commentLen = view.getUint16(cursor + 32, true);
    const localOffset = view.getUint32(cursor + 42, true);

    const entryName = decoder.decode(
      bytes.subarray(cursor + 46, cursor + 46 + nameLen)
    );
    cursor += 46 + nameLen + extraLen + commentLen;

    if (entryName !== targetPath) continue;
    if (localOffset + 30 > bytes.length) return null;

    const localNameLen = view.getUint16(localOffset + 26, true);
    const localExtraLen = view.getUint16(localOffset + 28, true);
    const payloadStart = localOffset + 30 + localNameLen + localExtraLen;
    const payload = bytes.subarray(payloadStart, payloadStart + compressedSize);

    if (method === 0) {
      return decoder.decode(payload);
    }
    if (method === 8) {
      const ds = new DecompressionStream("deflate-raw");
      const writer = ds.writable.getWriter();
      const copy = new Uint8Array(payload.byteLength);
      copy.set(payload);
      const writePromise = writer.write(copy).then(() => writer.close());
      const chunks: Uint8Array[] = [];
      const reader = ds.readable.getReader();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) chunks.push(value);
      }
      await writePromise;
      const total = chunks.reduce((sum, c) => sum + c.length, 0);
      const merged = new Uint8Array(total);
      let offset = 0;
      for (const c of chunks) {
        merged.set(c, offset);
        offset += c.length;
      }
      return decoder.decode(merged);
    }
  }

  return null;
}

describe("docx-generator (Single-Column ATS Word Export)", () => {
  it("generates a valid .docx Blob that round-trips cleanly through extractTextFromDocxBuffer in linear order", async () => {
    const doc = createSampleResume("2026-01-01T00:00:00.000Z");
    doc.basics.fullName = "Arya Gunavaro Goberto";
    doc.config.templateId = "modern-minimal";
    doc.config.sectionOrder = [
      "summary",
      "skills",
      "experience",
      "projects",
      "education",
    ];

    const blob = await generateResumeDocxBlob(doc);
    expect(blob).toBeInstanceOf(Blob);
    expect(blob.type).toBe(
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    );
    expect(blob.size).toBeGreaterThan(1500);

    const buffer = await blob.arrayBuffer();
    const headerBytes = new Uint8Array(buffer.slice(0, 2));
    expect(String.fromCharCode(headerBytes[0], headerBytes[1])).toBe("PK");

    const extracted = await extractTextFromDocxBuffer(buffer);

    expect(extracted).toContain("ARYA GUNAVARO GOBERTO");
    expect(extracted).toContain(doc.basics.email);
    expect(extracted).toContain("Jakarta, Indonesia");

    const summaryIdx = extracted.indexOf("SUMMARY");
    const skillsIdx = extracted.indexOf("SKILLS");
    const expIdx = extracted.indexOf("EXPERIENCE");
    const projIdx = extracted.indexOf("PROJECTS");
    const eduIdx = extracted.indexOf("EDUCATION");

    expect(summaryIdx).toBeGreaterThan(-1);
    expect(skillsIdx).toBeGreaterThan(summaryIdx);
    expect(expIdx).toBeGreaterThan(skillsIdx);
    expect(projIdx).toBeGreaterThan(expIdx);
    expect(eduIdx).toBeGreaterThan(projIdx);
  });

  it("strictly omits hidden sections, hidden items, hidden bullets, and blank items", async () => {
    const doc = createSampleResume("2026-01-01T00:00:00.000Z");
    doc.config.sectionOrder = [
      "summary",
      "experience",
      "projects",
      "skills",
      "certifications",
      "awards",
      "volunteering",
      "languages",
      "custom:blank-sec",
      "custom:visible-sec",
    ];

    doc.basics.summary.isVisible = false;
    doc.sections.projects.isVisible = false;
    doc.sections.experience.items[1].isVisible = false;
    doc.sections.experience.items[0].bullets[1].isVisible = false;
    doc.basics.links.push({
      id: "hidden-link",
      label: "Secret Blog",
      url: "https://secret.invalid/hidden",
      isVisible: false,
    });

    doc.sections.customSections = [
      {
        id: "blank-sec",
        title: "Empty Custom Section",
        isVisible: true,
        items: [
          {
            id: "blank-1",
            isVisible: true,
            title: "   ",
            subtitle: "",
            date: "",
            bullets: [{ id: "bb-1", isVisible: true, text: "   " }],
          },
        ],
      },
      {
        id: "visible-sec",
        title: "Publications",
        isVisible: true,
        items: [
          {
            id: "pub-1",
            isVisible: true,
            title: "Linear Resume Parsing Study",
            subtitle: "IEEE Workshop",
            date: "2025",
            bullets: [
              {
                id: "pb-1",
                isVisible: true,
                text: "Evaluated ATS parser ordering across 50 documents.",
              },
              {
                id: "pb-hidden",
                isVisible: false,
                text: "Hidden bullet never exported.",
              },
            ],
          },
        ],
      },
    ];

    const bytes = await generateResumeDocxBytes(doc);
    const extracted = await extractTextFromDocxBuffer(bytes);

    expect(extracted).not.toContain("Frontend Engineer with 3+ years");
    expect(extracted).not.toContain("Craftfolio Builder");
    expect(extracted).not.toContain("Startup Edukasi ID");
    expect(extracted).not.toContain("Architected a modular design system");
    expect(extracted).not.toContain("secret.invalid");
    expect(extracted).not.toContain("Empty Custom Section");
    expect(extracted).not.toContain("Hidden bullet never exported");

    expect(extracted).toContain("improving page render speed by 40%");
    expect(extracted).toContain("Publications");
    expect(extracted).toContain("Frontend Engineer\tJan 2023 – Present");
    expect(extracted).not.toContain("\n\tFrontend Engineer");
    expect(extracted).toContain("Linear Resume Parsing Study\t2025");
    expect(extracted).toContain("Evaluated ATS parser ordering across 50 documents.");
  });

  it("uses pure single-column OOXML with no layout tables or floating text boxes and preserves safe hyperlinks", async () => {
    const doc = createSampleResume("2026-01-01T00:00:00.000Z");
    doc.config.templateId = "classic-latex";
    doc.basics.links = [
      {
        id: "safe-li",
        label: "LinkedIn",
        url: "linkedin.com/in/raka-pratama",
        isVisible: true,
      },
      {
        id: "unsafe-xss",
        label: "Unsafe",
        url: "javascript:alert(1)",
        isVisible: true,
      },
    ];
    doc.sections.projects.isVisible = true;
    doc.sections.projects.items[0].url = "github.com/raka/craftfolio";
    doc.sections.certifications.isVisible = true;
    doc.sections.certifications.items = [
      {
        id: "cert-1",
        isVisible: true,
        name: "AWS Certified Developer",
        issuer: "Amazon Web Services",
        date: "2025",
        url: "https://aws.amazon.com/certification",
      },
    ];
    doc.sections.awards.isVisible = true;
    doc.sections.awards.items = [
      {
        id: "award-1",
        isVisible: true,
        title: "Best Hackathon Project",
        issuer: "TechConf",
        date: "2024",
        description: "Built accessible career tooling in 24 hours.",
      },
    ];
    doc.sections.languages.isVisible = true;
    doc.sections.languages.items = [
      {
        id: "lang-1",
        isVisible: true,
        language: "Bahasa Indonesia",
        proficiency: "Native",
      },
    ];
    doc.config.sectionOrder = [
      "summary",
      "experience",
      "projects",
      "certifications",
      "awards",
      "languages",
      "skills",
    ];

    const bytes = await generateResumeDocxBytes(doc);
    const documentXml = await readZipEntryText(bytes, "word/document.xml");
    const relsXml = await readZipEntryText(
      bytes,
      "word/_rels/document.xml.rels"
    );

    expect(documentXml).toBeTruthy();
    expect(relsXml).toBeTruthy();

    // Strictly single-column ATS structure: zero tables, zero floating text boxes
    expect(documentXml).not.toContain("<w:tbl");
    expect(documentXml).not.toContain("<w:txbxContent");
    expect(documentXml).not.toContain("<w:framePr");

    // Structured Heading hierarchy + right tab stops
    expect(documentXml).toContain("Heading1");
    expect(documentXml).toContain("Heading2");
    expect(documentXml).toContain("<w:tab/>");

    // Safe active hyperlinks present in relationships; javascript: blocked
    expect(relsXml).toContain(`mailto:${doc.basics.email}`);
    expect(relsXml).toContain("https://linkedin.com/in/raka-pratama");
    expect(relsXml).toContain("https://github.com/raka/craftfolio");
    expect(relsXml).toContain("https://aws.amazon.com/certification");
    expect(relsXml).not.toContain("javascript:");

    // Verify all visible extra sections survive extraction cleanly
    const extracted = await extractTextFromDocxBuffer(bytes);
    expect(extracted).toContain("AWS Certified Developer");
    expect(extracted).toContain("Best Hackathon Project");
    expect(extracted).toContain("Bahasa Indonesia (Native)");
  });

  it("handles minimal empty resumes without throwing and sanitizes download filenames", async () => {
    const empty = createEmptyResume("cv-empty", "CV Product Manager!");
    empty.basics.fullName = "  Raka / Pratama  ";
    expect(buildDocxFilename(empty)).toBe("Raka_Pratama_CV.docx");

    const fallback = createEmptyResume("cv-2", "");
    fallback.basics.fullName = "";
    fallback.title = "   ";
    expect(buildDocxFilename(fallback)).toBe("CV_CV.docx");

    const bytes = await generateResumeDocxBytes(empty);
    const extracted = await extractTextFromDocxBuffer(bytes);
    expect(extracted).toContain("Raka / Pratama");
  });

  it("supports LETTER page size, font presets, Indonesian summary headings, and volunteering sections", async () => {
    const doc = createSampleResume("2026-01-01T00:00:00.000Z");
    doc.language = "id";
    doc.config.templateId = "executive";
    doc.config.paperSize = "LETTER";
    doc.config.density = "compact";
    doc.config.fontFamily = "georgia";
    doc.sections.volunteering = {
      title: "Pengalaman Organisasi",
      isVisible: true,
      items: [
        {
          id: "vol-1",
          isVisible: true,
          company: "Komunitas Dev ID",
          position: "Mentor Frontend",
          location: "Makassar",
          startDate: "2024",
          endDate: "Sekarang",
          bullets: [
            {
              id: "vb-1",
              isVisible: true,
              text: "Membimbing 20 mahasiswa menyusun portofolio web aksesibel.",
            },
          ],
        },
      ],
    };
    doc.config.sectionOrder = ["summary", "volunteering"];

    const bytes = await generateResumeDocxBytes(doc);
    const documentXml = await readZipEntryText(bytes, "word/document.xml");

    expect(documentXml).toContain('w:w="12240"');
    expect(documentXml).toContain('w:h="15840"');
    expect(documentXml).toContain("Georgia");

    const extracted = await extractTextFromDocxBuffer(bytes);
    expect(extracted).toContain("RINGKASAN PROFESIONAL");
    expect(extracted).toContain("PENGALAMAN ORGANISASI");
    expect(extracted).toContain("Komunitas Dev ID — Mentor Frontend\t2024 – Sekarang");
    expect(extracted).toContain(
      "Membimbing 20 mahasiswa menyusun portofolio web aksesibel."
    );
  });

  it("keeps EditorTopBar and CvDocumentCard free of static docx imports so initial bundles stay lean", async () => {
    const root = process.cwd();
    const [topBarSrc, cardSrc] = await Promise.all([
      fs.readFile(
        path.join(root, "src/components/editor/EditorTopBar.tsx"),
        "utf8"
      ),
      fs.readFile(
        path.join(root, "src/components/dashboard/CvDocumentCard.tsx"),
        "utf8"
      ),
    ]);

    for (const src of [topBarSrc, cardSrc]) {
      expect(src).not.toMatch(/^\s*import\s+.*from\s+["']docx["']/m);
      expect(src).not.toMatch(
        /^\s*import\s+.*from\s+["']@\/lib\/docx-generator["']/m
      );
      expect(src).toContain('import("@/lib/docx-generator")');
    }
  });
});
