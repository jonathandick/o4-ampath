// Sprint 5: the server's own mark beside the alert (rows S5-5e, S5-5f, S5-5g and S5-5i of
// specs/o4-forms-s5-amendment.md, with Q1 as part 0a decides it), and the second form's concepts
// (its part 5, with Q4), on the Docker backend. Written by session 5D from the amendment, its trials
// (harness/forms-trials/s5-trials.mjs) and the design note, sections 12 to 18;
// the engine's code was not read. The ranges by age are the test backend's own, on CIEL 5087
// (pulse), 5088 (temperature) and 5242 (respiratory rate). Every patient is made up, and removed.
import { describe, expect, test } from 'vitest';
import {
  NUMERIC,
  allQuestions,
  dictionary,
  formText,
  forms,
  madeUp,
  marks,
  numberQuestion,
  type FormModel,
} from '../../forms/support/forms.js';
import { api, date, q, triage, type Patient, type Value } from '../../forms/support/state.js';
import {
  CASE_DAY,
  hold,
  named,
  plan,
  planned,
  stepsTo,
  type HeldEncounter,
} from '../../forms/support/save.js';
import {
  BACKEND,
  data,
  dataNamed,
  fixture,
  fixtures,
  nowForBackend,
  read,
  rest,
  restOk,
  unwrap,
  withPatient,
} from '../../forms/support/backend.js';
import { SECOND } from '../../forms/support/s5.js';

const ciel = (n: number): string => `${String(n)}${'A'.repeat(36 - String(n).length)}`;
const PULSE = ciel(5087);
const TEMPERATURE = ciel(5088);
const RESPIRATORY = ciel(5242);

/** A made-up form of three numbers on the backend's own concepts, which are not AMPATH's. */
const model: FormModel = (() => {
  const known = dictionary as { concepts: Record<string, Record<string, unknown>> };
  const numeric = { ...known.concepts[NUMERIC], limits: {}, allowDecimal: true };
  const concepts = {
    ...known.concepts,
    [PULSE]: numeric,
    [TEMPERATURE]: numeric,
    [RESPIRATORY]: numeric,
  };
  const question = (id: string, concept: string): Record<string, unknown> =>
    numberQuestion(id, { questionOptions: { rendering: 'number', concept } });
  const form = madeUp('ranged', [
    question('pulse', PULSE),
    question('temperature', TEMPERATURE),
    question('rate', RESPIRATORY),
  ]);
  const { model: read, report } = forms.readForm(JSON.stringify(form), { ...known, concepts });
  if (!read || report.held.length > 0) throw new Error(JSON.stringify(report.held));
  return read;
})();

const day = (d: Date): string => d.toISOString().slice(0, 10);
const today = day(new Date());
/** So many whole years and days before today. */
function yearsAgo(years: number, days: number): string {
  const d = new Date(Date.now() - days * 86_400_000);
  d.setUTCFullYear(d.getUTCFullYear() - years);
  return day(d);
}
async function withBorn<T>(
  birthdate: string,
  gender: 'M' | 'F',
  fn: (patient: string, who: Patient) => Promise<T>,
): Promise<T> {
  // The fixture script makes and removes only patients of its own list of made-up names.
  const people = (fixture as unknown as { CASE_PATIENTS: Record<string, unknown> }).CASE_PATIENTS;
  people['s5'] = { givenName: 'Synthetic', familyName: 'Formscasefive', gender, birthdate };
  return withPatient('s5', (patient) => fn(patient, { sex: gender, birthDate: date(birthdate) }));
}
async function rangesOf(patient: string, concepts: string[]): Promise<unknown> {
  return unwrap(await dataNamed('referenceRanges')(patient, concepts, BACKEND), 'ranges');
}
/** O4's alert for one answer: `normal`, `critical` or none. */
function alertOf(
  who: Patient,
  id: string,
  value: Value,
  fetched: { ranges: unknown; saved?: HeldEncounter },
): string | null {
  // Where the saved encounter is handed is not stated: beside `patient`, and inside `fetched`.
  const input = {
    patient: who,
    encounterDate: date(today),
    answers: { [id]: value },
    ...fetched,
    fetched,
  };
  const state = api.workOut(model, input);
  return (q(state, id) as unknown as { alert?: { kind: string } | null }).alert?.kind ?? null;
}
/** The alert that says the same as the server's mark. */
const SAME: Record<string, string | null> = {
  NORMAL: null,
  HIGH: 'normal',
  LOW: 'normal',
  CRITICALLY_HIGH: 'critical',
  CRITICALLY_LOW: 'critical',
};
interface Marked {
  uuid: string;
  value: number;
  interpretation: string | null;
  formFieldPath: string | null;
}
async function marked(encounter: string): Promise<Marked[]> {
  return (
    await restOk<{ obs: Marked[] }>(
      'GET',
      `/encounter/${encounter}?v=custom:(obs:(uuid,value,interpretation,formFieldPath))`,
    )
  ).obs;
}
async function savedWith(
  patient: string,
  obs: { concept: string; value: number; id?: string }[],
): Promise<string> {
  const f = await fixtures();
  const made = await restOk<{ uuid: string }>('POST', '/encounter', {
    patient,
    encounterType: f.encounterType,
    location: f.location.uuid,
    encounterDatetime: today,
    obs: obs.map(({ concept, value, id }) => ({
      concept,
      value,
      ...(id ? { formFieldNamespace: 'o4-forms', formFieldPath: `o4-forms-${id}` } : {}),
    })),
  });
  return made.uuid;
}
/** Each value saved, its mark read, and O4's alert for it, beside what both must be. */
async function compare(
  patient: string,
  who: Patient,
  id: string,
  concept: string,
  expected: Record<string, string>,
): Promise<void> {
  const ranges = await rangesOf(patient, [concept]);
  const values = Object.keys(expected).map(Number);
  const encounter = await savedWith(
    patient,
    values.map((value) => ({ concept, value })),
  );
  const marks = new Map((await marked(encounter)).map((o) => [o.value, o.interpretation]));
  expect(marks.size).toBe(values.length);
  for (const value of values) {
    const mark = expected[String(value)] ?? '';
    expect([value, marks.get(value)], "the server's mark").toEqual([value, mark]);
    expect([value, alertOf(who, id, value, { ranges })], "O4's alert").toEqual([value, SAME[mark]]);
  }
}

describe("scenario 5: the server's mark is the alert O4 gives", () => {
  test(
    's5-5e-stamp-by-age: pulses at both ends of all four limits, today: a boy of 5 (81 to 117, critical 65 and 131) and a man of 40 (60 to 100, critical 45 and 110): each stored mark is the alert',
    marks('s5-5e-stamp-by-age'),
    async () => {
      await withBorn(yearsAgo(5, 60), 'M', (patient, who) =>
        compare(patient, who, 'pulse', PULSE, {
          64: 'CRITICALLY_LOW',
          65: 'CRITICALLY_LOW',
          66: 'LOW',
          80: 'LOW',
          81: 'NORMAL',
          117: 'NORMAL',
          118: 'HIGH',
          130: 'HIGH',
          131: 'CRITICALLY_HIGH',
          132: 'CRITICALLY_HIGH',
        }),
      );
      await withBorn(yearsAgo(40, 60), 'M', (patient, who) =>
        compare(patient, who, 'pulse', PULSE, {
          44: 'CRITICALLY_LOW',
          45: 'CRITICALLY_LOW',
          46: 'LOW',
          59: 'LOW',
          60: 'NORMAL',
          100: 'NORMAL',
          101: 'HIGH',
          109: 'HIGH',
          110: 'CRITICALLY_HIGH',
          111: 'CRITICALLY_HIGH',
        }),
      );
    },
  );
  test(
    's5-5f-stamp-decimals: temperature 37.7 none, 37.75 ordinary, 38 critical, for an adult: the marks the same',
    marks('s5-5f-stamp-decimals'),
    async () => {
      await withBorn(yearsAgo(40, 60), 'F', (patient, who) =>
        compare(patient, who, 'temperature', TEMPERATURE, {
          37.7: 'NORMAL',
          37.75: 'HIGH',
          38: 'CRITICALLY_HIGH',
        }),
      );
    },
  );
  test(
    's5-5g-held-range: a pulse of 113 saved at 5 and opened at 6, when the range fetched would say HIGH: no alert, as its mark says, before and after it is changed to 114; changed to 118 the alert shows, and the mark is HIGH; an answer not held is judged by the range fetched',
    marks('s5-5g-held-range'),
    async () => {
      await withBorn(yearsAgo(5, 200), 'M', async (patient) => {
        const encounter = await savedWith(patient, [{ concept: PULSE, value: 113, id: 'pulse' }]);
        // Time cannot be moved on this backend, so the birth date is (trial stampLater).
        const { person } = await restOk<{ person: { uuid: string } }>(
          'GET',
          `/patient/${patient}?v=custom:(person:(uuid))`,
        );
        const born = yearsAgo(6, 60);
        await restOk('POST', `/person/${person.uuid}`, { birthdate: born });
        const who: Patient = { sex: 'M', birthDate: date(born) };
        const ranges = await rangesOf(patient, [PULSE, RESPIRATORY]);
        const alert = async (value: number): Promise<string | null> =>
          alertOf(who, 'pulse', value, { ranges, saved: await read(encounter) });
        expect(alertOf(who, 'pulse', 113, { ranges }), 'the range fetched now').toBe('normal');
        expect(alertOf(who, 'rate', 90, { ranges, saved: await read(encounter) })).toBe('critical');
        expect(await alert(113), 'as saved').toBeNull();
        const change = async (value: number): Promise<string | null | undefined> => {
          const [one] = await marked(encounter);
          const sent = await dataNamed('editEncounter')(
            encounter,
            {
              void: [],
              replace: [{ uuid: one?.uuid, value, group: null }],
              add: [],
              encounter: {},
            },
            BACKEND,
          );
          expect(sent).toEqual({ ok: true });
          return (await marked(encounter))[0]?.interpretation;
        };
        expect(await alert(114), 'typed, not yet saved').toBeNull();
        expect(await change(114)).toBe('NORMAL');
        expect(await alert(114), 'saved').toBeNull();
        expect(await alert(118)).toBe('normal');
        expect(await change(118)).toBe('HIGH');
      });
    },
  );
  test(
    's5-5i-edit-requests: the requests of an edit that changes the pulse, and of one that changes the date, hold no interpretation and no range; the server marks the new pulse by itself',
    marks('s5-5i-edit-requests'),
    async () => {
      await withPatient('1', async (patient) => {
        const f = await fixtures();
        const enc = {
          encDate: CASE_DAY,
          encLocation: f.location.uuid,
          encProvider: f.provider.uuid,
        };
        const fields = { patient, form: f.form, providerRole: f.role.uuid };
        const h = hold('1', stepsTo('1', '1.3'), enc);
        const made = await data.createEncounter(planned(plan(h, fields, nowForBackend())), BACKEND);
        if (!made.ok) throw new Error(JSON.stringify(made));
        for (const change of [{ pulseRate: 105 }, { encDate: '2026-12-20' }]) {
          const held = await read(made.uuid);
          const answers = { ...named('readAnswers')(triage, held), ...enc };
          const next = hold('1', [{ name: 'changed', set: { ...answers, ...change } }], enc);
          const edit = named('planEdit')(triage, next.state, next.answers, held, nowForBackend());
          if (!('planned' in edit) || !edit.planned) throw new Error(JSON.stringify(edit));
          const bodies: string[] = [];
          const before = globalThis.fetch;
          globalThis.fetch = (input, init) => {
            if (typeof init?.body === 'string') bodies.push(init.body);
            return before(input, init);
          };
          try {
            const sent = await dataNamed('editEncounter')(made.uuid, edit.edit, BACKEND);
            expect(sent).toEqual({ ok: true });
          } finally {
            globalThis.fetch = before;
          }
          expect(bodies.length, 'a request was seen').toBeGreaterThan(0);
          for (const body of bodies)
            expect(body).not.toMatch(
              /interpretation|referenceRange|(low|hi)(Normal|Critical|Absolute)/i,
            );
          if ('pulseRate' in change) {
            const pulse = (await marked(made.uuid)).find(
              (o) => o.formFieldPath === 'o4-forms-pulseRate',
            );
            expect([pulse?.value, pulse?.interpretation]).toEqual([105, 'HIGH']);
          }
        }
      });
    },
  );
});

describe("the second form's concepts (part 5; Q4)", () => {
  test(
    "s5-Q4-second-form-concepts: each concept the newborn review names is on the backend; its question typed Boolean in AMPATH's dictionary is loaded as Coded, and the form's own Yes is taken and given back",
    marks('s5-Q4-second-form-concepts'),
    async () => {
      const { model: second } = forms.readForm(formText(SECOND), dictionary);
      if (!second) throw new Error('no model');
      const questions = allQuestions(second);
      const named = new Set(
        questions.flatMap((x) => [
          ...(x.concept ? [x.concept] : []),
          ...x.answers.map((a) => a.concept),
        ]),
      );
      const missing: string[] = [];
      await Promise.all(
        [...named].map(async (concept) => {
          if ((await rest('GET', `/concept/${concept}?v=custom:(uuid)`)).status !== 200)
            missing.push(concept);
        }),
      );
      expect(named.size).toBeGreaterThan(90);
      expect(missing).toEqual([]);
      const feeding = questions.find((x) => x.id === 'infantBreastfeeding');
      const yes = feeding?.answers.find((a) => a.label === 'Yes')?.concept;
      const f = await fixtures();
      await withBorn(yearsAgo(0, 42), 'F', async (patient) => {
        const made = await restOk<{ obs: { value: { uuid: string } }[] }>(
          'POST',
          '/encounter?v=custom:(obs:(value:(uuid)))',
          {
            patient,
            encounterType: f.encounterType,
            location: f.location.uuid,
            encounterDatetime: today,
            obs: [{ concept: feeding?.concept, value: yes }],
          },
        );
        expect(made.obs.map((o) => o.value.uuid)).toEqual([yes]);
      });
    },
  );
});
