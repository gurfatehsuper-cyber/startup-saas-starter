import { z } from "zod";

import type { PropertyInputs } from "./finance";

export const verdictSchema = z.enum(["buy", "borderline", "pass"]);
export type Verdict = z.infer<typeof verdictSchema>;

const metricNotesSchema = z.object({
  cashFlow: z.string(),
  capRate: z.string(),
  roi: z.string(),
  cashOnCash: z.string(),
});

/** What the AI writes today. Words only: every figure shown beside it is calculated by the app. */
export const writtenReportSchema = z.object({
  headline: z.string(),
  summary: z.string(),
  verdict: verdictSchema,
  verdictReasoning: z.string(),
  metricNotes: metricNotesSchema,
  projectionNote: z.string(),
  strengths: z.array(z.string()),
  risks: z.array(z.string()),
  nextSteps: z.array(z.string()),
});

/** A saved report. Reports written before the assessment was added lack the newer parts. */
export const reportContentSchema = writtenReportSchema.partial({
  verdict: true,
  verdictReasoning: true,
  metricNotes: true,
  projectionNote: true,
});
export type ReportContent = z.infer<typeof reportContentSchema>;

export interface AiReport {
  id: string;
  propertyId: string;
  propertyName: string;
  /** The numbers the user had entered when the report was written. */
  inputs: PropertyInputs;
  content: ReportContent;
  createdAt: string;
}

export type GenerateReportResult = { ok: true; report: AiReport } | { ok: false; error: string };
