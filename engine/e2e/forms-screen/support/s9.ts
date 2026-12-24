// What sprint 9's screen checks share (specs/o4-forms-s9-amendment.md as mended in its part 0a, the
// mockups S9 97 to 108; the design note, section 22e, item 4). Written from those
// and AMPATH's own form files alone; the engine's and the screen's code are not read. Every person is
// made up.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { expect, type Locator, type Page } from '@playwright/test';
import type { Json } from './made-up.js';
import { WOMAN, calls, panel, row, type Setup } from './screen.js';
import { PLAIN_KIND, visitOf } from './s7.js';

const FOLDER = path.join(import.meta.dirname, '../../../harness/forms/ampath');
export const ampath = (file: string): string => readFileSync(path.join(FOLDER, file), 'utf8');
/** Every one of AMPATH's forms, by its file's name, in the alphabet's order. */
export const EVERY_FORM = readdirSync(FOLDER)
  .filter((f) => f.endsWith('.json'))
  .sort();

export const DISCHARGE = ampath('poc inpatient discharge form v1.0.json');
export const SIGN_IN = ampath('poc surgical safety checklist (sign in) form v1.0.json');
export const NCD = ampath('poc ncd encounter form v1.1.json');
export const MDT = ampath('poc mdt form v1.3.json');
export const SGBV = ampath('poc sgbv encounter form v1.0.json');
export const ORTHOPAEDIC = ampath('poc orthopedic clnic form v1.0.json');

export interface Question extends Json {
  id?: string;
  label?: string;
  questionOptions: Json & { concept?: string; answers?: { concept: string; label: string }[] };
}
/** Every question written in a form, wherever it stands. */
export function questionsIn(value: unknown): Question[] {
  if (Array.isArray(value)) return value.flatMap(questionsIn);
  if (value === null || typeof value !== 'object') return [];
  return [
    ...('questionOptions' in value ? [value as Question] : []),
    ...Object.values(value).flatMap(questionsIn),
  ];
}
export function questionOf(text: string, id: string): Question {
  const found = questionsIn(JSON.parse(text)).find((q) => q.id === id);
  if (!found) throw new Error(`the form has no question ${id}`);
  return structuredClone(found);
}
/** An answer's concept by its label, as the form writes it. */
export function answerOf(text: string, id: string, label: string): string {
  const all = questionOf(text, id).questionOptions.answers ?? [];
  const found = all.find((a) => a.label.trim() === label);
  if (!found) throw new Error(`${id} has no answer "${label}"`);
  return found.concept;
}

/** Any form on 22 Dec 2026, half past nine, in an open visit of a kind no form names. */
export const nine = (formText: string, more: Setup = {}): Setup => ({
  now: '2026-12-22T09:30:00',
  visitStartDatetime: '2026-12-22T07:00:00.000+0000',
  details: {},
  diagnoses: [],
  ...visitOf(PLAIN_KIND),
  formText,
  patient: WOMAN,
  ...more,
});

// ---- The hooks of section 22e, item 4.

/** The one place, the last thing before the buttons: `saved`, `notSaved` or `needs`. */
export const outcome = (page: Page, kind?: 'saved' | 'notSaved' | 'needs'): Locator =>
  page.locator(kind ? `[data-o4-outcome="${kind}"]` : '[data-o4-outcome]');
export const next = (page: Page): Locator => page.locator('[data-o4-action="nextNeeded"]');
export const note = (page: Page, id: string, which?: 'offered' | 'failed'): Locator =>
  row(page, id).locator(which ? `[data-o4-note="${which}"]` : '[data-o4-note]');
export const useNote = (page: Page, id: string): Locator =>
  row(page, id).locator('[data-o4-action="useNote"]');
export const because = (page: Page, id: string): Locator =>
  row(page, id).locator('[data-o4-not-calculated-because]');
export const authorsButton = (page: Page): Locator => page.locator('[data-o4-action="showReport"]');

export interface Notice {
  title: string;
  words: string;
}
export const notices = async (page: Page): Promise<Notice[]> =>
  (await calls(page, 'notify')).map((c) => c.args[0] as Notice);

/** Words as the mockups have them, with a straight or a curly apostrophe. */
export const spoken = (words: string): RegExp =>
  new RegExp(words.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/['’]/g, "['’]"));

/** The whole of it inside the window, as it stands: nothing here scrolls. */
export async function whollyInView(target: Locator): Promise<boolean> {
  return target.evaluate((el) => {
    const b = el.getBoundingClientRect();
    return (
      b.height > 0 &&
      b.top >= -1 &&
      b.left >= -1 &&
      b.bottom <= window.innerHeight + 1 &&
      b.right <= window.innerWidth + 1
    );
  });
}
/**
 * The outcome of a press on Save: its kind, one place, a status region, the last thing before the
 * buttons, and wholly in view with no scrolling by the check.
 */
export async function outcomeInView(page: Page, kind: 'saved' | 'notSaved' | 'needs') {
  const place = outcome(page, kind);
  await expect(place).toHaveCount(1);
  await expect(outcome(page)).toHaveCount(1);
  await expect(place).toHaveAttribute('role', 'status');
  await expect.poll(() => whollyInView(place), 'the outcome is wholly in view').toBe(true);
  // After every question, and before the first of the buttons.
  const order = await panel(page).evaluate((el) =>
    [...el.querySelectorAll('[data-o4-question], [data-o4-outcome], [data-o4-action="save"]')]
      .map((e) =>
        e.hasAttribute('data-o4-question') ? 'question' : (e.getAttribute('data-o4-action') ?? '-'),
      )
      .filter((e, i, all) => e !== 'question' || all[i + 1] !== 'question'),
  );
  if ((await page.locator('[data-o4-action="save"]').count()) > 0)
    expect(order.slice(-3), 'the questions, the outcome, the buttons').toEqual([
      'question',
      '-',
      'save',
    ]);
}

/** Types over what a box holds, key by key, as a hand does, and leaves the box by Tab. */
export async function typeOver(page: Page, box: Locator, text: string): Promise<void> {
  await box.focus();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.press('Backspace');
  await page.keyboard.type(text);
  await page.keyboard.press('Tab');
  // A box of several parts holds Tab for each.
  for (let i = 0; i < 4 && (await box.evaluate((el) => el.contains(document.activeElement))); i++)
    await page.keyboard.press('Tab');
}

/** The core as the page compiled it. */
interface Core {
  readForm(
    text: string,
    dictionary: unknown,
  ): { report: { entries?: Json[]; held?: Json[] } & Json; model: unknown };
  conceptsNamed?: (text: string) => string[];
}
/** What the core says the form names, those inside rules too (`conceptsNamed`, item 4). */
export async function conceptsNamed(page: Page, text: string): Promise<string[]> {
  const named = await page.evaluate((t) => {
    const core = window.__o4.forms as Core;
    return core.conceptsNamed ? core.conceptsNamed(t) : null;
  }, text);
  if (!named) throw new Error('the core exports no conceptsNamed (section 22e, item 4)');
  return named;
}
/** Every id the screen asked the dictionary for. */
export const asked = async (page: Page): Promise<string[]> => [
  ...new Set((await calls(page, 'dictionaryAsked')).flatMap((c) => c.args[0] as string[])),
];
