// What the browser scenarios share (sprint 4, row 4E): logging in, the made-up patient and its
// visit, the way to "Triage" in O3's chart, finding a question and a state by section 16, item 5's
// attributes, filling a case by hand, the read-back, pictures, and the pending list. Written from
// specs/o4-forms-s4-amendment.md and the design note, section 16; the screen's
// code is not read. Every patient is made up, by harness/forms-fixtures.mjs.
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { AxeBuilder } from '@axe-core/playwright';
import { expect, type BrowserContext, type Locator, type Page } from '@playwright/test';
import {
  CASE_PATIENT,
  SAVED_AFTER,
  hold,
  plan,
  planned,
  stepsTo,
  type CaseName,
  type SavePlan,
} from '../../forms/support/save.js';
import type { Step } from '../../forms/support/state.js';
import { BACKEND, fixture, fixtures, read, rest } from '../../forms/support/backend.js';

export { BACKEND, fixtures, read, rest };
export type { CaseName, Step };

const pendingFile = path.join(import.meta.dirname, '..', 'pending.json');
const pendingIds = new Set(
  (JSON.parse(readFileSync(pendingFile, 'utf8')) as { pending: { id: string }[] }).pending.map(
    (e) => e.id,
  ),
);
/** A check's title by its id, tagged @forms-browser-pending while its id is on pending.json. */
export function titled(id: string, words: string): string {
  return `${id}: ${words}${pendingIds.has(id) ? ' @forms-browser-pending' : ''}`;
}
/** Whether a check of this suite is still on pending.json (what it checks is not built yet). */
export const isPending = (id: string): boolean => pendingIds.has(id);
/** Like `check:forms-screen`, run by its own command, never by check:quick. */
export const PIECE = { tag: '@piece' };

/** Triage's form record on the test backend (section 16, item 1). */
export const TRIAGE_RECORD = 'b7a1f2e0-03a3-4c1e-9d0f-0f4a5e3c2a01';
const SPA = '/openmrs/spa';

/** Section 16, item 1, "How a check logs in": Basic, then the session's location. */
export async function login(context: BrowserContext): Promise<void> {
  const f = await fixtures();
  const auth = BACKEND.authorization;
  const r1 = await context.request.get('/openmrs/ws/rest/v1/session', {
    headers: { Authorization: auth },
  });
  expect(r1.ok()).toBe(true);
  const r2 = await context.request.post('/openmrs/ws/rest/v1/session', {
    data: { sessionLocation: f.location.uuid },
  });
  expect(r2.ok()).toBe(true);
}

interface FixtureMore {
  newPatient(name: string): Promise<string>;
  newVisit(patient: string, minutesAgo?: number): Promise<string>;
  removePatient(patient: string): Promise<void>;
}
const more = fixture as unknown as FixtureMore;

export interface Made {
  patient: string;
  visit: string | null;
}
/** A made-up patient of the case, with an active visit unless `noVisit`; removed afterwards. */
export async function withCase<T>(
  name: CaseName,
  run: (made: Made) => Promise<T>,
  opts: { noVisit?: boolean; visitMinutesAgo?: number } = {},
): Promise<T> {
  const patient = await more.newPatient(name);
  try {
    const visit = opts.noVisit ? null : await more.newVisit(patient, opts.visitMinutesAgo ?? 60);
    return await run({ patient, visit });
  } finally {
    await more.removePatient(patient);
  }
}

export const panel = (page: Page): Locator => page.locator('[data-o4-form]');
export const row = (page: Page, id: string): Locator =>
  page.locator(`[data-o4-question="${id}"]`).first();
export const input = (page: Page, address: string): Locator =>
  page.locator(`[id="o4q-${address}"]`);
export const action = (page: Page, name: string): Locator =>
  page.locator(`[data-o4-action="${name}"]`);
export const banner = (page: Page): Locator => page.locator('[data-o4-banner]');

/**
 * Section 16, item 1, "To 'Triage'": the chart, "Clinical forms", the text "Triage". Gives the
 * clock reading at the click, for the time to open.
 */
export async function openTriage(
  page: Page,
  patient: string,
  state: string | null = 'open',
): Promise<number> {
  await page.goto(`${SPA}/patient/${patient}/chart/Patient%20Summary`);
  await page.getByRole('button', { name: 'Clinical forms' }).first().click({ timeout: 60_000 });
  const item = page.getByText(/Triage/).first();
  await item.waitFor({ timeout: 60_000 });
  const clicked = Date.now();
  await item.click();
  await expect(panel(page)).toBeVisible({ timeout: 60_000 });
  if (state)
    await expect(panel(page)).toHaveAttribute('data-o4-form-state', state, { timeout: 60_000 });
  return clicked;
}

/** Section 16, item 1, "To 'Edit this encounter'". */
export async function openEdit(page: Page, patient: string): Promise<void> {
  await page.goto(`${SPA}/patient/${patient}/chart/Visits`);
  await page.getByRole('tab', { name: 'All encounters' }).click({ timeout: 60_000 });
  const line = page.getByRole('row').filter({ hasText: 'Triage' }).first();
  await line.getByRole('button', { name: 'Encounter table actions menu' }).click();
  await page.getByText('Edit this encounter').click();
  await expect(panel(page)).toBeVisible({ timeout: 60_000 });
}

export const state = (page: Page): Promise<string | null> =>
  panel(page).getAttribute('data-o4-form-state');
export async function expectState(page: Page, name: string, timeout = 60_000): Promise<void> {
  await expect(panel(page)).toHaveAttribute('data-o4-form-state', name, { timeout });
}

/**
 * One answer set by hand, as a nurse would: a number typed, a choice chosen, a box ticked, a date
 * typed, text typed; `null` clears. A key holding `#` is an address in a repeating group
 * (`id#row`, rows from 0): if its row is not on the page, the group's "Add" is pressed by the
 * keyboard, once for each row wanting, as a nurse adds a row before filling it; the row is then
 * `[data-o4-address="<key>"]` (the design note, section 16a, item 2).
 */
export async function setAnswer(
  page: Page,
  id: string,
  value: string | number | string[] | null,
): Promise<void> {
  const r = id.includes('#') ? await rowAt(page, id) : row(page, id);
  await expect(r, `${id} is drawn`).toBeVisible();
  const kind = await r.getAttribute('data-o4-kind');
  const address = (await r.getAttribute('data-o4-address')) ?? id;
  const el = input(page, address);
  if (kind === 'multiCheckbox') {
    const want = new Set(Array.isArray(value) ? value : []);
    const boxes = r.locator('[data-o4-input][data-o4-answer]');
    for (const box of await boxes.all()) {
      const concept = (await box.getAttribute('data-o4-answer')) ?? '';
      const on = await box.isChecked();
      if (on !== want.has(concept)) {
        await box.focus();
        await page.keyboard.press('Space');
      }
    }
    return;
  }
  if (kind === 'select' || kind === 'ui-select-extended') {
    await el.selectOption(value === null ? '' : String(value));
    await el.blur();
    return;
  }
  await el.click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.press('Backspace');
  if (value !== null) {
    if (kind === 'date') await el.fill(String(value));
    else await page.keyboard.type(String(value));
  }
  await el.blur();
}

/** The row of an address in a repeating group, adding rows by keyboard until it is drawn. */
async function rowAt(page: Page, address: string): Promise<Locator> {
  const at = page.locator(`[data-o4-address="${address}"]`);
  const member = address.slice(0, address.indexOf('#'));
  const wanted = Number(address.slice(address.indexOf('#') + 1));
  for (let pressed = 0; (await at.count()) === 0; pressed++) {
    expect(pressed, `rows added for ${address}`).toBeLessThanOrEqual(wanted);
    const groups = page.locator('[data-o4-kind="repeating"]');
    const holding = groups.filter({ has: page.locator(`[data-o4-question="${member}"]`) });
    const group = (await holding.count()) > 0 ? holding.first() : groups;
    await expect(group, `the repeating group of ${address}`).toHaveCount(1);
    const rows = page.locator(`[data-o4-address^="${member}#"]`);
    const before = await rows.count();
    const add = group.locator('[data-o4-action="addRow"]').first();
    await add.focus();
    await page.keyboard.press('Enter');
    await expect(rows, `a row added for ${address}`).toHaveCount(before + 1);
  }
  return at.first();
}

/** The steps of a case, each answer set by hand in the order the case file gives them. */
export async function fillSteps(page: Page, steps: Step[]): Promise<void> {
  for (const step of steps)
    for (const [id, value] of Object.entries(step.set)) await setAnswer(page, id, value);
}
export const caseSteps = (name: CaseName): Step[] => stepsTo(name, SAVED_AFTER[name]);

/** The encounters the backend holds for the patient, newest first. */
export async function encountersOf(patient: string): Promise<string[]> {
  const r = await rest('GET', `/encounter?patient=${patient}&v=custom:(uuid)&limit=100`);
  return (r.json as { results: { uuid: string }[] }).results.map((e) => e.uuid);
}

/**
 * The core's plan of the same answers (the measure, the amendment's S4-13a): the case's steps held
 * with the encounter's date (the browser's day), the session's location and provider, and the
 * slot's visit.
 */
export async function corePlan(
  name: CaseName,
  steps: Step[],
  made: Made,
  day: string,
  instant: string = `${day}T00:00:00.000Z`,
): Promise<SavePlan & { visit?: string }> {
  const f = await fixtures();
  const provider = await sessionProvider();
  const [y, m, d] = day.split('-').map(Number);
  const held = hold(
    name,
    steps,
    { encDate: day, encLocation: f.location.uuid, encProvider: provider },
    { year: y ?? 0, month: m ?? 0, day: d ?? 0 },
  );
  const p = planned(
    plan(
      held,
      { patient: made.patient, form: TRIAGE_RECORD, providerRole: f.role.uuid },
      { day, instant },
    ),
  );
  return made.visit ? { ...p, visit: made.visit } : p;
}
export { CASE_PATIENT };

/** The logged-in user's own provider (Q9: the session's, as the screen fills it). */
export async function sessionProvider(): Promise<string> {
  const r = await rest('GET', '/session?v=custom:(currentProvider:(uuid))');
  const p = (r.json as { currentProvider?: { uuid: string } }).currentProvider?.uuid;
  if (!p) throw new Error('the session has no provider');
  return p;
}

/**
 * The instant the screen sent, taken from the read-back when it lies between the press of Save
 * and "saved" (section 16, item 8: the clock cut to the second, one second back); otherwise the
 * check fails here.
 */
export function instantWithin(held: string, pressed: number, saved: number): string {
  const t = Date.parse(held);
  expect(t, `the encounter's instant ${held} lies within the save`).toBeGreaterThanOrEqual(
    Math.floor(pressed / 1000) * 1000 - 2_000,
  );
  expect(t).toBeLessThanOrEqual(saved);
  return new Date(t).toISOString();
}

/** The browser's day (the browser runs in UTC). */
export async function browserDay(page: Page): Promise<string> {
  return page.evaluate(() => {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${String(d.getFullYear())}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  });
}

/** Counts the write requests the page sends to the encounter resource. */
export function countWrites(page: Page): { creates: number; writes: number; searches: number } {
  const count = { creates: 0, writes: 0, searches: 0 };
  page.on('request', (req) => {
    const u = req.url();
    if (!u.includes('/ws/rest/v1/encounter')) return;
    if (req.method() === 'POST') {
      count.writes++;
      if (/\/ws\/rest\/v1\/encounter(\?|$)/.test(u)) count.creates++;
    } else if (req.method() === 'DELETE') count.writes++;
    else if (/fromdate=/.test(u) && /todate=/.test(u)) count.searches++;
  });
  return count;
}

/** axe's WCAG 2.1 AA rules on the panel. */
export async function axeProblems(page: Page): Promise<string[]> {
  const result = await new AxeBuilder({ page })
    .include('[data-o4-form]')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  return result.violations.flatMap((v) =>
    v.nodes.map((n) => `${v.id}: ${n.target.join(' ')} (${v.help})`),
  );
}

/** A picture of the running panel in a mockup state, for 4I's page beside the mockups. */
const PICTURES = path.resolve(
  import.meta.dirname,
  '..',
  '..',
  '..',
  'test-results',
  'forms-browser-pictures',
);
export async function picture(page: Page, mockupState: string): Promise<void> {
  mkdirSync(PICTURES, { recursive: true });
  const file = path.join(PICTURES, `${mockupState}.png`);
  const size = page.viewportSize();
  const height = (await panel(page).boundingBox())?.height ?? 0;
  if (size === null || height <= size.height) {
    await panel(page).screenshot({ path: file });
    return;
  }
  // The workspace scrolls inside the window, and what is scrolled out of it is not painted: a form
  // taller than the window came out blank below or above the part in view (section 19, item 4,
  // point 6). The window is made tall enough for the picture and put back, the scrolling with it.
  const scrolled = await panel(page).evaluateHandle((element) => {
    const all: [Element, number][] = [];
    for (let at: Element | null = element; at !== null; at = at.parentElement)
      all.push([at, at.scrollTop]);
    return all;
  });
  await page.setViewportSize({ width: size.width, height: Math.ceil(height) + size.height });
  try {
    await panel(page).screenshot({ path: file });
  } finally {
    await page.setViewportSize(size);
    await scrolled.evaluate((all) => {
      for (const [element, top] of all) element.scrollTop = top;
    });
    await scrolled.dispose();
  }
}

// ---- A saved encounter as the backend lists it, and its provider (S5-P1 to P4).

/** Every listed top-level observation of the patient's newest encounter, by its id. */
export async function obsIds(
  patient: string,
): Promise<{ uuid: string; path: string; value: unknown }[]> {
  const [enc] = await encountersOf(patient);
  const r = await rest('GET', `/encounter/${enc ?? ''}?v=custom:(obs:(uuid,formFieldPath,value))`);
  return (r.json as { obs: { uuid: string; formFieldPath: string; value: unknown }[] }).obs
    .map((o) => ({ uuid: o.uuid, path: o.formFieldPath, value: o.value }))
    .sort((a, b) => a.path.localeCompare(b.path));
}
/** The providers the patient's newest encounter lists, the struck-out ones left out. */
export async function heldProviders(patient: string): Promise<string[]> {
  const [enc] = await encountersOf(patient);
  const r = await rest(
    'GET',
    `/encounter/${enc ?? ''}?v=custom:(encounterProviders:(voided,provider:(uuid)))`,
  );
  return (
    r.json as { encounterProviders: { voided?: boolean; provider: { uuid: string } }[] }
  ).encounterProviders
    .filter((p) => p.voided !== true)
    .map((p) => p.provider.uuid);
}
/** A provider in the question's own list that is not the one chosen. */
export async function otherProvider(page: Page): Promise<string> {
  const select = input(page, 'encProvider');
  const now = await select.inputValue();
  const values = await select
    .locator('option')
    .evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value));
  const other = values.find((v) => v && v !== now);
  if (!other) throw new Error('the provider question offers no other provider');
  return other;
}
