// Date helpers. "Today" must mean today in the coffee shop's time zone,
// not in the server's time zone (Render servers run on UTC).

import { env } from '../config/env.js';

// Returns the calendar date, e.g. "2026-11-08", for a moment in the shop's time zone.
export function businessDate(date = new Date()) {
  // The en-CA locale formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: env.timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(date);
}

// "2026-11-08" -> "20261108" (used inside order numbers)
export function compactDate(dateString) {
  return dateString.replaceAll('-', '');
}

// True for a real calendar date written as YYYY-MM-DD.
export function isValidDateString(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value);
}

// The list of the last `count` business dates, oldest first, ending with `endDate`.
export function lastNDates(endDate, count) {
  const end = new Date(`${endDate}T12:00:00Z`);
  const dates = [];
  for (let i = count - 1; i >= 0; i--) {
    const day = new Date(end);
    day.setUTCDate(end.getUTCDate() - i);
    dates.push(day.toISOString().slice(0, 10));
  }
  return dates;
}
