import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { featureBlock } from "./billing.server";
import { rowToProperty } from "./property-row";
import { propertyInputsSchema } from "./property-schema";
import { reportBlockers } from "./report-facts";
import { reportContentSchema, type AiReport, type GenerateReportResult } from "./report-schema";
import { writeReport } from "./reports.server";

type Row = Database["public"]["Tables"]["ai_reports"]["Row"];

function toDto(row: Row): AiReport | null {
  const inputs = propertyInputsSchema.safeParse(row.inputs);
  const content = reportContentSchema.safeParse(row.content);
  if (!inputs.success || !content.success) return null;
  return {
    id: row.id,
    propertyId: row.property_id,
    propertyName: row.property_name,
    inputs: inputs.data,
    content: content.data,
    createdAt: row.created_at,
  };
}

// Row-level security limits every query below to the signed-in user's own rows.

export const listReports = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("ai_reports")
      .select("*")
      .order("created_at", { ascending: false })
      .order("id")
      .limit(100);
    if (error) {
      console.error("listReports", error);
      throw new Error("Could not load your reports");
    }
    return data.map(toDto).filter((r): r is AiReport => r !== null);
  });

export const generateReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ propertyId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }): Promise<GenerateReportResult> => {
    const blocked = await featureBlock(context.supabase, context.userId, "aiReports");
    if (blocked) return { ok: false, error: blocked };

    const { data: row, error } = await context.supabase
      .from("properties")
      .select("*")
      .eq("id", data.propertyId)
      .maybeSingle();
    if (error) {
      console.error("generateReport: property", error);
      return { ok: false, error: "Could not load this property." };
    }
    if (!row) return { ok: false, error: "This property no longer exists." };

    const property = rowToProperty(row);
    const inputs = propertyInputsSchema.parse(property.inputs);
    const missing = reportBlockers(inputs);
    if (missing.length > 0) {
      return { ok: false, error: `Add a ${missing.join(" and ")} to this property before writing a report.` };
    }
    const written = await writeReport(property.name, inputs);
    if (!written.ok) return written;

    const { data: saved, error: saveError } = await context.supabase
      .from("ai_reports")
      .insert({
        user_id: context.userId,
        property_id: property.id,
        property_name: property.name,
        inputs,
        content: written.content,
      })
      .select("*")
      .single();
    const report = saved ? toDto(saved) : null;
    if (saveError || !report) {
      console.error("generateReport: save", saveError);
      return { ok: false, error: "The report was written but could not be saved. Please try again." };
    }
    return { ok: true, report };
  });

export const deleteReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("ai_reports").delete().eq("id", data.id);
    if (error) {
      console.error("deleteReport", error);
      throw new Error("Could not delete this report");
    }
    return { ok: true };
  });
