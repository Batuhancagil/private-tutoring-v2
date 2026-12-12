/**
 * Date helpers that work in the app's business time zone.
 *
 * The server runs in UTC (Railway), but students, parents and teachers are in
 * Turkey. "Today" must therefore be computed in Europe/Istanbul, otherwise a log
 * entered between 00:00 and 03:00 Turkish time lands on the previous day.
 *
 * Calendar days are represented as UTC-midnight Date objects, which is what
 * Prisma stores for `@db.Date` columns.
 */

export const APP_TIME_ZONE = process.env.NEXT_PUBLIC_APP_TIME_ZONE || 'Europe/Istanbul';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** YYYY-MM-DD for the given instant, as seen in the app time zone. */
export function toZonedISODate(date: Date = new Date(), timeZone: string = APP_TIME_ZONE): string {
  // en-CA formats as YYYY-MM-DD
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

/** Today's calendar day (YYYY-MM-DD) in the app time zone. */
export function todayISO(): string {
  return toZonedISODate(new Date());
}

/**
 * Parse a date-only string (YYYY-MM-DD, or a full ISO string whose date part is used)
 * into a UTC-midnight Date. Throws on invalid input.
 */
export function parseDateOnly(value: string): Date {
  const datePart = value.length >= 10 ? value.slice(0, 10) : value;
  if (!ISO_DATE_RE.test(datePart)) {
    throw new Error(`Invalid date format: ${value}. Expected YYYY-MM-DD`);
  }
  const [y, m, d] = datePart.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (isNaN(date.getTime()) || date.getUTCDate() !== d) {
    throw new Error(`Invalid date: ${value}`);
  }
  return date;
}

/** Today's calendar day as a UTC-midnight Date. */
export function todayDate(): Date {
  return parseDateOnly(todayISO());
}

/** YYYY-MM-DD of a UTC-midnight (calendar day) Date. */
export function toISODate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Add whole days to a calendar-day Date (UTC based, DST safe). */
export function addDays(date: Date, days: number): Date {
  const result = new Date(date.getTime());
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}

/** Calendar day (UTC midnight) of an arbitrary instant, as seen in the app time zone. */
export function calendarDayOf(date: Date): Date {
  return parseDateOnly(toZonedISODate(date));
}
