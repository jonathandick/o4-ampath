// What sprint 7's screen checks share (specs/o4-forms-s7-amendment.md as approved by sitting 7C, the
// mockups S7 64 to 79; the design note, section 21). Written by session 7E from
// those and AMPATH's own form files alone; the engine's and the screen's code are not read. SEVEN's
// questions are drawn a few at a time, so that a check waits only for what it is about; where the
// amendment says "v2.1's text" the question is lifted from v2.1 word for word. Every person is made up.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, type Locator, type Page } from '@playwright/test';
import { MALARIA } from '../../forms/support/s6.js';
import { NO, YES, type Json } from './made-up.js';
import { action, chosen, chosenIds, pick, results, search } from './s6.js';
import { calls, input, open, panel, row, sentPlan, tabTo, type Setup } from './screen.js';

export { MALARIA, NO, YES };

const ampath = (file: string): string =>
  readFileSync(path.join(import.meta.dirname, '../../../harness/forms/ampath', file), 'utf8');
/** The adult HIV return form v2.1, and general consultation v1.2 (AMPATH's "clinical encounter form"). */
export const V21 = ampath('poc adult return encounter form v2.1.json');
export const GENERAL = ampath('poc clinical encounter form v1.2.json');

// ---- Reading the forms' own files.

export interface Raw extends Json {
  id?: string;
  label?: string;
  questionOptions?: {
    concept?: string;
    weeksList?: number[];
    answers?: { concept: string; label: string }[];
    selectableOrders?: { concept: string; label: string }[];
  };
  questions?: Raw[];
}
function written(value: unknown): Raw[] {
  if (Array.isArray(value)) return value.flatMap(written);
  if (value === null || typeof value !== 'object') return [];
  return [
    ...('questionOptions' in value ? [value as Raw] : []),
    ...Object.values(value).flatMap(written),
  ];
}
const questionsOf = { v21: written(JSON.parse(V21)), general: written(JSON.parse(GENERAL)) };
export function raw(id: string, from: keyof typeof questionsOf = 'v21'): Raw {
  const found = questionsOf[from].find((q) => q.id === id);
  if (!found) throw new Error(`${from} has no question ${id}`);
  return structuredClone(found);
}
/** A question of v2.1, word for word less the keys named (each check that uses one says why). */
export function lifted(id: string, ...less: string[]): Json {
  const q = raw(id);
  return Object.fromEntries(Object.entries(q).filter(([key]) => !less.includes(key)));
}
/** An answer's concept by its label, as the form writes it. */
export function answer(id: string, label: string, from: keyof typeof questionsOf = 'v21'): string {
  const o = raw(id, from).questionOptions;
  const found = (o?.selectableOrders ?? o?.answers ?? []).find((a) => a.label.trim() === label);
  if (!found) throw new Error(`${from}: ${id} has no answer "${label}"`);
  return found.concept;
}
export const labelOf = (id: string, from: keyof typeof questionsOf = 'v21'): string =>
  (raw(id, from).label ?? '').trim();

// ---- The visit and the people of part 4 of the amendment.

/** A kind of visit v2.1 does not name, and the one S7-Va names. */
export const PLAIN_KIND = {
  uuid: 'visit-type-made-up-plain',
  display: 'Test kind of visit not named',
};
export const KIND_D164 = {
  uuid: 'd164c76c-cc91-4ac2-89e9-ab7c29152ee0',
  display: 'Test kind of visit d164c76c',
};
/** v2.1 asks how the medicines are collected in this kind, once "DSD plan" says "Continue in DSD". */
export const KIND_380D = {
  uuid: '380d79a7-6fb0-41bf-be3d-aa3d25da187c',
  display: 'Test kind of visit 380d79a7',
};
export const visitOf = (type: { uuid: string; display: string }): Setup => ({
  visitTypeUuid: type.uuid,
  visit: { uuid: 'visit-made-up-1', type },
});
const day: Setup = {
  now: '2026-12-22T09:30:00',
  visitStartDatetime: '2026-12-22T07:00:00.000+0000',
  details: {},
  diagnoses: [{ uuid: MALARIA, display: 'Malaria' }],
};
/** v2.1 on 22 Dec 2026 for a made-up patient, in a visit of a kind the form does not name. */
export const v21 = (gender: 'male' | 'female', birthDate: string, more: Setup = {}): Setup => ({
  ...day,
  ...visitOf(PLAIN_KIND),
  formText: V21,
  patient: { gender, birthDate },
  ...more,
});
export const A = { sex: 'male', born: '1985-06-01' } as const; // 41
export const B = { sex: 'female', born: '1997-03-09' } as const; // 29
export const PATIENT_C = { sex: 'male', born: '1974-03-14' } as const; // 52
export const D = { sex: 'female', born: '1993-02-03' } as const; // 33
export const E = { sex: 'male', born: '1988-03-14' } as const; // 38
export const F = { sex: 'female', born: '1980-05-02' } as const; // 46
/** General consultation v1.2 for the woman of 34 of mockup 64. */
export const general = (more: Setup = {}): Setup => ({
  ...day,
  ...visitOf(PLAIN_KIND),
  formText: GENERAL,
  patient: { gender: 'female', birthDate: '1992-04-01' },
  places: PLACES,
  ...more,
});
/** A made-up form of SEVEN's, on the same day, for the man of 52. */
export const seven = (formText: string, more: Setup = {}): Setup => ({
  ...day,
  ...visitOf(PLAIN_KIND),
  formText,
  patient: { gender: 'male', birthDate: PATIENT_C.born },
  ...more,
});

// ---- The server's places and concepts, made up under the names of the mockups.

export const INPATIENT = {
  uuid: '7e000000-0000-4000-8000-0000000000a1',
  display: 'Inpatient Ward',
};
export const PHARMACY = { uuid: '7e000000-0000-4000-8000-0000000000a2', display: 'Main Pharmacy' };
const PLACES = [
  INPATIENT,
  { uuid: '7e000000-0000-4000-8000-0000000000a3', display: 'Isolation Ward' },
  { uuid: '7e000000-0000-4000-8000-0000000000a4', display: 'Injection Room' },
  PHARMACY,
];
export const ASPIRIN = { uuid: '71617AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA', display: 'Aspirin' };
export const COUGH = { uuid: '143264AAAAAAAAAAAAAAAAAAAAAAAAAAAAAA', display: 'Cough' };
const madeUp = (n: number): string => `7e000000-0000-4000-8000-0000000000${String(n)}`;
/** Of several classes, so that a list that is not held to its classes is seen. */
export const CONCEPTS = [
  { ...ASPIRIN, class: 'Drug' },
  { uuid: madeUp(10), display: 'Aspirin / dipyridamole', class: 'Drug' },
  { uuid: madeUp(11), display: 'Aspiration pneumonia', class: 'Diagnosis' },
  { uuid: madeUp(12), display: 'Aspirate, joint', class: 'Test' },
  { ...COUGH, class: 'Symptom' },
  { uuid: madeUp(13), display: 'Cough lasting more than 2 weeks', class: 'Symptom/Finding' },
  { uuid: madeUp(14), display: 'Whooping cough', class: 'Diagnosis' },
  { uuid: madeUp(15), display: 'Cough syrup', class: 'Drug' },
  { uuid: madeUp(16), display: 'Cough aerosol count', class: 'Test' },
];

// ---- Answering a question by hand, whatever its kind.

/**
 * One answer given as a nurse gives it. A search (a diagnosis) is typed into and its result chosen
 * by keyboard; a list of tests is added to; a tick-box is pressed; a radio button or a drop-down is
 * chosen; a number, a text or a date is typed.
 */
export async function give(page: Page, id: string, value: string | number | string[]) {
  const r = row(page, id);
  await expect(r, `${id} is drawn`).toHaveCount(1);
  if (id === 'finalDiagnosisId' || id === 'clinicalDiagnosisId') {
    await pick(page, id, MALARIA);
    await expect(chosen(page, id, MALARIA)).toHaveCount(1);
    return;
  }
  const kind = await r.getAttribute('data-o4-kind');
  if (Array.isArray(value)) {
    if (id === 'order1') {
      for (const v of value) await input(page, id).selectOption(v);
      return;
    }
    for (const v of value) {
      await r.locator(`[data-o4-input][data-o4-answer="${v}"]`).focus();
      await page.keyboard.press('Space');
    }
    return;
  }
  const el = input(page, id);
  const tag = await el.evaluate((e) => e.tagName).catch(() => '');
  if (tag === 'SELECT') await el.selectOption(String(value));
  else if (await r.locator(`[data-o4-input][data-o4-answer="${String(value)}"]`).count()) {
    await r.locator(`[data-o4-input][data-o4-answer="${String(value)}"]`).focus();
    await page.keyboard.press('Space');
  } else {
    await el.fill(String(value));
    await el.blur();
  }
  expect(kind).not.toBeNull();
}
export type Answers = Record<string, string | number | string[]>;
export async function giveAll(page: Page, answers: Answers): Promise<void> {
  for (const [id, value] of Object.entries(answers)) await give(page, id, value);
}
/** The same, of the questions that are asked: v2.1 asks fewer in some kinds of visit. */
export async function giveWhatIsAsked(page: Page, answers: Answers): Promise<void> {
  for (const [id, value] of Object.entries(answers))
    if ((await row(page, id).count()) > 0) await give(page, id, value);
}

const NONE = answer('tbSymptoms', 'None');
const NA = answer('pwpServices', 'N/A');
/**
 * What v2.1 requires of any patient, answered as plainly as the form allows. Required answers the
 * cases of part 4 do not mention are made up here; the cases' own steps are in the checks.
 */
export const PLAINLY: Answers = {
  nhif: NO,
  __oLrvrLMn8: NO,
  __twDvp9zpt: NA,
  pwpServices: NA,
  physical: NO,
  emmotional: NO,
  sexual: NO,
  financial: NO,
  pcpProphylaxisCurrent: NONE,
  onTbProphylaxis: NO,
  onTbTreatment: NO,
  flucoProphy: NONE,
  cryptCurrent: [NONE],
  pcpCurrent: NONE,
  toxoCurrent: [NONE],
  kaposiCurrent: [NONE],
  currSideEffect: NO,
  tbSymptoms: [NONE],
  tbstatus: NONE, // "Not TB presumptive"
  stiScreening: [NONE],
  finalDiagnosisId: MALARIA,
  pcpProphylaxisPlan: NONE,
  tbpropplan: NONE,
  tbTreatmentPlan: NONE,
  flucoProphyPlan: NONE,
  cryptoPlan: NONE,
  pcpPlan: NONE,
  toxoPlan: NONE,
  kaposiPlan: NONE,
  comorbidIllness: [NONE],
  establishCategory: answer('establishCategory', 'Established'),
};
/** Case 3's own answers (S7-H3, steps 1 to 5), over `PLAINLY`; the return date is a button's. */
export const CASE_3: Answers = {
  onArt: YES,
  current_arv_line: answer('current_arv_line', 'Initial regimen'),
  current_art_regimen_adult: [answer('current_art_regimen_adult', 'TDF300mg/3TC300mg/EFV600mg')],
  feelBetter: 1,
  feelWorse: 1,
  notKeen: 1,
  forget: 0,
  difficultyRemembering: 0,
  underPressure: 0,
  symptomControl: 0,
  medicineYesterday: 0,
  arvPlan: answer('arvPlan', 'Change regimen'),
  arvChangeReason: [answer('arvChangeReason', 'Virologic failure')],
  artStartedAdult: [answer('artStartedAdult', 'Dolutegravir 50mg')],
  dtgIndication: answer('dtgIndication', 'Substitution for EFV intolerance/toxicity'),
  order1: [answer('order1', 'Viral load')],
  vljust: answer('vljust', 'Follow up VL'),
  followupCategory: answer('followupCategory', 'Confirmation of treatment failure'),
};
/** Case 6's own answers (S7-H6) for a woman past her periods and not on ART, over `PLAINLY`. */
export const CASE_6: Answers = {
  menStatus: answer('menStatus', 'Postmenopausal'),
  cervCanScreen: NO,
  onArt: NO,
  arvPlan: NONE,
  transferOut: answer('transferOut', 'AMPATH'),
};

// ---- The hooks of section 21.

export const tag = (page: Page, id: string, name: string): Locator =>
  row(page, id).locator(`[data-o4-tag="${name}"]`);
export const refusal = (page: Page, id: string): Locator =>
  row(page, id).locator('[data-o4-refusal]');
export const warning = (page: Page, id: string): Locator =>
  row(page, id).locator('[data-o4-alert-text]');
export const result = (page: Page, id: string, uuid: string): Locator =>
  row(page, id).locator(`[data-o4-result="${uuid}"]`);
export const returnDate = (page: Page, id: string, n?: number, unit?: string): Locator =>
  row(page, id).locator(
    '[data-o4-action="returnDate"]' +
      (n === undefined ? '' : `[data-o4-number="${String(n)}"]`) +
      (unit === undefined ? '' : `[data-o4-unit="${unit}"]`),
  );
export const section = (page: Page, label: string): Locator =>
  page.locator(`[data-o4-section="${label}"]`);
export const report = (page: Page): Locator => page.locator('[data-o4-report]');
export async function showReport(page: Page): Promise<void> {
  await action(page, 'showReport').click();
  await state(page, 'report');
}
export const state = (page: Page, name: string): Promise<void> =>
  expect(panel(page)).toHaveAttribute('data-o4-form-state', name, { timeout: 30_000 });
export const save = (page: Page): Promise<void> => action(page, 'save').click();
/** Whether the page answers the call well again, for "Try again". */
export const mend = (page: Page): Promise<void> =>
  page.evaluate(() => {
    window.__o4.setup.fail = [];
  });

/** Types and chooses a result by keyboard alone: the words, Tab to the result, Enter. */
export async function searchAndChoose(page: Page, id: string, words: string, uuid: string) {
  await search(page, id, words);
  await result(page, id, uuid).focus();
  await page.keyboard.press('Enter');
  await expect(chosen(page, id, uuid)).toHaveCount(1);
}

/**
 * A search used by a hand on a keyboard: the first letters typed, the arrows pressed in the box, the
 * rest typed, the arrows pressed on a result reached by Tab, and the question left: nothing is
 * chosen by any of it. Then, searched again, Enter on the second result chooses that one, once.
 * `found` are the results of the whole words; one of them bears those very words.
 */
export async function nothingUntilEnter(
  page: Page,
  id: string,
  [first, rest]: [string, string],
  found: { uuid: string; display: string }[],
): Promise<void> {
  // After typing, longer than a search waits once the typing stops, so that a late choice is seen.
  const none = async (when: string, wait = 100): Promise<void> => {
    await page.waitForTimeout(wait);
    expect(await chosenIds(page, id), when).toEqual([]);
  };
  const key = (name: string): Promise<void> => page.keyboard.press(name, { delay: 60 });
  const listed = (): Promise<void> =>
    expect(results(page, id)).toHaveText(found.map((f) => f.display));
  const [one, two] = found;
  if (!one || !two) throw new Error('two results are needed');
  await search(page, id, first);
  await expect(result(page, id, one.uuid)).toBeVisible();
  await none(`"${first}" typed`, 600);
  for (const arrow of ['ArrowDown', 'ArrowDown', 'ArrowUp']) {
    await key(arrow);
    await none(`${arrow} in the box`);
  }
  await input(page, id).focus();
  await key('End');
  await page.keyboard.type(rest, { delay: 90 });
  await listed();
  await none(`"${first}${rest}" typed, a result's own name`, 600);
  await tabTo(page, result(page, id, one.uuid), 6);
  await none('on a result, by Tab');
  for (const arrow of ['ArrowDown', 'ArrowDown', 'ArrowUp']) {
    await key(arrow);
    await none(`${arrow} on a result`);
  }
  await tabTo(page, action(page, 'save'));
  await none('the question left by Tab');
  await search(page, id, `${first}${rest}`);
  await listed();
  await none('searched again', 600);
  await result(page, id, two.uuid).focus();
  await key('Enter');
  await expect(chosen(page, id, two.uuid)).toHaveCount(1);
  expect(await chosenIds(page, id), 'Enter').toEqual([two.uuid]);
}

/** Every observation of the plan sent, those in groups among them. */
export interface Sent {
  path: string;
  concept: string;
  kind?: string;
  value: unknown;
  members?: Sent[];
}
export async function sentObs(page: Page): Promise<Sent[]> {
  const flat = (list: Sent[]): Sent[] => list.flatMap((o) => [o, ...flat(o.members ?? [])]);
  return flat(((await sentPlan(page))?.['observations'] ?? []) as Sent[]);
}
/** The values sent on a question's concept. */
export async function sentFor(page: Page, concept: string | undefined): Promise<unknown[]> {
  return (await sentObs(page)).filter((o) => o.concept === concept).map((o) => o.value);
}
export const conceptOf = (id: string, from: keyof typeof questionsOf = 'v21'): string =>
  raw(id, from).questionOptions?.concept ?? '';

/** The encounter as the made-up server holds it after a save. */
export async function heldNow(page: Page): Promise<Json & { uuid: string }> {
  const held = await page.evaluate(() => window.__o4.held());
  if (!held) throw new Error('nothing was saved');
  return held as Json & { uuid: string };
}
/** The saved encounter opened to edit, in a page of its own, with the setup it was saved under. */
export async function openSaved(
  page: Page,
  setup: Setup,
  saved: Json & { uuid: string },
  more: Setup = {},
): Promise<Page> {
  const other = await page.context().newPage();
  await open(other, { ...setup, saved, encounterUuid: saved.uuid, ...more }, 'editOpen');
  return other;
}
/** The encounter with one observation's value changed, struck out and replaced as the server does. */
export function withObs(
  saved: Json & { uuid: string },
  concept: string,
  change: Json | null,
): Json & { uuid: string } {
  const copy = structuredClone(saved);
  const all = copy['observations'] as Json[];
  const at = all.findIndex((o) => o['concept'] === concept);
  if (at < 0) throw new Error(`nothing saved on ${concept}`);
  if (change === null) all.splice(at, 1);
  else all[at] = { ...all[at], uuid: `${String(all[at]?.['uuid'])}-new`, ...change };
  return copy;
}
/**
 * What the one edit sent would write: less what it keeps, and what is empty in it. `encounter` is
 * always there, and is `{}` when none of the encounter's own fields changed (section 22, item 4, 3).
 */
export async function writesOfEdit(page: Page): Promise<Json> {
  const sent = await calls(page, 'editEncounter');
  expect(sent).toHaveLength(1);
  const edit = sent[0]?.args.find((a) => typeof a === 'object' && a !== null && 'void' in a);
  return Object.fromEntries(
    Object.entries((edit ?? {}) as Json).filter(
      ([key, v]) =>
        key !== 'keep' &&
        !(Array.isArray(v) && v.length === 0) &&
        !(key === 'encounter' && JSON.stringify(v) === '{}'),
    ),
  );
}
