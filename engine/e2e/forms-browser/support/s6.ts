// What sprint 6's browser scenarios share: the forms of 6D on the checks' site (the slice, FOUR and
// lab order v1.3), by the names their records have on the test backend, a made-up patient of 6D's,
// and what the server holds, by 6D's own readers. Written by session 6E from sections 20 and 20a of
// the design note; the screen's code is not read.
import { expect, type Page } from '@playwright/test';
import { fixtures6, ordersOf, type RawOrder } from '../../forms/support/s6-backend.js';
import { encountersOf, panel, withCase, type CaseName, type Made } from './site.js';

export {
  diagnosesOf,
  laboratoryBegins,
  laboratoryList,
  ordersOf,
  recordOf,
  restOk,
} from '../../forms/support/s6-backend.js';

const NAMES = {
  slice: 'Synthetic form, one diagnosis (6C)',
  four: 'Synthetic form, four kinds (6D)',
  lab: 'POC Lab Order Encounter Form v1.3',
} as const;

/** Opens one of sprint 6's forms from the chart's "Clinical forms". */
export async function openSix(
  page: Page,
  patient: string,
  which: keyof typeof NAMES,
  state: string | null = 'open',
): Promise<void> {
  await fixtures6(); // the records, the encounter type and the three detail types
  await page.goto(`/openmrs/spa/patient/${patient}/chart/Patient%20Summary`);
  await page.getByRole('button', { name: 'Clinical forms' }).first().click({ timeout: 60_000 });
  await page.getByText(NAMES[which]).first().click({ timeout: 60_000 });
  await expect(panel(page)).toBeVisible({ timeout: 60_000 });
  if (state)
    await expect(panel(page)).toHaveAttribute('data-o4-form-state', state, { timeout: 60_000 });
}
/** Runs with 6D's made-up woman of case A, of case B, or of FOUR, with a visit; removed after. */
export const withWoman = <T>(
  who: 'A' | 'B' | 'four',
  run: (made: Made) => Promise<T>,
): Promise<T> => withCase(who as unknown as CaseName, run);

/** The patient's newest encounter. */
export async function newest(patient: string): Promise<string> {
  const [uuid] = await encountersOf(patient);
  if (!uuid) throw new Error('no encounter');
  return uuid;
}
export function orderOf(orders: RawOrder[], concept: string): RawOrder {
  const found = orders.filter((o) => o.concept === concept);
  expect(found, `one order of ${concept}`).toHaveLength(1);
  return found[0] as RawOrder;
}
export const heldOrders = async (patient: string): Promise<RawOrder[]> =>
  ordersOf(await newest(patient));

/** The writes the page sends, in order: 'encounter' or 'person', and their bodies. */
export function writesOf(page: Page): { to: string; body: Record<string, unknown> }[] {
  const all: { to: string; body: Record<string, unknown> }[] = [];
  page.on('request', (req) => {
    const m = /\/ws\/rest\/v1\/(encounter|person)(\/|\?|$)/.exec(req.url());
    if (!m?.[1] || req.method() === 'GET') return;
    all.push({ to: m[1], body: (req.postDataJSON() ?? {}) as Record<string, unknown> });
  });
  return all;
}
/** The questions drawn, without lab order's two groups, as part 5 of the amendment counts them. */
export async function drawn(page: Page): Promise<string[]> {
  const ids = await page
    .locator('[data-o4-question]')
    .evaluateAll((els) => els.map((e) => e.getAttribute('data-o4-question') ?? ''));
  return ids.filter((id) => !GROUPS.includes(id));
}
export const GROUPS = ['__2GLnxDFsx', 'entryPointD'];
