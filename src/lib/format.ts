/**
 * Presentational formatting helpers.
 *
 * CareSync is a Bangladesh-first platform (SSLCommerz is the recommended
 * gateway), so consultation fees are formatted in BDT.
 */

const currencyFormatter = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  maximumFractionDigits: 0,
});

export function formatFee(amount: number): string {
  return currencyFormatter.format(amount);
}

const compactFormatter = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

export function formatCompact(value: number): string {
  return compactFormatter.format(value);
}

export function formatRating(value: number): string {
  return value.toFixed(1);
}
