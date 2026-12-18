/**
 * Date helpers. The app treats due dates as calendar days (no time zone),
 * stored at 00:00 UTC. "YYYY-MM-DD" strings are used everywhere at the edges.
 */

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export const isDateString = (value) => typeof value === 'string' && DATE_RE.test(value);

// "2026-12-20" or "2026-12-20T10:00:00Z" -> Date at 2026-12-20T00:00:00.000Z
export const toCalendarDate = (value) => {
  const str = typeof value === 'string' ? value.slice(0, 10) : new Date(value).toISOString().slice(0, 10);
  return new Date(`${str}T00:00:00.000Z`);
};

export const addDays = (date, days) => {
  const d = new Date(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
};

// The client sends its local "today" so overdue/today logic matches the user's time zone.
// Falls back to the server's UTC date.
export const resolveToday = (todayParam) =>
  isDateString(todayParam) ? toCalendarDate(todayParam) : toCalendarDate(new Date().toISOString());
