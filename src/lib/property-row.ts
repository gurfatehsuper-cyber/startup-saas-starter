import type { Database } from "@/integrations/supabase/types";
import type { PropertyStatus, SavedProperty } from "./property-schema";

type Row = Database["public"]["Tables"]["properties"]["Row"];

export function rowToProperty(row: Row): SavedProperty {
  return {
    id: row.id,
    name: row.name,
    address: row.address,
    status: (row.status === "owned" ? "owned" : "evaluating") satisfies PropertyStatus,
    inputs: {
      purchasePrice: Number(row.purchase_price),
      downPayment: Number(row.down_payment),
      interestRate: Number(row.interest_rate),
      loanTermYears: Number(row.loan_term_years),
      monthlyRent: Number(row.monthly_rent),
      annualPropertyTax: Number(row.annual_property_tax),
      annualInsurance: Number(row.annual_insurance),
      monthlyMaintenance: Number(row.monthly_maintenance),
      managementFeePct: Number(row.management_fee_pct),
      vacancyRate: Number(row.vacancy_rate),
      monthlyHoa: Number(row.monthly_hoa),
      closingCosts: Number(row.closing_costs),
    },
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
