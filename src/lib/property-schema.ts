import { z } from "zod";

import type { PropertyInputs } from "./finance";

const money = z.number().finite().min(0).max(1_000_000_000);
const pct = z.number().finite().min(0).max(100);

export const propertyInputsSchema = z.object({
  purchasePrice: money,
  downPayment: money,
  interestRate: pct,
  loanTermYears: z.number().finite().min(1).max(50),
  monthlyRent: money,
  annualPropertyTax: money,
  annualInsurance: money,
  monthlyMaintenance: money,
  managementFeePct: pct,
  vacancyRate: pct,
  monthlyHoa: money,
  closingCosts: money,
});

export const propertyStatusSchema = z.enum(["evaluating", "owned"]);
export type PropertyStatus = z.infer<typeof propertyStatusSchema>;

export const savePropertySchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, "Give the property a name").max(120),
  address: z.string().trim().max(240),
  status: propertyStatusSchema,
  inputs: propertyInputsSchema.refine((v) => v.downPayment <= v.purchasePrice, {
    message: "Down payment cannot be more than the purchase price",
  }),
});

export interface SavedProperty {
  id: string;
  name: string;
  address: string;
  status: PropertyStatus;
  inputs: PropertyInputs;
  createdAt: string;
  updatedAt: string;
}
