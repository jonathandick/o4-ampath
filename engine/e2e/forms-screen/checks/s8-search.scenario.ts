// Sprint 8 on the screen: a search in the nurse's language first, then what is found by a name in
// another language, for a drug and a problem; for a diagnosis, s8-diagnosis-search (specs/o4-forms-s8-amendment.md, rows
// S8-La to Lc and Le to Lh; the mockups S8 91 and 92). Written from those and sections 22 and 22a of
// the design note alone; the screen's code is not read. The made-up server
// answers both parts at once: section 22a does not say how the second reaches the screen after the
// first, so what happens while it is on its way is held in the browser's suite, by the requests.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { onePage } from '../support/made-up.js';
import { action, chosenIds, results, search, status } from '../support/s6.js';
import { lifted, nothingUntilEnter, result, seven } from '../support/s7.js';
import { HALF_FAILED, HEADING, OTHERS, OWN, shownName } from '../support/s8.js';
import {
  PIECE,
  axeProblems,
  calls,
  open,
  panel,
  row,
  tabTo,
  titled,
  type Setup,
} from '../support/screen.js';

/** One check, by its id, declared here so that the runner names this file. */
function check(id: string, words: string, body: (args: { page: Page }) => Promise<void>): void {
  test(titled(id, words), PIECE, body);
}

const DRUG = '__pDyGDsLwx';
const PROBLEM = 'hospReason';
const ofClass =
  (...classes: string[]) =>
  (c: { class: string }) =>
    classes.includes(c.class);
const isDrug = ofClass('Drug');
const isProblem = ofClass('Diagnosis', 'Symptom');
const BOTH = onePage('a drug and a problem', [
  lifted(DRUG),
  lifted(PROBLEM, 'hide', 'validators'),
  lifted('muac'),
]);
const concepts = (more: Setup = {}): Setup =>
  seven(BOTH, { concepts: OWN, alsoConcepts: OTHERS, ...more });
/** Each search: its question, its setup, and what it may list. */
const SEARCHES = [
  ['drug', DRUG, concepts, isDrug],
  ['problem', PROBLEM, concepts, isProblem],
] as const;
/** What the words find, in the server's order within each part. */
const found = (words: string, may: (c: { class: string }) => boolean) => {
  const has = (c: { display: string; class: string }) => c.display.toLowerCase().includes(words);
  const [first, also] = [OWN, OTHERS].map((l) => l.filter((c) => may(c) && has(c)));
  return { first: first ?? [], also: also ?? [] };
};
const heading = (page: Page, id: string): Locator =>
  row(page, id).getByText(HEADING, { exact: true });
const top = async (l: Locator): Promise<number> => (await l.boundingBox())?.y ?? NaN;

for (const [kind, id, setup, may] of SEARCHES)
  check(
    `s8-screen-La-${kind}`,
    `S8-La, Lb, Le, in the ${kind} search: "cou" lists what the nurse’s own language finds, in the server’s order, then the heading "${HEADING}", then what other languages find, in the server’s order; only the question’s own classes; the count announced is of both; the heading is no choice and no stop of the Tab key; axe clean (S8 91; planted faults 33, 34 and 35)`,
    async ({ page }) => {
      await open(page, setup());
      const { first, also } = found('cou', may);
      await search(page, id, 'cou');
      await expect(results(page, id)).toHaveText([...first, ...also].map(shownName));
      await expect(heading(page, id)).toHaveCount(1);
      await expect(row(page, id).locator('[data-o4-result]').getByText(HEADING)).toHaveCount(0);
      const at = await top(heading(page, id));
      for (const c of first) expect(await top(result(page, id, c.uuid))).toBeLessThan(at);
      for (const c of also) expect(await top(result(page, id, c.uuid))).toBeGreaterThan(at);
      await expect(status(page, id)).toContainText(
        new RegExp(`^${String(first.length + also.length)}\\b`),
      );
      expect(await axeProblems(page)).toEqual([]);
      // From result to result by Tab: the heading between the two parts is not stopped at.
      const all = [...first, ...also];
      await result(page, id, all[0]?.uuid ?? '').focus();
      for (const c of all.slice(1)) {
        await page.keyboard.press('Tab');
        await expect(result(page, id, c.uuid)).toBeFocused();
      }
      expect(await chosenIds(page, id)).toEqual([]);
    },
  );

for (const [kind, id, setup, may] of SEARCHES)
  check(
    `s8-screen-Lh-${kind}`,
    `S8-Lh, in the ${kind} search, with both parts listed: letters typed, the arrows in the box and on a result, and Tab away choose nothing; Enter on the second result chooses that one alone; in a fresh form a click on a result of the second part does (S8 91; planted fault 36)`,
    async ({ page }) => {
      await open(page, setup());
      const { first, also } = found('cou', may);
      await nothingUntilEnter(
        page,
        id,
        ['co', 'u'],
        [...first, ...also].map((c) => ({ uuid: c.uuid, display: shownName(c) })),
      );
      const other = await page.context().newPage();
      await open(other, setup());
      await search(other, id, 'cou');
      const last = also.at(-1);
      await result(other, id, last?.uuid ?? '').click();
      expect(await chosenIds(other, id)).toEqual([last?.uuid]);
      await expect(row(other, id).locator('[data-o4-chosen-name]')).toHaveText(
        last ? shownName(last) : '',
      );
    },
  );

check(
  's8-screen-Lf',
  'S8-Lc, S8-Lf: "paludisme", found only by a name in another language: the heading alone with Malaria under it, and one is counted; "zzq", found by neither: "No problem found for" those words, and no heading; axe clean in both (S8 92; planted fault 34)',
  async ({ page }) => {
    await open(page, concepts());
    await search(page, PROBLEM, 'paludisme');
    await expect(results(page, PROBLEM)).toHaveText(['Malaria']);
    await expect(heading(page, PROBLEM)).toHaveCount(1);
    await expect(status(page, PROBLEM)).toContainText(/^1\b/);
    expect(await axeProblems(page)).toEqual([]);
    await search(page, PROBLEM, 'zzq');
    await expect(row(page, PROBLEM)).toContainText(/No problem found for .?zzq/);
    await expect(results(page, PROBLEM)).toHaveCount(0);
    await expect(heading(page, PROBLEM)).toHaveCount(0);
    expect(await axeProblems(page)).toEqual([]);
  },
);

for (const [kind, id, setup, may] of SEARCHES)
  check(
    `s8-screen-Lg-${kind}`,
    `S8-Lg, in the ${kind} search: the second part fails: the first part is listed and can be chosen from; a line says "${HALF_FAILED}", with "Try again", and there is no heading; "Try again", by keyboard, brings the second part and takes the line away; axe clean (S8 92; planted fault 36)`,
    async ({ page }) => {
      await open(page, setup({ alsoFails: true }));
      const { first, also } = found('cou', may);
      await search(page, id, 'cou');
      await expect(results(page, id)).toHaveText(first.map(shownName));
      await expect(row(page, id)).toContainText(HALF_FAILED);
      await expect(heading(page, id)).toHaveCount(0);
      expect(await axeProblems(page)).toEqual([]);
      await page.evaluate(() => {
        window.__o4.setup.alsoFails = false;
      });
      await row(page, id).locator('[data-o4-action="tryAgain"]').focus();
      await page.keyboard.press('Enter');
      await expect(results(page, id)).toHaveText([...first, ...also].map(shownName));
      await expect(row(page, id)).not.toContainText(HALF_FAILED);
      await page.evaluate(() => {
        window.__o4.setup.alsoFails = true;
      });
      await search(page, id, 'cou');
      await expect(row(page, id)).toContainText(HALF_FAILED);
      await tabTo(page, result(page, id, first[0]?.uuid ?? ''), 6);
      await page.keyboard.press('Enter');
      expect(await chosenIds(page, id)).toEqual([first[0]?.uuid]);
    },
  );

check(
  's8-screen-Lg-first',
  'S8-Lg: the first part itself fails: the whole search says that it failed, with "Try again"; nothing is listed, and nothing says that only other languages could not be searched; axe clean (S8 92)',
  async ({ page }) => {
    await open(page, concepts({ fail: ['searchConcepts'] }));
    await search(page, PROBLEM, 'cou');
    await expect(row(page, PROBLEM).locator('[data-o4-list]')).toHaveAttribute(
      'data-o4-list',
      'failed',
    );
    await expect(row(page, PROBLEM).locator('[data-o4-action="tryAgain"]')).toHaveCount(1);
    await expect(results(page, PROBLEM)).toHaveCount(0);
    await expect(panel(page)).not.toContainText(HALF_FAILED);
    await expect(heading(page, PROBLEM)).toHaveCount(0);
    await expect(action(page, 'save')).toBeVisible();
    expect(await calls(page, 'searchConcepts')).toHaveLength(1);
    expect(await axeProblems(page)).toEqual([]);
  },
);
