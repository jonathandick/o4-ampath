// Sprint 8 in O3's chart on the Docker backend: the four cases of AMPATH's adult HIV return form v2.1
// that were not yet saved, each saved, read back and edited; how fast v2.1 opens, and how its
// concepts are fetched; and a day that is the same day whatever the clock (specs/o4-forms-s8-
// amendment.md, rows S8-Ha to Hd, Za to Zc, Zd and Ze; the mockups S8 95 and 96). Written from those
// and section 22 of the design note alone; the screen's code is not read. Every
// patient is made up, and removed.
import { expect, test, type Page } from '@playwright/test';
import { chosenIds } from '../../forms-screen/support/s6.js';
import { serverMidnight } from '../../forms/support/backend.js';
import {
  A,
  B,
  D,
  E,
  MALARIA,
  NO,
  PLAINLY,
  YES,
  answer,
  conceptOf,
  give,
  giveAll,
  refusal,
  tag,
  type Answers,
} from '../../forms-screen/support/s7.js';
import { dayFrom, openNewestEncounter } from '../support/s5.js';
import { newest, restOk, writesOf } from '../support/s6.js';
import { answersHeld, fixtures7, lines, openSeven, withPerson, type Held } from '../support/s7.js';
import { gone, save, timed } from '../support/s8.js';
import { serverDay } from '../support/zones.js';
import {
  PIECE,
  action,
  browserDay,
  expectState,
  input,
  login,
  panel,
  picture,
  row,
  setAnswer,
  titled,
} from '../support/site.js';

test.beforeEach(async ({ context }) => {
  await login(context);
});

const NONE = PLAINLY['pcpPlan'] ?? '';
/** The answers given, as the server should hold them: one line each, a tick-box list one for each. */
const given = (answers: Answers): string[] =>
  Object.entries(answers)
    .filter(([id]) => id !== 'finalDiagnosisId')
    .flatMap(([id, v]) => (Array.isArray(v) ? v : [v]).map((one) => `${id} = ${String(one)}`))
    .sort();
/** Each question shows what was saved, whatever its kind. */
async function shows(page: Page, answers: Answers): Promise<void> {
  for (const [id, value] of Object.entries(answers)) {
    if (id === 'finalDiagnosisId') {
      expect(await chosenIds(page, id)).toEqual([MALARIA]);
      continue;
    }
    if (Array.isArray(value)) {
      const ticked = await row(page, id)
        .locator('[data-o4-input][data-o4-answer]')
        .evaluateAll((els) =>
          els
            .filter((e) => (e as HTMLInputElement).checked)
            .map((e) => e.getAttribute('data-o4-answer') ?? ''),
        );
      expect(ticked.sort(), id).toEqual([...value].sort());
    } else if ((await row(page, id).locator('[data-o4-input][data-o4-answer]').count()) > 0)
      await expect(
        row(page, id).locator(`[data-o4-input][data-o4-answer="${String(value)}"]`),
        id,
      ).toBeChecked();
    else await expect(input(page, id), id).toHaveValue(String(value));
  }
}
const idOf = (held: Held[], question: string): string[] =>
  held
    .filter((o) => o.question === question)
    .map((o) => o.uuid)
    .sort();
const others = (held: Held[], ...changed: string[]): string[] =>
  held
    .filter((o) => !changed.includes(o.question))
    .map((o) => `${o.question} ${o.uuid}`)
    .sort();
/**
 * The questions an edit's request writes, by what the server held before it: each answer it names is
 * either a held one, by its id, or a new one, by its concept.
 */
const written = (body: Record<string, unknown> | undefined, held: Held[]): string[] => {
  const named: string[] = [];
  const walk = (value: unknown): void => {
    if (Array.isArray(value)) for (const v of value) walk(v);
    else if (value !== null && typeof value === 'object') {
      const o = value as Record<string, unknown>;
      const was = held.find((h) => h.uuid === o['uuid']);
      if (was) named.push(was.question);
      else if (typeof o['concept'] === 'string') named.push(`new on ${o['concept']}`);
      for (const v of Object.values(o)) walk(v);
    }
  };
  walk(body?.['obs']);
  return named.sort();
};

interface Case {
  who: { sex: 'male' | 'female'; born: string };
  /** The case's answers over `PLAINLY`, counted from the browser's own day. */
  answers: (today: string) => Answers;
  /** What the form works out from them. */
  worked?: (today: string) => Answers;
  /** What is done after filling and before saving. */
  before?: (page: Page, today: string) => Promise<void>;
  /** The one answer changed in the edit, by hand. */
  change: (today: string) => Answers;
  /** What else the change works out again. */
  again?: (today: string) => Answers;
  /** What is seen in the saved form before and after the change. */
  look?: (page: Page) => Promise<void>;
  after?: (page: Page, made: { patient: string; uuid: string; today: string }) => Promise<void>;
}
/** The case filled whole, saved, read back, opened to edit, one answer changed, saved. */
async function walk(page: Page, name: string, c: Case): Promise<void> {
  test.setTimeout(300_000);
  const { unnamedKind } = await fixtures7();
  const who = { gender: c.who.sex === 'male' ? 'M' : 'F', birthdate: c.who.born } as const;
  await withPerson({ ...who, kind: unnamedKind }, async (made) => {
    await openSeven(page, made.patient, 'return');
    const today = await browserDay(page);
    const mine = c.answers(today);
    const back = dayFrom(today, 30);
    await giveAll(page, { ...PLAINLY, ...mine });
    await setAnswer(page, 'rtc', back);
    const writes = writesOf(page);
    await c.before?.(page, today);
    await save(page, 'saved');
    expect(writes.map((w) => w.to)).toEqual(['encounter']);
    await gone(page);
    const uuid = await newest(made.patient);
    const first = await answersHeld(uuid);
    const all = { ...PLAINLY, ...mine, ...c.worked?.(today), rtc: back };
    expect(lines(first), 'held after the first save').toEqual(given(all));

    await openNewestEncounter(page, made.patient);
    const { delDate, ...entered } = all as Answers;
    await shows(page, entered);
    if (delDate !== undefined) await expect(input(page, 'delDate')).toHaveValue(String(delDate));
    await c.look?.(page);
    await picture(page, `S8-95-${name}`);
    const change = { ...c.change(today), ...c.again?.(today) };
    await giveAll(page, c.change(today));
    await save(page, 'editSaved');
    await gone(page);
    expect(writes.map((w) => w.to)).toEqual(['encounter', 'encounter']);
    expect(written(writes[1]?.body, first), 'the edit’s request').toEqual(
      Object.keys(change).sort(),
    );
    const second = await answersHeld(uuid);
    expect(lines(second), 'held after the edit').toEqual(given({ ...all, ...change }));
    const ids = Object.keys(change);
    expect(others(second, ...ids), 'everything else is the same record').toEqual(
      others(first, ...ids),
    );
    for (const id of ids) expect(idOf(second, id), id).not.toEqual(idOf(first, id));
    await c.after?.(page, { patient: made.patient, uuid, today });
  });
}

test(
  titled(
    's8-browser-Ha',
    'S8-Ha: case 1, a man of 41, "Unscheduled visit late" with the scheduled date 14 days before: saved by one request; read back, every answer once and nothing else; opened to edit it shows what was saved; the date made 15 days before: it alone is in the request; then "Scheduled visit": the date is struck out (S8 95; planted fault 40)',
  ),
  PIECE,
  async ({ page }) => {
    await walk(page, 'case-1', {
      who: A,
      answers: (today) => ({
        scheduledVisit: answer('scheduledVisit', 'Unscheduled visit late'),
        actualDate: dayFrom(today, -14),
        onArt: NO,
        arvPlan: NONE,
      }),
      change: (today) => ({ actualDate: dayFrom(today, -15) }),
      after: async (_page, { patient, uuid }) => {
        const SCHEDULED = answer('scheduledVisit', 'Scheduled visit');
        const before = await answersHeld(uuid);
        await openNewestEncounter(page, patient);
        await give(page, 'scheduledVisit', SCHEDULED);
        await expect(row(page, 'actualDate')).toHaveCount(0);
        await save(page, 'editSaved');
        const now = await answersHeld(uuid);
        expect(idOf(now, 'actualDate')).toEqual([]);
        expect(lines(now)).toContain(`scheduledVisit = ${SCHEDULED}`);
        const both = ['scheduledVisit', 'actualDate'];
        expect(others(now, ...both)).toEqual(others(before, ...both));
      },
    });
  },
);

test(
  titled(
    's8-browser-Hb',
    'S8-Hb: case 2, a woman of 29 with a cough and night sweats, x-ray available, "Presumed TB" by her own choice: saved, read back: the two symptoms are two answers; opened to edit, x-ray made "No": it alone is in the request, and "Presumed TB" is still hers, the same record and not marked calculated (S8 95; planted fault 41)',
  ),
  PIECE,
  async ({ page }) => {
    const notCalculated = async () => {
      await expect(input(page, 'tbstatus')).toHaveValue(answer('tbstatus', 'Presumed TB'));
      await expect(tag(page, 'tbstatus', 'calculated')).toHaveCount(0);
    };
    await walk(page, 'case-2', {
      who: B,
      answers: () => ({
        menStatus: answer('menStatus', 'Postmenopausal'),
        cervCanScreen: NO,
        onArt: NO,
        arvPlan: NONE,
        tbSymptoms: [
          answer('tbSymptoms', 'Cough of any duration'),
          answer('tbSymptoms', 'Drenching night sweats'),
        ],
        xrayService: YES,
        tbstatus: answer('tbstatus', 'Presumed TB'),
      }),
      change: () => ({ xrayService: NO }),
      look: notCalculated,
      after: async (_page, { patient }) => {
        await openNewestEncounter(page, patient);
        await notCalculated();
      },
    });
  },
);

test(
  titled(
    's8-browser-Hc',
    'S8-Hc: case 4, a woman of 33, last period 70 days ago, pregnant: saved, read back: the delivery date is held as worked out, the last period and 280 days, and is marked calculated; opened to edit, the last period made 77 days ago: the request has the last period and the delivery date, each in the place of the old one (S8 95; planted fault 41)',
  ),
  PIECE,
  async ({ page }) => {
    const due = (today: string, ago: number): string => dayFrom(today, 280 - ago);
    await walk(page, 'case-4', {
      who: D,
      answers: (today) => ({
        menStatus: answer('menStatus', 'Menstruating'),
        lmpDate1: dayFrom(today, -70),
        pregnant: answer('pregnant', 'Pregnant'),
        cervCanScreen: NO,
        onArt: NO,
        arvPlan: NONE,
      }),
      worked: (today) => ({ delDate: due(today, 70) }),
      change: (today) => ({ lmpDate1: dayFrom(today, -77) }),
      again: (today) => ({ delDate: due(today, 77) }),
      look: async () => {
        await expect(tag(page, 'delDate', 'calculated')).toHaveCount(1);
      },
    });
  },
);

/** The day each of an encounter's answers on the concept is dated. */
async function datesOf(encounter: string, concept: string): Promise<string[]> {
  const { obs } = await restOk<{
    obs: { voided?: boolean; concept: { uuid: string }; obsDatetime: string }[];
  }>('GET', `/encounter/${encounter}?v=custom:(obs:(voided,concept:(uuid),obsDatetime))`);
  return Promise.all(
    obs
      .filter((o) => o.voided !== true && o.concept.uuid === concept)
      .map((o) => serverDay(o.obsDatetime)),
  );
}

test(
  titled(
    's8-browser-Hd',
    'S8-Hd: case 5, a man of 38, blood and CSF antigen both "Positive": with one date of result empty Save is refused, "Date of result is required.", and nothing is sent; with both, saved: each result is dated by its own date and not the visit’s; opened to edit, CSF made "Negative": it alone is in the request, and it keeps its date (S8 95; planted fault 42)',
  ),
  PIECE,
  async ({ page }) => {
    const [BLOOD, CSF] = ['cragTest', 'csfTest'];
    const POSITIVE = answer(BLOOD, 'Positive');
    const dated = (id: string) => input(page, `${id}-date`);
    const [bloodAgo, csfAgo] = [3, 2]; // two days, neither the visit's
    await walk(page, 'case-5', {
      who: E,
      answers: () => ({ onArt: NO, arvPlan: NONE, [BLOOD]: POSITIVE, [CSF]: POSITIVE }),
      before: async (_page, today) => {
        await dated(BLOOD).fill(dayFrom(today, -bloodAgo));
        await dated(BLOOD).blur();
        const writes = writesOf(page);
        await action(page, 'save').click();
        await expectState(page, 'saveHeld');
        await expect(row(page, CSF)).toContainText('Date of result is required.');
        await expect(row(page, BLOOD)).not.toContainText('Date of result is required.');
        expect(writes).toEqual([]);
        await dated(CSF).fill(dayFrom(today, -csfAgo));
        await dated(CSF).blur();
        await expect(refusal(page, CSF)).toHaveCount(0);
      },
      look: async () => {
        const today = await browserDay(page);
        await expect(dated(BLOOD)).toHaveValue(dayFrom(today, -bloodAgo));
        await expect(dated(CSF)).toHaveValue(dayFrom(today, -csfAgo));
        const uuid = await newest(new URL(page.url()).pathname.split('/')[4] ?? '');
        expect(await datesOf(uuid, conceptOf(BLOOD))).toEqual([dayFrom(today, -bloodAgo)]);
        expect(await datesOf(uuid, conceptOf(CSF))).toEqual([dayFrom(today, -csfAgo)]);
      },
      change: () => ({ [CSF]: answer(CSF, 'Negative') }),
      after: async (_page, { uuid, today }) => {
        expect(await datesOf(uuid, conceptOf(BLOOD))).toEqual([dayFrom(today, -bloodAgo)]);
        expect(await datesOf(uuid, conceptOf(CSF))).toEqual([dayFrom(today, -csfAgo)]);
      },
    });
  },
);

// ---- How fast v2.1 opens, and how (S8 96).

test(
  titled(
    's8-browser-Za',
    'S8-Za: v2.1 opened five times from the chart’s list of forms for a new visit: from the click until its first question can be typed in, under 2 seconds at the middle of the five; all five are printed',
  ),
  PIECE,
  async ({ page }) => {
    const { unnamedKind } = await fixtures7();
    await withPerson({ gender: 'F', birthdate: D.born, kind: unnamedKind }, async (made) => {
      const times: number[] = [];
      for (let i = 0; i < 5; i++) {
        const clicked = await openSeven(page, made.patient, 'return');
        await expect(input(page, 'encDate')).toBeEditable();
        times.push(Date.now() - clicked);
      }
      const middle = [...times].sort((a, b) => a - b)[2];
      console.log(`s8-browser-Za: ${times.join(', ')} ms; middle ${String(middle)} ms`);
      expect(middle).toBeLessThan(2000);
    });
  },
);

/** The pages of concepts a form asks the server for: each names many concepts at once. */
const named = (url: URL): string[] =>
  /\/ws\/rest\/v1\/concept$/.test(url.pathname)
    ? (url.searchParams.get('references') ?? '').split(',').filter(Boolean)
    : [];

test(
  titled(
    's8-browser-Zb',
    'S8-Zb: the pages of v2.1’s concepts are asked for side by side: every one is sent before the first is answered; and each concept is asked for once (planted fault 43)',
  ),
  PIECE,
  async ({ page }) => {
    const { unnamedKind } = await fixtures7();
    await withPerson({ gender: 'F', birthdate: D.born, kind: unnamedKind }, async (made) => {
      const all = timed(page);
      const clicked = await openSeven(page, made.patient, 'return');
      const pages = all.filter((r) => r.sent >= clicked && named(r.url).length > 0);
      console.log(
        `s8-browser-Zb: ${String(pages.length)} pages, sent and answered (ms after the click): ${pages.map((p) => `${String(p.sent - clicked)} to ${String(p.answered - clicked)}`).join('; ')}`,
      );
      expect(pages.length).toBeGreaterThan(1);
      const answered = Math.min(...pages.map((p) => p.answered));
      expect(pages.filter((p) => p.sent > answered)).toHaveLength(0);
      const asked = pages.flatMap((p) => named(p.url));
      expect(asked).toHaveLength(new Set(asked).size);
    });
  },
);

test(
  titled(
    's8-browser-Zc',
    'S8-Zc: one of the pages of v2.1’s concepts fails: the form does not open with part of its dictionary: "could not be read", with "Try again", and no question is drawn; the page answered again, "Try again" opens it (S8 96; planted fault 43)',
  ),
  PIECE,
  async ({ page }) => {
    const { unnamedKind } = await fixtures7();
    await withPerson({ gender: 'F', birthdate: D.born, kind: unnamedKind }, async (made) => {
      let pages = 0;
      let failing = true;
      await page.route(
        (url) => named(url).length > 0,
        (route) => (failing && ++pages === 3 ? route.abort() : route.fallback()),
      );
      await openSeven(page, made.patient, 'return', 'fetchFailed');
      expect(pages).toBeGreaterThanOrEqual(3);
      await expect(panel(page)).toContainText(/could not be read/i);
      await expect(page.locator('[data-o4-question]')).toHaveCount(0);
      await picture(page, 'S8-96-failed');
      failing = false;
      await action(page, 'tryAgain').click();
      await expectState(page, 'open');
      await expect(input(page, 'encDate')).toBeEditable();
    });
  },
);

// ---- A day is the same day, whatever the clock.

for (const [place, timezoneId] of [
  ['UTC', 'UTC'],
  ['Nairobi', 'Africa/Nairobi'],
  ['New York', 'America/New_York'],
] as const)
  test.describe(`the browser's clock in ${place}`, () => {
    test.use({ timezoneId });
    test(
      titled(
        `s8-browser-Zd-${place.replace(' ', '-')}`,
        `S8-Zd, S8-Ze, the browser’s clock in ${place}: v2.1’s "Cervical cancer result date" and "Date of diagnosis" given 15 Dec 2026: each is sent as that day at 00:00:00 with no zone and taken; opened to edit, each shows the 15th; another answer changed: nothing is sent for them, and each is the same record (planted fault 44)`,
      ),
      PIECE,
      async ({ page }) => {
        test.setTimeout(240_000);
        const DAY = '2026-12-15';
        const DATES = ['cercanDate', 'diagnosisDate'];
        const { unnamedKind } = await fixtures7();
        await withPerson({ gender: 'F', birthdate: D.born, kind: unnamedKind }, async (made) => {
          await openSeven(page, made.patient, 'return');
          await giveAll(page, {
            ...PLAINLY,
            menStatus: answer('menStatus', 'Postmenopausal'),
            onArt: NO,
            arvPlan: NONE,
            cervCanScreen: YES,
            caTestResult: answer('caTestResult', 'Negative'),
            comorbidIllness: [answer('comorbidIllness', 'Diabetes')],
            // What v2.1 then requires of anyone with diabetes, answered as plainly as it allows.
            existpecifyComplications: [answer('existpecifyComplications', 'None')],
            genExamFindings: [answer('genExamFindings', 'None')],
            footDiabeticRisk: answer('footDiabeticRisk', 'Low risk'),
            lowfootRiskAccess: [answer('lowfootRiskAccess', 'No deformity')],
            footDiabeticExisting: NO,
            lifeAdvice: [answer('lifeAdvice', 'Nutrition')],
          });
          for (const id of DATES) await setAnswer(page, id, DAY);
          await setAnswer(page, 'rtc', dayFrom(await browserDay(page), 30));
          const writes = writesOf(page);
          await save(page, 'saved');
          const sent = JSON.stringify(writes[0]?.body);
          expect(sent.match(new RegExp(`${DAY}T00:00:00.000"`, 'g')) ?? []).toHaveLength(2);
          await gone(page);
          const uuid = await newest(made.patient);
          const instants = async (): Promise<[string, number][]> => {
            const { obs } = await restOk<{
              obs: { uuid: string; voided?: boolean; concept: { uuid: string }; value: unknown }[];
            }>('GET', `/encounter/${uuid}?v=custom:(obs:(uuid,voided,concept:(uuid),value))`);
            return DATES.map((id) => {
              const mine = obs.filter((o) => !o.voided && o.concept.uuid === conceptOf(id));
              expect(mine, id).toHaveLength(1);
              return [mine[0]?.uuid ?? '', Date.parse(String(mine[0]?.value))];
            });
          };
          const held = await instants();
          const before = await answersHeld(uuid);
          expect(held.map(([, at]) => at)).toEqual(
            await Promise.all(DATES.map(() => serverMidnight(DAY))),
          );
          await openNewestEncounter(page, made.patient);
          for (const id of DATES) await expect(input(page, id), id).toHaveValue(DAY);
          await setAnswer(page, 'muac', 250);
          await save(page, 'editSaved');
          expect(written(writes[1]?.body, before)).toEqual([`new on ${conceptOf('muac')}`]);
          expect(await instants()).toEqual(held);
        });
      },
    );
  });
