// The visit's start in words, and whether a day is before it (amendment, Q5). Pure.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** The day of an instant as the backend writes it (`YYYY-MM-DDTHH:MM…`), or null. */
export function dayOfInstant(instant: string | null | undefined): string | null {
  const found = typeof instant === 'string' ? /^(\d{4}-\d{2}-\d{2})/.exec(instant) : null;
  return found?.[1] ?? null;
}

/**
 * The day of a saved encounter (or a visit's start), `YYYY-MM-DD`, from the server's text: the
 * day by the clock of the browser she is at, the same clock that says what "today" is. A time
 * written exactly 00:00:00 is how a day in the past is sent and held, so there it is the day
 * written. A bare day, or text with no zone, is the day written. This reads the runtime's zone,
 * never its clock.
 */
export function encounterDay(instant: string): string {
  const written = instant.slice(0, 10);
  const found = /T(\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?)(Z|[+-]\d{2}:?\d{2})$/.exec(instant);
  if (!found || /^00:00(:00(\.0+)?)?$/.test(found[1] ?? '')) return written;
  const at = new Date(instant.replace(/([+-]\d{2})(\d{2})$/, '$1:$2'));
  if (Number.isNaN(at.getTime())) return written;
  const two = (value: number): string => String(value).padStart(2, '0');
  return `${String(at.getFullYear())}-${two(at.getMonth() + 1)}-${two(at.getDate())}`;
}

/** `20 Dec 2026, 08:00`, as the instant is written (the backend's own clock). */
export function visitStartWords(instant: string): string {
  const found = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(instant);
  if (!found) return instant;
  const [, year, month, day, hour, minute] = found;
  const time = hour === undefined || minute === undefined ? '' : `, ${hour}:${minute}`;
  return `${String(Number(day))} ${MONTHS[Number(month) - 1] ?? month ?? ''} ${year ?? ''}${time}`;
}

/** The refusal's words: the date is before the day the visit began. */
export function beforeVisitWords(instant: string): string {
  return `The date is before this visit began, ${visitStartWords(instant)}`;
}

/** True when `day` (`YYYY-MM-DD`) is earlier than the day the visit began. */
export function isBeforeVisit(day: string, visitStart: string | null | undefined): boolean {
  const began = dayOfInstant(visitStart) === null ? null : encounterDay(visitStart as string);
  return began !== null && /^\d{4}-\d{2}-\d{2}/.test(day) && day.slice(0, 10) < began;
}
