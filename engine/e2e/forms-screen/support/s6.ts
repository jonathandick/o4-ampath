// What sprint 6's screen checks share (specs/o4-forms-s6-amendment.md as mended in its part 0a, the
// mockups S6 43 to 51 and 54 to 63; the design note, sections 20 and 20a).
// Written by session 6E from those alone; the screen's code is not read. The forms are 6D's: the
// slice, FOUR's questions one kind at a time (so that a check waits only for its own kind), FOUR
// whole, and lab order v1.3. Every person is made up.
import { expect, type Locator, type Page } from '@playwright/test';
import {
  ANAEMIA,
  CARE_SETTING,
  CD4,
  CLINIC_TYPE,
  CREATININE,
  HYPERTENSION,
  MALARIA,
  MOTHER,
  NAME_TYPE,
  RELATIONSHIP_TYPE,
  SEVERE_MALARIA,
  VIRAL_LOAD,
  changed,
  fourJson,
  labJson,
  rawIn,
  sliceJson,
  sliceWith,
  type Json,
} from '../../forms/support/s6.js';
import { calls, input, row, type Setup } from './screen.js';

export {
  ANAEMIA,
  CARE_SETTING,
  CD4,
  CREATININE,
  HYPERTENSION,
  MALARIA,
  MOTHER,
  SEVERE_MALARIA,
  VIRAL_LOAD,
};
export const TYPES = { name: NAME_TYPE, relationship: RELATIONSHIP_TYPE, clinic: CLINIC_TYPE };

/** The woman of 34 of case A, on 22 Dec 2026, half past nine. */
export const TODAY: Setup = {
  patient: { gender: 'female', birthDate: '1992-04-01' },
  now: '2026-12-22T09:30:00',
  visitStartDatetime: '2026-12-22T07:00:00.000+0000',
};
/** The server's names, and the list the search looks in: diagnoses only, as `searchDiagnoses` gives. */
export const NAMES: Record<string, string> = {
  [MALARIA]: 'Malaria',
  [SEVERE_MALARIA]: 'Severe malaria',
  '134369AAAAAAAAAAAAAAAAAAAAAAAAAAAAAA': 'Mixed Malaria',
  [HYPERTENSION]: 'Hypertension',
  [ANAEMIA]: 'Anaemia',
  [VIRAL_LOAD]: 'Viral load',
  [CREATININE]: 'Creatinine',
  [CD4]: 'CD4',
};
export const LIST = Object.entries(NAMES)
  .slice(0, 5)
  .map(([uuid, display]) => ({ uuid, display }));

// ---- The forms.

export const SLICE = JSON.stringify(sliceJson);
export const FOUR = JSON.stringify(fourJson);
export const LAB = JSON.stringify(labJson);
/** The slice without its own diagnosis, with the questions of FOUR named, in FOUR's order. */
export const only = (...ids: string[]): string =>
  JSON.stringify(
    changed(sliceWith(ids), (f) => {
      const pages = f['pages'] as { sections: { questions: Json[] }[] }[];
      for (const s of pages.flatMap((p) => p.sections))
        s.questions = s.questions.filter((q) => q['id'] !== 'primaryDiagnosis');
    }),
  );
export const PRIMARY = 'finalDiagnosisId';
export const SECONDARY = 'secondaryDiagnosisId';
export const LISTS = only(PRIMARY, SECONDARY);
export const DETAILS = only('healthCenter', 'supporterName', 'supporterRela');
export const RESULT = 'genexpertResult';
export const DATED = only(RESULT);
export const labelOf = (id: string): string => rawIn(fourJson, id).label ?? '';
/** The tests lab order v1.3 offers, once each, in the form's order. */
export const TESTS = (() => {
  const o = rawIn(labJson, 'order1').questionOptions;
  const all = o?.selectableOrders ?? o?.answers ?? [];
  return all.filter((a, i) => all.findIndex((b) => b.concept === a.concept) === i);
})();

/** A supporter's name and relationship on the record; no health centre. */
export const RECORD = {
  [NAME_TYPE]: { value: 'Synthetic Supporter 001', display: 'Synthetic Supporter 001' },
  [RELATIONSHIP_TYPE]: { value: MOTHER, display: 'Mother' },
};

// ---- A saved encounter of the page's patient.

const PULSE_CONCEPT = rawIn(sliceJson, 'pulse').questionOptions?.concept ?? '';
export function savedSlice(more: Json = {}, pulse = 80): Json & { uuid: string } {
  return {
    uuid: 'encounter-made-up-s6',
    instant: '2026-12-22T08:00:00.000+0000',
    encounterType: sliceJson['encounterType'],
    form: 'b7a1f2e0-03a3-4c1e-9d0f-0f4a5e3c2a01',
    location: 'location-made-up-1',
    visit: 'visit-made-up-1',
    patient: 'patient-made-up-1',
    providers: [{ uuid: 'row-made-up-1', provider: 'provider-made-up-1', role: 'role-made-up-1' }],
    observations: [observation('pulse', PULSE_CONCEPT, pulse)],
    ...more,
  };
}
export const observation = (question: string, concept: string, value: unknown): Json => ({
  uuid: `obs-${question}`,
  namespace: 'o4-forms',
  path: `o4-forms-${question}`,
  concept,
  value,
  group: null,
});
export const diagnosis = (
  question: string | null,
  concept: string,
  rank: number,
  uuid = `diagnosis-${NAMES[concept] ?? concept}`,
): Json => ({
  uuid,
  namespace: question === null ? null : 'o4-forms',
  path: question === null ? null : `o4-forms-${question}`,
  concept,
  rank,
  certainty: 'CONFIRMED',
  display: NAMES[concept],
});
export const order = (concept: string, number: string, begun = false): Json => ({
  uuid: `order-${number}`,
  concept,
  display: NAMES[concept] ?? 'X-ray, chest',
  orderNumber: number,
  orderer: 'provider-made-up-1',
  careSetting: CARE_SETTING,
  dateActivated: '2026-12-22T08:00:05.000+0000',
  begun,
  stopped: false,
});
/** Lab order v1.3 as case A leaves it at A5: a viral load, a creatinine and their two answers. */
export function savedLab(orders: Json[]): Json & { uuid: string } {
  const from = (id: string): string => rawIn(labJson, id).questionOptions?.concept ?? '';
  return savedSlice({
    encounterType: labJson['encounterType'],
    observations: [
      observation('vljust', from('vljust'), '5931c4d4-4406-4d71-b75d-2205d905cc24'),
      observation(
        'followupCategory',
        from('followupCategory'),
        labAnswer('followupCategory', 'Routine VL'),
      ),
    ],
    orders,
  });
}
export function labAnswer(id: string, label: string): string {
  const found = rawIn(labJson, id).questionOptions?.answers?.find((a) => a.label.trim() === label);
  if (!found) throw new Error(`${id} has no "${label}"`);
  return found.concept;
}

// ---- The hooks of section 20.

export const chosen = (page: Page, question: string, concept?: string): Locator =>
  row(page, question).locator(concept ? `[data-o4-chosen="${concept}"]` : '[data-o4-chosen]');
export const chosenIds = (page: Page, question: string): Promise<string[]> =>
  chosen(page, question).evaluateAll((els) =>
    els.map((e) => e.getAttribute('data-o4-chosen') ?? ''),
  );
export const removeOf = (page: Page, question: string, concept: string): Locator =>
  chosen(page, question, concept).locator('[data-o4-action="removeChosen"]');
export const status = (page: Page, question: string): Locator =>
  row(page, question).locator('[data-o4-search-status]');
export const results = (page: Page, question: string): Locator =>
  row(page, question).locator('[data-o4-result]');
export const announced = (page: Page): Locator => page.locator('[data-o4-announce]');
export const action = (page: Page, name: string): Locator =>
  page.locator(`[data-o4-action="${name}"]`);
export const banner = (page: Page): Locator => page.locator('[data-o4-banner]');

/** Types in the search box, as a nurse does, key by key; what was there goes first. */
export async function search(page: Page, question: string, words: string): Promise<void> {
  await input(page, question).focus();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.press('Backspace');
  await page.keyboard.type(words);
}
/** Searches for a diagnosis by its name and chooses it, by keyboard (the mouse has its own check). */
export async function pick(page: Page, question: string, concept: string): Promise<void> {
  await search(page, question, NAMES[concept] ?? concept);
  await row(page, question).locator(`[data-o4-result="${concept}"]`).focus();
  await page.keyboard.press('Enter');
}
/** Adds a test by the native select. */
export async function addTest(page: Page, concept: string): Promise<void> {
  await input(page, 'order1').selectOption(concept);
  await expect(chosen(page, 'order1', concept)).toHaveCount(1);
}
/** Straight or curly: the note writes the one, the screen's words elsewhere the other. */
export const said = (words: string): RegExp =>
  new RegExp(words.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/['’]/g, "['’]"));
/** The names of the calls made, in order, of those asked for. */
export async function callOrder(page: Page, ...names: string[]): Promise<string[]> {
  return (await calls(page)).map((c) => c.call).filter((c) => names.includes(c));
}
/** The edit handed to `editEncounter`: the first of its arguments that is an edit. */
export async function sentEdit(page: Page): Promise<Json> {
  const sent = await calls(page, 'editEncounter');
  expect(sent).toHaveLength(1);
  const edit = sent[0]?.args.find((a) => typeof a === 'object' && a !== null && 'void' in a);
  if (!edit) throw new Error(`no edit in ${JSON.stringify(sent[0]?.args).slice(0, 400)}`);
  return edit;
}
/** How far below the end of `line` the top of `target` lies on the screen, in pixels. */
export async function clearOf(line: Locator, target: Locator): Promise<number> {
  const a = await line.boundingBox();
  const b = await target.boundingBox();
  if (!a || !b) throw new Error('not drawn');
  return b.y - (a.y + a.height);
}
