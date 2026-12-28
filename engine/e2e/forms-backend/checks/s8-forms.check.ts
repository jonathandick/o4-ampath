// Sprint 8 on the Docker backend (specs/o4-forms-s8-amendment.md, S8-Ac to Af, Sf, La to Lg,
// Zb to Ze and Xb, as mended in part 0c; the design note, section 22, items 2, 4
// and 6). Written from those; the engine's code was not read, nor how the data layer works. The checks
// read the server with their own requests; every patient is made up and removed.
import { describe, expect, test } from 'vitest';
import {
  byPath,
  fixture,
  listed,
  obsById,
  withPatient,
  type RawObs,
} from '../../forms/support/backend.js';
import { MISSING, formText, marks } from '../../forms/support/forms.js';
import { recorded } from '../../forms/support/requests.js';
import { MALARIA, type Json } from '../../forms/support/s6.js';
import { BACKEND, data6 } from '../../forms/support/s6-backend.js';
import { V21, from21, groupOf, without } from '../../forms/support/s7.js';
import {
  datatypeOf,
  openedOnServer,
  planEdit7,
  planOf7,
  saveAndTake,
  sendEdit7,
  withSeven,
  type Visit7,
} from '../../forms/support/s7-backend.js';
import { eightOf, num, twinOf, twinPlace } from '../../forms/support/s8.js';
import { PROBLEM_CONCEPT } from '../../forms/support/s8-values.js';
import {
  DIAGNOSES,
  DRUGS,
  PROBLEMS,
  alsoOf,
  idsOf,
  inLanguage,
  isOwnLanguage,
  isTodays,
  oldSearch,
  ownLanguage,
  recordOfConcept,
  refusing,
  searchFor,
  standingIn,
  todays,
  twoParts,
  urlOf,
} from '../../forms/support/s8-backend.js';

const ciel = (n: number): string => `${String(n)}${'A'.repeat(36 - String(n).length)}`;
const PULSE_CIEL = ciel(5087);
/** A made-up number on a concept the backend has; pulse unless another is given. */
const asked = (id: string, concept = PULSE_CIEL, extra: Json = {}): Json =>
  num(id, { questionOptions: { rendering: 'number', concept }, ...extra });
const VITALS = ciel(1114);
const MUAC = ciel(1343);
/** A group of v2.1's, which the backend's test data has: "Mental health drugs started, detailed". */
const DETAILED = (from21('mentaldetailed')['questionOptions'] as { concept: string }).concept;

// ---- Two questions with one id, saved.

describe('two questions with one name, saved', () => {
  const twins = (): Json => eightOf(asked('dose'), asked('dose'));
  const TWIN = twinOf('dose');
  /** Saved: the encounter, and the place each of the two was sent with, the first one first. */
  const saveTwins = async (v: Visit7, a: number, b: number): Promise<[string, string[]]> => {
    const plan = await planOf7(v, [{ dose: a, [TWIN]: b }]);
    expect(plan.observations.map((o) => [o.path, o.value])).toEqual([
      ['o4-forms-dose', a],
      ['o4-forms-dose:2', b],
    ]);
    const { uuid } = await saveAndTake(plan);
    return [uuid, plan.observations.map((o) => o.path)];
  };
  const at = (obs: RawObs[], path: string | undefined): RawObs[] =>
    obs.filter((o) => o.path === path);
  test(
    's8-Ac: the two answered differently: two observations on the one concept, and opened to edit each question shows its own; the same answer twice is held twice',
    marks('s8-Ac'),
    async () =>
      withSeven(await openedOnServer(twins()), async (v) => {
        for (const [a, b] of [
          [71, 72],
          [66, 66],
        ] as const) {
          const [uuid, [first, second]] = await saveTwins(v, a, b);
          const { obs } = await listed(uuid);
          expect(obs).toHaveLength(2);
          expect([first, second].map((p) => at(obs, p).map((o) => [o.concept, o.value]))).toEqual([
            [[PULSE_CIEL, a]],
            [[PULSE_CIEL, b]],
          ]);
          const again = await planEdit7(v, uuid, []);
          expect(again.opened).toMatchObject({ dose: a, [TWIN]: b });
          expect(again.result).toEqual({ nothingChanged: true });
        }
      }),
  );
  test(
    's8-Ac-places-saved: the server takes `:2` with a group and with a row, and every answer is read back to its own question',
    marks('s8-Ac-places-saved'),
    async () => {
      const pair = (): Json[] => [asked('dose'), asked('dose')];
      const form = eightOf(
        groupOf('g1', 'Group g1', VITALS, pair()),
        groupOf('g2', 'Group g2', DETAILED, pair(), 'repeating'),
      );
      const answers = {
        'dose@g1': 61,
        [twinOf('dose@g1')]: 62,
        'dose@g2#0': 63,
        [`${twinOf('dose@g2')}#0`]: 64,
        'dose@g2#1': 65,
        [`${twinOf('dose@g2')}#1`]: 66,
      };
      await withSeven(await openedOnServer(form), async (v) => {
        const { uuid } = await saveAndTake(await planOf7(v, [answers]));
        const { obs } = await listed(uuid);
        expect(at(obs, twinPlace('dose@g1')).map((o) => o.value)).toEqual([62]);
        expect(
          [0, 1].flatMap((row) => at(obs, twinPlace('dose@g2', row))).map((o) => o.value),
        ).toEqual([64, 66]);
        const again = await planEdit7(v, uuid, []);
        expect(again.opened).toMatchObject(answers);
        expect(again.result).toEqual({ nothingChanged: true });
      });
    },
  );
  test(
    's8-Ac-bare-saved: an encounter saved when the form had one such question, opened with two: the answer is the first one’s, the second is empty',
    marks('s8-Ac-bare-saved'),
    async () => {
      const one = await openedOnServer(eightOf(asked('dose')));
      const two = await openedOnServer(twins());
      await withSeven(one, async (v) => {
        const { uuid } = await saveAndTake(await planOf7(v, [{ dose: 71 }]));
        const again = await planEdit7({ ...v, model: two }, uuid, []);
        expect(again.opened).toEqual({ ...v.enc, dose: 71 });
        expect(again.result).toEqual({ nothingChanged: true });
      });
    },
  );
  test(
    's8-Ad: one of the two changed: it is struck out and replaced; the other is not in the request and keeps its identity',
    marks('s8-Ad'),
    async () =>
      withSeven(await openedOnServer(twins()), async (v) => {
        for (const changed of [0, 1]) {
          const [uuid, places] = await saveTwins(v, 71, 72);
          const [own, other] = [places[changed], places[1 - changed]];
          const before = (await listed(uuid)).obs;
          const [old] = at(before, own);
          const [kept] = at(before, other);
          const { sent } = await sendEdit7(v, uuid, [{ [changed === 0 ? 'dose' : TWIN]: 80 }]);
          expect(JSON.stringify(sent.body)).not.toContain(kept?.uuid ?? 'none');
          const after = (await listed(uuid)).obs;
          expect(at(after, own).map((o) => o.value)).toEqual([80]);
          expect(at(after, own)[0]?.uuid).not.toBe(old?.uuid);
          expect((await obsById(old?.uuid ?? '')).voided).toBe(true);
          expect(at(after, other)).toEqual([kept]);
          expect(after).toHaveLength(2);
        }
      }),
  );
  test(
    's8-Ae-saved: `muac` on a group and on the question in it: the number is held inside the group, and read back to the question',
    marks('s8-Ae-saved'),
    async () => {
      const form = eightOf(groupOf('muac', 'test group', VITALS, [asked('muac', MUAC)]));
      return withSeven(await openedOnServer(form), async (v) => {
        const { uuid } = await saveAndTake(await planOf7(v, [{ 'muac@muac': 245 }]));
        const { obs } = await listed(uuid);
        const group = obs.find((o) => o.concept === VITALS);
        expect(obs.map((o) => [o.concept, o.value, o.group])).toEqual([
          [VITALS, group?.value, null],
          [MUAC, 245, group?.uuid],
        ]);
        expect((await planEdit7(v, uuid, [])).opened).toMatchObject({ 'muac@muac': 245 });
      });
    },
  );
  test(
    's8-Af: one name on three questions, two in groups, one of which has two rows: four answers held, each in its own group and row, the one outside in none, and each read back to its own place',
    marks('s8-Af'),
    async () => {
      const repeats = (id: string, concept: string): Json =>
        groupOf(id, `Group ${id}`, concept, [asked('given')], 'repeating');
      const form = eightOf(repeats('g1', VITALS), asked('given'), repeats('g2', DETAILED));
      const answers = { 'given@g1#0': 61, 'given@g1#1': 62, given: 63, 'given@g2#0': 64 };
      return withSeven(await openedOnServer(form), async (v) => {
        const { uuid } = await saveAndTake(await planOf7(v, [answers]));
        const { obs } = await listed(uuid);
        const groupOfValue = (value: number): string | null | undefined => {
          const own = obs.find((o) => o.value === value);
          return own?.group === null ? null : obs.find((o) => o.uuid === own?.group)?.concept;
        };
        expect([61, 62, 63, 64].map(groupOfValue)).toEqual([VITALS, VITALS, null, DETAILED]);
        const [first, second] = [61, 62].map((n) => obs.find((o) => o.value === n)?.group);
        expect(first).not.toBe(second);
        expect((await planEdit7(v, uuid, [])).opened).toMatchObject(answers);
        await sendEdit7(v, uuid, [{ 'given@g1#1': 65 }]);
        const after = (await listed(uuid)).obs;
        const numbers = after.filter((o) => typeof o.value === 'number').map((o) => o.value);
        expect(numbers.sort()).toEqual([61, 63, 64, 65]);
        expect((await planEdit7(v, uuid, [])).opened).toMatchObject({
          ...answers,
          'given@g1#1': 65,
        });
      });
    },
  );
});

test(
  's8-Sf: the second dose saved: the number 2 is held; opened it is 2 again; changed to the first, the old one is struck out and the new one made',
  marks('s8-Sf'),
  async () => {
    const DOSE = ciel(1418);
    const form = eightOf({
      ...asked('dose'),
      questionOptions: {
        rendering: 'select',
        concept: DOSE,
        answers: [
          { concept: 1, label: 'First dose' },
          { concept: 2, label: 'Second dose' },
        ],
      },
    });
    return withSeven(await openedOnServer(form), async (v) => {
      const { uuid, sent } = await saveAndTake(await planOf7(v, [{ dose: 2 }]));
      expect(JSON.stringify(sent.body)).toContain('"value":2');
      const [first] = byPath(await listed(uuid)).get('dose') ?? [];
      expect([first?.concept, first?.value]).toEqual([DOSE, 2]);
      const { opened: again, result } = await planEdit7(v, uuid, []);
      expect([again['dose'], result]).toEqual([2, { nothingChanged: true }]);
      await sendEdit7(v, uuid, [{ dose: 1 }]);
      const after = byPath(await listed(uuid)).get('dose') ?? [];
      expect(after.map((o) => o.value)).toEqual([1]);
      expect(after[0]?.uuid).not.toBe(first?.uuid);
      expect((await obsById(first?.uuid ?? '')).voided).toBe(true);
    });
  },
);

// ---- Searches in the language of the session first.

const NECK = /neck|cervical/i;
const COUGH = PROBLEM_CONCEPT[1] ?? '';
describe('a search in two parts', () => {
  test(
    's8-La: "cou" among problems in an English session: "Whooping cough" and "Cough" stand above every injury of the neck',
    marks('s8-La'),
    async () => {
      const parts = await twoParts(searchFor('cou', PROBLEMS));
      const list = [...parts.first, ...alsoOf(parts)].map((x) => x.display);
      const neck = list.findIndex((x) => NECK.test(x));
      expect(neck).toBeGreaterThan(0);
      for (const cough of ['Whooping cough', 'Cough']) {
        expect(list).toContain(cough);
        expect(list.indexOf(cough), cough).toBeLessThan(neck);
      }
      expect(parts.first.filter((x) => NECK.test(x.display))).toEqual([]);
      expect(idsOf(parts.first)).toEqual(idsOf(await ownLanguage('cou', PROBLEMS)));
    },
  );
  test(
    's8-Lb: the second part is what today’s search finds and the first has not, in the server’s order: "Neck sprain" is there, and nothing found today is missing, whatever is searched for',
    marks('s8-Lb'),
    async () => {
      for (const [words, classes] of [
        ['cou', PROBLEMS],
        ['fever', PROBLEMS],
        ['asp', DRUGS],
        ['mal', DIAGNOSES],
      ] as const) {
        const parts = await twoParts(searchFor(words, classes));
        const [first, also] = [idsOf(parts.first), idsOf(alsoOf(parts))];
        const before = idsOf(await todays(words, classes));
        // The function that was there before answers as it did, and the second part is made from it.
        expect(idsOf(await oldSearch(words, classes))).toEqual(before);
        expect(also, words).toEqual(before.filter((u) => !first.includes(u)));
        expect(before.filter((u) => ![...first, ...also].includes(u))).toEqual([]);
        if (words === 'cou') expect(alsoOf(parts).map((x) => x.display)).toContain('Neck sprain');
      }
    },
  );
  test(
    's8-Lc: "palu", no English name of malaria: malaria is found, in the second part',
    marks('s8-Lc'),
    async () => {
      const parts = await twoParts(searchFor('palu', PROBLEMS));
      expect(idsOf(parts.first)).not.toContain(MALARIA);
      expect(idsOf(alsoOf(parts))).toContain(MALARIA);
    },
  );
  test(
    's8-Ld: the session’s language set to French: "cou" lists the injuries of the neck first, by their French names',
    marks('s8-Ld'),
    () =>
      inLanguage('fr', async () => {
        const parts = await twoParts(searchFor('cou', PROBLEMS));
        expect(parts.first.length).toBeGreaterThan(0);
        expect(parts.first.some((x) => /\bcou\b/i.test(x.display))).toBe(true);
        expect(parts.first.map((x) => x.display)).not.toContain('Whooping cough');
        const english = await twoParts(searchFor('cough', PROBLEMS));
        expect(idsOf(alsoOf(english))).toContain(COUGH);
        expect(idsOf(english.first)).not.toContain(COUGH);
      }),
  );
  test(
    's8-Le: only the classes of the question, in both parts, by the server’s own record of each; nothing retired, and nothing twice; two requests, that read',
    marks('s8-Le'),
    async () => {
      for (const [words, classes] of [
        ['cou', PROBLEMS],
        ['mal', DIAGNOSES],
        ['asp', DRUGS],
      ] as const) {
        const { value, all, writes } = await recorded(() => twoParts(searchFor(words, classes)));
        const list = [...value.first, ...alsoOf(value)];
        expect(list.length, words).toBeGreaterThan(0);
        expect(new Set(idsOf(list)).size, words).toBe(list.length);
        const records = await Promise.all(idsOf(list).map(recordOfConcept));
        expect(records.filter((c) => c.retired || !classes.includes(c.class))).toEqual([]);
        expect([all.length, writes.length], words).toEqual([2, 0]);
      }
    },
  );
  test(
    's8-Lf: nothing in the session’s language: the first part is empty and the second has it; nothing in either: both are empty',
    marks('s8-Lf'),
    async () => {
      const found = await twoParts(searchFor('paludisme', PROBLEMS));
      expect(found.first).toEqual([]);
      expect(idsOf(alsoOf(found))).toContain(MALARIA);
      for (const classes of [DIAGNOSES, PROBLEMS, DRUGS])
        expect(await twoParts(searchFor('zzqxjv', classes))).toEqual({ first: [], also: [] });
    },
  );
  test(
    's8-Lg: the second request fails: the first part is given, and the second is "failed"; the first fails: the search fails',
    marks('s8-Lg'),
    async () => {
      for (const classes of [DIAGNOSES, PROBLEMS]) {
        const parts = await refusing(isTodays, () => twoParts(searchFor('cou', classes)));
        expect(idsOf(parts.first)).toEqual(idsOf(await ownLanguage('cou', classes)));
        expect(parts.first.length).toBeGreaterThan(0);
        expect(parts.also).toBe('failed');
        const none = await refusing(isOwnLanguage, () => searchFor('cou', classes));
        expect((none as { ok: boolean }).ok).toBe(false);
      }
    },
  );
});

// ---- The dictionary's pages, and the ranges.

type Fetched = Record<string, { datatype?: string }>;
const formDictionary = (concepts: string[]): Promise<{ ok: boolean; concepts?: Fetched }> =>
  (
    data6 as unknown as {
      formDictionary(c: string[], b: unknown): Promise<{ ok: boolean; concepts?: Fetched }>;
    }
  ).formDictionary(concepts, BACKEND);

describe('the pages of concepts', () => {
  /** Every concept v2.1 names, once. */
  const named = [
    ...new Set(
      [...formText(V21).matchAll(/"concept":\s*"([0-9a-zA-Z-]{36})"/g)].map((m) => m[1] ?? ''),
    ),
  ];
  test(
    's8-Zb: v2.1’s pages are asked for side by side: every one is sent before the first is answered; each concept is asked for once',
    marks('s8-Zb'),
    async () => {
      expect(named.length).toBeGreaterThan(700);
      const urls: string[] = [];
      let sentBeforeAnAnswer = 0;
      let answered = false;
      const got = await standingIn(
        async (real, ...args) => {
          urls.push(decodeURIComponent(urlOf(args[0])));
          if (!answered) sentBeforeAnAnswer += 1;
          const answer = await real(...args);
          // No answer is handed over before a page asked for beside it could have been sent.
          await new Promise((done) => setTimeout(done, 200));
          answered = true;
          return answer;
        },
        () => formDictionary(named),
      );
      expect(got.ok).toBe(true);
      expect(urls.length).toBeGreaterThanOrEqual(Math.ceil(named.length / 100));
      expect(sentBeforeAnAnswer).toBe(urls.length);
      const times = named.map((c) => urls.filter((u) => u.includes(c)).length);
      expect(times.filter((n) => n !== 1)).toEqual([]);
      expect(Object.keys(got.concepts ?? {}).length).toBeGreaterThan(700);
    },
  );
  test(
    's8-Zc-data: one page of them fails: the whole is refused, not a part given',
    marks('s8-Zc-data'),
    async () => {
      for (const failing of [1, 3]) {
        let n = 0;
        const got = await standingIn(
          (real, ...args) =>
            ++n === failing
              ? Promise.resolve(new Response('{"error":{"message":"made up"}}', { status: 500 }))
              : real(...args),
          () => formDictionary(named),
        );
        expect(got.ok, `page ${String(failing)}`).toBe(false);
        expect(got).not.toHaveProperty('concepts');
      }
    },
  );
});

test(
  's8-Xb: one of the number concepts is one the server lacks: the others’ ranges are read, and that one has none',
  marks('s8-Xb'),
  async () => {
    const { concept, lowNormal, hiNormal, lowCritical, hiCritical } = fixture.TEST_PULSE_RANGE;
    await (fixture as unknown as { loadTestRanges(): Promise<unknown> }).loadTestRanges();
    const layer = data6 as unknown as {
      referenceRanges(p: string, c: string[], b: unknown): Promise<unknown>;
    };
    await withPatient('A', async (patient) => {
      for (const asked of [
        [concept, MISSING],
        [MISSING, concept],
      ]) {
        // As a form is opened: its dictionary first, by which the data layer knows what is lacking.
        const { concepts } = await formDictionary(asked);
        expect(Object.keys(concepts ?? {})).toEqual([concept]);
        const got = (await layer.referenceRanges(patient, asked, BACKEND)) as {
          ok: boolean;
          ranges?: Record<string, unknown>[];
        };
        expect(got.ok, JSON.stringify(got)).toBe(true);
        const of = (c: string): Record<string, unknown> | undefined =>
          got.ranges?.find((r) => r['concept'] === c);
        expect(of(concept)).toMatchObject({ lowNormal, hiNormal, lowCritical, hiCritical });
        const sides = Object.entries(of(MISSING) ?? {}).filter(([key]) => key !== 'concept');
        expect(sides.filter(([, side]) => side !== null)).toEqual([]);
      }
    });
  },
);

// ---- The day of a date on a concept held with a time.

test(
  's8-Zd: v2.1’s two dates held with a time, given 15 Dec: sent as the 15th at 00:00:00 with no zone and taken; read back as the 15th by a browser in UTC, Nairobi or New York; an edit elsewhere sends nothing for them',
  marks('s8-Zd'),
  async () => {
    const TIMED = ['cercanDate', 'diagnosisDate'];
    const conceptOf = (id: string): string =>
      (from21(id)['questionOptions'] as { concept: string }).concept;
    const kinds = await Promise.all(TIMED.map((id) => datatypeOf(conceptOf(id))));
    expect(kinds).toEqual(['Datetime', 'Datetime']);
    const conceptDatatypes = Object.fromEntries(TIMED.map((id, i) => [conceptOf(id), kinds[i]]));
    const dates = TIMED.map((id) =>
      without(from21(id), 'hide', 'validators', 'historicalExpression', 'required'),
    );
    const GIVEN = { cercanDate: '2026-12-15', diagnosisDate: '2026-12-15' };
    const model = await openedOnServer(eightOf(asked('q0'), ...dates));
    const was = process.env['TZ'];
    try {
      for (const zone of ['UTC', 'Africa/Nairobi', 'America/New_York']) {
        process.env['TZ'] = zone;
        expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe(zone);
        await withSeven(
          model,
          async (v) => {
            const { uuid, sent } = await saveAndTake(await planOf7(v, [{ ...GIVEN, q0: 70 }]));
            const midnights = JSON.stringify(sent.body).match(/"2026-12-15T00:00:00(\.000)?"/g);
            expect(midnights, zone).toHaveLength(2);
            const again = await planEdit7(v, uuid, []);
            expect(again.opened, zone).toMatchObject(GIVEN);
            expect(again.result, zone).toEqual({ nothingChanged: true });
            const edit = await sendEdit7(v, uuid, [{ q0: 80 }]);
            for (const id of TIMED)
              expect(JSON.stringify(edit.sent.body), zone).not.toContain(conceptOf(id));
            expect(JSON.stringify(edit.sent.body), zone).not.toContain('2026-12-15');
            expect((await planEdit7(v, uuid, [])).opened, zone).toMatchObject(GIVEN);
          },
          { facts: { conceptDatatypes } },
        );
      }
    } finally {
      if (was === undefined) delete process.env['TZ'];
      else process.env['TZ'] = was;
    }
  },
);
