// What sprint 8's browser scenarios share: the made-up form that holds v2.1's problem and drug
// searches, the server's own answers to the two halves of a search, saving, and the page's requests
// by when each was sent and answered. Written from
// specs/o4-forms-s8-amendment.md and the design note, sections 22 and
// 22a; the screen's
// code is not read. Every patient is made up, and removed by the check.
import { expect, type Page, type Request } from '@playwright/test';
import { chosen } from '../../forms-screen/support/s6.js';
import { restOk } from '../../forms/support/s6-backend.js';
import { TRIAGE_TYPE } from './s5.js';
import { action, expectState, fixtures, panel, rest } from './site.js';

const FORMS = {
  search: {
    record: 'b7a1f2e0-03a3-4c1e-9d0f-0f4a5e3c2ae8',
    name: 'Synthetic form, a problem and a drug searched for (sprint 8)',
  },
  orders: {
    record: 'b7a1f2e0-03a3-4c1e-9d0f-0f4a5e3c2ae9',
    name: 'Synthetic form, orders made from a form (sprint 8)',
  },
  // Sprint 10's two: what a nurse is told at a question, and a form that asks for no place.
  told: {
    record: 'b7a1f2e0-03a3-4c1e-9d0f-0f4a5e3c2af0',
    name: 'Synthetic form, what a nurse is told (sprint 10)',
  },
  noPlace: {
    record: 'b7a1f2e0-03a3-4c1e-9d0f-0f4a5e3c2af1',
    name: 'Synthetic form, no question of its place (sprint 10)',
  },
};
/** Opens a made-up form (the two searches; the orders) from the chart's "Clinical forms". */
export async function openEight(
  page: Page,
  patient: string,
  formsButton: string | RegExp = 'Clinical forms',
  which: keyof typeof FORMS = 'search',
): Promise<void> {
  const { record, name } = FORMS[which];
  await fixtures(); // triage's encounter type, which the form names
  if ((await rest('GET', `/form/${record}`)).status !== 200)
    await restOk('POST', '/form', {
      uuid: record,
      name,
      version: '1',
      published: true,
      encounterType: TRIAGE_TYPE,
    });
  await page.goto(`/openmrs/spa/patient/${patient}/chart/Patient%20Summary`);
  await page.getByRole('button', { name: formsButton }).first().click({ timeout: 60_000 });
  await page.getByText(name).first().click({ timeout: 60_000 });
  await expectState(page, 'open');
}

/**
 * The patient's one encounter of a made-up form, opened to edit from the chart's list by its form's
 * name, wherever it stands: Save dates a form a second back (section 16, item 8), so an order signed
 * just before it may be listed above it.
 */
export async function openEightToEdit(
  page: Page,
  patient: string,
  which: keyof typeof FORMS,
): Promise<void> {
  await page.goto(`/openmrs/spa/patient/${patient}/chart/Visits`);
  await page.getByRole('tab', { name: 'All encounters' }).click({ timeout: 60_000 });
  await page
    .getByRole('row')
    .filter({ hasText: FORMS[which].name })
    .getByRole('button', { name: 'Encounter table actions menu' })
    .click({ timeout: 60_000 });
  await page.getByText('Edit this encounter').click();
  await expect(panel(page)).toBeVisible({ timeout: 60_000 });
  await expectState(page, 'editOpen');
}

/** Save pressed; the answer, whatever it is, is waited for, and must be the state named. */
export async function save(page: Page, state: string): Promise<void> {
  await action(page, 'save').click();
  const now = () => panel(page).getAttribute('data-o4-form-state');
  // The server takes seconds over a form of this size; a refusal is seen as soon as it is given.
  await expect.poll(now, { timeout: 120_000 }).not.toMatch(/^(open|editOpen|saving)$/);
  await expectState(page, state, 10_000);
}
export const gone = (page: Page) => expect(panel(page)).toHaveCount(0, { timeout: 15_000 });

// ---- The two halves of a search, as the server answers the check itself.

const CLASSES = {
  problem: [
    '8d4918b0-c2cc-11de-8d13-0010c6dffd0f',
    '8d492b2a-c2cc-11de-8d13-0010c6dffd0f',
    '8d492954-c2cc-11de-8d13-0010c6dffd0f',
    '8d491a9a-c2cc-11de-8d13-0010c6dffd0f',
  ],
  diagnosis: ['8d4918b0-c2cc-11de-8d13-0010c6dffd0f'],
  drug: ['8d490dfc-c2cc-11de-8d13-0010c6dffd0f'],
};
export interface Found {
  uuid: string;
  display: string;
}
/**
 * What the words find: first by the names of the page's own session language, then what only the
 * search over every language adds; each in the server's order, nothing twice, asked in the page's
 * own session (the amendment's trials 7 to 10).
 */
export async function halves(
  page: Page,
  words: string,
  kind: keyof typeof CLASSES,
): Promise<{ first: Found[]; also: Found[] }> {
  const get = async <T>(path: string): Promise<T[]> => {
    const r = await page.context().request.get(`/openmrs/ws/rest/v1${path}`);
    expect(r.ok(), path).toBe(true);
    return ((await r.json()) as { results: T[] }).results;
  };
  const q = `q=${encodeURIComponent(words)}&limit=50`;
  const classes = CLASSES[kind].map((c) => `conceptClasses=${c}`).join('&');
  const own = await get<{ concept: Found }>(
    `/conceptsearch?${q}&${classes}&v=custom:(concept:(uuid,display))`,
  );
  const all = await get<Found & { conceptClass: { uuid: string } }>(
    `/concept?${q}&v=custom:(uuid,display,conceptClass:(uuid))`,
  );
  const first = [...new Map(own.map((r) => [r.concept.uuid, r.concept])).values()];
  const seen = new Set(first.map((c) => c.uuid));
  const also = all
    .filter((c) => CLASSES[kind].includes(c.conceptClass.uuid) && !seen.has(c.uuid))
    .map(({ uuid, display }) => ({ uuid, display }));
  return { first, also };
}
/** Whether a request of the page is the second half's: today's search over every language. */
export const isSecondHalf = (url: URL): boolean =>
  /\/ws\/rest\/v1\/concept$/.test(url.pathname) && url.searchParams.has('q');
export const listed = (page: Page, id: string): Promise<string[]> =>
  page
    .locator(`[data-o4-question="${id}"] [data-o4-result]`)
    .evaluateAll((els) => els.map((e) => e.getAttribute('data-o4-result') ?? ''));
export const nothingChosen = (page: Page, id: string) => expect(chosen(page, id)).toHaveCount(0);

// ---- Requests, with when each was sent and answered.

export interface Timed {
  url: URL;
  sent: number;
  answered: number;
}
/** Every GET of the page to the backend from now on, by when it was sent and answered. */
export function timed(page: Page): Timed[] {
  const all: Timed[] = [];
  const by = new Map<Request, Timed>();
  page.on('request', (r) => {
    if (r.method() !== 'GET' || !r.url().includes('/ws/rest/v1/')) return;
    const one = { url: new URL(r.url()), sent: Date.now(), answered: Infinity };
    by.set(r, one);
    all.push(one);
  });
  const end = (r: Request): void => {
    const one = by.get(r);
    if (one) one.answered = Date.now();
  };
  page.on('requestfinished', end);
  page.on('requestfailed', end);
  return all;
}
