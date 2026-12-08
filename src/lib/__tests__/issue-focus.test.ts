import { describe, expect, it } from "vitest";
import { runAtsLint } from "@/lib/ats-linter";
import { createSampleResume } from "@/lib/default-resume";
import {
  getFieldHighlight,
  getIssueTargetDomIds,
  getSectionHighlight,
  resolveLiveIssueFocus,
  type ActiveIssueFocus,
} from "@/lib/issue-focus";

describe("ATS Linter Granular Targets & Issue Focus Resolution", () => {
  it("reports only the specific broken contact fields in targets", () => {
    const doc = createSampleResume("2026-01-01T00:00:00.000Z");
    doc.basics.fullName = "Budi Santoso";
    doc.basics.email = "budi-invalid";
    doc.basics.phone = "";

    const report = runAtsLint(doc);
    const contactIssue = report.items.find(
      (i) => i.id === "contact-completeness"
    );
    expect(contactIssue?.targets?.map((t) => t.field)).toEqual([
      "email",
      "phone",
    ]);

    const focus: ActiveIssueFocus = {
      docId: doc.id,
      issueId: "contact-completeness",
      status: "fix",
      title: contactIssue!.title,
      description: contactIssue!.description,
      source: "lint",
      targetSection: "basics",
      targets: contactIssue!.targets!,
      nonce: 1,
    };

    const resolved = resolveLiveIssueFocus(focus, doc, report);
    expect(resolved?.resolved).toBe(false);
    expect(
      getFieldHighlight(resolved, { section: "basics", field: "fullName" })
    ).toBeNull();
    expect(
      getFieldHighlight(resolved, { section: "basics", field: "email" })?.tone
    ).toBe("fix");
    expect(
      getFieldHighlight(resolved, { section: "basics", field: "phone" })?.tone
    ).toBe("fix");

    // Simulate user fixing email while phone stays empty
    const updatedDoc = {
      ...doc,
      basics: { ...doc.basics, email: "budi@example.com" },
    };
    const nextReport = runAtsLint(updatedDoc);
    const nextResolved = resolveLiveIssueFocus(focus, updatedDoc, nextReport);
    expect(nextResolved?.resolved).toBe(false);
    expect(
      getFieldHighlight(nextResolved, { section: "basics", field: "email" })
    ).toBeNull();
    expect(
      getFieldHighlight(nextResolved, { section: "basics", field: "phone" })?.tone
    ).toBe("fix");

    // Simulate user fixing phone too -> resolved!
    const fixedDoc = {
      ...updatedDoc,
      basics: { ...updatedDoc.basics, phone: "+62 812-0000-0000" },
    };
    const fixedReport = runAtsLint(fixedDoc);
    const doneResolved = resolveLiveIssueFocus(focus, fixedDoc, fixedReport);
    expect(doneResolved?.resolved).toBe(true);
    expect(getSectionHighlight(doneResolved, "basics")?.resolved).toBe(true);
  });

  it("pinpoints exact education missing dates and project long bullets", () => {
    const doc = createSampleResume("2026-01-01T00:00:00.000Z");
    doc.sections.education.items[0].endDate = "";
    const projBullet = doc.sections.projects.items[0].bullets[0];
    projBullet.text = "x".repeat(235);

    const report = runAtsLint(doc);
    const missingDates = report.items.find((i) => i.id === "missing-dates");
    expect(missingDates?.targetSection).toBe("education");
    expect(missingDates?.targets).toEqual([
      expect.objectContaining({
        section: "education",
        itemId: doc.sections.education.items[0].id,
        field: "endDate",
      }),
    ]);

    const longBullet = report.items.find((i) => i.id === "long-bullet");
    expect(longBullet?.targetSection).toBe("projects");
    expect(longBullet?.targets).toEqual([
      expect.objectContaining({
        section: "projects",
        itemId: doc.sections.projects.items[0].id,
        bulletId: projBullet.id,
      }),
    ]);

    expect(getIssueTargetDomIds(longBullet!.targets![0])).toEqual([
      `bullet-${projBullet.id}-input`,
      `editor-item-${doc.sections.projects.items[0].id}`,
      "editor-section-projects",
    ]);
  });

  it("ignores focus from a different active document ID", () => {
    const doc = createSampleResume("2026-01-01T00:00:00.000Z");
    const report = runAtsLint(doc);
    const focus: ActiveIssueFocus = {
      docId: "other-doc-id",
      issueId: "contact-completeness",
      status: "fix",
      title: "Info",
      description: "Desc",
      source: "lint",
      targetSection: "basics",
      targets: [{ section: "basics", field: "phone" }],
      nonce: 1,
    };

    expect(resolveLiveIssueFocus(focus, doc, report)).toBeNull();
  });
});
