// The made-up forms and patients of sprint 5's screen checks (session 5E), from
// specs/o4-forms-s5-amendment.md and the design note, sections 18 and 18a.
// The concepts are triage's (and, where said, lifted word for word from an AMPATH form); nobody
// here is real.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, type Locator, type Page } from '@playwright/test';
import { input, row } from './screen.js';

export type Json = Record<string, unknown>;
const root = path.resolve(import.meta.dirname, '../../..');
const ampath = (file: string): string =>
  readFileSync(path.join(root, 'harness/forms/ampath', file), 'utf8');
export const site = (file: string): string =>
  readFileSync(path.join(root, 'sites/forms-checks/o4-form/forms', file), 'utf8');

/** The first slice's own form (section 18, item 4): no date, place or provider, so never saved. */
export const SLICE = site('s5-exclusive-hidden.json');
/** The fill's form (section 18a, item 1), as the checks' site carries it. */
export const FILL = site('s5-fill.json');
export const SECOND = ampath('poc newborn and infant review form v1.0.json');
export const TRIAGE_1_1 = ampath('poc triage encounter form v1.1.json');
const ADULT_INITIAL = ampath('poc adult initial encounter form v1.8.json');

/** The girl of 10 days (case A of the second form) and a man of 40. Made up. */
export const NEWBORN = { gender: 'female', birthDate: '2026-12-11' };
export const MAN = { gender: 'male', birthDate: '1986-10-21' };

export const C = {
  weight: 'a8a660ca-1350-11df-a1f1-0026b9348838',
  pulse: 'a8a65f12-1350-11df-a1f1-0026b9348838',
  temperature: 'a8a65fee-1350-11df-a1f1-0026b9348838',
  onset: '7d891556-2af6-4a79-bcc8-f653b74089ce',
  complaints: 'a8a6ddb6-1350-11df-a1f1-0026b9348838',
  injury: 'ab427eb7-af74-44bc-b358-0fc783abc711',
  mobility: 'e64230be-5bf1-4f1e-800d-d2a510e65530',
};
export const GRADUAL = '7d891556-2af6-4a79-bcc8-f653b74089ce';
export const SUDDEN = 'a8a4751c-1350-11df-a1f1-0026b9348838';
export const PAIN = 'a8932f00-1350-11df-a1f1-0026b9348838';
export const AGGRESSION = 'c89b50a6-f63f-4d42-8e9a-7231af702778';
/** Stands for "None" (section 18, item 4). */
export const ANXIETY = 'a89cec02-1350-11df-a1f1-0026b9348838';
export const YES = 'a899b35c-1350-11df-a1f1-0026b9348838';
export const NO = 'a899b42e-1350-11df-a1f1-0026b9348838';
export const WALKING = '47e7d083-eafd-4fb4-b8c6-7f91fbaa0d3f';

/** The second form's answers used here, by its own identifiers. */
export const S = {
  days: 'a4a4f118-b4f6-48cf-ad91-271d375b6230',
  weeks: 'fbb01e3b-7e6b-4569-ad36-c0602e818228',
  months: '2f8f4fda-4d58-427a-939a-0180f1346146',
  none: 'a899e0ac-1350-11df-a1f1-0026b9348838',
  asymmetry: '5d1206ad-c9b0-44fb-acc3-46f06fd589e5',
  indrawing: '79ecbbf4-b2e0-4bf9-a125-66b4ea9b7216',
  breathing: 'a8a454d8-1350-11df-a1f1-0026b9348838',
  fractures: 'a893465c-1350-11df-a1f1-0026b9348838',
};

/** Every question written in a form, wherever it stands. */
function written(value: unknown): Json[] {
  if (Array.isArray(value)) return value.flatMap(written);
  if (value === null || typeof value !== 'object') return [];
  const record = value as Json;
  return [
    ...(record['questionOptions'] === undefined ? [] : [record]),
    ...Object.values(record).flatMap(written),
  ];
}
/**
 * A question of adult initial v1.8, word for word, less its own hide where asked, and always less
 * its last-visit rule: that names a pair of concepts no dictionary has, which holds any form with
 * it (H10) and has nothing to do with the rows checked here.
 */
export function lifted(id: string, withoutHide = false): Json {
  const found = written(JSON.parse(ADULT_INITIAL)).find((q) => q['id'] === id);
  if (!found) throw new Error(`adult initial v1.8 has no question ${id}`);
  const copy = structuredClone(found);
  delete copy['historicalExpression'];
  if (withoutHide) delete copy['hide'];
  return copy;
}

export const number = (id: string, label: string, extra: Json = {}, options: Json = {}): Json => ({
  label,
  type: 'obs',
  id,
  questionOptions: { rendering: 'number', concept: C.weight, ...options },
  ...extra,
});
export const coded = (
  id: string,
  label: string,
  concept: string,
  answers: Json[],
  extra: Json = {},
  rendering = 'select',
): Json => ({ label, type: 'obs', id, questionOptions: { rendering, concept, answers }, ...extra });
export const onsetQuestion = coded('onset', 'Onset', C.onset, [
  { concept: GRADUAL, label: 'Gradual' },
  { concept: SUDDEN, label: 'Sudden' },
]);
const EXCLUDED = { disableWhenExpression: `myValue === '${ANXIETY}'` };
/** v1.4's pattern: the symptoms carry the rule, the one that stands for "None" does not. */
export const symptoms = coded(
  'symptoms',
  'Symptoms',
  C.complaints,
  [
    { concept: PAIN, label: 'Abdominal pain', ...EXCLUDED },
    { concept: AGGRESSION, label: 'Aggression', ...EXCLUDED },
    { concept: ANXIETY, label: 'Anxiety' },
  ],
  {},
  'multiCheckbox',
);

export const section = (label: string, questions: Json[], extra: Json = {}): Json => ({
  label,
  isExpanded: 'true',
  questions,
  ...extra,
});
const encounterSection = section('Encounter details', [
  {
    label: 'Date',
    type: 'encounterDatetime',
    required: 'true',
    id: 'encDate',
    questionOptions: { rendering: 'date' },
    validators: [{ type: 'date', allowFutureDates: 'false' }],
  },
  {
    label: 'Provider',
    type: 'encounterProvider',
    required: 'true',
    id: 'encProvider',
    questionOptions: { rendering: 'ui-select-extended' },
  },
  {
    label: 'Location',
    type: 'encounterLocation',
    required: 'true',
    id: 'encLocation',
    questionOptions: { rendering: 'ui-select-extended' },
  },
]);
/** A made-up form that can be saved: the encounter's page, then the pages given. */
export const formOf = (name: string, pages: Json[]): string =>
  JSON.stringify({
    name: `Made-up form for the screen checks: ${name}`,
    uuid: '',
    version: '1',
    encounterType: '8a43b09b-2d9f-487c-a1c3-d6bf220671a7',
    processor: 'EncounterFormProcessor',
    referencedForms: [],
    pages: [{ label: 'Encounter', sections: [encounterSection] }, ...pages],
  });
export const onePage = (name: string, questions: Json[]): string =>
  formOf(name, [{ label: 'Questions', sections: [section('Questions', questions)] }]);

/** Symptoms that exclude each other, and a section and a page that hide, in a form that saves. */
export const PARTS = formOf('exclusive answers and hidden parts, saved', [
  {
    label: 'Start',
    sections: [
      section('Onset', [onsetQuestion]),
      section('Symptoms', [symptoms]),
      section(
        'Sudden onset only',
        [
          coded(
            'injury',
            'Injury',
            C.injury,
            [
              { concept: YES, label: 'Yes' },
              { concept: NO, label: 'No' },
            ],
            { required: 'true' },
          ),
          number('pulse', 'Pulse', {}, { concept: C.pulse, min: '0', max: '100' }),
        ],
        { hide: { hideWhenExpression: `!(onset === '${SUDDEN}')` } },
      ),
    ],
  },
  {
    label: 'After the onset is known',
    hide: { hideWhenExpression: 'isEmpty(onset)' },
    sections: [
      section('Mobility', [
        coded(
          'mobility',
          'Mobility',
          C.mobility,
          [
            { concept: WALKING, label: 'Walking' },
            { concept: '128c543a-717e-4697-a7d7-a1627586d4b3', label: 'With Help' },
          ],
          { required: 'true' },
        ),
      ]),
    ],
  },
]);

/** A saved encounter of the page's made-up patient, as the data layer reads one back. */
export function heldEncounter(
  instant: string,
  answers: [question: string, concept: string, value: string | number][],
  uuid = 'encounter-made-up-held',
): Json & { uuid: string } {
  return {
    uuid,
    instant,
    encounterType: '8a43b09b-2d9f-487c-a1c3-d6bf220671a7',
    form: 'b7a1f2e0-03a3-4c1e-9d0f-0f4a5e3c2a01',
    location: 'location-made-up-1',
    visit: 'visit-made-up-1',
    patient: 'patient-made-up-1',
    providers: [{ provider: 'provider-made-up-1', role: 'role-made-up-1' }],
    observations: answers.map(([question, concept, value], i) => ({
      uuid: `observation-made-up-${uuid}-${String(i)}`,
      namespace: 'o4-forms',
      path: `o4-forms-${question}`,
      concept,
      value,
      group: null,
    })),
  };
}

export const box = (page: Page, question: string, concept: string): Locator =>
  row(page, question).locator(`[data-o4-input][data-o4-answer="${concept}"]`);
/** Ticks or unticks a box as a nurse does by keyboard: the focus on it, then Space. */
export async function press(page: Page, question: string, concept: string): Promise<void> {
  const el = box(page, question, concept);
  await el.focus();
  await page.keyboard.press('Space');
}
export async function ticked(page: Page, question: string): Promise<string[]> {
  return row(page, question)
    .locator('[data-o4-input][data-o4-answer]')
    .evaluateAll((els) =>
      els
        .filter((e) => (e as HTMLInputElement).checked)
        .map((e) => e.getAttribute('data-o4-answer') ?? ''),
    );
}
export async function greyed(page: Page, question: string): Promise<string[]> {
  return row(page, question)
    .locator('[data-o4-input][data-o4-greyed]')
    .evaluateAll((els) => els.map((e) => e.getAttribute('data-o4-answer') ?? ''));
}
/** Chooses in a drop-down (or, where the form draws them, radio buttons) with the focus on it. */
export async function choose(page: Page, question: string, concept: string | null): Promise<void> {
  const el = input(page, question);
  await el.focus();
  await el.selectOption(concept ?? '');
  await expect(el).toBeFocused();
}
export const save = (page: Page): Promise<void> => page.locator('[data-o4-action="save"]').click();
/**
 * How many live regions hold the words, a region inside another counted once: what a screen
 * reader would say, and how often.
 */
export async function saidIn(page: Page, words: string): Promise<number> {
  return page.evaluate((w) => {
    const all = [...document.querySelectorAll('[role="status"], [role="alert"], [aria-live]')];
    const holding = all.filter(
      (e) => e.getAttribute('aria-live') !== 'off' && e.textContent.includes(w),
    );
    return holding.filter((e) => !holding.some((o) => o !== e && o.contains(e))).length;
  }, words);
}
