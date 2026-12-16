import { createServerFn } from "@tanstack/react-start";
import { notFound } from "@tanstack/react-router";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { getUserPlan } from "./billing.server";
import { canSaveAnotherProperty, PROPERTY_LIMIT_MESSAGE } from "./plans";
import { rowToProperty as toDto } from "./property-row";
import {
  propertyStatusSchema,
  savePropertySchema,
} from "./property-schema";

// Row-level security limits every query below to the signed-in user's own rows.

export const listProperties = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("properties")
      .select("*")
      .order("created_at", { ascending: false })
      .order("id")
      .limit(500);
    if (error) {
      console.error("listProperties", error);
      throw new Error("Could not load your properties");
    }
    return data.map(toDto);
  });

export const getProperty = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("properties")
      .select("*")
      .eq("id", data.id)
      .maybeSingle();
    if (error) {
      console.error("getProperty", error);
      throw new Error("Could not load this property");
    }
    if (!row) throw notFound();
    return toDto(row);
  });

export const saveProperty = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => savePropertySchema.parse(d))
  .handler(async ({ data, context }) => {
    const i = data.inputs;
    const values = {
      name: data.name,
      address: data.address,
      status: data.status,
      purchase_price: i.purchasePrice,
      down_payment: i.downPayment,
      interest_rate: i.interestRate,
      loan_term_years: i.loanTermYears,
      monthly_rent: i.monthlyRent,
      annual_property_tax: i.annualPropertyTax,
      annual_insurance: i.annualInsurance,
      monthly_maintenance: i.monthlyMaintenance,
      management_fee_pct: i.managementFeePct,
      vacancy_rate: i.vacancyRate,
      monthly_hoa: i.monthlyHoa,
      closing_costs: i.closingCosts,
    };
    if (!data.id) {
      // Editing is always allowed; only a new property counts against the plan.
      const [plan, { count, error: countError }] = await Promise.all([
        getUserPlan(context.supabase, context.userId),
        context.supabase.from("properties").select("id", { count: "exact", head: true }),
      ]);
      if (countError || count === null) {
        console.error("saveProperty: count", countError);
        throw new Error("Could not save this property");
      }
      if (!canSaveAnotherProperty(plan, count)) throw new Error(PROPERTY_LIMIT_MESSAGE);
    }
    const query = data.id
      ? context.supabase.from("properties").update(values).eq("id", data.id).select("*").maybeSingle()
      : context.supabase
          .from("properties")
          .insert({ ...values, user_id: context.userId })
          .select("*")
          .maybeSingle();
    const { data: row, error } = await query;
    if (error) {
      console.error("saveProperty", error);
      throw new Error("Could not save this property");
    }
    if (!row) throw notFound();
    return toDto(row);
  });

export const setPropertyStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid(), status: propertyStatusSchema }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("properties")
      .update({ status: data.status })
      .eq("id", data.id);
    if (error) {
      console.error("setPropertyStatus", error);
      throw new Error("Could not update this property");
    }
    return { ok: true };
  });

export const deleteProperty = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("properties").delete().eq("id", data.id);
    if (error) {
      console.error("deleteProperty", error);
      throw new Error("Could not delete this property");
    }
    return { ok: true };
  });
