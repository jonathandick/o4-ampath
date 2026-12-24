// Sprint 6 on the screen: choosing diagnoses, and diagnoses in a saved form
// (specs/o4-forms-s6-amendment.md, S6-Da to S6-Dk, S6-Xa and S6-Xb, as mended in its part 0a; the
// mockups S6 43 to 45). Written by session 6E from those and sections 20 (items 1, 2 and 10) and 20a
// of the design note alone; the screen's code is not read. Item 1 is built, on `s6-slice`: its
// checks are not pending. The woman is made up.
import { expect, test, type Page } from '@playwright/test';
import {
  ANAEMIA,
  HYPERTENSION,
  LIST,
  LISTS,
  MALARIA,
  NAMES,
  PRIMARY,
  SECONDARY,
  SEVERE_MALARIA,
  SLICE,
  TODAY,
  action,
  announced,
  banner,
  chosen,
  chosenIds,
  diagnosis,
  pick,
  removeOf,
  results,
  savedSlice,
  search,
  sentEdit,
  status,
} from '../support/s6.js';
import {
  PIECE,
  axeProblems,
  calls,
  input,
  open,
  panel,
  row,
  sentPlan,
  tabTo,
  titled,
  typeInto,
  type Setup,
} from '../support/screen.js';

/** One check, by its id, declared here so that the runner names this file. */
function check(id: string, words: string, body: (args: { page: Page }) => Promise<void>): void {
  test(titled(id, words), PIECE, body);
}
const ONE = 'primaryDiagnosis';
const NEW: Setup = { ...TODAY, formText: SLICE, diagnoses: LIST, names: NAMES };
const searched = async (page: Page): Promise<string[]> =>
  (await calls(page, 'searchDiagnoses')).map((c) => String(c.args[0]).trim());
const refusal = (page: Page, id: string) => row(page, id).locator('[data-o4-refusal]');

// ---- Item 1, built: one diagnosis.

check(
  's6-screen-Da-search',
  'S6-Da: one letter, or a letter and spaces, searches nothing; "mal" typed key by key is one search, after the typing stops; the results are those the search gave, each a button with its name; the count is said in a status region that was there before (S6 43)',
  async ({ page }) => {
    await open(page, NEW);
    const box = input(page, ONE);
    await expect(box).toHaveAttribute('placeholder', 'Search for a diagnosis');
    await expect(box).toHaveAccessibleName(/^Primary diagnosis/);
    await expect(status(page, ONE)).toHaveAttribute('role', 'status');
    await expect(status(page, ONE)).toHaveAttribute('data-o4-search-status', 'idle');
    await search(page, ONE, 'm');
    await page.waitForTimeout(800);
    await search(page, ONE, ' m ');
    await page.waitForTimeout(800);
    expect(await searched(page)).toEqual([]);
    await search(page, ONE, 'mal');
    await expect(status(page, ONE)).toHaveAttribute('data-o4-search-status', 'found');
    await expect(status(page, ONE)).toHaveText('3 diagnoses found');
    await expect(results(page, ONE)).toHaveText(['Malaria', 'Severe malaria', 'Mixed Malaria']);
    expect(
      await results(page, ONE).evaluateAll((els) => els.every((e) => e.tagName === 'BUTTON')),
    ).toBe(true);
    await page.waitForTimeout(800);
    expect(await searched(page)).toEqual(['mal']);
    await search(page, ONE, 'hyper');
    await expect(status(page, ONE)).toHaveText('1 diagnosis found');
  },
);

check(
  's6-screen-Da-keyboard',
  'S6-Da: a result reached by Tab and chosen by Enter: it is the answer, with its name and "Remove"; the box and the list empty and the focus is in the box; "Remove" pressed by keyboard empties the answer and puts the focus in the box (S6 43)',
  async ({ page }) => {
    await open(page, NEW);
    await search(page, ONE, 'mal');
    await expect(results(page, ONE)).toHaveCount(3);
    await tabTo(page, row(page, ONE).locator(`[data-o4-result="${SEVERE_MALARIA}"]`), 6);
    await page.keyboard.press('Enter');
    await expect(chosen(page, ONE, SEVERE_MALARIA).locator('[data-o4-chosen-name]')).toHaveText(
      'Severe malaria',
    );
    await expect(removeOf(page, ONE, SEVERE_MALARIA)).toHaveText('Remove');
    await expect(removeOf(page, ONE, SEVERE_MALARIA)).toHaveAccessibleName('Remove Severe malaria');
    await expect(input(page, ONE)).toHaveValue('');
    await expect(input(page, ONE)).toBeFocused();
    await expect(results(page, ONE)).toHaveCount(0);
    await removeOf(page, ONE, SEVERE_MALARIA).focus();
    await page.keyboard.press('Enter');
    await expect(chosen(page, ONE)).toHaveCount(0);
    await expect(input(page, ONE)).toBeFocused();
  },
);

check(
  's6-screen-Da-mouse',
  'S6-Da, section 20, item 1: a result clicked once with the mouse, the first thing done in the question, is chosen: the box losing the focus moves nothing from under the pointer (S6 43)',
  async ({ page }) => {
    await open(page, NEW);
    await search(page, ONE, 'mal');
    await row(page, ONE).locator(`[data-o4-result="${MALARIA}"]`).click();
    await expect(chosen(page, ONE, MALARIA)).toHaveCount(1);
    await expect(input(page, ONE)).toHaveValue('');
    await expect(input(page, ONE)).toBeFocused();
  },
);

check(
  's6-screen-Da-late',
  'S6-Da: the answer to an earlier search comes after the next one was made: it is dropped, and the list is the later search’s',
  async ({ page }) => {
    await open(page, { ...NEW, hold: ['searchDiagnoses:mal'] });
    await search(page, ONE, 'mal');
    await expect(status(page, ONE)).toHaveAttribute('data-o4-search-status', 'searching');
    await search(page, ONE, 'anaem');
    await expect(results(page, ONE)).toHaveText(['Anaemia']);
    await page.evaluate(() => {
      window.__o4Release('searchDiagnoses:mal');
    });
    await page.waitForTimeout(500);
    await expect(results(page, ONE)).toHaveText(['Anaemia']);
    await expect(status(page, ONE)).toHaveText('1 diagnosis found');
    expect(await searched(page)).toEqual(['mal', 'anaem']);
  },
);

// Written by session 6H-C from section 20b, item F, and mockup S6 43; the screen's code was not read.
check(
  's6-screen-Da-more',
  'S6-Da, section 20b, item F: the server’s page came back full: "Type more to shorten the list" stands under the search status, with the results still there; a later search whose page was not full takes it away, and one that never was full has none; still one search each time; axe clean (S6 43)',
  async ({ page }) => {
    const more = row(page, ONE).locator('[data-o4-search-more]');
    await open(page, { ...NEW, diagnosesMore: ['mal'] });
    await expect(more).toHaveCount(0);
    await search(page, ONE, 'mal');
    await expect(results(page, ONE)).toHaveCount(3);
    await expect(more).toBeVisible();
    await expect(more).toHaveText(/^Type more to shorten the list\.?$/);
    const below = await more.boundingBox();
    const above = await status(page, ONE).boundingBox();
    expect(below?.y ?? 0).toBeGreaterThanOrEqual((above?.y ?? Infinity) + (above?.height ?? 0) - 1);
    expect(await axeProblems(page)).toEqual([]);
    await search(page, ONE, 'malaria');
    await expect.poll(() => searched(page)).toEqual(['mal', 'malaria']);
    await expect(status(page, ONE)).toHaveText('3 diagnoses found');
    await expect(more).toHaveCount(0);
    const other = await page.context().newPage();
    await open(other, NEW);
    await search(other, ONE, 'mal');
    await expect(results(other, ONE)).toHaveCount(3);
    await expect(row(other, ONE).locator('[data-o4-search-more]')).toHaveCount(0);
  },
);

check(
  's6-screen-Dd',
  'S6-Dd: nothing found, the search fails, and there is no search to make: each is said in its own words, and the words typed are never a diagnosis (S6 44)',
  async ({ page }) => {
    const failed = 'The list could not be searched. Try again.';
    await open(page, NEW);
    await search(page, ONE, 'malarrhoea');
    await expect(status(page, ONE)).toHaveAttribute('data-o4-search-status', 'none');
    await expect(status(page, ONE)).toHaveText('No diagnosis found for “malarrhoea”.');
    await expect(results(page, ONE)).toHaveCount(0);
    await page.keyboard.press('Enter');
    await expect(chosen(page, ONE)).toHaveCount(0);
    const { diagnoses, ...without } = NEW;
    expect(diagnoses).toBeDefined();
    for (const setup of [{ ...NEW, fail: ['searchDiagnoses'] }, without]) {
      const other = await page.context().newPage();
      await open(other, setup);
      await search(other, ONE, 'mal');
      await expect(status(other, ONE)).toHaveAttribute('data-o4-search-status', 'failed');
      await expect(status(other, ONE)).toHaveText(failed);
      await expect(results(other, ONE)).toHaveCount(0);
      await expect(chosen(other, ONE)).toHaveCount(0);
      await other.close();
    }
  },
);

check(
  's6-screen-De',
  'S6-De: "Malaria", the whole name, typed in the box and not chosen, then Save: refused at the question, nothing sent; the words are still in the box, and there is no answer (S6 44; planted fault 12)',
  async ({ page }) => {
    await open(page, NEW);
    await search(page, ONE, 'Malaria');
    await expect(results(page, ONE).first()).toBeVisible();
    await action(page, 'save').click();
    await expect(panel(page)).toHaveAttribute('data-o4-form-state', 'saveHeld');
    await expect(refusal(page, ONE)).toContainText('is required');
    expect(await calls(page, 'createEncounter')).toEqual([]);
    await expect(input(page, ONE)).toHaveValue('Malaria');
    await expect(chosen(page, ONE)).toHaveCount(0);
  },
);

check(
  's6-screen-Df',
  'S6-Df, on the slice: a pulse and Malaria, saved: one save, the diagnosis in its own part of the plan with the form’s rank and no observation of it; read back the same: "saved"',
  async ({ page }) => {
    await open(page, NEW);
    await typeInto(page, 'pulse', '80');
    await pick(page, ONE, MALARIA);
    await action(page, 'save').click();
    await expect(panel(page)).toHaveAttribute('data-o4-form-state', 'saved');
    expect(await calls(page, 'createEncounter')).toHaveLength(1);
    const plan = await sentPlan(page);
    expect(plan?.['diagnoses']).toEqual([
      {
        question: ONE,
        path: `o4-forms-${ONE}`,
        concept: MALARIA,
        rank: 2,
        certainty: 'CONFIRMED',
      },
    ]);
    expect((plan?.['observations'] as { path: string }[]).map((o) => o.path)).toEqual([
      'o4-forms-pulse',
    ]);
  },
);

for (const [id, spoilDiagnosis, words] of [
  ['s6-screen-Dg-no-concept', 'noConcept', 'a diagnosis of nothing'],
  ['s6-screen-Dg-missing', 'missing', 'no diagnosis'],
  ['s6-screen-Dg-other-rank', 'otherRank', 'the diagnosis with another rank'],
] as const)
  check(
    id,
    `S6-Dg: the server holds ${words} after the save: not "saved"; the panel says what the server holds is not the same (S4 27; planted fault 7)`,
    async ({ page }) => {
      await open(page, { ...NEW, spoilDiagnosis });
      await pick(page, ONE, MALARIA);
      await action(page, 'save').click();
      await expect(panel(page)).toHaveAttribute('data-o4-form-state', 'notTheSame');
      await expect(panel(page)).toContainText(/a diagnosis/i);
      expect(await calls(page, 'createEncounter')).toHaveLength(1);
    },
  );

check(
  's6-screen-Xa-diagnosis',
  'S6-Xa: axe, WCAG 2.1 AA, clean with results listed, a diagnosis chosen, nothing found, the search failed, and the question refused (S6 43, S6 44)',
  async ({ page }) => {
    await open(page, NEW);
    await search(page, ONE, 'mal');
    await expect(results(page, ONE)).toHaveCount(3);
    expect(await axeProblems(page), 'results').toEqual([]);
    await pick(page, ONE, MALARIA);
    expect(await axeProblems(page), 'chosen').toEqual([]);
    await removeOf(page, ONE, MALARIA).click();
    await search(page, ONE, 'malarrhoea');
    await expect(status(page, ONE)).toHaveAttribute('data-o4-search-status', 'none');
    expect(await axeProblems(page), 'none').toEqual([]);
    await action(page, 'save').click();
    await expect(refusal(page, ONE)).toBeVisible();
    expect(await axeProblems(page), 'refused').toEqual([]);
    await page.evaluate(() => (window.__o4.setup.fail = ['searchDiagnoses']));
    await search(page, ONE, 'mal');
    await expect(status(page, ONE)).toHaveAttribute('data-o4-search-status', 'failed');
    expect(await axeProblems(page), 'failed').toEqual([]);
  },
);

// ---- Named: the page's place for the chosen one, and what is said when it is removed.

check(
  's6-screen-Da-under-label',
  'Section 20, items 2 and 12: the chosen diagnosis is drawn under the question’s label and above the search box (S6 43)',
  async ({ page }) => {
    await open(page, NEW);
    await pick(page, ONE, MALARIA);
    const label = await row(page, ONE)
      .getByText(/^Primary diagnosis/)
      .first()
      .boundingBox();
    const its = await chosen(page, ONE, MALARIA).boundingBox();
    const box = await input(page, ONE).boundingBox();
    expect(its?.y ?? 0).toBeGreaterThanOrEqual((label?.y ?? 0) + (label?.height ?? 0) - 1);
    expect(box?.y ?? 0).toBeGreaterThanOrEqual((its?.y ?? 0) + (its?.height ?? 0) - 1);
  },
);

check(
  's6-screen-Xb-one',
  'S6-Xb: the only chosen diagnosis removed by keyboard: the focus is in the search box and "Malaria removed" is announced',
  async ({ page }) => {
    await open(page, NEW);
    await pick(page, ONE, MALARIA);
    await removeOf(page, ONE, MALARIA).focus();
    await page.keyboard.press('Enter');
    await expect(input(page, ONE)).toBeFocused();
    await expect(announced(page)).toHaveText('Malaria removed');
  },
);

// ---- A list of diagnoses (item 2), on FOUR's two questions.

const TWO: Setup = { ...NEW, formText: LISTS };

check(
  's6-screen-Db',
  'S6-Db: Malaria, then Hypertension: two rows in the order chosen, each with its name and "Remove", under the label and above the box; the box empties and keeps the focus; the other question holds neither; axe clean (S6 43)',
  async ({ page }) => {
    await open(page, TWO);
    for (const concept of [MALARIA, HYPERTENSION]) {
      await pick(page, PRIMARY, concept);
      await expect(input(page, PRIMARY)).toHaveValue('');
      await expect(input(page, PRIMARY)).toBeFocused();
    }
    expect(await chosenIds(page, PRIMARY)).toEqual([MALARIA, HYPERTENSION]);
    await expect(chosen(page, PRIMARY).locator('[data-o4-chosen-name]')).toHaveText([
      'Malaria',
      'Hypertension',
    ]);
    await expect(removeOf(page, PRIMARY, HYPERTENSION)).toHaveAccessibleName('Remove Hypertension');
    const last = await chosen(page, PRIMARY, HYPERTENSION).boundingBox();
    const box = await input(page, PRIMARY).boundingBox();
    expect(box?.y ?? 0).toBeGreaterThanOrEqual((last?.y ?? 0) + (last?.height ?? 0) - 1);
    await expect(chosen(page, SECONDARY)).toHaveCount(0);
    expect(await axeProblems(page)).toEqual([]);
  },
);

check(
  's6-screen-Dc',
  'S6-Dc: Malaria chosen a second time in the same question: one row still, and "Malaria is already in this list."; in the other question it can be chosen; axe clean (S6 44)',
  async ({ page }) => {
    await open(page, TWO);
    await pick(page, PRIMARY, MALARIA);
    await pick(page, PRIMARY, MALARIA);
    await expect(status(page, PRIMARY)).toHaveAttribute('data-o4-search-status', 'already');
    await expect(status(page, PRIMARY)).toHaveText('Malaria is already in this list.');
    expect(await chosenIds(page, PRIMARY)).toEqual([MALARIA]);
    expect(await axeProblems(page)).toEqual([]);
    await pick(page, SECONDARY, MALARIA);
    expect(await chosenIds(page, SECONDARY)).toEqual([MALARIA]);
  },
);

check(
  's6-screen-Xb-list',
  'S6-Xb as answered on 22 Dec 2026 (the cursor goes to the box that adds one): of three chosen, the first removed by keyboard, then the last row, then the one left: each time the focus is in the box that adds one; each is announced (planted fault 36)',
  async ({ page }) => {
    await open(page, TWO);
    for (const c of [MALARIA, HYPERTENSION, ANAEMIA]) await pick(page, PRIMARY, c);
    const press = async (concept: string): Promise<void> => {
      await removeOf(page, PRIMARY, concept).focus();
      await page.keyboard.press('Enter');
      await expect(chosen(page, PRIMARY, concept)).toHaveCount(0);
      await expect(announced(page)).toHaveText(`${NAMES[concept] ?? ''} removed`);
    };
    await press(MALARIA);
    await expect(input(page, PRIMARY)).toBeFocused();
    await press(ANAEMIA);
    await expect(input(page, PRIMARY)).toBeFocused();
    await press(HYPERTENSION);
    await expect(input(page, PRIMARY)).toBeFocused();
  },
);

// ---- Diagnoses in a saved form (item 2).

const HELD = [
  diagnosis(PRIMARY, MALARIA, 2),
  diagnosis(SECONDARY, ANAEMIA, 3),
  diagnosis(null, HYPERTENSION, 1),
];
const saved = savedSlice({ diagnoses: HELD });
const EDIT: Setup = { ...TWO, encounterUuid: saved.uuid, saved };
const openEdit = (page: Page, setup: Setup = EDIT) => open(page, setup, 'editOpen');

check(
  's6-screen-Dh',
  'S6-Dh: opened to edit: each diagnosis in its own question by its name; the pulse changed and saved: the edit has no diagnosis in it, neither the rank 2 nor the rank 3 (S6 45; planted faults 1 and 8)',
  async ({ page }) => {
    await openEdit(page);
    await expect(chosen(page, PRIMARY).locator('[data-o4-chosen-name]')).toHaveText(['Malaria']);
    await expect(chosen(page, SECONDARY).locator('[data-o4-chosen-name]')).toHaveText(['Anaemia']);
    await typeInto(page, 'pulse', '84');
    await action(page, 'save').click();
    await expect.poll(async () => (await calls(page, 'editEncounter')).length).toBe(1);
    expect(await sentEdit(page)).not.toHaveProperty('diagnoses');
  },
);

check(
  's6-screen-Di',
  'S6-Di: Malaria removed and Severe malaria chosen in its place: one edit that strikes the one out and adds the other, and says nothing of the rest; saved, the banner stands (S6 45; planted fault 5)',
  async ({ page }) => {
    const after = savedSlice({
      diagnoses: [diagnosis(PRIMARY, SEVERE_MALARIA, 2), ...HELD.slice(1)],
    });
    await openEdit(page, { ...EDIT, savedAfterEdit: after });
    await removeOf(page, PRIMARY, MALARIA).click();
    await pick(page, PRIMARY, SEVERE_MALARIA);
    await action(page, 'save').click();
    await expect(panel(page)).toHaveAttribute('data-o4-form-state', 'editSaved');
    const { diagnoses, void: struck, add } = await sentEdit(page);
    expect(diagnoses).toEqual({
      void: [{ uuid: 'diagnosis-Malaria', path: `o4-forms-${PRIMARY}`, concept: MALARIA }],
      add: [
        {
          question: PRIMARY,
          path: `o4-forms-${PRIMARY}`,
          concept: SEVERE_MALARIA,
          rank: 2,
          certainty: 'CONFIRMED',
        },
      ],
    });
    expect([struck, add]).toEqual([[], []]);
    await expect(banner(page)).toBeVisible();
  },
);

check(
  's6-screen-Dj',
  'S6-Dj: Anaemia removed and saved: the edit strikes it out and adds none; Malaria is not in it (S6 45)',
  async ({ page }) => {
    await openEdit(page);
    await removeOf(page, SECONDARY, ANAEMIA).click();
    await action(page, 'save').click();
    await expect.poll(async () => (await calls(page, 'editEncounter')).length).toBe(1);
    expect((await sentEdit(page))['diagnoses']).toEqual({
      void: [{ uuid: 'diagnosis-Anaemia', path: `o4-forms-${SECONDARY}`, concept: ANAEMIA }],
      add: [],
    });
  },
);

check(
  's6-screen-Dk',
  'S6-Dk: a diagnosis made elsewhere is in no question; one line above the questions names it and says the form does not change it; no such line where there is none; axe clean (S6 45; planted fault 9)',
  async ({ page }) => {
    await openEdit(page);
    const line = page.locator('[data-o4-elsewhere="diagnoses"]');
    await expect(line).toHaveText(
      'This visit also holds 1 diagnosis that was not entered in this form: Hypertension. This form does not change it.',
    );
    await expect(page.locator(`[data-o4-chosen="${HYPERTENSION}"]`)).toHaveCount(0);
    const first = await page.locator('[data-o4-question]').first().boundingBox();
    expect((await line.boundingBox())?.y ?? Infinity).toBeLessThan(first?.y ?? 0);
    expect(await axeProblems(page)).toEqual([]);
    const other = await page.context().newPage();
    const none = savedSlice({ diagnoses: HELD.slice(0, 2) });
    await openEdit(other, { ...EDIT, saved: none });
    await expect(other.locator('[data-o4-elsewhere="diagnoses"]')).toHaveCount(0);
  },
);
