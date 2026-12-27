// A time of day is held as the text `HH:MM` (specs/o4-forms-s9-amendment.md, S9-Fa to Fd). Pure.

/** 00:00 to 23:59. */
export const TIME_OF_DAY = /^([01]\d|2[0-3]):[0-5]\d$/;

export const NOT_A_TIME = 'Enter a time from 00:00 to 23:59, for example 14:05.';

/**
 * What the server holds for a time, read by the clock digits of its text
 * (`1970-01-01T10:30:00.000+0000` is `10:30`): never through a date, never by a browser's clock.
 * A text of any other shape is given back as it is.
 */
export function clockOf(held: string): string {
  return /^\d{4}-\d{2}-\d{2}T(\d{2}:\d{2})/.exec(held)?.[1] ?? held;
}

/**
 * A date with a time (`"rendering": "datetime"`) is held as the text `YYYY-MM-DDTHH:MM`, on the
 * same clock as a time of day: the digits as typed, moved to no zone.
 */
const MOMENT = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}:\d{2})$/;

export const NOT_A_MOMENT =
  'Enter the date and the time. The time is from 00:00 to 23:59, for example 14:05.';

/** True for a day that there is, and a time from 00:00 to 23:59. */
export function isMoment(value: unknown): value is string {
  const found = typeof value === 'string' ? MOMENT.exec(value) : null;
  if (!found) return false;
  const [, year, month, day, time] = found;
  const at = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  return (
    at.toISOString().slice(0, 10) === `${year ?? ''}-${month ?? ''}-${day ?? ''}` &&
    TIME_OF_DAY.test(time ?? '')
  );
}

/**
 * What the server holds for a date with a time, to the minute, read by the digits of its text, as
 * `clockOf` reads a time: `2026-12-21T10:35:00.000+0000` is `2026-12-21T10:35`. A text of any
 * other shape is given back as it is.
 */
export function momentOf(held: string): string {
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.exec(held)?.[0] ?? held;
}
