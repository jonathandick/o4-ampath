// A note of the same visit, on the Docker backend: `sameVisitNote` (specs/o4-forms-s9-amendment.md,
// S9-Ga to Gd, as mended in its part 0a; the design note, section 22e, item 4,
// "The data layer"). Written from those; the slice's code was not read. The clinical addendum's
// encounter type and AMPATH's "Investigation results received" are made as test data, under their own
// ids, and removed; every patient, visit and note is made up.
import { describe, expect, test } from 'vitest';
import { recorded } from '../../forms/support/requests.js';
import { restOk, withPatient, fixtures } from '../../forms/support/backend.js';
import { allQuestions, marks } from '../../forms/support/forms.js';
import { MALARIA } from '../../forms/support/s6.js';
import { BACKEND, data6 } from '../../forms/support/s6-backend.js';
import { endVisit, okOf, openVisit } from '../../forms/support/s7-backend.js';
import { openedFile } from '../../forms/support/s8.js';
import { refusing, standingIn, urlOf } from '../../forms/support/s8-backend.js';
import { ADDENDUM, DISCHARGE, RESULTS, type NoteGiven } from '../../forms/support/s9.js';
import {
  noteIn,
  sameVisitNote,
  withTestData,
  type Keep,
  type NoteAnswer,
  type Wanted,
} from '../../forms/support/s9-forms-backend.js';

const KIND = 'Clinical addendum (AMPATH test data)';
const DATA: Wanted = {
  encounterTypes: [{ uuid: ADDENDUM, name: KIND }],
  concepts: [
    {
      uuid: RESULTS,
      name: 'INVESTIGATION RESULTS RECEIVED (AMPATH test data)',
      datatype: 'Text',
    },
  ],
};
/** CIEL 162169, "Text of encounter note": another text, beside the one that is asked for. */
const OTHER_TEXT = `162169${'A'.repeat(30)}`;
const received = (value: string): { concept: string; value: string } => ({
  concept: RESULTS,
  value,
});
const anyKind = async (): Promise<string> => {
  const { results } = await restOk<{ results: { uuid: string; retired?: boolean }[] }>(
    'GET',
    '/visittype?v=custom:(uuid,retired)',
  );
  const found = results.find((t) => t.retired !== true);
  if (!found) throw new Error('the backend has no kind of visit');
  return found.uuid;
};
interface Ward {
  patient: string;
  visit: string;
  keep: Keep;
}
/** A made-up woman in a visit begun ten hours ago. */
const onTheWard = (fn: (ward: Ward) => Promise<void>): Promise<void> =>
  withTestData(DATA, (keep) =>
    withPatient('four', async (patient) =>
      fn({ patient, visit: await openVisit(patient, await anyKind(), 10), keep }),
    ),
  );
const found = async (visit: string): Promise<NoteGiven | null> =>
  okOf(await sameVisitNote(visit, ADDENDUM, RESULTS)).note;

/** The function the form is handed: it takes no backend, since a page asks its own server. */
const handedNote = (...of: [string, string, string]): Promise<NoteAnswer> => {
  const f = data6.formCalls['sameVisitNote'];
  if (typeof f !== 'function') throw new Error('formCalls has no sameVisitNote (section 22e, 4)');
  return (f as (...of: [string, string, string]) => Promise<NoteAnswer>)(...of);
};
/** Runs `fn` with a page's own address, `/openmrs/…`, asked of the Docker backend, logged in. */
const asThePage = <T>(fn: () => Promise<T>): Promise<T> =>
  standingIn((real, address, init) => {
    const url = urlOf(address);
    if (!url.startsWith('/openmrs/')) throw new Error(`not a page's own address: ${url}`);
    const headers = new Headers(init?.headers);
    headers.set('Authorization', BACKEND.authorization);
    return real(`${BACKEND.base}${url.slice('/openmrs'.length)}`, { ...init, headers });
  }, fn);

describe('the note of the same visit', () => {
  test(
    's9-Ga-note: the clinical addendum of this visit: its text, its own time as the server writes it, and the name of its kind; one request, of the visit, that reads; asked by what the discharge form names',
    marks('s9-Ga-note'),
    () =>
      onTheWard(async ({ patient, visit, keep }) => {
        const text = 'Haemoglobin 9.1. Chest X-ray clear.';
        const note = await noteIn(visit, patient, 2, [received(text)], keep);
        const r = await recorded(() => found(visit));
        expect(r.value).toEqual({ text, instant: note.datetime, from: KIND });
        expect(r.all.map((x) => x.method)).toEqual(['GET']);
        expect(r.all[0]?.url).toContain(`/visit/${visit}?`);
        // The form itself names the kind of note and the concept.
        const [asked] = allQuestions(openedFile(DISCHARGE).model).flatMap((x) =>
          x.settings['noteLookup'] === undefined ? [] : [x.settings['noteLookup']],
        ) as { encounterType: string; concept: string }[];
        const byForm = await sameVisitNote(visit, asked?.encounterType ?? '', asked?.concept ?? '');
        expect(okOf(byForm).note?.text).toBe(text);
      }),
  );
  test(
    's9-Ga-calls: `formCalls.sameVisitNote`, which the form is handed, answers as `sameVisitNote` does for the same visit, kind of note and concept: a note, none, and a refusal',
    marks('s9-Ga-calls'),
    () =>
      onTheWard(async ({ patient, visit, keep }) => {
        const { encounterType } = await fixtures();
        await noteIn(visit, patient, 5, [received('the older')], keep);
        await noteIn(visit, patient, 2, [received('the newest')], keep);
        await noteIn(visit, patient, 1, [received('another kind')], keep, encounterType);
        const nowhere = '00000000-0000-4000-8000-00000000dead';
        const asked: [string, [string, string, string], string | null][] = [
          ['the note', [visit, ADDENDUM, RESULTS], 'the newest'],
          ['another kind of note', [visit, encounterType, RESULTS], 'another kind'],
          ['another concept', [visit, ADDENDUM, MALARIA], null],
          ['a visit the server has not', [nowhere, ADDENDUM, RESULTS], 'refused'],
        ];
        for (const [what, of, expected] of asked) {
          const answer = await asThePage(() => handedNote(...of));
          expect(answer, what).toEqual(await sameVisitNote(...of));
          expect(answer.ok ? (answer.note?.text ?? null) : 'refused', what).toBe(expected);
        }
      }),
  );
  test(
    's9-Ga-as-written: a long note of several lines, with signs in it that the server writes otherwise, is given as it was written',
    marks('s9-Ga-as-written'),
    () =>
      onTheWard(async ({ patient, visit, keep }) => {
        const text = `SpO2 < 90 & falling; Hb > 7.\nSecond line, "quoted".\n${'long '.repeat(400)}end`;
        await noteIn(visit, patient, 2, [received(text)], keep);
        expect((await found(visit))?.text).toBe(text);
      }),
  );
  test(
    's9-Gb: two addenda in the visit: the newest by its own time, in whichever order they were saved',
    marks('s9-Gb'),
    () =>
      onTheWard(async ({ patient, visit, keep }) => {
        await noteIn(visit, patient, 5, [received('the first')], keep);
        const second = await noteIn(visit, patient, 1, [received('the second')], keep);
        const newest = { text: 'the second', instant: second.datetime, from: KIND };
        expect(await found(visit)).toEqual(newest);
        // Saved last, and older.
        await noteIn(visit, patient, 8, [received('written up late')], keep);
        expect(await found(visit)).toEqual(newest);
      }),
  );
  test(
    's9-Gc: nothing for a visit with no addendum, for one of an earlier visit, one struck out, one whose answer is struck out, or a note of another kind with the same answer',
    marks('s9-Gc'),
    () =>
      withTestData(DATA, (keep) =>
        withPatient('four', async (patient) => {
          const kind = await anyKind();
          const earlier = await openVisit(patient, kind, 40);
          await noteIn(earlier, patient, 30, [received('of an earlier visit')], keep);
          await endVisit(earlier, 20 * 60);
          const visit = await openVisit(patient, kind, 10);
          expect(await found(visit)).toBeNull();
          expect((await found(earlier))?.text).toBe('of an earlier visit');

          const { encounterType } = await fixtures();
          await noteIn(visit, patient, 6, [received('another kind')], keep, encounterType);
          expect(await found(visit)).toBeNull();

          const gone = await noteIn(visit, patient, 5, [received('struck out')], keep);
          expect((await found(visit))?.text).toBe('struck out');
          await restOk('DELETE', `/encounter/${gone.uuid}`);
          expect(await found(visit)).toBeNull();

          const [answer] = (
            await noteIn(visit, patient, 4, [received('its answer struck out')], keep)
          ).obs;
          expect((await found(visit))?.text).toBe('its answer struck out');
          await restOk('DELETE', `/obs/${answer?.uuid ?? ''}`);
          expect(await found(visit)).toBeNull();
        }),
      ),
  );
  test(
    's9-Gc-newest: the newest addendum decides: where it has no such answer nothing is given, though an older one has it; struck out, the older one is the newest again',
    marks('s9-Gc-newest'),
    () =>
      onTheWard(async ({ patient, visit, keep }) => {
        await noteIn(visit, patient, 5, [received('the older')], keep);
        const other = [{ concept: OTHER_TEXT, value: 'A note of something else' }];
        const newest = await noteIn(visit, patient, 1, other, keep);
        expect(newest.obs.map((o) => o.concept)).toEqual([OTHER_TEXT]);
        expect(await found(visit)).toBeNull();
        await restOk('DELETE', `/encounter/${newest.uuid}`);
        expect((await found(visit))?.text).toBe('the older');
      }),
  );
  test(
    's9-Gd: the server in trouble, or a visit it does not have: a refusal, and not "no note"; a concept no note has is "no note"',
    marks('s9-Gd'),
    () =>
      onTheWard(async ({ patient, visit, keep }) => {
        await noteIn(visit, patient, 2, [received('there')], keep);
        const trouble = await refusing(
          (url) => url.includes('/visit/'),
          () => sameVisitNote(visit, ADDENDUM, RESULTS),
        );
        expect(trouble.ok).toBe(false);
        const nowhere = '00000000-0000-4000-8000-00000000dead';
        expect((await sameVisitNote(nowhere, ADDENDUM, RESULTS)).ok).toBe(false);
        expect(okOf(await sameVisitNote(visit, ADDENDUM, MALARIA)).note).toBeNull();
      }),
  );
});
