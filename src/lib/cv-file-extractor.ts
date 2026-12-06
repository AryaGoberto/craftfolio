import { extractTextFromPdfBuffer } from "@/lib/pdf-text-extractor";

const MAX_IMPORT_TEXT_CHARS = 35_000;
export const MAX_CV_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB upload cap
export const MAX_JSON_IMPORT_BYTES = 2 * 1024 * 1024; // 2 MB JSON backup cap
export const MAX_DOCX_UNCOMPRESSED_XML_BYTES = 5 * 1024 * 1024; // 5 MB anti-zip-bomb cap
const MAX_ZIP_ENTRIES = 2_000;

export type CvImportFileMode = "file" | "linkedin" | "json";

/** Checks whether a file is a PDF based on MIME type or `.pdf` extension. */
export function isPdfImportFile(file: Pick<File, "name" | "type">): boolean {
  const lowerName = file.name.toLowerCase();
  return file.type === "application/pdf" || lowerName.endsWith(".pdf");
}

/** Checks whether a file is JSON based on MIME type or `.json` extension. */
export function isJsonImportFile(file: Pick<File, "name" | "type">): boolean {
  const lowerName = file.name.toLowerCase();
  return file.type === "application/json" || lowerName.endsWith(".json");
}

/**
 * Validates an uploaded or dropped file against the active import tab mode
 * before reading its bytes in the browser.
 */
export function validateImportFileForMode(
  file: Pick<File, "name" | "type" | "size">,
  mode: CvImportFileMode
): string | null {
  if (mode === "linkedin") {
    if (!isPdfImportFile(file)) {
      return "Tab Dari LinkedIn hanya mendukung file PDF hasil Save to PDF dari LinkedIn.";
    }
    if (file.size > MAX_CV_UPLOAD_BYTES) {
      return "Ukuran file terlalu besar (maksimal 10 MB). Kompres file CV Anda terlebih dahulu.";
    }
    return null;
  }

  if (mode === "json") {
    if (!isJsonImportFile(file)) {
      return "Tab ini hanya menerima file backup .json Craftfolio. Untuk PDF/DOCX/TXT, gunakan tab Unggah CV.";
    }
    if (file.size > MAX_JSON_IMPORT_BYTES) {
      return "Ukuran file JSON melebihi batas maksimal (2 MB).";
    }
    return null;
  }

  if (isJsonImportFile(file)) {
    return "File .json adalah backup Craftfolio. Gunakan tab Backup JSON (.json) untuk mengimpornya.";
  }
  if (file.size > MAX_CV_UPLOAD_BYTES) {
    return "Ukuran file terlalu besar (maksimal 10 MB). Kompres file CV Anda terlebih dahulu.";
  }
  return null;
}

function decodeXmlEntities(xml: string): string {
  return xml
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_m, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) =>
      String.fromCodePoint(parseInt(hex, 16))
    );
}

/**
 * Decompresses raw DEFLATE bytes using standard Web Streams (`DecompressionStream`),
 * enforcing a strict output byte budget to neutralize decompression / zip bombs.
 */
async function inflateRawBytes(
  compressed: Uint8Array,
  maxOutputBytes: number = MAX_DOCX_UNCOMPRESSED_XML_BYTES
): Promise<Uint8Array> {
  const ds = new DecompressionStream("deflate-raw");
  const writer = ds.writable.getWriter();
  const copy = new Uint8Array(compressed.byteLength);
  copy.set(compressed);
  const writePromise = writer
    .write(copy)
    .then(() => writer.close())
    .catch(() => {
      // Ignore write abort errors when reader cancels early on limit breach
    });

  const reader = ds.readable.getReader();
  const chunks: Uint8Array[] = [];
  let totalLength = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        totalLength += value.length;
        if (totalLength > maxOutputBytes) {
          await reader.cancel().catch(() => {});
          await writer.abort().catch(() => {});
          throw new Error(
            "Ukuran konten terkompresi file DOCX melebihi batas aman (maksimal 5 MB)."
          );
        }
        chunks.push(value);
      }
    }
  } finally {
    await writePromise;
  }

  const merged = new Uint8Array(totalLength);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.length;
  }
  return merged;
}

/**
 * Extracts `word/document.xml` (plus optional `word/header*.xml`) from a `.docx` ZIP archive
 * via Central Directory scanning so Data Descriptors (flag bit 3) work reliably too.
 */
export async function extractTextFromDocxBuffer(
  data: ArrayBuffer | Uint8Array,
  options?: { maxUncompressedBytes?: number }
): Promise<string> {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
  if (bytes.byteLength > MAX_CV_UPLOAD_BYTES) {
    throw new Error("Ukuran file DOCX melebihi batas maksimal 10 MB.");
  }

  const maxUncompressedBytes =
    options?.maxUncompressedBytes ?? MAX_DOCX_UNCOMPRESSED_XML_BYTES;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  // Locate End of Central Directory (PK\x05\x06) near end of buffer
  const minEocdOffset = Math.max(0, bytes.length - 65_557);
  let eocdOffset = -1;
  for (let i = bytes.length - 22; i >= minEocdOffset; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }

  if (eocdOffset === -1) {
    throw new Error("File DOCX tidak valid (arsip ZIP tidak ditemukan).");
  }

  const centralDirOffset = view.getUint32(eocdOffset + 16, true);
  const entryCount = view.getUint16(eocdOffset + 10, true);
  if (entryCount > MAX_ZIP_ENTRIES) {
    throw new Error("Arsip DOCX memiliki terlalu banyak entri file.");
  }

  const decoder = new TextDecoder("utf-8");

  const xmlTexts: string[] = [];
  let cursor = centralDirOffset;
  let remainingUncompressedBudget = maxUncompressedBytes;

  for (let idx = 0; idx < entryCount && cursor + 46 <= bytes.length; idx++) {
    if (view.getUint32(cursor, true) !== 0x02014b50) break;

    const method = view.getUint16(cursor + 10, true);
    const compressedSize = view.getUint32(cursor + 20, true);
    const declaredUncompressedSize = view.getUint32(cursor + 24, true);
    const fileNameLen = view.getUint16(cursor + 28, true);
    const extraLen = view.getUint16(cursor + 30, true);
    const commentLen = view.getUint16(cursor + 32, true);
    const localHeaderOffset = view.getUint32(cursor + 42, true);

    const entryName = decoder.decode(
      bytes.subarray(cursor + 46, cursor + 46 + fileNameLen)
    );
    cursor += 46 + fileNameLen + extraLen + commentLen;

    const isRelevantXml =
      entryName === "word/document.xml" ||
      /^word\/header\d*\.xml$/.test(entryName);
    if (!isRelevantXml) continue;

    if (declaredUncompressedSize > remainingUncompressedBudget) {
      throw new Error(
        "Ukuran konten terkompresi file DOCX melebihi batas aman (maksimal 5 MB)."
      );
    }

    if (
      localHeaderOffset + 30 > bytes.length ||
      view.getUint32(localHeaderOffset, true) !== 0x04034b50
    ) {
      continue;
    }

    const localNameLen = view.getUint16(localHeaderOffset + 26, true);
    const localExtraLen = view.getUint16(localHeaderOffset + 28, true);
    const payloadStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const payloadEnd = payloadStart + compressedSize;

    if (payloadEnd > bytes.length) continue;
    const rawPayload = bytes.subarray(payloadStart, payloadEnd);

    let inflated: Uint8Array;
    if (method === 0) {
      if (rawPayload.byteLength > remainingUncompressedBudget) {
        throw new Error(
          "Ukuran konten terkompresi file DOCX melebihi batas aman (maksimal 5 MB)."
        );
      }
      inflated = rawPayload;
    } else if (method === 8) {
      inflated = await inflateRawBytes(rawPayload, remainingUncompressedBudget);
    } else {
      continue;
    }

    remainingUncompressedBudget -= inflated.byteLength;
    xmlTexts.push(decoder.decode(inflated));
  }

  if (xmlTexts.length === 0) {
    throw new Error("Konten word/document.xml tidak ditemukan di dalam DOCX.");
  }

  const plainText = xmlTexts
    .map((xml) =>
      decodeXmlEntities(
        xml
          .replace(/<w:tabs>[\s\S]*?<\/w:tabs>/g, "")
          .replace(/<w:tab[^>]*\/>/g, "\t")
          .replace(/<w:br[^>]*\/>/g, "\n")
          .replace(/<\/w:p>/g, "\n")
          .replace(/<\/w:tr>/g, "\n")
          .replace(/<\/w:tc>/g, "  ")
          .replace(/<[^>]+>/g, "")
      )
    )
    .join("\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (!plainText) {
    throw new Error("Tidak ada teks yang terbaca dari file DOCX.");
  }

  return plainText.slice(0, MAX_IMPORT_TEXT_CHARS);
}

/**
 * Extracts raw plain text in browser from an uploaded `.pdf`, `.docx`, or `.txt` file.
 */
export async function extractResumeFileText(file: File): Promise<string> {
  if (file.size > MAX_CV_UPLOAD_BYTES) {
    throw new Error(
      "Ukuran file terlalu besar (maksimal 10 MB). Kompres file CV Anda terlebih dahulu."
    );
  }

  const lowerName = file.name.toLowerCase();

  if (file.type === "application/pdf" || lowerName.endsWith(".pdf")) {
    const buffer = await file.arrayBuffer();
    const extracted = await extractTextFromPdfBuffer(buffer);
    const cleaned = extracted.fullText.trim();
    if (!cleaned) {
      throw new Error(
        "File PDF ini tidak memiliki teks yang bisa diekstrak (kemungkinan berupa hasil scan gambar)."
      );
    }
    return cleaned.slice(0, MAX_IMPORT_TEXT_CHARS);
  }

  if (
    file.type ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    lowerName.endsWith(".docx")
  ) {
    const buffer = await file.arrayBuffer();
    return extractTextFromDocxBuffer(buffer);
  }

  if (
    file.type.startsWith("text/") ||
    lowerName.endsWith(".txt") ||
    lowerName.endsWith(".md")
  ) {
    const text = (await file.text()).trim();
    if (!text) {
      throw new Error("File teks kosong.");
    }
    return text.slice(0, MAX_IMPORT_TEXT_CHARS);
  }

  throw new Error(
    "Format file belum didukung. Gunakan file PDF (.pdf), Word (.docx), atau teks (.txt)."
  );
}

const LINKEDIN_SECTION_HEADINGS = new Set([
  "contact",
  "kontak",
  "top skills",
  "keahlian teratas",
  "languages",
  "bahasa",
  "certifications",
  "licenses & certifications",
  "lisensi & sertifikasi",
  "honors-awards",
  "honors & awards",
  "penghargaan",
  "publications",
  "publikasi",
  "summary",
  "ringkasan",
  "about",
  "tentang",
  "experience",
  "pengalaman",
  "education",
  "pendidikan",
  "volunteering",
  "volunteer experience",
  "projects",
  "proyek",
]);

/**
 * Cleans artifacts commonly produced by LinkedIn's "More -> Save to PDF" export
 * (page footers like "Page 1 of 3", two-column heading merges, and "(LinkedIn)" URL tags).
 */
export function cleanLinkedInExtractedText(rawText: string): string {
  const normalized = rawText
    .replace(/\r\n/g, "\n")
    .replace(/\f/g, "\n")
    .replace(/[\u200B-\u200D\uFEFF]/g, "");

  const lines = normalized.split("\n");
  const cleanedLines: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (!trimmed) {
      cleanedLines.push("");
      continue;
    }

    // Remove LinkedIn pagination footers ("Page 1 of 3", "Halaman 2 dari 3")
    if (
      /^(page\s+\d+\s+of\s+\d+|halaman\s+\d+\s+dari\s+\d+)$/i.test(trimmed)
    ) {
      continue;
    }

    // Remove standalone bullet glyph lines left by PDF extraction
    if (/^[•·▪●]$/.test(trimmed)) {
      continue;
    }

    // Merge wrapped URL + "(LinkedIn)" or "(Portfolio)" tag back onto previous line
    if (/^\((linkedin|portfolio|personal|website)\)$/i.test(trimmed) && cleanedLines.length > 0) {
      const prev = cleanedLines.pop()!;
      cleanedLines.push(`${prev} ${trimmed}`);
      continue;
    }

    // Repair mid-word URL wraps like "www.linkedin.com/in/" + "username (LinkedIn)"
    if (
      cleanedLines.length > 0 &&
      /https?:\/\/[^\s]*$|linkedin\.com\/in\/$/i.test(cleanedLines[cleanedLines.length - 1])
    ) {
      const prev = cleanedLines.pop()!;
      cleanedLines.push(`${prev}${trimmed}`);
      continue;
    }

    // Ensure clean paragraph separation before known LinkedIn headings
    if (LINKEDIN_SECTION_HEADINGS.has(trimmed.toLowerCase())) {
      if (cleanedLines.length > 0 && cleanedLines[cleanedLines.length - 1] !== "") {
        cleanedLines.push("");
      }
      cleanedLines.push(trimmed);
      continue;
    }

    cleanedLines.push(trimmed);
  }

  return cleanedLines
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, MAX_IMPORT_TEXT_CHARS);
}
