import { z } from "zod";

import type { PropertyInputs } from "./finance";

/** What the AI writes. Words only: every figure shown beside it is calculated by the app. */
export const reportContentSchema = z.object({
  headline: z.string(),
  summary: z.string(),
  strengths: z.array(z.string()),
  risks: z.array(z.string()),
  nextSteps: z.array(z.string()),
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
