import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getProfile = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("profiles")
      .select("display_name")
      .eq("id", context.userId)
      .maybeSingle();
    if (error) {
      console.error("getProfile", error);
      throw new Error("Could not load your profile");
    }
    const email = typeof context.claims["email"] === "string" ? context.claims["email"] : "";
    return { displayName: data?.display_name ?? "", email };
  });

export const updateProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ displayName: z.string().trim().max(80) }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("profiles")
      .upsert({ id: context.userId, display_name: data.displayName });
    if (error) {
      console.error("updateProfile", error);
      throw new Error("Could not save your profile");
    }
    return { displayName: data.displayName };
  });
