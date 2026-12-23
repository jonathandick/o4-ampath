// Scenario 4. Her chart's Visits page lists three earlier HIV return visits, each with its adult
// return form; opening one shows the answers saved then. Her Results page shows a viral load and a
// CD4 count from those visits. (Part 8: and the history equals what part 4 says was made.)
import { expect, test } from '@playwright/test';
import { RETURN_FORM } from '../lib/answers.ts';
import { encountersOf, flat, patient, type Encounter, type Obs } from '../lib/backend.ts';
import {
  CD4,
  dayOf,
  differences,
  earlierForms,
  HIV_RETURN,
  notAsStated,
  PEOPLE,
  results,
  VIRAL_LOAD,
  written,
} from '../lib/people.ts';
import { encounterRows, logIn, openChart, openEncounters, SLOW, squeeze } from '../lib/site.ts';

const T = { tag: '@s4' };
/** What the chart writes for an answer: a chosen answer's name, a number, a text. */
function shown(o: Obs): string {
  const v = o.value;
  return typeof v === 'object' && v !== null && 'display' in v
    ? squeeze(String(v.display))
    : String(v);
}
async function history(): Promise<{ uuid: string; all: Encounter[]; earlier: Encounter[] }> {
  const { uuid } = await patient('Wanjiru Sample');
  const all = await encountersOf(uuid);
  return { uuid, all, earlier: earlierForms(all) };
}
test.beforeEach(async ({ context }) => {
  await logIn(context);
});

test(
  '4a: her Visits page lists three earlier HIV return visits, each with its adult return form',
  T,
  async ({ page }) => {
    const { uuid, earlier } = await history();
    expect(earlier, 'earlier adult return forms on the test backend').toHaveLength(3);
    await openChart(page, uuid);
    await openEncounters(page);
    for (const e of earlier) {
      const row = encounterRows(page, RETURN_FORM).filter({
        hasText: written(dayOf(e.encounterDatetime)),
      });
      await expect(row, `the form of ${dayOf(e.encounterDatetime)}`).toHaveCount(1, {
        timeout: SLOW,
      });
      await expect(row.getByRole('cell').filter({ hasText: HIV_RETURN })).toHaveCount(1);
    }
  },
);

test('4b: opening one shows the answers saved then', T, async ({ page }) => {
  const { uuid, earlier } = await history();
  const oldest = earlier.at(-1);
  if (!oldest) throw new Error('she has no earlier adult return form to open');
  await openChart(page, uuid);
  await openEncounters(page);
  const row = encounterRows(page, RETURN_FORM).filter({
    hasText: written(dayOf(oldest.encounterDatetime)),
  });
  await row.getByRole('button', { name: /expand/i }).click({ timeout: SLOW });
  const answers = flat(oldest.obs).filter((o) => !/^\d{4}-\d{2}-\d{2}T/.test(String(o.value)));
  expect(answers.length, 'answers saved in that form').toBeGreaterThanOrEqual(20);
  const table = page.getByRole('table').filter({ hasText: 'Encounter type' });
  await expect(table).toContainText(squeeze(answers[0]?.concept.display ?? ''));
  const said = squeeze(await table.innerText());
  const escape = (words: string) => words.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const missing = answers
    .map((o) => `${squeeze(o.concept.display)} ${shown(o)}`)
    .filter((words) => !new RegExp(`${escape(words)}(\\.0)?(?![\\w.])`).test(said));
  expect(missing, 'answers saved then and not shown now').toEqual([]);
});

for (const [test_, name] of [
  ['viral load', VIRAL_LOAD],
  ['CD4 count', CD4],
] as const)
  test(`4c: her Results page shows a ${test_} from those visits`, T, async ({ page }) => {
    const { uuid, all, earlier } = await history();
    const visits = new Set(earlier.map((e) => e.visit?.uuid));
    const recorded = results(
      all.filter((e) => visits.has(e.visit?.uuid)),
      name,
    );
    expect(recorded.length, `a ${test_} recorded in one of those visits`).toBeGreaterThan(0);
    await openChart(page, uuid, 'results');
    const line = page.getByRole('main').first();
    await expect(line).toContainText(name, { timeout: SLOW });
    const number = new RegExp(`(^|[^\\d.])${String(recorded[0]?.value)}([^\\d.]|$)`);
    await expect(
      line.getByText(number).first(),
      `the newest, ${String(recorded[0]?.value)}`,
    ).toBeVisible();
  });

for (const { name } of PEOPLE)
  test(`4d: on the server, ${name} is as part 4 and the data file say`, T, async () => {
    expect(await differences(name)).toEqual([]);
    expect(await notAsStated(name), 'against test-backend/patients.json').toEqual([]);
  });
