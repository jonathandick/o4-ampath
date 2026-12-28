// What the screen's checks share: the pending list, opening the page with a setup, finding a
// question by section 16, item 5's attributes, the made-up calls' log, and axe. Section 16 alone;
// the screen's code is not read.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { AxeBuilder } from '@axe-core/playwright';
import { expect, type Locator, type Page } from '@playwright/test';
import type { LogEntry, Setup } from './types.js';

export type { Setup };

const pendingFile = path.join(import.meta.dirname, '..', 'pending.json');
const pendingIds = new Set(
  (JSON.parse(readFileSync(pendingFile, 'utf8')) as { pending: { id: string }[] }).pending.map(
    (e) => e.id,
  ),
);

/**
 * A check's title, by its id: tagged @forms-screen-pending while its id is on pending.json. Each
 * scenario file calls Playwright's `test` itself (so the runner names that file), with the moment
 * mark `@piece`: like `check:forms`, this suite is run whole by its own command, which
 * check:quick's forms step calls.
 */
export function titled(id: string, words: string): string {
  return `${id}: ${words}${pendingIds.has(id) ? ' @forms-screen-pending' : ''}`;
}
/** Whether what a check waits for is not built yet: its id is still on pending.json. */
export const isPending = (id: string): boolean => pendingIds.has(id);
export const PIECE = { tag: '@piece' };

/** The boy of 5 (case 1), the woman of 27 (case 2), the girl of 12 (case 3). Made up. */
export const BOY = { gender: 'male', birthDate: '2021-10-21' };
export const WOMAN = { gender: 'female', birthDate: '1999-06-15' };
export const GIRL = { gender: 'female', birthDate: '2014-12-21' };

/** Opens the page with the setup; waits for the state named (default `open`). */
export async function open(page: Page, setup: Setup = {}, state: string | null = 'open') {
  await page.addInitScript((s) => {
    (window as unknown as { __o4Setup: Setup }).__o4Setup = s;
  }, setup);
  // Carbon's stylesheet names IBM's font server; the page has no network beyond itself.
  await page.route(/^https?:\/\/(?!localhost)/, (route) => route.abort());
  await page.goto('/');
  if (state)
    await expect(panel(page)).toHaveAttribute('data-o4-form-state', state, { timeout: 30_000 });
}

export const panel = (page: Page): Locator => page.locator('[data-o4-form]');
export const row = (page: Page, id: string): Locator =>
  page.locator(`[data-o4-question="${id}"]`).first();
/** The row's input: `id="o4q-<address>"` (section 16, item 5). */
export const input = (page: Page, address: string): Locator =>
  page.locator(`[id="o4q-${address}"]`);

export async function calls(page: Page, name?: string): Promise<LogEntry[]> {
  const all = await page.evaluate(() => (window as unknown as { __o4Log: LogEntry[] }).__o4Log);
  return name ? all.filter((e) => e.call === name) : all;
}

/** The ids drawn, in the page's order. */
export async function drawnIds(page: Page): Promise<string[]> {
  return page
    .locator('[data-o4-question]')
    .evaluateAll((els) => els.map((e) => e.getAttribute('data-o4-question') ?? ''));
}

/** What the core shows for the patient with the answers (the measure, the amendment's part 2). */
export async function coreShown(
  page: Page,
  patient: { sex: 'M' | 'F'; birthDate: string },
  answers: Record<string, unknown> = {},
  today = '2026-12-21',
): Promise<{ id: string; address: string; enterable: boolean }[]> {
  return page.evaluate(
    ({ patient, answers, today }) => {
      const { forms, triageText, dictionary } = window.__o4;
      const f = forms as {
        readForm(text: string, d: unknown): { model: unknown };
        workOut(model: unknown, input: unknown): { questions: Record<string, unknown>[] };
      };
      const model = f.readForm(triageText, dictionary).model;
      const day = (t: string) => {
        const [year, month, d] = t.split('-').map(Number);
        return { year, month, day: d };
      };
      const state = f.workOut(model, {
        patient: { sex: patient.sex, birthDate: day(patient.birthDate) },
        encounterDate: day(today),
        answers,
      });
      return state.questions
        .filter((q) => q['shown'] === true)
        .map((q) => ({
          id: q['id'] as string,
          address: q['address'] as string,
          enterable: q['enterable'] === true,
        }));
    },
    { patient, answers, today },
  );
}

/** axe's WCAG 2.1 AA rules on the panel: one line for each violation and element. */
export async function axeProblems(page: Page): Promise<string[]> {
  const result = await new AxeBuilder({ page })
    .include('[data-o4-form]')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  return result.violations.flatMap((v) =>
    v.nodes.map((n) => `${v.id}: ${n.target.join(' ')} (${v.help})`),
  );
}

/** Tabs from where the focus is until `target` has it; fails after `limit` presses. */
export async function tabTo(page: Page, target: Locator, limit = 120): Promise<number> {
  for (let i = 1; i <= limit; i++) {
    await page.keyboard.press('Tab');
    if (await target.evaluate((el) => el === document.activeElement)) return i;
  }
  throw new Error(`Tab did not reach the element in ${String(limit)} presses`);
}

/**
 * The refusal tied to an input: the text of every element its `aria-describedby` or
 * `aria-errormessage` names. Section 16 names `aria-describedby` (Carbon 1.92, the site's); the
 * repo's Carbon (1.121) ties an error by `aria-errormessage` with `aria-invalid`. Either is read
 * out with the input, so either counts as tied.
 */
export async function describedBy(target: Locator): Promise<string> {
  return target.evaluate((el) =>
    `${el.getAttribute('aria-describedby') ?? ''} ${el.getAttribute('aria-errormessage') ?? ''}`
      .split(/\s+/)
      .filter(Boolean)
      .map((id) => document.getElementById(id)?.textContent ?? '')
      .join(' '),
  );
}

/** The core's refusals of one question for the patient with the answers (the measure). */
export async function coreRefusals(
  page: Page,
  patient: { sex: 'M' | 'F'; birthDate: string },
  answers: Record<string, unknown>,
  address: string,
  today = '2026-12-21',
): Promise<{ kind: string; message: string }[]> {
  return page.evaluate(
    ({ patient, answers, address, today }) => {
      const { forms, triageText, dictionary } = window.__o4;
      const f = forms as {
        readForm(text: string, d: unknown): { model: unknown };
        workOut(model: unknown, input: unknown): { questions: Record<string, unknown>[] };
      };
      const day = (t: string) => {
        const [year, month, d] = t.split('-').map(Number);
        return { year, month, day: d };
      };
      const state = f.workOut(f.readForm(triageText, dictionary).model, {
        patient: { sex: patient.sex, birthDate: day(patient.birthDate) },
        encounterDate: day(today),
        answers,
      });
      const q = state.questions.find((x) => x['address'] === address);
      return (q?.['refused'] ?? []) as { kind: string; message: string }[];
    },
    { patient, answers, address, today },
  );
}

/** Types into a question's input by keyboard: focus, select all, type, Tab out. */
export async function typeInto(page: Page, address: string, text: string): Promise<void> {
  const el = input(page, address);
  await el.focus();
  await page.keyboard.press('ControlOrMeta+A');
  if (text === '') await page.keyboard.press('Backspace');
  else await page.keyboard.type(text);
  await leave(page, el);
}

/** The plan the screen sent to the made-up createEncounter, or null. */
export async function sentPlan(page: Page): Promise<Record<string, unknown> | null> {
  const sent = await calls(page, 'createEncounter');
  return (sent[0]?.args[0] as Record<string, unknown> | undefined) ?? null;
}
export function observationsAt(
  plan: Record<string, unknown> | null,
  question: string,
): { value: unknown; concept: string; path: string }[] {
  const all: { value: unknown; concept: string; path: string; members?: unknown[] }[] = [];
  const walk = (list: unknown[]) => {
    for (const o of list as {
      value: unknown;
      concept: string;
      path: string;
      members?: unknown[];
    }[]) {
      all.push(o);
      walk(o.members ?? []);
    }
  };
  walk((plan?.['observations'] as unknown[] | undefined) ?? []);
  return all.filter((o) => o.path === `o4-forms-${question}`);
}

/** The boy's required numbers, typed by keyboard, so that Save can plan. */
export async function fillBoysRequired(page: Page): Promise<void> {
  await typeInto(page, 'temperature', '36.8');
  await typeInto(page, 'pulseRate', '96');
  await typeInto(page, 'respRate', '24');
}

/** Presses Tab until the focus has left `target` (a date input holds Tab for its own parts). */
export async function leave(page: Page, target: Locator, limit = 5): Promise<void> {
  for (let i = 0; i < limit; i++) {
    await page.keyboard.press('Tab');
    if (!(await target.evaluate((el) => el.contains(document.activeElement)))) return;
  }
  throw new Error(`the focus did not leave the element in ${String(limit)} presses of Tab`);
}
