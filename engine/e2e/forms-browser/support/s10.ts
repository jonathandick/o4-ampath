// What sprint 10's browser scenarios share: days and hours as the screen writes them in the browser's
// own city, a saved encounter of a made-up form put on the server, and what the server holds of an
// encounter's own day, place and answers. Written from specs/o4-forms-s10-amendment.md and
// the design note, section 22i; the screen's code is not read. Every patient is
// made up, and removed by the check.
import { restOk } from '../../forms/support/s6-backend.js';
import { TRIAGE_TYPE } from './s5.js';
import { fixtures, rest, sessionProvider } from './site.js';

const TOLD_RECORD = 'b7a1f2e0-03a3-4c1e-9d0f-0f4a5e3c2af0';
/**
 * The form's record on the test backend, made if it is not there. The server takes an encounter that
 * names no known form and keeps it with none, and the chart's list then has no name to find it by; so
 * a check that never opens a new form must make the record itself.
 */
async function haveTold(): Promise<void> {
  if ((await rest('GET', `/form/${TOLD_RECORD}`)).status === 200) return;
  await restOk('POST', '/form', {
    uuid: TOLD_RECORD,
    name: 'Synthetic form, what a nurse is told (sprint 10)',
    version: '1',
    published: true,
    encounterType: TRIAGE_TYPE,
  });
}
export const DAY = 86_400_000;

const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
/** A day as the screen writes it: "24 Dec 2026", of a day written 2026-12-24. */
export function written(day: string): string {
  const [year = '', month = '', date = ''] = day.split('-');
  return `${String(Number(date))} ${MONTHS[Number(month) - 1] ?? ''} ${year}`;
}
/** The day and the hour of an instant by the clock of a city, by the platform's own calendar. */
export function inCity(instant: string | number, timeZone: string): { day: string; hour: string } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(new Date(instant))
      .map((p) => [p.type, p.value]),
  ) as Record<string, string>;
  const { year = '', month = '', day = '', hour = '', minute = '' } = parts;
  return { day: `${year}-${month}-${day}`, hour: `${hour}:${minute}` };
}
/** The day, in UTC, so many days ago: 2026-12-24. */
export const daysAgo = (n: number): string =>
  new Date(Date.now() - n * DAY).toISOString().slice(0, 10);

interface Answer {
  question: string;
  concept: string;
  value: unknown;
  /** The answer's own date, as another page would send it. */
  at?: string;
}
/** An encounter of the made-up form that tells, put on the server as O4 would have written it. */
export async function savedEarlier(
  made: { patient: string; visit: string | null },
  at: string,
  answers: Answer[],
): Promise<string> {
  const { location, role } = await fixtures(); // triage's encounter type, which the form names
  await haveTold();
  const { uuid } = await restOk<{ uuid: string }>('POST', '/encounter', {
    patient: made.patient,
    visit: made.visit,
    encounterType: TRIAGE_TYPE,
    form: TOLD_RECORD,
    location: location.uuid,
    encounterDatetime: at,
    encounterProviders: [{ provider: await sessionProvider(), encounterRole: role.uuid }],
    obs: answers.map((a) => ({
      concept: a.concept,
      value: a.value,
      formFieldNamespace: 'o4-forms',
      formFieldPath: `o4-forms-${a.question}`,
      ...(a.at === undefined ? {} : { obsDatetime: a.at }),
    })),
  });
  return uuid;
}

/** What the server holds: the encounter's own time and place, and each answer as it holds it. */
export async function heldOf(encounter: string): Promise<{
  at: string;
  place: string | undefined;
  answers: Record<string, unknown>;
}> {
  const e = await restOk<{
    encounterDatetime: string;
    location: { uuid: string } | null;
    obs: { formFieldPath: string | null; value: unknown }[];
  }>(
    'GET',
    `/encounter/${encounter}?v=custom:(encounterDatetime,location:(uuid),obs:(formFieldPath,value))`,
  );
  return {
    at: e.encounterDatetime,
    place: e.location?.uuid,
    answers: Object.fromEntries(
      e.obs.map((o) => [(o.formFieldPath ?? '').replace(/^o4-forms-/, ''), o.value]),
    ),
  };
}
