import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import type { AssistantMessage } from "./assistant-schema";
import { featureBlock } from "./billing.server";

type Row = Database["public"]["Tables"]["assistant_messages"]["Row"];

function toDto(row: Row): AssistantMessage {
  return {
    id: row.id,
    role: row.role === "assistant" ? "assistant" : "user",
    parts: [{ type: "text", text: row.content }],
    createdAt: row.created_at,
  };
}

export const listAssistantMessages = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ propertyId: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }): Promise<AssistantMessage[]> => {
    const blocked = await featureBlock(context.supabase, context.userId, "aiAssistant");
    if (blocked) throw new Error(blocked);
    const { data: rows, error } = await context.supabase
      .from("assistant_messages")
      .select("*")
      .eq("property_id", data.propertyId)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(100);
    if (error) {
      console.error("listAssistantMessages", error);
      throw new Error("Could not load this conversation");
    }
    return rows.reverse().map(toDto);
  });

export const clearAssistantMessages = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ propertyId: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }) => {
    const blocked = await featureBlock(context.supabase, context.userId, "aiAssistant");
    if (blocked) throw new Error(blocked);
    const { error } = await context.supabase
      .from("assistant_messages")
      .delete()
      .eq("property_id", data.propertyId);
    if (error) {
      console.error("clearAssistantMessages", error);
      throw new Error("Could not clear this conversation");
    }
    return { ok: true };
  });
