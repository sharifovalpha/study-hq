// Small date helpers. We use local "YYYY-MM-DD" strings everywhere.

export function toISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function today(): string {
  return toISO(new Date());
}

export function parseISO(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(s: string, n: number): string {
  const d = parseISO(s);
  d.setDate(d.getDate() + n);
  return toISO(d);
}

/** Whole days from a to b (b - a). */
export function daysBetween(a: string, b: string): number {
  const ms = parseISO(b).getTime() - parseISO(a).getTime();
  return Math.round(ms / 86_400_000);
}

/** Monday = 0 … Sunday = 6. */
export function weekdayIndex(s: string): number {
  return (parseISO(s).getDay() + 6) % 7;
}

/** "2026-11" for a date. */
export function monthKey(s: string): string {
  return s.slice(0, 7);
}

export function monthStart(key: string): string {
  return `${key}-01`;
}

export function monthEnd(key: string): string {
  const [y, m] = key.split("-").map(Number);
  return toISO(new Date(y, m, 0));
}

export function prevMonth(key: string): string {
  const [y, m] = key.split("-").map(Number);
  return toISO(new Date(y, m - 2, 1)).slice(0, 7);
}

export function monthLabel(key: string): string {
  return parseISO(monthStart(key)).toLocaleDateString(undefined, { month: "long", year: "numeric" });
}

export function niceDate(s: string): string {
  return parseISO(s).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

export function startOfWeek(s: string): string {
  return addDays(s, -weekdayIndex(s));
}
