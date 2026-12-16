import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";

import { calculateMetrics, projectYears } from "@/lib/finance";
import { money, percent } from "@/lib/format";
import type { AiReport } from "@/lib/report-schema";

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN = 46;
const WIDTH = PAGE_WIDTH - MARGIN * 2;
const NAVY = rgb(0.055, 0.105, 0.18);
const EMERALD = rgb(0.05, 0.55, 0.38);
const TEXT = rgb(0.12, 0.16, 0.22);
const MUTED = rgb(0.38, 0.43, 0.49);
const LINE = rgb(0.86, 0.89, 0.91);

/** Standard PDF fonts are WinAnsi, so normalize typography and unsupported symbols. */
function ascii(value: string): string {
  return value
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/…/g, "...")
    .replace(/•/g, "-")
    .replace(/−/g, "-")
    .replace(/[^\x20-\x7E]/g, "");
}

function wrapped(text: string, font: PDFFont, size: number, width: number): string[] {
  const lines: string[] = [];
  for (const paragraph of ascii(text).split("\n")) {
    let line = "";
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const candidate = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, size) <= width) {
        line = candidate;
        continue;
      }
      if (line) lines.push(line);
      let remainder = word;
      while (font.widthOfTextAtSize(remainder, size) > width) {
        let end = remainder.length - 1;
        while (end > 1 && font.widthOfTextAtSize(remainder.slice(0, end), size) > width) end--;
        lines.push(remainder.slice(0, end));
        remainder = remainder.slice(end);
      }
      line = remainder;
    }
    lines.push(line);
  }
  return lines;
}

export async function createReportPdf(report: AiReport): Promise<Blob> {
  const doc = await PDFDocument.create();
  doc.setTitle(`EstateIQ investment report - ${ascii(report.propertyName)}`);
  doc.setAuthor("EstateIQ");
  doc.setSubject("Rental property investment analysis");
  doc.setCreator("EstateIQ");

  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  let page!: PDFPage;
  let y = PAGE_HEIGHT - MARGIN;

  function newPage() {
    page = doc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    y = PAGE_HEIGHT - MARGIN;
    page.drawText("Estate", { x: MARGIN, y, size: 15, font: bold, color: NAVY });
    page.drawText("IQ", {
      x: MARGIN + bold.widthOfTextAtSize("Estate", 15) + 2,
      y,
      size: 15,
      font: bold,
      color: EMERALD,
    });
    y -= 30;
  }

  function ensure(height: number) {
    if (y - height < MARGIN + 20) newPage();
  }

  function paragraph(
    text: string,
    options?: { size?: number; font?: PDFFont; color?: typeof TEXT; width?: number; x?: number },
  ) {
    const size = options?.size ?? 10;
    const font = options?.font ?? regular;
    const color = options?.color ?? TEXT;
    const x = options?.x ?? MARGIN;
    const width = options?.width ?? WIDTH;
    for (const line of wrapped(text, font, size, width)) {
      ensure(size * 1.45);
      page.drawText(line, { x, y, size, font, color });
      y -= size * 1.45;
    }
    y -= 5;
  }

  function heading(text: string) {
    ensure(42);
    y -= 8;
    paragraph(text, { size: 14, font: bold, color: NAVY });
  }

  function bullets(items: string[]) {
    for (const item of items) {
      const lines = wrapped(item, regular, 10, WIDTH - 18);
      lines.forEach((line, index) => {
        ensure(15);
        if (index === 0) page.drawCircle({ x: MARGIN + 3, y: y + 3, size: 1.8, color: EMERALD });
        page.drawText(line, { x: MARGIN + 15, y, size: 10, font: regular, color: TEXT });
        y -= 14.5;
      });
      y -= 3;
    }
    y -= 5;
  }

  newPage();
  page.drawRectangle({ x: MARGIN, y: y - 5, width: 54, height: 4, color: EMERALD });
  y -= 30;
  paragraph("INVESTMENT REPORT", { size: 9, font: bold, color: EMERALD });
  paragraph(report.propertyName, { size: 25, font: bold, color: NAVY });
  paragraph(
    `Written ${new Date(report.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}`,
    {
      size: 9,
      color: MUTED,
    },
  );

  heading("Assessment");
  const verdict = report.content.verdict
    ? report.content.verdict.toUpperCase()
    : "INVESTMENT ANALYSIS";
  paragraph(`${verdict}: ${report.content.headline}`, { size: 13, font: bold, color: NAVY });
  paragraph(report.content.summary);
  if (report.content.verdictReasoning) paragraph(report.content.verdictReasoning);

  heading("The numbers explained");
  const m = calculateMetrics(report.inputs);
  const figures = [
    ["Purchase price", money(report.inputs.purchasePrice), ""],
    ["Monthly cash flow", money(m.monthlyCashFlow), report.content.metricNotes?.cashFlow ?? ""],
    ["Cap rate", percent(m.capRate), report.content.metricNotes?.capRate ?? ""],
    ["First-year ROI", percent(m.roi), report.content.metricNotes?.roi ?? ""],
    ["Cash-on-cash return", percent(m.cashOnCash), report.content.metricNotes?.cashOnCash ?? ""],
  ] as const;
  for (const [label, value, note] of figures) {
    ensure(34);
    page.drawText(label, { x: MARGIN, y, size: 10, font: regular, color: MUTED });
    page.drawText(value, { x: MARGIN + 180, y, size: 10, font: bold, color: NAVY });
    y -= 16;
    if (note) paragraph(note, { size: 9, x: MARGIN + 12, width: WIDTH - 12 });
  }

  heading("10-year outlook");
  if (report.content.projectionNote) paragraph(report.content.projectionNote);
  paragraph(
    "Assumes rent, costs and property value stay exactly as entered. Equity is purchase price less loan balance. This is arithmetic on your numbers, not a forecast.",
    { size: 9, color: MUTED },
  );
  const columns = [
    {
      label: "Year",
      width: 42,
      value: (n: number, cash: number, total: number, loan: number, equity: number) => String(n),
    },
    { label: "Cash flow", width: 102, value: (_n: number, cash: number) => money(cash) },
    {
      label: "Cumulative",
      width: 112,
      value: (_n: number, _cash: number, total: number) => money(total),
    },
    {
      label: "Loan balance",
      width: 120,
      value: (_n: number, _cash: number, _total: number, loan: number) => money(loan),
    },
    {
      label: "Equity",
      width: WIDTH - 376,
      value: (_n: number, _cash: number, _total: number, _loan: number, equity: number) =>
        money(equity),
    },
  ];
  ensure(40);
  let x = MARGIN;
  for (const column of columns) {
    page.drawText(column.label, { x, y, size: 8, font: bold, color: MUTED });
    x += column.width;
  }
  y -= 9;
  page.drawLine({
    start: { x: MARGIN, y },
    end: { x: MARGIN + WIDTH, y },
    thickness: 0.7,
    color: LINE,
  });
  y -= 14;
  for (const projection of projectYears(report.inputs)) {
    ensure(22);
    let cellX = MARGIN;
    const values = [
      projection.year,
      projection.annualCashFlow,
      projection.cumulativeCashFlow,
      projection.loanBalance,
      projection.equity,
    ] as const;
    columns.forEach((column) => {
      const text = column.value(...values);
      page.drawText(text, { x: cellX, y, size: 8.5, font: regular, color: TEXT });
      cellX += column.width;
    });
    y -= 19;
  }
  y -= 10;

  heading("Strengths");
  bullets(report.content.strengths);
  heading("Risks and red flags");
  bullets(report.content.risks);
  heading("What to check next");
  bullets(report.content.nextSteps);

  ensure(70);
  page.drawLine({
    start: { x: MARGIN, y },
    end: { x: MARGIN + WIDTH, y },
    thickness: 0.7,
    color: LINE,
  });
  y -= 20;
  paragraph(
    "Written by AI from your saved entries. EstateIQ provides estimates, not financial advice, and does not guarantee investment returns. Verify property, market, tax and financing information before making a decision.",
    { size: 8.5, color: MUTED },
  );

  doc.getPages().forEach((p, index, pages) => {
    p.drawText(`Page ${index + 1} of ${pages.length}`, {
      x: PAGE_WIDTH - MARGIN - 70,
      y: 24,
      size: 8,
      font: regular,
      color: MUTED,
    });
  });

  const bytes = await doc.save();
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  return new Blob([buffer], { type: "application/pdf" });
}

export function reportPdfFilename(report: AiReport): string {
  const name = ascii(report.propertyName)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 70);
  return `estateiq-${name || "investment-report"}.pdf`;
}
