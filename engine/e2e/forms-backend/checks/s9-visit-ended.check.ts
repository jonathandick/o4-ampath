// Whether a visit was ended while a form was open, as the form asks the Docker backend
// (specs/o4-forms-s9-amendment.md, S9-Ka to Kc, and trials 15 and 16; docs/design/
// the design note.md, section 22e, item 4, "The visit ended"). Written from those; the code
// was not read. What the screen says of it is e2e/forms-browser's. Every patient and visit is made up.
import { describe, expect, test } from 'vitest';
import { recorded } from '../../forms/support/requests.js';
import { encountersOf, restOk, withPatient } from '../../forms/support/backend.js';
import { marks } from '../../forms/support/forms.js';
import { BACKEND, create, data6 } from '../../forms/support/s6-backend.js';
import { from21, opened, seven } from '../../forms/support/s7.js';
import {
  endVisit,
  fixtures7,
  okOf,
  openVisit,
  planOf7,
  withSeven,
  type Visit7,
} from '../../forms/support/s7-backend.js';
import { refusing, standingIn } from '../../forms/support/s8-backend.js';
import { reopen, stopOf, visitEnded } from '../../forms/support/s9-visit-backend.js';

/** A made-up woman in a visit begun three hours ago, and a form with a pulse to fill for her. */
const inAVisit = (fn: (v: Visit7 & { visit: string }) => Promise<void>): Promise<void> =>
  withSeven(opened(seven([from21('pulse')])).model, async (v) =>
    fn({ ...v, visit: await openVisit(v.patient, (await fixtures7()).unnamedKind, 3) }),
  );
const stopped = async (visit: string): Promise<string | null> =>
  okOf(await visitEnded(visit)).stopped;
const moment = (instant: string | null): number => new Date(instant ?? 'none').getTime();

describe('a visit ended while a form is open', () => {
  test(
    's9-Ka-read: one request, that reads the visit asked for and nothing else of it: an open visit has no end, though an earlier one of hers has',
    marks('s9-Ka-read'),
    () =>
      withPatient('four', async (patient) => {
        const { unnamedKind } = await fixtures7();
        const before = await openVisit(patient, unnamedKind, 50);
        await endVisit(before, 48 * 60);
        const visit = await openVisit(patient, unnamedKind, 3);
        const r = await recorded(() => visitEnded(visit));
        expect(r.value).toEqual({ ok: true, stopped: null });
        expect(r.all.map((x) => x.method)).toEqual(['GET']);
        const url = decodeURIComponent(r.all[0]?.url ?? '');
        expect(url).toContain(`/visit/${visit}?v=custom:(uuid,stopDatetime)`);
        expect(moment(await stopped(before))).toBe(moment(await stopOf(before)));
      }),
  );
  test(
    's9-Ka-ended: ended on the server 42 minutes ago, after it was first asked about: the moment the server holds as its end; opened again, no end',
    marks('s9-Ka-ended'),
    () =>
      inAVisit(async ({ visit }) => {
        expect(await stopped(visit)).toBeNull();
        await endVisit(visit, 42);
        const held = await stopOf(visit);
        expect(Math.abs(Date.now() - moment(held) - 42 * 60_000)).toBeLessThan(60_000);
        expect(moment(await stopped(visit))).toBe(moment(held));
        await reopen(visit);
        expect(await stopped(visit)).toBeNull();
      }),
  );
  test(
    's9-Kb-read: the server in trouble, not reached, or without such a visit: a refusal, and neither "still open" nor "ended"',
    marks('s9-Kb-read'),
    () =>
      inAVisit(async ({ visit }) => {
        expect(await stopped(visit)).toBeNull();
        const trouble = await refusing(
          (url) => url.includes('/visit/'),
          () => visitEnded(visit),
        );
        expect(trouble).toMatchObject({ ok: false, reached: true });
        const away = await standingIn(
          () => Promise.reject(new TypeError('fetch failed')),
          () => visitEnded(visit),
        );
        expect(away).toMatchObject({ ok: false, reached: false });
        const nowhere = await visitEnded('00000000-0000-4000-8000-00000000dead');
        expect(nowhere).toMatchObject({ ok: false, reached: true });
      }),
  );
  test(
    's9-Kc-saved: a form dated now, sent into the ended visit: refused by a server that was reached, nothing recorded, and the visit read says when it ended; opened again, the same form is taken, once',
    marks('s9-Kc-saved'),
    () =>
      inAVisit(async (v) => {
        const plan = await planOf7(v, [{ pulse: 88 }]);
        await endVisit(v.visit);
        const refused = await data6.createEncounter(plan, BACKEND);
        expect(refused).toMatchObject({ ok: false, reached: true });
        expect(await encountersOf(v.patient)).toEqual([]);
        expect(moment(await stopped(v.visit))).toBe(moment(await stopOf(v.visit)));
        await reopen(v.visit);
        expect(await stopped(v.visit)).toBeNull();
        const { uuid } = await create(plan);
        expect(await encountersOf(v.patient)).toEqual([uuid]);
        const saved = await restOk<{ visit: { uuid: string } }>(
          'GET',
          `/encounter/${uuid}?v=custom:(uuid,visit:(uuid))`,
        );
        expect(saved.visit.uuid).toBe(v.visit);
      }),
  );
});
