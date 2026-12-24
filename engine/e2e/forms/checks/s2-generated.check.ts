// Sprint 2's checks over machine-made answers and rules (specs/o4-forms-s2-amendment.md, S2-17,
// S2-18 and S2-19's fixed point; part 9: `fast-check`, a fixed seed, at least 1,000 runs each).
// Through the stated interface only (the design note, section 12, as changed
// by sitting 2C-2). Written by the checks session 2D; the slice's code was not read. Every patient
// and answer is made up by the generator.
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { allQuestions, dictionary, forms, marks, type Question } from '../support/forms.js';
import {
  C,
  ENCOUNTER,
  api,
  triage,
  type FormState,
  type Outcome,
  type Patient,
  type Scope,
  type Value,
} from '../support/state.js';

const SEED = 20261221;
const RUNS = 1000;
const REFUSAL_KINDS = ['required', 'limits', 'wholeNumber', 'futureDate', 'check', 'notEnterable'];

// ---- Machine-made patients and answers over triage v1.2.

const twoDigits = (n: number): string => String(n).padStart(2, '0');
const dateText = (from: number, to: number): fc.Arbitrary<string> =>
  fc
    .record({
      year: fc.integer({ min: from, max: to }),
      month: fc.integer({ min: 1, max: 12 }),
      day: fc.integer({ min: 1, max: 28 }),
    })
    .map((d) => `${String(d.year)}-${twoDigits(d.month)}-${twoDigits(d.day)}`);
const patientArb: fc.Arbitrary<Patient> = fc.record({
  sex: fc.constantFrom<'M' | 'F' | null>('M', 'F', null),
  birthDate: fc.option(
    fc.record({
      year: fc.integer({ min: 1925, max: 2026 }),
      month: fc.integer({ min: 1, max: 12 }),
      day: fc.integer({ min: 1, max: 28 }),
    }),
    { nil: null, freq: 8 },
  ),
});

/** The questions that take an answer: not calculated, not marked read-only, not a group. */
const startState = api.workOut(triage, {
  patient: { sex: 'F', birthDate: { year: 1999, month: 6, day: 15 } },
  encounterDate: ENCOUNTER,
  answers: {},
});
const notEnterable = new Set(startState.questions.filter((x) => !x.enterable).map((x) => x.id));
const questions = allQuestions(triage);
const group = questions.find((x) => x.questions.length > 0);
const inGroup = new Set((group?.questions ?? []).map((x) => x.id));
const topLevel = questions.filter(
  (x) => x.questions.length === 0 && !inGroup.has(x.id) && !notEnterable.has(x.id),
);

function valueArb(x: Question): fc.Arbitrary<Value> {
  const concepts = x.answers.map((a) => a.concept);
  if (x.kind === 'number')
    return fc.oneof(
      fc.integer({ min: -20, max: 320 }),
      fc.double({ min: -20, max: 320, noNaN: true, noDefaultInfinity: true }),
    );
  if (x.kind === 'date') return dateText(2020, 2028);
  if (x.kind === 'multiCheckbox' && concepts.length > 0)
    return fc.subarray(concepts, { minLength: 1 });
  if (concepts.length > 0) return fc.constantFrom(...concepts);
  return fc.string({ minLength: 1, maxLength: 12 }).map((s) => `synthetic ${s}`);
}
const answersArb: fc.Arbitrary<Record<string, Value>> = fc
  .tuple(
    fc.record(
      Object.fromEntries(topLevel.map((x) => [x.id, fc.option(valueArb(x), { nil: null })])),
    ),
    fc.array(
      fc.record(
        Object.fromEntries(
          (group?.questions ?? []).map((x) => [
            x.id,
            x.id === 'cOmplaIntField' ? valueArb(x) : fc.option(valueArb(x), { nil: null }),
          ]),
        ),
      ),
      { maxLength: 3 },
    ),
  )
  .map(([top, rows]) => {
    const out: Record<string, Value> = {};
    for (const [id, v] of Object.entries(top)) if (v !== null) out[id] = v;
    rows.forEach((row, i) => {
      for (const [id, v] of Object.entries(row)) if (v !== null) out[`${id}#${String(i)}`] = v;
    });
    return out;
  });

const work = (patient: Patient, answers: Record<string, Value>): FormState =>
  api.workOut(triage, { patient, encounterDate: ENCOUNTER, answers });

describe('S2-17, no rule fails in use', () => {
  test(
    's2-17-generated-answers: for machine-made answers on triage v1.2, working out never throws, and every outcome is a value or "cannot be said" with a cause',
    marks('s2-17-generated-answers'),
    () => {
      fc.assert(
        fc.property(patientArb, answersArb, (patient, answers) => {
          const s = work(patient, answers);
          const text = JSON.stringify(s);
          expect(JSON.stringify(JSON.parse(text))).toBe(text);
          for (const r of s.rules) {
            expect(['yes', 'no', 'value', 'cannotBeSaid']).toContain(r.outcome);
            if (r.outcome === 'cannotBeSaid') expect(r.because ?? '').not.toBe('');
          }
          let anyRefused = false;
          for (const x of s.questions) {
            if (x.calculation) {
              expect(['value', 'notCalculated']).toContain(x.calculation.outcome);
              if (x.calculation.outcome === 'notCalculated') {
                expect(x.calculation.because ?? '').not.toBe('');
                if (x.shown) expect(x.value).toBeNull();
              }
            }
            if (!x.shown) expect(x.value).toBeNull();
            for (const refusal of x.refused) expect(REFUSAL_KINDS).toContain(refusal.kind);
            if (x.shown && x.refused.length > 0) anyRefused = true;
          }
          expect(s.canSave).toBe(!anyRefused);
        }),
        { seed: SEED, numRuns: RUNS },
      );
    },
  );

  test(
    's2-17-filled-rules: machine-made rules from triage\'s kinds and helpers, over filled, well-typed answers, never give "cannot be said"',
    marks('s2-17-filled-rules'),
    () => {
      fc.assert(
        fc.property(ruleArb, filledScopeArb, (text, scope) => {
          const outcome = evaluate(text, scope);
          expect(outcome.kind, `${text}: ${JSON.stringify(outcome)}`).toBe('value');
        }),
        { seed: SEED, numRuns: RUNS },
      );
    },
  );
});

// ---- Machine-made rules over the kinds and helpers triage v1.2 uses: values, question values,
// patient facts (age, sex), comparisons, tick-box holds, logic, if-then-else, arithmetic (+),
// and the helpers isEmpty, Number, parseFloat, isNaN and calcBMI. Names: n1 to n3 are numbers,
// c1 a coded answer, l1 a tick-box list.

const CODED = [C.yes, C.no, C.normal];
const QUESTION_TYPES = new Map([
  ['n1', 'number'],
  ['n2', 'number'],
  ['n3', 'number'],
  ['c1', 'coded'],
  ['l1', 'codedList'],
]);
const { bool: ruleArb } = fc.letrec<{ num: string; bool: string }>((tie) => ({
  num: fc.oneof(
    { depthSize: 'small', withCrossShrink: true },
    fc.integer({ min: 0, max: 300 }).map(String),
    fc.constantFrom('n1', 'n2', 'n3', 'age', 'Number(n1)', 'parseFloat(n2)', 'calcBMI(n1, n2)'),
    fc.tuple(tie('num'), tie('num')).map(([a, b]) => `(${a} + ${b})`),
    fc.tuple(tie('bool'), tie('num'), tie('num')).map(([t, a, b]) => `(${t} ? ${a} : ${b})`),
  ),
  bool: fc.oneof(
    { depthSize: 'small', withCrossShrink: true },
    fc
      .tuple(tie('num'), fc.constantFrom('<', '<=', '>', '>=', '===', '!=='), tie('num'))
      .map(([a, op, b]) => `${a} ${op} ${b}`),
    fc
      .tuple(fc.constantFrom('c1', 'l1'), fc.constantFrom('===', '!=='), fc.constantFrom(...CODED))
      .map(([name, op, id]) => `${name} ${op} '${id}'`),
    fc.constantFrom(
      "sex === 'F'",
      "sex !== 'M'",
      'isEmpty(n1)',
      'isEmpty(c1)',
      'isNaN(Number(n3))',
      'true',
      'false',
    ),
    tie('bool').map((b) => `!(${b})`),
    fc.tuple(tie('bool'), tie('bool')).map(([a, b]) => `(${a} && ${b})`),
    fc.tuple(tie('bool'), tie('bool')).map(([a, b]) => `(${a} || ${b})`),
    fc.tuple(tie('bool'), tie('bool'), tie('bool')).map(([t, a, b]) => `(${t} ? ${a} : ${b})`),
  ),
}));

const positive = fc.oneof(
  fc.integer({ min: 1, max: 300 }),
  fc.double({ min: 0.5, max: 300, noNaN: true, noDefaultInfinity: true }),
);
const filledScopeArb: fc.Arbitrary<Scope> = fc.record({
  values: fc.record({
    n1: positive,
    n2: positive,
    n3: positive,
    c1: fc.constantFrom(...CODED),
    l1: fc.subarray(CODED, { minLength: 1 }),
  }),
  patient: fc.record({
    age: fc.integer({ min: 0, max: 100 }),
    sex: fc.constantFrom<'M' | 'F'>('M', 'F'),
  }),
  encounterDate: fc.constant(ENCOUNTER),
});
/** Any scope: each name filled, empty, or not in the form; age and sex known or not. */
const anyScopeArb: fc.Arbitrary<Scope> = fc
  .record({
    n1: fc.option(positive, { nil: null }),
    n2: fc.option(positive, { nil: null }),
    n3: fc.option(fc.oneof(positive, fc.constant('synthetic text')), { nil: null }),
    c1: fc.option(fc.constantFrom(...CODED), { nil: null }),
    l1: fc.option(fc.subarray(CODED), { nil: null }),
    missing: fc.subarray(['n1', 'n2', 'c1', 'l1'], { maxLength: 2 }),
    age: fc.option(fc.integer({ min: 0, max: 100 }), { nil: null }),
    sex: fc.constantFrom<'M' | 'F' | null>('M', 'F', null),
  })
  .map((r) => {
    const all: Record<string, Value> = { n1: r.n1, n2: r.n2, n3: r.n3, c1: r.c1, l1: r.l1 };
    const values = Object.fromEntries(
      Object.entries(all).filter(([name]) => !r.missing.includes(name)),
    );
    return { values, patient: { age: r.age, sex: r.sex }, encounterDate: ENCOUNTER };
  });

const typed = new Map<string, unknown>();
function evaluate(text: string, scope: Scope): Outcome {
  let tree = typed.get(text);
  if (tree === undefined) {
    const parsed = forms.parseRule(text);
    if (!parsed.ok) throw new Error(`${text} does not parse: ${parsed.reason}`);
    tree = api.typeRule(parsed.tree, {
      site: 'R1',
      myValueType: null,
      questionTypes: QUESTION_TYPES,
      dictionary,
    }).tree;
    typed.set(text, tree);
  }
  return api.evaluateRule(tree, scope);
}
const top = (o: Outcome): unknown => (o.kind === 'value' ? ['value', o.value] : ['cannotBeSaid']);

describe('S2-18, folding does not change an outcome', () => {
  test(
    's2-18-folding: a rule\'s fixed parts folded or left in give the same outcome at its top, "cannot be said" included',
    marks('s2-18-folding'),
    () => {
      fc.assert(
        fc.property(ruleArb, ruleArb, anyScopeArb, (rule, other, scope) => {
          const r = top(evaluate(rule, scope));
          expect(top(evaluate(`(true) && (${rule})`, scope)), rule).toEqual(r);
          expect(top(evaluate(`(false) || (${rule})`, scope)), rule).toEqual(r);
          expect(top(evaluate(`(1 < 2) ? (${rule}) : (${other})`, scope)), rule).toEqual(r);
          expect(top(evaluate(`(2 < 1) ? (${other}) : (${rule})`, scope)), rule).toEqual(r);
          expect(top(evaluate(`(false) && (${rule})`, scope))).toEqual(['value', false]);
          expect(top(evaluate(`(true) || (${rule})`, scope))).toEqual(['value', true]);
        }),
        { seed: SEED, numRuns: RUNS },
      );
    },
  );
});

describe('S2-19, the state is a fixed point', () => {
  test(
    "s2-19-fixed-point: for machine-made answers, working out again from a state's own answers gives the same state",
    marks('s2-19-fixed-point'),
    () => {
      fc.assert(
        fc.property(patientArb, answersArb, (patient, answers) => {
          const first = work(patient, answers);
          const own: Record<string, Value> = {};
          for (const x of first.questions)
            if (x.shown && x.enterable && x.value !== null) own[x.address] = x.value;
          expect(JSON.stringify(work(patient, own))).toBe(JSON.stringify(first));
        }),
        { seed: SEED, numRuns: RUNS },
      );
    },
  );
});
