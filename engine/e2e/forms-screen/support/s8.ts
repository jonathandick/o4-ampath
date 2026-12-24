// What sprint 8's screen checks share (specs/o4-forms-s8-amendment.md as mended in its part 0c, the
// mockups S8 80 to 96; the design note, section 22). Written from those and
// AMPATH's own form files alone; the engine's and the screen's code are not read. EIGHT's questions
// are lifted from the forms the rows name, a few at a time, so that a check waits only for what it is
// about. Every person is made up.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { Locator, Page } from '@playwright/test';
import type { Json } from './made-up.js';
import { input, row } from './screen.js';
import type { Setup } from './screen.js';
import { CONCEPTS, COUGH, PLAIN_KIND, lifted, visitOf } from './s7.js';

const file = (name: string): string =>
  readFileSync(path.join(import.meta.dirname, '../../../harness/forms/ampath', name), 'utf8');
export const PAEDIATRIC = file('poc pediatric initial encounter form v2.0.json');
export const DENTAL = file('poc dental clinical form v1.0.json');
const FROM = {
  paediatric: PAEDIATRIC,
  ahd: file('poc pediatric ahd visit form v1.3.json'),
  pnc: file('poc pnc return visit form v1.1.json'),
};
function written(value: unknown): Json[] {
  if (Array.isArray(value)) return value.flatMap(written);
  if (value === null || typeof value !== 'object') return [];
  return [
    ...('questionOptions' in value ? [value as Json] : []),
    ...Object.values(value).flatMap(written),
  ];
}
/** Every question of a form with the id, in the form's order, each less the keys named. */
export function all(from: keyof typeof FROM, id: string, ...less: string[]): Json[] {
  const found = written(JSON.parse(FROM[from])).filter((q) => q['id'] === id);
  if (found.length === 0) throw new Error(`${from} has no question ${id}`);
  return found.map((q) =>
    Object.fromEntries(Object.entries(q).filter(([key]) => !less.includes(key))),
  );
}
export function nth(from: keyof typeof FROM, id: string, n: number, ...less: string[]): Json {
  const q = all(from, id, ...less)[n];
  if (!q) throw new Error(`${from} has no question ${id} number ${String(n + 1)}`);
  return q;
}
export const conceptAt = (q: Json): string => (q['questionOptions'] as { concept: string }).concept;

/** The paediatric initial form for the girl of 6 of mockup 85, in a visit of a kind it does not name. */
export const paediatric = (more: Setup = {}): Setup => ({
  now: '2026-12-22T09:30:00',
  visitStartDatetime: '2026-12-22T07:00:00.000+0000',
  details: {},
  diagnoses: [],
  ...visitOf(PLAIN_KIND),
  formText: PAEDIATRIC,
  patient: { gender: 'female', birthDate: '2020-03-01' },
  ...more,
});

/** The second question of one key at one place has this after its address (section 22a, ruling 1). */
export const TWIN = '^2';
/** One question by its address (section 22: its key, and `#row` in a repeating group). */
export const at = (page: Page, address: string): Locator =>
  page.locator(`[data-o4-address="${address}"]`);
/** The line under a question one of whose own rules could mean either of two (section 22). */
export const EITHER =
  'This form uses one name for two questions; this question is shown whenever either of them calls for it.';
export const eitherLine = (page: Page, address: string): Locator =>
  at(page, address).locator('[data-o4-either-way]');
/** Adds one row to a repeating group, by keyboard. */
export async function addRow(page: Page, group: string): Promise<void> {
  await page.locator(`[data-o4-question="${group}"] [data-o4-action="addRow"]`).first().focus();
  await page.keyboard.press('Enter');
}
/** Chooses an answer in the drop-down at an address by its label, as it is on the screen. */
export const chooseLabel = (page: Page, address: string, label: string) =>
  input(page, address).selectOption({ label });

// ---- The two parts of a search (S8 91, S8 92).

export const HEADING = 'Also found by a name in another language';
export const HALF_FAILED = 'Names in other languages could not be searched';
const madeUp = (n: number): string => `7e000000-0000-4000-8000-0000000001${String(n)}`;
const WHOOPING = CONCEPTS.find((c) => c.display === 'Whooping cough');
if (!WHOOPING) throw new Error('no whooping cough among the made-up concepts');
/** In the made-up server's order, which is neither the alphabet's nor that of the ids. */
export const OWN = [
  WHOOPING,
  { ...COUGH, class: 'Symptom' },
  { uuid: madeUp(20), display: 'Cough medicine', class: 'Drug' },
  { uuid: madeUp(21), display: 'Cough aerosol count', class: 'Test' },
  { uuid: madeUp(22), display: 'Aspirin', class: 'Drug' },
];
/** Found only by the name after the bar, in another language; listed by the name before it. */
export const OTHERS = [
  { uuid: madeUp(30), display: 'Neck sprain|entorse du cou', class: 'Diagnosis' },
  { uuid: madeUp(31), display: 'Fracture of cervical vertebra|cou', class: 'Diagnosis' },
  { uuid: madeUp(32), display: 'Malaria|paludisme', class: 'Diagnosis' },
  { uuid: madeUp(33), display: 'Linctus|sirop, cou', class: 'Drug' },
  { uuid: madeUp(34), display: 'Collar|cou', class: 'Test' },
];
/** The same for a diagnosis search, whose made-up server gives diagnoses alone, as the real one does. */
export const OWN_DIAGNOSES = [
  WHOOPING,
  { ...COUGH, class: 'Diagnosis' },
  { uuid: madeUp(23), display: 'Anaemia', class: 'Diagnosis' },
];
export const OTHER_DIAGNOSES = OTHERS.filter((c) => c.class === 'Diagnosis');
export const shownName = (c: { display: string }): string => c.display.split('|')[0] ?? '';

// ---- "Prescribe drug" (S8 93, S8 94).

/** v2.1's own button, and the panel it names. */
export const LAUNCHER = 'drugsWorkspaceLauncher';
export const DRUG_PANEL = 'add-drug-order';
/** v2.1's button word for word less its hide, with an id of its own and the panel named. */
export const launcher = (id: string, workspaceName: string): Json => {
  const q = lifted(LAUNCHER, 'hide');
  return { ...q, id, questionOptions: { ...(q['questionOptions'] as Json), workspaceName } };
};
export const prescribe = (page: Page, id = LAUNCHER): Locator =>
  row(page, id).locator('button[data-o4-action="prescribe"]');
/** The mockups' words, with either apostrophe. */
const words = (text: string): RegExp =>
  new RegExp(text.replace(/[.?]/g, '\\$&').replace(/'/g, "[’']"));
export const LINE = {
  opens: words(
    'Opens the order panel over this form. Your answers here are kept. What you order there is signed there, not with this form.',
  ),
  noVisit: words(
    "Not available: this patient has no open visit. Start one, or prescribe from the patient's chart.",
  ),
  editing: words(
    "Not available while editing a saved form: an order would be made in today's visit, not in this one. Prescribe from the patient's chart.",
  ),
  notHere: words("Not available from this form. Use the patient's chart; nothing is saved here."),
  failed: words("The order panel could not be opened. Prescribe from the patient's chart."),
};
