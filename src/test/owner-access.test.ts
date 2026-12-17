import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";

import type { Database } from "@/integrations/supabase/types";
import { featureBlock, getUserPlan } from "@/lib/billing.server";
import { canSaveAnotherProperty, FEATURES } from "@/lib/plans";

vi.mock("@/lib/paddle-env", () => ({ getPaddleEnvironment: () => "sandbox" }));

function client(owner: boolean, subscriptions: unknown[] = [], roleError = false) {
  const roles = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn().mockResolvedValue({ data: owner ? { role: "owner" } : null, error: roleError ? new Error("unavailable") : null }),
  };
  const subs = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    limit: vi.fn().mockResolvedValue({ data: subscriptions, error: null }),
  };
  const from = vi.fn((table: string) => table === "user_roles" ? roles : subs);
  return { supabase: { from } as unknown as SupabaseClient<Database>, from, roles };
}

describe("complimentary owner access", () => {
  it("grants every Premium tool and unlimited properties without a subscription", async () => {
    const { supabase, from, roles } = client(true);
    const plan = await getUserPlan(supabase, "owner-id");
    expect(plan).toBe("premium");
    expect(canSaveAnotherProperty(plan, 500)).toBe(true);
    for (const feature of FEATURES) expect(await featureBlock(supabase, "owner-id", feature)).toBeNull();
    expect(roles.eq).toHaveBeenCalledWith("user_id", "owner-id");
    expect(roles.eq).toHaveBeenCalledWith("role", "owner");
    expect(from).not.toHaveBeenCalledWith("subscriptions");
  });

  it("keeps ordinary accounts on Free and enforces their paid-feature locks", async () => {
    const { supabase } = client(false);
    expect(await getUserPlan(supabase, "other-id")).toBe("free");
    expect(await featureBlock(supabase, "other-id", "aiAssistant")).not.toBeNull();
    expect(canSaveAnotherProperty(await getUserPlan(supabase, "other-id"), 1)).toBe(false);
  });

  it("preserves an ordinary customer's subscription plan", async () => {
    const { supabase } = client(false, [{ product_id: "pro_plan", status: "active", current_period_end: null }]);
    expect(await getUserPlan(supabase, "subscriber-id")).toBe("pro");
    expect(await featureBlock(supabase, "subscriber-id", "aiAssistant")).not.toBeNull();
  });

  it("never grants access when the protected role lookup fails", async () => {
    const { supabase } = client(false, [], true);
    await expect(getUserPlan(supabase, "other-id")).rejects.toThrow("Could not check your account access");
  });
});