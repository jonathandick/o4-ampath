// What the screen's checks of a refused edit share (docs/forms/nested-groups-finding.md, sections 16 and
// 17, at the top of the repository): one made-up form with a question of each kind those sections speak
// of, the encounter saved with it, and what the panel handed the server that keeps
// (page/keeping-server.ts). Written from those sections; the screen's code decides nothing here.
//
// What the checks take from the pages and the pages do not spell out:
//   - each of the two requests is one call of `editEncounter`, the second straight after a
//     `readEncounter`: the page builds the two requests in the panel, which reads and compares between;
//   - the words stand in the form's banner, as all that follows a press on Save does.
import { expect, type Locator, type Page } from '@playwright/test';
import { fourJson, rawIn } from '../../forms/support/s6.js';
import { AGGRESSION, C, PAIN, coded, number, onePage, type Json } from './made-up.js';
import { CD4, CREATININE, LIST, MALARIA, NAMES, VIRAL_LOAD, action, banner, diagnosis, order } from './s6.js'; // prettier-ignore
import { calls, open, panel, type Setup } from './screen.js';
import type { KeepingServer } from './types.js';

export { CD4, CREATININE, MALARIA, VIRAL_LOAD, PAIN, AGGRESSION };

/** The form's day as it was saved, the day it is changed to, and a third day of an answer's own. */
export const HELD_DAY = '2026-12-18';
export const NEW_DAY = '2026-12-15';
/** Later than the form's day: an answer's own date may not be after the form's. */
export const LATER_DAY = '2026-12-20';
export const OWN_DAY = '2026-12-12';
export const at = (day: string): string => `${day}T00:00:00.000+0000`;
export const WARD = 'location-made-up-2';
export const NURSE = 'nurse - Made Up Nurse';
export const CLINICIAN = { uuid: 'provider-made-up-2', display: 'Made Up Clinician' };
export const SWEATING = 'a89cec02-1350-11df-a1f1-0026b9348838';

const lifted = (id: string, as: Json = {}): Json => ({ ...structuredClone(rawIn(fourJson, id)), ...as }); // prettier-ignore
const DETECTED = (rawIn(fourJson, 'genexpertResult').questionOptions?.answers ?? [])[0]?.concept ?? ''; // prettier-ignore
const RESULT = rawIn(fourJson, 'genexpertResult').questionOptions?.concept ?? '';
/** FOUR's dated question under another id and label: its rules name the id. */
const dated = (id: string, label: string): Json =>
  JSON.parse(JSON.stringify(lifted('genexpertResult', { id, label })).replaceAll('genexpertResult', id)) as Json; // prettier-ignore
export const group = (rendering: string, id: string, label: string, concept: string, questions: Json[]) => ({ label, type: 'obsGroup', id, questionOptions: { rendering, concept }, questions }); // prettier-ignore

export const LABEL = {
  pulse: 'Pulse (made up)',
  ticks: 'Symptoms',
  result: 'GeneXpert result',
  other: 'Second result',
  inGroup: 'Result in the group',
};
/** One question of each kind: alone, ticked, dated, in a group, in rows, a diagnosis, the tests. */
export const FORM = onePage('a refused edit', [
  number('pulse', LABEL.pulse, {}, { concept: C.pulse }),
  coded('ticks', LABEL.ticks, C.complaints, [
      { concept: PAIN, label: 'Abdominal pain' },
      { concept: AGGRESSION, label: 'Aggression' },
      { concept: SWEATING, label: 'Anxiety' },
    ], {}, 'multiCheckbox'), // prettier-ignore
  dated('result', LABEL.result),
  dated('other', LABEL.other),
  group('group', 'scores', 'Scores', C.onset, [
    number('one', 'Score one'),
    number('two', 'Score two', {}, { concept: C.temperature }),
    number('three', 'Score three', {}, { concept: C.pulse }),
    dated('inGroup', LABEL.inGroup),
  ]),
  group('repeating', 'drugs', 'Drug', C.mobility, [
    number('tablets', 'Tablets'),
    number('days', 'Days', {}, { concept: C.temperature }),
  ]),
  lifted('finalDiagnosisId', { required: 'false' }),
  lifted('order1'),
]);

// ---- The encounter as it was saved.

export const obs = (path: string, concept: string, value: unknown, more: Json = {}): Json => ({
  uuid: `held ${path}`,
  namespace: 'o4-forms',
  path: `o4-forms-${path}`,
  concept,
  value,
  group: null,
  ...more,
});
const tick = (concept: string): Json => obs('ticks', C.complaints, concept, { uuid: `held tick ${concept}` }); // prettier-ignore
export const within = (path: string, concept: string, members: Json[]): Json[] => [
  obs(path, concept, null, { members: members.map((m) => m['uuid']) }),
  ...members.map((m) => ({ ...m, group: `held ${path}` })),
];
const drugRow = (n: number): Json[] =>
  within(`drugs-${String(n)}`, C.mobility, [
    obs(`tablets-${String(n)}`, C.weight, 10 + n),
    obs(`days-${String(n)}`, C.temperature, 30 + n),
  ]);

/** What a check has the saved encounter hold, beside its pulse of 80 and its two ticks. */
export const HELD = {
  scores: within('scores', C.onset, [obs('one', C.weight, 11), obs('two', C.temperature, 37)]),
  /** The same with an answer of its own day in the group. */
  datedScores: within('scores', C.onset, [
    obs('one', C.weight, 11),
    obs('inGroup', RESULT, DETECTED, { date: OWN_DAY }),
  ]),
  rows: [...drugRow(0), ...drugRow(1), ...drugRow(2)],
  /** An answer whose own date is the form's day: the server gives none, for it cannot tell. */
  result: [obs('result', RESULT, DETECTED)],
  /** An answer with a day of its own that is not the form's. */
  other: [obs('other', RESULT, DETECTED, { date: OWN_DAY })],
};
export const ORDERED = order(CD4, 'ORD-501');
export const DIAGNOSED = diagnosis('finalDiagnosisId', MALARIA, 2);
/** The form's first test and its own names for them, as the screen shows them. */
export const TEST = { cd4: 'CD4', viralLoad: 'Viral load' };

export function saved(observations: Json[] = [], beside: Json = {}): Json & { uuid: string } {
  return {
    uuid: 'encounter-made-up-refused',
    instant: at(HELD_DAY),
    encounterType: '8a43b09b-2d9f-487c-a1c3-d6bf220671a7',
    form: 'b7a1f2e0-03a3-4c1e-9d0f-0f4a5e3c2a01',
    location: 'location-made-up-1',
    visit: 'visit-made-up-1',
    patient: 'patient-made-up-1',
    providers: [{ uuid: 'row-made-up-1', provider: 'provider-made-up-1', role: 'role-made-up-1' }],
    observations: [obs('pulse', C.pulse, 80), tick(PAIN), tick(AGGRESSION), ...observations],
    ...beside,
  };
}
/** The saved form opened to edit, on a server that keeps and answers as said. */
export async function openEdit(
  page: Page,
  held: Json & { uuid: string },
  server: KeepingServer = {},
  more: Setup = {},
): Promise<void> {
  const setup: Setup = {
    patient: { gender: 'female', birthDate: '1992-04-01' },
    now: '2026-12-22T09:30:00',
    visitStartDatetime: '2026-12-10T07:00:00.000+0000',
    names: NAMES,
    diagnoses: LIST,
    formText: FORM,
    saved: held,
    encounterUuid: held.uuid,
    server,
    ...more,
  };
  await open(page, setup, 'editOpen');
}

// ---- What the nurse does.

export async function setDate(page: Page, day = NEW_DAY): Promise<void> {
  const box = page.locator('[id="o4q-encDate"]');
  await box.fill(day);
  await box.blur();
}
/** "Save changes", and the confirmation of a new date or place, which must come. */
export async function saveConfirmed(page: Page): Promise<void> {
  await action(page, 'save').click();
  await expect(panel(page)).toHaveAttribute('data-o4-form-state', 'confirmDateOrLocation');
  await action(page, 'confirm').click();
}
/**
 * "Save changes" once more, after a refusal. The pages do not say whether a date already agreed to is
 * asked about again: if it is, it is agreed to again.
 */
export async function saveAgain(page: Page): Promise<void> {
  await expect(action(page, 'save')).toBeEnabled();
  const [edits, words] = [(await sentEdits(page)).length, await said(page)];
  await action(page, 'save').click();
  const outcome = async (): Promise<string> => {
    if (await confirming(page)) return 'asked';
    if ((await sentEdits(page)).length > edits) return 'sent';
    const now = await said(page);
    return now !== '' && now !== words ? 'said' : 'nothing yet';
  };
  await expect.poll(outcome).not.toBe('nothing yet');
  if ((await outcome()) === 'asked') await action(page, 'confirm').click();
}
const confirming = async (page: Page): Promise<boolean> =>
  (await panel(page).getAttribute('data-o4-form-state')) === 'confirmDateOrLocation';

// ---- What came of it.

export interface SentEdit {
  void: Json[];
  replace: Json[];
  add: (Json & { inGroup?: string })[];
  encounter: { date?: { sent: string }; location?: string; provider?: Json };
  diagnoses?: { void: Json[]; add: Json[] };
  orders?: { void: Json[]; add: Json[] };
}
/** Every request to change the encounter, in the order made. */
export async function sentEdits(page: Page): Promise<SentEdit[]> {
  return (await calls(page, 'editEncounter')).map((c) => c.args[1] as SentEdit);
}
/** What an edit carries, in short: the encounter's fields by name, then what there is of the rest. */
export function carries(edit: SentEdit | undefined): string[] {
  if (!edit) return ['no such request'];
  const beside = (of: 'diagnoses' | 'orders'): string[] =>
    (edit[of]?.void.length ?? 0) + (edit[of]?.add.length ?? 0) > 0 ? [of] : [];
  return [
    ...Object.entries(edit.encounter).flatMap(([field, to]) => (to === undefined ? [] : [field])),
    ...(edit.void.length + edit.replace.length + edit.add.length > 0 ? ['answers'] : []),
    ...beside('diagnoses'),
    ...beside('orders'),
  ].sort();
}
/** The encounter as the server holds it now. */
export async function heldNow(page: Page): Promise<Json & { observations: Json[] }> {
  return (await page.evaluate(() => window.__o4Server.held())) as Json & { observations: Json[] };
}
/** The value the server holds for a question, or its several values. */
export async function heldFor(page: Page, question: string): Promise<unknown[]> {
  const { observations } = await heldNow(page);
  return observations.filter((o) => o['path'] === `o4-forms-${question}`).map((o) => o['value']);
}
/** The order of the requests that write or read the encounter, from the first edit on. */
export async function sinceFirstEdit(page: Page): Promise<string[]> {
  const names = (await calls(page)).map((c) => c.call);
  return names
    .slice(names.indexOf('editEncounter'))
    .filter((c) => c === 'editEncounter' || c === 'readEncounter');
}
/** The words of a part of the page on one line, with straight quotation marks: the page writes them so. */
async function wordsOf(part: Locator): Promise<string> {
  if ((await part.count()) === 0) return '';
  const words = await part.first().innerText();
  return words.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();
}
/** What the banner says. */
export const said = (page: Page): Promise<string> => wordsOf(banner(page));
/** What the confirmation of a new date or place says, above the form, in the banner or under it. */
export const confirmationSaid = async (page: Page): Promise<string> =>
  `${await said(page)} ${await wordsOf(page.locator('[data-o4-confirm]'))}`;
/** Waits until the banner says the words. */
export const says = (page: Page, words: string): Promise<void> =>
  expect.poll(() => said(page), { timeout: 10_000 }).toContain(words);
export const saysNot = async (page: Page, words: string): Promise<void> => {
  expect(await said(page)).not.toContain(words);
};
export const stateIs = (page: Page, state: string): Promise<void> =>
  expect(panel(page)).toHaveAttribute('data-o4-form-state', state, { timeout: 10_000 });
/** The form can be saved again: the answers are free and the button is not off. */
export async function canSaveAgain(page: Page): Promise<void> {
  await expect(page.locator('[data-o4-lock]')).toHaveAttribute('data-o4-lock', 'free');
  await expect(action(page, 'save')).toBeEnabled();
}
/** Several pieces of a sentence, each after the one before. */
export function inOrder(words: string, pieces: string[]): void {
  let from = 0;
  for (const piece of pieces) {
    const found = words.indexOf(piece, from);
    expect(found, `"${piece}" in its place in: ${words}`).toBeGreaterThanOrEqual(0);
    from = found + piece.length;
  }
}
