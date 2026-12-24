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
