const usd0 = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const usd2 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export const money = (n: number) => usd0.format(Math.round(n));
export const moneyExact = (n: number) => usd2.format(n);
export const percent = (fraction: number | null, digits = 2) =>
  fraction === null ? "—" : `${(fraction * 100).toFixed(digits)}%`;
export const compactMoney = (n: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(n);
