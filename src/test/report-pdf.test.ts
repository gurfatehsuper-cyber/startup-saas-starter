import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";

import { DEFAULT_INPUTS } from "@/lib/finance";
import { createReportPdf, reportPdfFilename } from "@/lib/report-pdf";
import type { AiReport } from "@/lib/report-schema";

const report: AiReport = {
  id: "00000000-0000-4000-8000-000000000001",
  propertyId: "00000000-0000-4000-8000-000000000002",
  propertyName: "Example Rental — Unit A",
  inputs: DEFAULT_INPUTS,
  createdAt: "2026-12-16T12:00:00.000Z",
  content: {
    headline: "Positive cash flow with assumptions to verify",
    summary:
      "The saved entries describe positive monthly cash flow. This is based only on the supplied figures.",
    verdict: "borderline",
    verdictReasoning:
      "The assessment is borderline until the entered costs and local assumptions are verified.",
    metricNotes: {
      cashFlow: "Cash flow is the amount left after operating costs and mortgage payments.",
      capRate: "Cap rate compares net operating income with the purchase price.",
      roi: "ROI includes cash flow and first-year principal paydown.",
      cashOnCash: "Cash-on-cash return compares annual cash flow with cash invested.",
    },
    projectionNote:
      "The outlook holds rent, costs and value flat, so it is arithmetic rather than a forecast.",
    strengths: ["The entered rent covers the entered operating costs and debt service."],
    risks: ["Actual costs or vacancy could differ from the saved assumptions."],
    nextSteps: ["Verify the property tax, insurance, rent and financing before making an offer."],
  },
};

describe("PDF investment reports", () => {
  it("creates a non-empty, readable multi-page PDF", async () => {
    const blob = await createReportPdf(report);
    expect(blob.type).toBe("application/pdf");
    expect(blob.size).toBeGreaterThan(1000);
    const buffer = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(blob);
    });
    const bytes = new Uint8Array(buffer);
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
    const pdf = await PDFDocument.load(bytes);
    expect(pdf.getPageCount()).toBeGreaterThanOrEqual(2);
    expect(pdf.getTitle()).toContain("Example Rental");
  });

  it("uses a safe, property-specific filename", () => {
    expect(reportPdfFilename(report)).toBe("estateiq-example-rental-unit-a.pdf");
  });
});
