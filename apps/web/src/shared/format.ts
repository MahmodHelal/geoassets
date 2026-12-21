/**
 * PS §8 (DEC-23, DEC-57): dates are the Riyadh calendar day as DD/MM/YYYY and numbers use Latin
 * digits in both languages, so the formatter does not depend on the interface language.
 */
const dateFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Riyadh",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});
const numberFormat = new Intl.NumberFormat("en-US");

export function formatDate(iso: string): string {
  return dateFormat.format(new Date(iso));
}

export function formatNumber(n: number): string {
  return numberFormat.format(n);
}
