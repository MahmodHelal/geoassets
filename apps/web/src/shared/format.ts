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

/** A calendar day (YYYY-MM-DD) as DD/MM/YYYY; "" when it is not one. */
export function formatDay(day: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "";
}

/** YYYY-MM-DD that exists in the calendar; the database has no year 0000 (B-54). */
export function isDay(day: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day.startsWith("0000")) return false;
  const date = new Date(`${day}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(day);
}

/**
 * A typed day, always read as day, month, year → YYYY-MM-DD, or null when incomplete or impossible.
 * Eight digits alone are accepted (a phone's number pad has no slash), and Arabic-Indic digits too.
 */
export function parseDay(typed: string): string | null {
  const text = typed
    .trim()
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
  const m =
    /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(text) ?? /^(\d{2})(\d{2})(\d{4})$/.exec(text);
  if (!m) return null;
  const day = `${m[3]}-${m[2]!.padStart(2, "0")}-${m[1]!.padStart(2, "0")}`;
  return isDay(day) ? day : null;
}
