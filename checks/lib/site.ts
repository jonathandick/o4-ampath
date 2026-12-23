// The site as a person uses it, for the scenarios: logging in, the chart, "Clinical forms", the
// form's panel. Written from the spec's words and the slice's stated interface; OpenMRS's own pages
// are found by their roles and visible words, the form by the engine's stated attributes.
import { expect, type BrowserContext, type Locator, type Page } from '@playwright/test';
import { returnQuestions, type Given } from './answers.ts';
import { basic, CLINIC, clinicId, REST, SPA, USERS, type User } from './backend.ts';
import { LINE } from './line.ts';

export const PAGE = 'What this is';
/** OpenMRS's pages take seconds to load on a cold test server. */
export const SLOW = 25_000;
const labelOf = (e: Element): string => (e as HTMLInputElement).labels?.[0]?.innerText ?? '';
export const squeeze = (s: string): string => s.replace(/\s+/g, ' ').trim();

/** Scenario 1, step by step, by the screen alone. */
export async function logInByTheScreen(page: Page, user: User): Promise<void> {
  await page.goto(`${SPA}/login`);
  await page.getByLabel(/^username/i).fill(USERS[user].name, { timeout: SLOW });
  await page.getByRole('button', { name: /^continue$/i }).click();
  await page
    .getByLabel(/^password/i)
    .first()
    .fill(USERS[user].password);
  await page.getByRole('button', { name: /^log in$/i }).click();
  await page.waitForURL(/\/login\/location/, { timeout: SLOW });
  await page.getByRole('searchbox').fill('Mto', { timeout: SLOW }); // the list is long
  await page.getByRole('radio', { name: CLINIC }).check({ force: true, timeout: SLOW });
  await page.getByRole('button', { name: /^confirm$/i }).click();
}
/** The same login by request, for the scenarios that are about something else. */
export async function logIn(context: BrowserContext, user: User = 'nurse'): Promise<void> {
  const session = await context.request.get(`${REST}/session`, {
    headers: { Authorization: basic(user) },
  });
  expect(((await session.json()) as { authenticated: boolean }).authenticated).toBe(true);
  const at = await context.request.post(`${REST}/session`, {
    data: { sessionLocation: await clinicId() },
  });
  expect(at.ok(), 'the clinic is chosen').toBe(true);
}

/** The demonstration line, wherever its words are put on the page. */
export const line = (page: Page): Locator =>
  page.locator('body *').filter({ hasText: LINE }).last();
/** What leads to the page of scenario 12: a link, or a button that acts as one. */
export const toThePage = (page: Page): Locator =>
  page.getByRole('link', { name: PAGE }).or(page.getByRole('button', { name: PAGE }));
export async function expectThePage(page: Page): Promise<void> {
  await expect(page.getByRole('heading', { name: PAGE }).first()).toBeVisible({ timeout: SLOW });
}
export async function openAppMenu(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'App Menu' }).click({ timeout: SLOW });
  await expect(page.getByRole('link', { name: 'System Administration' })).toBeVisible();
}

export async function openChart(page: Page, patient: string, at = 'patient-summary') {
  await page.goto(`${SPA}/patient/${patient}/chart/${at}`);
  await expect(page.getByRole('button', { name: 'Clinical forms' }).first()).toBeVisible({
    timeout: SLOW,
  });
}
/** Opens "Clinical forms" and gives its lines: each form's name as it is written there. */
export async function openFormsList(page: Page): Promise<string[]> {
  await page.getByRole('button', { name: 'Clinical forms' }).first().click();
  const table = page.getByRole('table').filter({ hasText: 'Last completed' });
  await expect(table.getByRole('row').nth(1)).toBeVisible({ timeout: SLOW });
  const rows = await table.getByRole('row').allInnerTexts();
  return rows.slice(1).map((r) => squeeze(r.split(/[\t\n]/)[0] ?? ''));
}
/** Chooses a form in the open list by the name the spec gives it, whatever follows the name. */
export async function chooseForm(page: Page, name: string): Promise<void> {
  await page.getByText(name).first().click({ timeout: 10_000 });
}

export const panel = (page: Page): Locator => page.locator('[data-o4-form]');
export const asked = (page: Page, id: string): Locator =>
  panel(page).locator(`[data-o4-question="${id}"]`);
export const field = (page: Page, id: string): Locator =>
  asked(page, id).first().locator('[data-o4-input]').first();
export const save = (page: Page): Locator => panel(page).locator('[data-o4-action="save"]').first();
export async function expectOpen(page: Page): Promise<void> {
  await expect(panel(page)).toHaveAttribute('data-o4-form-state', 'open', { timeout: SLOW });
}
export async function openForm(page: Page, patient: string, name: string): Promise<void> {
  await openChart(page, patient);
  await openFormsList(page);
  await chooseForm(page, name);
  await expectOpen(page);
}

/** One answer given by hand, by the words a person sees. */
export async function give(page: Page, id: string, answer: Given): Promise<void> {
  const q = asked(page, id).first();
  const kind = returnQuestions.find((one) => one.id === id)?.questionOptions?.rendering;
  if (Array.isArray(answer)) {
    // Exactly these: a box the form filled in from the last visit and not wanted is unticked.
    for (const one of answer) {
      const box = q.getByRole('checkbox', { name: one, exact: true });
      if (!(await box.isChecked())) {
        await box.focus();
        await page.keyboard.press('Space');
      }
      await expect(box, `${id}: "${one}" is ticked`).toBeChecked();
    }
    for (const box of await q.getByRole('checkbox', { checked: true }).all()) {
      const name = squeeze(await box.evaluate(labelOf));
      if (answer.includes(name)) continue;
      await box.focus();
      await page.keyboard.press('Space');
    }
  } else if (kind === 'select') {
    const options = await field(page, id).locator('option').allInnerTexts();
    const label = options.find((o) => o.trim() === answer);
    if (label === undefined) throw new Error(`${id} does not offer "${String(answer)}"`);
    await field(page, id).selectOption({ label });
  } else if (kind === 'repeating') {
    await field(page, id).fill(String(answer)); // a diagnosis: searched for, the first is chosen
    await q.locator('[data-o4-result]').first().click({ timeout: SLOW });
  } else {
    await field(page, id).fill(String(answer));
    await field(page, id).blur();
  }
}
/** Gives every answer the form asks for, in order; tells which were given. */
export async function giveAll(page: Page, answers: [string, Given][]): Promise<[string, Given][]> {
  const given: [string, Given][] = [];
  for (const [id, answer] of answers) {
    if ((await asked(page, id).count()) === 0) continue;
    await give(page, id, answer);
    given.push([id, answer]);
  }
  return given;
}
/**
 * Every answer the form holds now, whoever gave it (a person, the last visit, or a sum the form
 * does): the question's id, and what is chosen, ticked or typed. Empty questions are left out.
 */
export interface Held {
  id: string;
  values: string[];
  words: string[];
}
export async function formHolds(page: Page): Promise<Held[]> {
  const all = await panel(page)
    .locator('[data-o4-question]')
    .evaluateAll((questions) =>
      questions.map((q) => {
        const own = [...q.querySelectorAll('[data-o4-input]')].filter(
          (f) => f.closest('[data-o4-question]') === q,
        );
        const values: string[] = [];
        const words: string[] = [];
        for (const f of own) {
          if (f instanceof HTMLSelectElement) {
            if (f.value) (values.push(f.value), words.push(f.selectedOptions[0]?.innerText ?? ''));
          } else if (f instanceof HTMLInputElement && /checkbox|radio/.test(f.type)) {
            if (f.checked) {
              values.push(f.getAttribute('data-o4-answer') ?? f.value);
              words.push(f.labels?.[0]?.innerText ?? '');
            }
          } else if (f instanceof HTMLInputElement || f instanceof HTMLTextAreaElement) {
            // A sum the form cannot do yet says so in its field; that is no answer.
            if (f.value && f.value !== 'Not calculated')
              (values.push(f.value), words.push(f.value));
          }
        }
        return { id: q.getAttribute('data-o4-question') ?? '', values, words };
      }),
    );
  return all.filter((q) => q.values.length > 0).map((q) => ({ ...q, words: q.words.map(squeeze) }));
}

/** Every request but reading that the page sends to the server from now on. */
export function writesFrom(page: Page): { method: string; to: string; status?: number }[] {
  const sent: { method: string; to: string; status?: number }[] = [];
  page.on('request', (r) => {
    if (r.method() === 'GET' || !r.url().includes('/openmrs/ws/')) return;
    const entry: (typeof sent)[number] = {
      method: r.method(),
      to: r.url().replace(/.*\/openmrs\/ws/, ''),
    };
    sent.push(entry);
    void r.response().then((a) => {
      if (a) entry.status = a.status();
    });
  });
  return sent;
}

/** The chart's Visits page, "All encounters", reached by the chart's own menu, without a reload. */
export async function openEncounters(page: Page): Promise<void> {
  await page.getByRole('link', { name: 'Visits', exact: true }).first().click({ timeout: SLOW });
  await page.getByRole('tab', { name: 'All encounters' }).click({ timeout: SLOW });
}
export const encounterRows = (page: Page, form: string): Locator =>
  page
    .getByRole('row')
    .filter({ hasText: form })
    .filter({ has: page.getByRole('button', { name: 'Encounter table actions menu' }) });
