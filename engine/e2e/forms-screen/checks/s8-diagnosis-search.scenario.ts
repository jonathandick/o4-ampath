// Sprint 8 on the screen: the diagnosis search in two parts, the nurse's language first and then what
// is found by a name in another language, as the problem and drug searches have it
// (s8-search.scenario.ts; specs/o4-forms-s8-amendment.md, rows S8-La to Lc and Le to Lh; the mockups
// S8 91 and 92). Set apart in sprint 8's checks and brought back with the project owner's yes
// (the decisions record, 23 Dec 2026). Written from the rows and sections 22, 22a and 22b of
// the design note. The made-up server gives diagnoses alone and answers both
// parts at once: the classes, the two requests and the second part while it is on its way are held in
// the browser's suite. The words of the diagnosis search are sprint 6's own (s6-diagnosis.scenario.ts).
import { expect, test, type Locator, type Page } from '@playwright/test';
import {
  LISTS,
  NAMES,
  PRIMARY,
  SLICE,
  TODAY,
  action,
  chosen,
  chosenIds,
  results,
  search,
  status,
} from '../support/s6.js';
import { nothingUntilEnter, result } from '../support/s7.js';
import { HALF_FAILED, HEADING, OTHER_DIAGNOSES, OWN_DIAGNOSES, shownName } from '../support/s8.js';
import {
  PIECE,
  axeProblems,
  calls,
  open,
  panel,
  row,
  sentPlan,
  tabTo,
  titled,
  type Setup,
} from '../support/screen.js';

/** One check, by its id, declared here so that the runner names this file. */
function check(id: string, words: string, body: (args: { page: Page }) => Promise<void>): void {
  test(titled(id, words), PIECE, body);
}

const ONE = 'primaryDiagnosis';
const NEW: Setup = {
  ...TODAY,
  formText: SLICE,
  diagnoses: OWN_DIAGNOSES,
  alsoDiagnoses: OTHER_DIAGNOSES,
  names: {
    ...NAMES,
    ...Object.fromEntries(
      [...OWN_DIAGNOSES, ...OTHER_DIAGNOSES].map((c) => [c.uuid, shownName(c)]),
    ),
  },
};
/** What "cou" finds, in the server's order within each part. */
const [FIRST, ALSO] = [OWN_DIAGNOSES, OTHER_DIAGNOSES].map((l) =>
  l.filter((c) => c.display.toLowerCase().includes('cou')),
) as [typeof OWN_DIAGNOSES, typeof OWN_DIAGNOSES];
const BOTH = [...FIRST, ...ALSO];
const [WHOOPING] = FIRST as [(typeof FIRST)[number]];
const [NECK, FRACTURE] = ALSO as [(typeof ALSO)[number], (typeof ALSO)[number]];
const heading = (page: Page, id = ONE): Locator =>
  row(page, id).getByText(HEADING, { exact: true });
const top = async (l: Locator): Promise<number> => (await l.boundingBox())?.y ?? NaN;

check(
  's8-screen-La-diagnosis',
  `S8-La, Lb, Le, in the diagnosis search: "cou" lists what the nurse’s own language finds, in the server’s order, then the heading "${HEADING}", then what other languages find, in the server’s order, nothing twice; the count announced is of both; the heading is no choice and no stop of the Tab key; axe clean (S8 91; planted faults 33 and 34)`,
  async ({ page }) => {
    await open(page, NEW);
    await search(page, ONE, 'cou');
    await expect(results(page, ONE)).toHaveText(BOTH.map(shownName));
    await expect(heading(page)).toHaveCount(1);
    await expect(row(page, ONE).locator('[data-o4-result]').getByText(HEADING)).toHaveCount(0);
    const at = await top(heading(page));
    for (const c of FIRST) expect(await top(result(page, ONE, c.uuid))).toBeLessThan(at);
    for (const c of ALSO) expect(await top(result(page, ONE, c.uuid))).toBeGreaterThan(at);
    await expect(status(page, ONE)).toHaveText(`${String(BOTH.length)} diagnoses found`);
    expect(await axeProblems(page)).toEqual([]);
    // From result to result by Tab: the heading between the two parts is not stopped at.
    await result(page, ONE, WHOOPING.uuid).focus();
    for (const c of BOTH.slice(1)) {
      await page.keyboard.press('Tab');
      await expect(result(page, ONE, c.uuid)).toBeFocused();
    }
    expect(await chosenIds(page, ONE)).toEqual([]);
  },
);

check(
  's8-screen-Lh-diagnosis',
  'S8-Lh, in the diagnosis search, with both parts listed: letters typed, the arrows in the box and on a result, and Tab away choose nothing; Enter on the second result chooses that one alone; in a fresh form a click on a result of the second part does (S8 91; planted fault 36)',
  async ({ page }) => {
    await open(page, NEW);
    await search(page, ONE, 'cou');
    await expect(heading(page)).toHaveCount(1);
    await nothingUntilEnter(
      page,
      ONE,
      ['co', 'u'],
      BOTH.map((c) => ({ uuid: c.uuid, display: shownName(c) })),
    );
    const other = await page.context().newPage();
    await open(other, NEW);
    await search(other, ONE, 'cou');
    await result(other, ONE, FRACTURE.uuid).click();
    expect(await chosenIds(other, ONE)).toEqual([FRACTURE.uuid]);
    await expect(row(other, ONE).locator('[data-o4-chosen-name]')).toHaveText(shownName(FRACTURE));
  },
);

check(
  's8-screen-Lf-diagnosis',
  'S8-Lc, S8-Lf, in the diagnosis search: "paludisme", found only by a name in another language: the heading alone with Malaria under it, and one is counted; "whoop", which other languages add nothing to: Whooping cough and no heading; "zzq", found by neither: "No diagnosis found for" those words, and no heading; axe clean in each (S8 92; planted fault 34)',
  async ({ page }) => {
    await open(page, NEW);
    await search(page, ONE, 'paludisme');
    await expect(results(page, ONE)).toHaveText(['Malaria']);
    await expect(heading(page)).toHaveCount(1);
    await expect(status(page, ONE)).toHaveText('1 diagnosis found');
    expect(await axeProblems(page)).toEqual([]);
    await search(page, ONE, 'whoop');
    await expect(results(page, ONE)).toHaveText(['Whooping cough']);
    await expect(status(page, ONE)).toHaveText('1 diagnosis found');
    await expect(heading(page)).toHaveCount(0);
    expect(await axeProblems(page)).toEqual([]);
    await search(page, ONE, 'zzq');
    await expect(status(page, ONE)).toHaveText('No diagnosis found for “zzq”.');
    await expect(results(page, ONE)).toHaveCount(0);
    await expect(heading(page)).toHaveCount(0);
    expect(await axeProblems(page)).toEqual([]);
  },
);

check(
  's8-screen-Lg-diagnosis',
  `S8-Lg, in the diagnosis search: the second part fails: the first part is listed and can be chosen from; a line says "${HALF_FAILED}", with "Try again", and there is no heading; "Try again", by keyboard, brings the second part and takes the line away; axe clean (S8 92; planted fault 36)`,
  async ({ page }) => {
    await open(page, { ...NEW, alsoFails: true });
    await search(page, ONE, 'cou');
    await expect(results(page, ONE)).toHaveText(FIRST.map(shownName));
    await expect(row(page, ONE)).toContainText(HALF_FAILED);
    await expect(heading(page)).toHaveCount(0);
    expect(await axeProblems(page)).toEqual([]);
    await page.evaluate(() => {
      window.__o4.setup.alsoFails = false;
    });
    await row(page, ONE).locator('[data-o4-action="tryAgain"]').focus();
    await page.keyboard.press('Enter');
    await expect(results(page, ONE)).toHaveText(BOTH.map(shownName));
    await expect(row(page, ONE)).not.toContainText(HALF_FAILED);
    await page.evaluate(() => {
      window.__o4.setup.alsoFails = true;
    });
    await search(page, ONE, 'cou');
    await expect(row(page, ONE)).toContainText(HALF_FAILED);
    await tabTo(page, result(page, ONE, WHOOPING.uuid), 6);
    await page.keyboard.press('Enter');
    expect(await chosenIds(page, ONE)).toEqual([WHOOPING.uuid]);
  },
);

check(
  's8-screen-Lg-first-diagnosis',
  'S8-Lg, in the diagnosis search: a search in two parts is listed; then the first part itself fails: the whole search says that it failed; nothing is listed, and nothing says that only other languages could not be searched; axe clean (S8 92)',
  async ({ page }) => {
    await open(page, NEW);
    await search(page, ONE, 'cou');
    await expect(heading(page)).toHaveCount(1);
    await page.evaluate(() => {
      window.__o4.setup.fail = ['searchDiagnoses'];
    });
    await search(page, ONE, 'coug');
    await expect(status(page, ONE)).toHaveAttribute('data-o4-search-status', 'failed');
    await expect(status(page, ONE)).toHaveText('The list could not be searched. Try again.');
    await expect(results(page, ONE)).toHaveCount(0);
    await expect(panel(page)).not.toContainText(HALF_FAILED);
    await expect(heading(page)).toHaveCount(0);
    await expect(action(page, 'save')).toBeVisible();
    expect(await axeProblems(page)).toEqual([]);
  },
);

check(
  's8-screen-L-diagnosis-saved',
  'S8-Lh with S6-Db, Dc and Df: what is chosen from either part is a diagnosis like any other: Whooping cough from the first part and Neck sprain from under the heading, chosen by keyboard, stand by their names in the order chosen; Neck sprain a second time is "already in this list"; saved once, the plan has the two and no more, each with the form’s rank, certainty and place',
  async ({ page }) => {
    await open(page, { ...NEW, formText: LISTS });
    const take = async (c: { uuid: string }): Promise<void> => {
      await search(page, PRIMARY, 'cou');
      await expect(heading(page, PRIMARY)).toHaveCount(1);
      await result(page, PRIMARY, c.uuid).focus();
      await page.keyboard.press('Enter');
    };
    await take(WHOOPING);
    await take(NECK);
    await expect(chosen(page, PRIMARY).locator('[data-o4-chosen-name]')).toHaveText([
      'Whooping cough',
      'Neck sprain',
    ]);
    await take(NECK);
    await expect(status(page, PRIMARY)).toHaveText('Neck sprain is already in this list.');
    expect(await chosenIds(page, PRIMARY)).toEqual([WHOOPING.uuid, NECK.uuid]);
    await action(page, 'save').click();
    await expect(panel(page)).toHaveAttribute('data-o4-form-state', 'saved');
    expect(await calls(page, 'createEncounter')).toHaveLength(1);
    expect((await sentPlan(page))?.['diagnoses']).toEqual(
      [WHOOPING, NECK].map((c) => ({
        question: PRIMARY,
        path: `o4-forms-${PRIMARY}`,
        concept: c.uuid,
        rank: 2,
        certainty: 'CONFIRMED',
      })),
    );
  },
);
