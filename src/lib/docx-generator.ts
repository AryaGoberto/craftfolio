import {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  HeadingLevel,
  LineRuleType,
  Packer,
  Paragraph,
  type ParagraphChild,
  Tab,
  TabStopType,
  TextRun,
  UnderlineType,
} from "docx";
import {
  getSafeResumeFilenameBase,
  triggerBrowserDownload,
} from "@/lib/download-utils";
import {
  getVisibleNonEmptyBullets,
  isNonEmptyAwardItem,
  isNonEmptyCertificationItem,
  isNonEmptyCustomItem,
  isNonEmptyEducationItem,
  isNonEmptyExperienceItem,
  isNonEmptyLanguageItem,
  isNonEmptyProjectItem,
  isNonEmptySkillItem,
  normalizeParagraphText,
  normalizeSmallCapsTitle,
} from "@/lib/resume-item-utils";
import type {
  BulletPoint,
  FontFamilyPreset,
  PaperSize,
  ResumeDocument,
  SectionKey,
} from "@/lib/schemas/resume";
import { DENSITY_TOKENS } from "@/lib/template-tokens";
import { normalizeUrl, toMailtoHref } from "@/lib/url-utils";

export const DOCX_MIME_TYPE =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

const PAPER_TWIPS: Record<PaperSize, { width: number; height: number }> = {
  A4: { width: 11906, height: 16838 }, // 210mm x 297mm
  LETTER: { width: 12240, height: 15840 }, // 8.5in x 11in
};

const DOCX_FONT_MAP: Record<FontFamilyPreset, string> = {
  inter: "Inter",
  roboto: "Roboto",
  serif: "Times New Roman",
  georgia: "Georgia",
};

interface DocxRenderCtx {
  font: string;
  inkColor: string;
  subInkColor: string;
  mutedColor: string;
  bodyHalfPt: number;
  subHalfPt: number;
  headingHalfPt: number;
  nameHalfPt: number;
  lineSpacingTwips: number;
  sectionGapTwips: number;
  itemGapTwips: number;
  bulletGapTwips: number;
  contentWidthTwips: number;
  listIndentTwips: number;
  isClassic: boolean;
  isModern: boolean;
  isExecutive: boolean;
}

function ptToTwips(pt: number): number {
  return Math.round(pt * 20);
}

function ptToHalfPt(pt: number): number {
  return Math.round(pt * 2);
}

function createLinkRun(
  label: string,
  href: string,
  ctx: DocxRenderCtx,
  options?: {
    bold?: boolean;
    italics?: boolean;
    size?: number;
    underline?: boolean;
    color?: string;
  }
): ParagraphChild {
  const cleanLabel = label.trim();
  const size = options?.size ?? ctx.subHalfPt;
  const color = options?.color ?? ctx.subInkColor;
  const run = new TextRun({
    text: cleanLabel,
    font: ctx.font,
    size,
    bold: options?.bold,
    italics: options?.italics,
    color,
    underline:
      options?.underline === false
        ? undefined
        : { type: UnderlineType.SINGLE, color },
  });

  if (!href) {
    return run;
  }

  return new ExternalHyperlink({
    link: href,
    children: [run],
  });
}

function createSplitHeaderParagraph(
  leftChildren: ParagraphChild[],
  rightText: string,
  ctx: DocxRenderCtx,
  options?: {
    rightItalics?: boolean;
    rightSize?: number;
    beforeTwips?: number;
    afterTwips?: number;
    keepNext?: boolean;
  }
): Paragraph {
  const cleanRight = rightText.trim();
  const children: ParagraphChild[] = [...leftChildren];
  if (cleanRight) {
    children.push(
      new TextRun({
        children: [new Tab(), cleanRight],
        font: ctx.font,
        size:
          options?.rightSize ??
          (ctx.isClassic ? ctx.bodyHalfPt : ctx.subHalfPt),
        italics: options?.rightItalics,
        color: ctx.subInkColor,
      })
    );
  }

  return new Paragraph({
    children,
    indent: ctx.listIndentTwips ? { left: ctx.listIndentTwips } : undefined,
    tabStops: cleanRight
      ? [{ type: TabStopType.RIGHT, position: ctx.contentWidthTwips }]
      : undefined,
    spacing: {
      before: options?.beforeTwips ?? 0,
      after: options?.afterTwips ?? 20,
      line: ctx.lineSpacingTwips,
      lineRule: LineRuleType.AUTO,
    },
    keepNext: options?.keepNext,
  });
}

function createSectionHeadingParagraph(
  rawTitle: string,
  ctx: DocxRenderCtx,
  isFirstSection: boolean
): Paragraph {
  const titleText = ctx.isClassic
    ? normalizeSmallCapsTitle(rawTitle)
    : rawTitle.trim().toUpperCase();

  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    keepNext: true,
    border: {
      bottom: {
        style: BorderStyle.SINGLE,
        size: 6,
        space: 2,
        color: ctx.isModern ? "D4D4D8" : "000000",
      },
    },
    spacing: {
      before: isFirstSection ? 60 : ctx.sectionGapTwips,
      after: 80,
      line: ctx.lineSpacingTwips,
      lineRule: LineRuleType.AUTO,
    },
    children: [
      new TextRun({
        text: titleText,
        font: ctx.font,
        size: ctx.headingHalfPt,
        bold: !ctx.isClassic,
        smallCaps: ctx.isClassic,
        color: "000000",
      }),
    ],
  });
}

function createBulletParagraphs(
  bullets: BulletPoint[],
  ctx: DocxRenderCtx
): Paragraph[] {
  const visible = getVisibleNonEmptyBullets(bullets);
  const bulletSize = ctx.isClassic ? ctx.subHalfPt : ctx.bodyHalfPt;

  return visible.map(
    (b, idx) =>
      new Paragraph({
        bullet: { level: 0 },
        indent: {
          left: ctx.listIndentTwips + 260,
          hanging: 180,
        },
        spacing: {
          before: idx === 0 ? 20 : 0,
          after: ctx.bulletGapTwips,
          line: ctx.lineSpacingTwips,
          lineRule: LineRuleType.AUTO,
        },
        children: [
          new TextRun({
            text: normalizeParagraphText(b.text),
            font: ctx.font,
            size: bulletSize,
            color: ctx.subInkColor,
          }),
        ],
      })
  );
}

function buildHeaderParagraphs(
  doc: ResumeDocument,
  ctx: DocxRenderCtx
): Paragraph[] {
  const { basics } = doc;
  const paragraphs: Paragraph[] = [];
  const headerAlign =
    ctx.isModern || ctx.isExecutive
      ? AlignmentType.LEFT
      : AlignmentType.CENTER;

  const rawName = basics.fullName.trim() || "Nama Lengkap";
  const displayName = ctx.isClassic ? rawName : rawName.toUpperCase();

  paragraphs.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      alignment: headerAlign,
      spacing: {
        before: 0,
        after: 40,
        line: ctx.lineSpacingTwips,
        lineRule: LineRuleType.AUTO,
      },
      children: [
        new TextRun({
          text: displayName,
          font: ctx.font,
          size: ctx.nameHalfPt,
          bold: true,
          color: "000000",
        }),
      ],
    })
  );

  if (ctx.isExecutive && basics.headline?.trim()) {
    paragraphs.push(
      new Paragraph({
        alignment: headerAlign,
        spacing: {
          before: 0,
          after: 40,
          line: ctx.lineSpacingTwips,
          lineRule: LineRuleType.AUTO,
        },
        children: [
          new TextRun({
            text: basics.headline.trim(),
            font: ctx.font,
            size: ctx.subHalfPt + 1,
            color: ctx.mutedColor,
          }),
        ],
      })
    );
  }

  interface HeaderContactPart {
    text: string;
    href?: string;
  }

  const parts: HeaderContactPart[] = [];
  if (basics.phone?.trim()) {
    parts.push({ text: basics.phone.trim() });
  }
  if (basics.email?.trim()) {
    parts.push({
      text: basics.email.trim(),
      href: toMailtoHref(basics.email),
    });
  }
  for (const link of basics.links) {
    if (!link.isVisible || !link.url.trim()) continue;
    const urlText = link.url.trim();
    parts.push({
      text: urlText,
      href: normalizeUrl(urlText) || undefined,
    });
  }
  if (!ctx.isClassic && basics.location?.trim()) {
    parts.push({ text: basics.location.trim() });
  }

  if (parts.length > 0) {
    const separator = ctx.isClassic ? "  |  " : "  •  ";
    const runs: ParagraphChild[] = [];
    parts.forEach((part, idx) => {
      if (idx > 0) {
        runs.push(
          new TextRun({
            text: separator,
            font: ctx.font,
            size: ctx.subHalfPt,
            color: ctx.subInkColor,
          })
        );
      }
      if (part.href) {
        runs.push(
          createLinkRun(part.text, part.href, ctx, {
            size: ctx.subHalfPt,
            underline: ctx.isClassic,
          })
        );
      } else {
        runs.push(
          new TextRun({
            text: part.text,
            font: ctx.font,
            size: ctx.subHalfPt,
            color: ctx.subInkColor,
          })
        );
      }
    });

    paragraphs.push(
      new Paragraph({
        alignment: headerAlign,
        spacing: {
          before: 0,
          after: Math.max(80, Math.round(ctx.sectionGapTwips * 0.7)),
          line: ctx.lineSpacingTwips,
          lineRule: LineRuleType.AUTO,
        },
        children: runs,
      })
    );
  }

  return paragraphs;
}

function buildSectionParagraphs(
  doc: ResumeDocument,
  key: SectionKey,
  ctx: DocxRenderCtx,
  isFirstSection: boolean
): Paragraph[] {
  const { basics, sections } = doc;
  const paragraphs: Paragraph[] = [];

  if (key === "summary") {
    const normalizedSummary = normalizeParagraphText(basics.summary.text);
    if (!basics.summary.isVisible || !normalizedSummary) return [];

    if (!ctx.isClassic) {
      const summaryHeading =
        doc.language === "id" ? "Ringkasan Profesional" : "Summary";
      paragraphs.push(
        createSectionHeadingParagraph(summaryHeading, ctx, isFirstSection)
      );
    }

    const blocks = normalizedSummary.split("\n\n");
    blocks.forEach((para, idx) => {
      paragraphs.push(
        new Paragraph({
          alignment: AlignmentType.BOTH,
          spacing: {
            before:
              idx === 0 && ctx.isClassic && !isFirstSection
                ? ctx.sectionGapTwips
                : 0,
            after: idx < blocks.length - 1 ? 80 : 40,
            line: ctx.lineSpacingTwips,
            lineRule: LineRuleType.AUTO,
          },
          children: [
            new TextRun({
              text: para,
              font: ctx.font,
              size: ctx.bodyHalfPt,
              color: ctx.inkColor,
            }),
          ],
        })
      );
    });
    return paragraphs;
  }

  if (key.startsWith("custom:")) {
    const customId = key.replace("custom:", "");
    const custom = sections.customSections.find((cs) => cs.id === customId);
    if (!custom || !custom.isVisible || !custom.title.trim()) return [];
    const items = custom.items.filter(
      (i) => i.isVisible && isNonEmptyCustomItem(i)
    );
    if (items.length === 0) return [];

    paragraphs.push(
      createSectionHeadingParagraph(custom.title, ctx, isFirstSection)
    );

    items.forEach((item, idx) => {
      paragraphs.push(
        createSplitHeaderParagraph(
          [
            new TextRun({
              text: item.title.trim(),
              font: ctx.font,
              size: ctx.bodyHalfPt,
              bold: true,
              color: ctx.inkColor,
            }),
          ],
          item.date?.trim() || "",
          ctx,
          {
            beforeTwips: idx === 0 ? 0 : ctx.itemGapTwips,
            afterTwips: item.subtitle?.trim() ? 10 : 20,
            keepNext: true,
          }
        )
      );

      if (item.subtitle?.trim()) {
        paragraphs.push(
          new Paragraph({
            indent: ctx.listIndentTwips
              ? { left: ctx.listIndentTwips }
              : undefined,
            spacing: {
              before: 0,
              after: 20,
              line: ctx.lineSpacingTwips,
              lineRule: LineRuleType.AUTO,
            },
            keepNext: getVisibleNonEmptyBullets(item.bullets).length > 0,
            children: [
              new TextRun({
                text: item.subtitle.trim(),
                font: ctx.font,
                size: ctx.subHalfPt,
                italics: true,
                color: ctx.subInkColor,
              }),
            ],
          })
        );
      }

      paragraphs.push(...createBulletParagraphs(item.bullets, ctx));
    });

    return paragraphs;
  }

  switch (key) {
    case "experience":
    case "volunteering": {
      const group = sections[key];
      const items = group.items.filter(
        (i) => i.isVisible && isNonEmptyExperienceItem(i)
      );
      if (!group.isVisible || items.length === 0) return [];

      paragraphs.push(
        createSectionHeadingParagraph(group.title, ctx, isFirstSection)
      );

      items.forEach((item, idx) => {
        const primaryLeft = ctx.isClassic
          ? item.position.trim() || item.company.trim()
          : [item.company.trim(), item.position.trim()]
              .filter(Boolean)
              .join(" — ");
        const dateText = [item.startDate.trim(), item.endDate.trim()]
          .filter(Boolean)
          .join(" – ");
        const sublineLeft = ctx.isClassic
          ? item.position.trim()
            ? [item.company.trim(), item.location?.trim()]
                .filter(Boolean)
                .join(" - ")
            : item.location?.trim() || ""
          : item.location?.trim() || "";
        const bullets = createBulletParagraphs(item.bullets, ctx);

        paragraphs.push(
          createSplitHeaderParagraph(
            [
              new TextRun({
                text: primaryLeft,
                font: ctx.font,
                size: ctx.bodyHalfPt,
                bold: true,
                color: ctx.inkColor,
              }),
            ],
            dateText,
            ctx,
            {
              beforeTwips: idx === 0 ? 0 : ctx.itemGapTwips,
              afterTwips: sublineLeft ? 10 : 20,
              keepNext: Boolean(sublineLeft) || bullets.length > 0,
            }
          )
        );

        if (sublineLeft) {
          paragraphs.push(
            new Paragraph({
              indent: ctx.listIndentTwips
                ? { left: ctx.listIndentTwips }
                : undefined,
              spacing: {
                before: 0,
                after: 20,
                line: ctx.lineSpacingTwips,
                lineRule: LineRuleType.AUTO,
              },
              keepNext: bullets.length > 0,
              children: [
                new TextRun({
                  text: sublineLeft,
                  font: ctx.font,
                  size: ctx.subHalfPt,
                  italics: true,
                  color: ctx.subInkColor,
                }),
              ],
            })
          );
        }

        paragraphs.push(...bullets);
      });

      return paragraphs;
    }

    case "education": {
      const group = sections.education;
      const items = group.items.filter(
        (i) => i.isVisible && isNonEmptyEducationItem(i)
      );
      if (!group.isVisible || items.length === 0) return [];

      paragraphs.push(
        createSectionHeadingParagraph(group.title, ctx, isFirstSection)
      );

      items.forEach((item, idx) => {
        const degreeText = [
          item.degree.trim(),
          item.field?.trim() || "",
          item.gpa?.trim() ? `GPA: ${item.gpa.trim()}` : "",
        ]
          .filter(Boolean)
          .join(" · ");
        const dateText = [item.startDate.trim(), item.endDate.trim()]
          .filter(Boolean)
          .join(" – ");
        const bullets = createBulletParagraphs(item.bullets, ctx);

        paragraphs.push(
          createSplitHeaderParagraph(
            [
              new TextRun({
                text: item.institution.trim(),
                font: ctx.font,
                size: ctx.bodyHalfPt,
                bold: true,
                color: ctx.inkColor,
              }),
            ],
            item.location?.trim() || "",
            ctx,
            {
              beforeTwips: idx === 0 ? 0 : ctx.itemGapTwips,
              afterTwips: degreeText || dateText ? 10 : 20,
              keepNext: Boolean(degreeText || dateText) || bullets.length > 0,
            }
          )
        );

        if (degreeText || dateText) {
          paragraphs.push(
            createSplitHeaderParagraph(
              degreeText
                ? [
                    new TextRun({
                      text: degreeText,
                      font: ctx.font,
                      size: ctx.subHalfPt,
                      italics: true,
                      color: ctx.subInkColor,
                    }),
                  ]
                : [],
              dateText,
              ctx,
              {
                rightItalics: true,
                rightSize: ctx.subHalfPt,
                afterTwips: 20,
                keepNext: bullets.length > 0,
              }
            )
          );
        }

        paragraphs.push(...bullets);
      });

      return paragraphs;
    }

    case "projects": {
      const group = sections.projects;
      const items = group.items.filter(
        (i) => i.isVisible && isNonEmptyProjectItem(i)
      );
      if (!group.isVisible || items.length === 0) return [];

      paragraphs.push(
        createSectionHeadingParagraph(group.title, ctx, isFirstSection)
      );

      items.forEach((item, idx) => {
        const leftRuns: ParagraphChild[] = [];
        if (item.name.trim()) {
          leftRuns.push(
            new TextRun({
              text: item.name.trim(),
              font: ctx.font,
              size: ctx.bodyHalfPt,
              bold: true,
              color: ctx.inkColor,
            })
          );
        }
        if (item.techStack?.trim()) {
          leftRuns.push(
            new TextRun({
              text: leftRuns.length > 0 ? ` | ${item.techStack.trim()}` : item.techStack.trim(),
              font: ctx.font,
              size: ctx.subHalfPt,
              italics: true,
              color: ctx.subInkColor,
            })
          );
        }

        const projectHref = item.url?.trim() ? normalizeUrl(item.url.trim()) : "";
        const bullets = createBulletParagraphs(item.bullets, ctx);

        paragraphs.push(
          createSplitHeaderParagraph(leftRuns, item.date?.trim() || "", ctx, {
            beforeTwips: idx === 0 ? 0 : ctx.itemGapTwips,
            afterTwips: item.url?.trim() ? 10 : 20,
            keepNext: Boolean(item.url?.trim()) || bullets.length > 0,
          })
        );

        if (item.url?.trim()) {
          const cleanUrlLabel = item.url.trim();
          paragraphs.push(
            new Paragraph({
              indent: ctx.listIndentTwips
                ? { left: ctx.listIndentTwips }
                : undefined,
              spacing: {
                before: 0,
                after: 20,
                line: ctx.lineSpacingTwips,
                lineRule: LineRuleType.AUTO,
              },
              keepNext: bullets.length > 0,
              children: [
                projectHref
                  ? createLinkRun(cleanUrlLabel, projectHref, ctx, {
                      italics: true,
                      size: ctx.subHalfPt,
                      underline: true,
                    })
                  : new TextRun({
                      text: cleanUrlLabel,
                      font: ctx.font,
                      size: ctx.subHalfPt,
                      italics: true,
                      color: ctx.subInkColor,
                    }),
              ],
            })
          );
        }

        paragraphs.push(...bullets);
      });

      return paragraphs;
    }

    case "skills": {
      const group = sections.skills;
      const items = group.items.filter(
        (i) => i.isVisible && isNonEmptySkillItem(i)
      );
      if (!group.isVisible || items.length === 0) return [];

      paragraphs.push(
        createSectionHeadingParagraph(group.title, ctx, isFirstSection)
      );

      const lineSize = ctx.isClassic ? ctx.subHalfPt : ctx.bodyHalfPt;
      items.forEach((item) => {
        const runs: ParagraphChild[] = [];
        if (item.category.trim()) {
          runs.push(
            new TextRun({
              text: `${item.category.trim()}: `,
              font: ctx.font,
              size: lineSize,
              bold: true,
              color: ctx.inkColor,
            })
          );
        }
        if (item.skills.trim()) {
          runs.push(
            new TextRun({
              text: item.skills.trim(),
              font: ctx.font,
              size: lineSize,
              color: ctx.subInkColor,
            })
          );
        }

        paragraphs.push(
          new Paragraph({
            indent: ctx.listIndentTwips
              ? { left: ctx.listIndentTwips }
              : undefined,
            spacing: {
              before: 0,
              after: ctx.bulletGapTwips,
              line: ctx.lineSpacingTwips,
              lineRule: LineRuleType.AUTO,
            },
            children: runs,
          })
        );
      });

      return paragraphs;
    }

    case "certifications": {
      const group = sections.certifications;
      const items = group.items.filter(
        (i) => i.isVisible && isNonEmptyCertificationItem(i)
      );
      if (!group.isVisible || items.length === 0) return [];

      paragraphs.push(
        createSectionHeadingParagraph(group.title, ctx, isFirstSection)
      );

      const lineSize = ctx.isClassic ? ctx.subHalfPt : ctx.bodyHalfPt;
      items.forEach((item) => {
        const certHref = item.url?.trim() ? normalizeUrl(item.url.trim()) : "";
        const leftRuns: ParagraphChild[] = [];

        if (item.name.trim()) {
          leftRuns.push(
            certHref
              ? createLinkRun(item.name.trim(), certHref, ctx, {
                  bold: true,
                  size: lineSize,
                  underline: false,
                  color: ctx.inkColor,
                })
              : new TextRun({
                  text: item.name.trim(),
                  font: ctx.font,
                  size: lineSize,
                  bold: true,
                  color: ctx.inkColor,
                })
          );
        }

        if (item.issuer.trim()) {
          leftRuns.push(
            new TextRun({
              text:
                leftRuns.length > 0
                  ? ` — ${item.issuer.trim()}`
                  : item.issuer.trim(),
              font: ctx.font,
              size: lineSize,
              color: ctx.subInkColor,
            })
          );
        }

        paragraphs.push(
          createSplitHeaderParagraph(leftRuns, item.date.trim(), ctx, {
            rightItalics: true,
            rightSize: ctx.subHalfPt,
            afterTwips: ctx.bulletGapTwips,
          })
        );
      });

      return paragraphs;
    }

    case "awards": {
      const group = sections.awards;
      const items = group.items.filter(
        (i) => i.isVisible && isNonEmptyAwardItem(i)
      );
      if (!group.isVisible || items.length === 0) return [];

      paragraphs.push(
        createSectionHeadingParagraph(group.title, ctx, isFirstSection)
      );

      const lineSize = ctx.isClassic ? ctx.subHalfPt : ctx.bodyHalfPt;
      items.forEach((item) => {
        const leftRuns: ParagraphChild[] = [];
        if (item.title.trim()) {
          leftRuns.push(
            new TextRun({
              text: item.title.trim(),
              font: ctx.font,
              size: lineSize,
              bold: true,
              color: ctx.inkColor,
            })
          );
        }
        if (item.issuer?.trim()) {
          leftRuns.push(
            new TextRun({
              text:
                leftRuns.length > 0
                  ? ` — ${item.issuer.trim()}`
                  : item.issuer.trim(),
              font: ctx.font,
              size: lineSize,
              color: ctx.subInkColor,
            })
          );
        }

        paragraphs.push(
          createSplitHeaderParagraph(leftRuns, item.date?.trim() || "", ctx, {
            rightItalics: true,
            rightSize: ctx.subHalfPt,
            afterTwips: item.description?.trim() ? 10 : ctx.bulletGapTwips,
            keepNext: Boolean(item.description?.trim()),
          })
        );

        if (item.description?.trim()) {
          paragraphs.push(
            new Paragraph({
              indent: { left: ctx.listIndentTwips + 180 },
              spacing: {
                before: 0,
                after: ctx.bulletGapTwips,
                line: ctx.lineSpacingTwips,
                lineRule: LineRuleType.AUTO,
              },
              children: [
                new TextRun({
                  text: normalizeParagraphText(item.description),
                  font: ctx.font,
                  size: ctx.subHalfPt,
                  color: ctx.subInkColor,
                }),
              ],
            })
          );
        }
      });

      return paragraphs;
    }

    case "languages": {
      const group = sections.languages;
      const items = group.items.filter(
        (i) => i.isVisible && isNonEmptyLanguageItem(i)
      );
      if (!group.isVisible || items.length === 0) return [];

      paragraphs.push(
        createSectionHeadingParagraph(group.title, ctx, isFirstSection)
      );

      const lineSize = ctx.isClassic ? ctx.subHalfPt : ctx.bodyHalfPt;
      const languageLine = items
        .map((i) =>
          i.proficiency.trim()
            ? `${i.language.trim()} (${i.proficiency.trim()})`
            : i.language.trim()
        )
        .join(" · ");

      paragraphs.push(
        new Paragraph({
          indent: ctx.listIndentTwips
            ? { left: ctx.listIndentTwips }
            : undefined,
          spacing: {
            before: 0,
            after: 40,
            line: ctx.lineSpacingTwips,
            lineRule: LineRuleType.AUTO,
          },
          children: [
            new TextRun({
              text: languageLine,
              font: ctx.font,
              size: lineSize,
              color: ctx.subInkColor,
            }),
          ],
        })
      );

      return paragraphs;
    }

    default:
      return [];
  }
}

/**
 * Builds an ATS-friendly, single-column `docx.Document` without layout tables
 * or floating text boxes, preserving active hyperlinks and visible-only content.
 */
export function buildResumeDocxDocument(doc: ResumeDocument): Document {
  const { basics, config } = doc;
  const density = DENSITY_TOKENS[config.density];
  const paper = PAPER_TWIPS[config.paperSize];

  const isClassic = config.templateId === "classic-latex";
  const isCompact = config.templateId === "compact";
  const isModern = config.templateId === "modern-minimal";
  const isExecutive = config.templateId === "executive";

  const marginXTwips = ptToTwips(density.paddingXPt);
  const marginYTwips = ptToTwips(density.paddingYPt);

  const effectiveBodyPt = isCompact
    ? Math.max(9.5, Number((density.bodySizePt - 0.8).toFixed(2)))
    : density.bodySizePt;
  const subBodyPt = Math.max(9, Number((effectiveBodyPt - 0.9).toFixed(2)));

  const ctx: DocxRenderCtx = {
    font: DOCX_FONT_MAP[config.fontFamily],
    inkColor: isClassic ? "000000" : "09090B",
    subInkColor: isClassic ? "000000" : "18181B",
    mutedColor: "52525B",
    bodyHalfPt: ptToHalfPt(effectiveBodyPt),
    subHalfPt: ptToHalfPt(subBodyPt),
    headingHalfPt: ptToHalfPt(density.headingSizePt),
    nameHalfPt: ptToHalfPt(density.nameSizePt + (isClassic ? 2 : 0)),
    lineSpacingTwips: Math.round(density.lineHeight * 240),
    sectionGapTwips: ptToTwips(density.sectionGapPt),
    itemGapTwips: ptToTwips(density.itemGapPt),
    bulletGapTwips: ptToTwips(density.bulletGapPt),
    contentWidthTwips: paper.width - marginXTwips * 2,
    listIndentTwips: isClassic ? 180 : 0,
    isClassic,
    isModern,
    isExecutive,
  };

  const children: Paragraph[] = [...buildHeaderParagraphs(doc, ctx)];
  let renderedSectionsCount = 0;

  for (const key of config.sectionOrder) {
    const sectionParagraphs = buildSectionParagraphs(
      doc,
      key,
      ctx,
      renderedSectionsCount === 0
    );
    if (sectionParagraphs.length > 0) {
      renderedSectionsCount += 1;
      children.push(...sectionParagraphs);
    }
  }

  return new Document({
    title: doc.title.trim() || `${basics.fullName.trim() || "CV"} - Craftfolio`,
    creator: basics.fullName.trim() || "Craftfolio User",
    description:
      "ATS-friendly single-column resume generated by Craftfolio",
    sections: [
      {
        properties: {
          page: {
            size: {
              width: paper.width,
              height: paper.height,
            },
            margin: {
              top: marginYTwips,
              bottom: marginYTwips,
              left: marginXTwips,
              right: marginXTwips,
            },
          },
        },
        children,
      },
    ],
  });
}

export function buildDocxFilename(doc: ResumeDocument): string {
  return `${getSafeResumeFilenameBase(doc)}_CV.docx`;
}

export async function generateResumeDocxBytes(
  doc: ResumeDocument
): Promise<Uint8Array> {
  const docxDocument = buildResumeDocxDocument(doc);
  const buffer = await Packer.toArrayBuffer(docxDocument);
  return new Uint8Array(buffer);
}

export async function generateResumeDocxBlob(
  doc: ResumeDocument
): Promise<Blob> {
  const bytes = await generateResumeDocxBytes(doc);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy], { type: DOCX_MIME_TYPE });
}

export async function downloadResumeDocx(doc: ResumeDocument): Promise<void> {
  const blob = await generateResumeDocxBlob(doc);
  triggerBrowserDownload(blob, buildDocxFilename(doc));
}
