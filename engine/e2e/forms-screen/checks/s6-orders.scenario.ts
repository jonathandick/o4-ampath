// Sprint 6 on the screen: ordering tests, and orders in a saved form, on POC Lab Order v1.3
// (specs/o4-forms-s6-amendment.md, S6-Oa, Ob, Oe to Oi, Ok and S6-Xb, as mended in its part 0a; the
// mockups S6 46 to 49). S6-Oh is the panel's own step, and this is its only check (section 20a, item
// 6; planted fault 15). Written by session 6E from those and sections 20 (item 3) and 20a of the
// design note alone; the screen's code is not read. The woman is made up.
import { expect, test, type Page } from '@playwright/test';
import {
  CARE_SETTING,
  CD4,
  CREATININE,
  LAB,
  NAMES,
  TESTS,
  TODAY,
  VIRAL_LOAD,
  action,
  addTest,
  announced,
  callOrder,
  chosen,
  chosenIds,
  labAnswer,
  order,
  removeOf,
  savedLab,
  sentEdit,
} from '../support/s6.js';
import {
  PIECE,
  axeProblems,
  calls,
  drawnIds,
  input,
  observationsAt,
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
const NEW: Setup = { ...TODAY, formText: LAB, names: NAMES };
const offered = (page: Page): Promise<string[]> =>
  input(page, 'order1')
    .locator('option')
    .evaluateAll((els) => els.map((e) => e.textContent.trim()));
/** Lab order's group "Test orders", which holds the tests and the other test. */
const GROUP = '__2GLnxDFsx';
const LABELS = TESTS.map((t) => t.label.trim());

check(
  's6-screen-group',
  'Part 5, step A0: a group that does not repeat is drawn as its questions, and is no box to write in itself: "Test ordered: Other (specify)" is on the page, filled and saved in its group; nothing else is recorded',
  async ({ page }) => {
    await open(page, NEW);
    await expect(input(page, 'otherOrder')).toHaveCount(1);
    await expect(input(page, GROUP)).toHaveCount(0);
    await expect(input(page, 'entryPointD')).toHaveCount(0);
    await typeInto(page, 'otherOrder', 'Vitamin B12');
    await action(page, 'save').click();
    await expect(panel(page)).toHaveAttribute('data-o4-form-state', 'saved');
    const plan = await sentPlan(page);
    expect(observationsAt(plan, 'otherOrder').map((o) => o.value)).toEqual(['Vitamin B12']);
    expect((plan?.['observations'] as { path: string }[]).map((o) => o.path)).toEqual([
      `o4-forms-${GROUP}`,
    ]);
  },
);

check(
  's6-screen-Oa',
  'S6-Oa: the drop-down offers "Add a test", then the form’s own tests in the form’s order, 39, Potassium once; one is chosen by keyboard, and the drop-down is back at its first option with the focus still on it (S6 46)',
  async ({ page }) => {
    await open(page, NEW);
    await expect(row(page, 'order1').locator('[data-o4-orders]')).toHaveCount(1);
    await expect(input(page, 'order1')).toHaveAccessibleName(/^Tests Ordered/);
    expect(LABELS).toHaveLength(39);
    expect(await offered(page)).toEqual(['Add a test', ...LABELS]);
    await input(page, 'provider').focus();
    await tabTo(page, input(page, 'order1'), 12);
    // The list opened, a name typed, Enter: how a native drop-down is used by keyboard.
    await page.keyboard.press('Space');
    await page.keyboard.type('Creatinine');
    await page.keyboard.press('Enter');
    expect(await chosenIds(page, 'order1')).toEqual([CREATININE]);
    await expect(input(page, 'order1')).toHaveValue('');
    await expect(input(page, 'order1')).toBeFocused();
    expect(await axeProblems(page)).toEqual([]);
  },
);

check(
  's6-screen-Ob',
  'S6-Ob: Viral load, then Creatinine: two rows in that order, each with "Remove"; neither is offered any more; the viral load’s question comes; one removed is offered again in its own place; the note says when they are ordered and in whose name (S6 46)',
  async ({ page }) => {
    await open(page, NEW);
    await addTest(page, VIRAL_LOAD);
    await addTest(page, CREATININE);
    expect(await chosenIds(page, 'order1')).toEqual([VIRAL_LOAD, CREATININE]);
    await expect(chosen(page, 'order1').locator('[data-o4-chosen-name]')).toHaveText([
      'Viral load',
      'Creatinine',
    ]);
    await expect(removeOf(page, 'order1', CREATININE)).toHaveAccessibleName('Remove Creatinine');
    expect(await offered(page)).toEqual([
      'Add a test',
      ...LABELS.filter((l) => l !== 'Viral load' && l !== 'Creatinine'),
    ]);
    expect(await drawnIds(page)).toContain('vljust');
    await expect(row(page, 'order1').locator('[data-o4-order-note]')).toHaveText(
      'Ordered when you save, in the name of the provider above.',
    );
    await expect(row(page, 'order1').locator('[data-o4-order-number]')).toHaveCount(0);
    await removeOf(page, 'order1', VIRAL_LOAD).click();
    expect(await offered(page)).toEqual([
      'Add a test',
      ...LABELS.filter((l) => l !== 'Creatinine'),
    ]);
    expect(await drawnIds(page)).not.toContain('vljust');
  },
);

check(
  's6-screen-Xb-tests',
  'S6-Xb as answered on 22 Dec 2026 (the cursor goes to the box that adds one): of two tests, the first removed by keyboard, then the other: each time the focus is on the drop-down that adds one; each is announced (planted fault 36)',
  async ({ page }) => {
    await open(page, NEW);
    await addTest(page, VIRAL_LOAD);
    await addTest(page, CREATININE);
    await removeOf(page, 'order1', VIRAL_LOAD).focus();
    await page.keyboard.press('Enter');
    await expect(input(page, 'order1')).toBeFocused();
    await expect(announced(page)).toHaveText('Viral load removed');
    await removeOf(page, 'order1', CREATININE).focus();
    await page.keyboard.press('Enter');
    await expect(input(page, 'order1')).toBeFocused();
    await expect(announced(page)).toHaveText('Creatinine removed');
  },
);

check(
  's6-screen-Oc',
  'S6-Oc: the provider changed to the second one, two tests and the viral load’s two answers, saved: one save; two orders in the name of the provider on the form, not of the one logged in; no observation for the question and no empty group (planted fault 13)',
  async ({ page }) => {
    await open(page, NEW);
    await input(page, 'provider').selectOption('provider-made-up-2');
    await addTest(page, VIRAL_LOAD);
    await addTest(page, CREATININE);
    await input(page, 'vljust').selectOption(labAnswer('vljust', 'Follow up VL'));
    await input(page, 'followupCategory').selectOption(labAnswer('followupCategory', 'Routine VL'));
    await action(page, 'save').click();
    await expect(panel(page)).toHaveAttribute('data-o4-form-state', 'saved');
    expect(await calls(page, 'createEncounter')).toHaveLength(1);
    const plan = await sentPlan(page);
    const planned = (concept: string) => ({
      question: 'order1',
      concept,
      type: 'testorder',
      careSetting: CARE_SETTING,
      orderer: 'provider-made-up-2',
    });
    expect(plan?.['orders']).toEqual([planned(VIRAL_LOAD), planned(CREATININE)]);
    expect((plan?.['observations'] as { path: string }[]).map((o) => o.path)).toEqual([
      'o4-forms-vljust',
      'o4-forms-followupCategory',
    ]);
  },
);

// ---- Tests already ordered.

const VL = order(VIRAL_LOAD, 'ORD-336');
const CREAT = order(CREATININE, 'ORD-335');
const BEGUN = 'Begun by the laboratory';
const saved = savedLab([VL, CREAT]);
const edit = (more: Setup = {}): Setup => ({ ...NEW, encounterUuid: saved.uuid, saved, ...more });
const openEdit = (page: Page, setup: Setup = edit()) => open(page, setup, 'editOpen');

check(
  's6-screen-Oe',
  'S6-Oe: opened to edit: both tests with their order numbers and "Remove"; the notes written and saved: the edit has no order in it (S6 47; planted fault 2)',
  async ({ page }) => {
    await openEdit(page);
    expect((await chosenIds(page, 'order1')).sort()).toEqual([VIRAL_LOAD, CREATININE].sort());
    for (const [concept, number] of [
      [VIRAL_LOAD, 'ORD-336'],
      [CREATININE, 'ORD-335'],
    ] as const) {
      await expect(chosen(page, 'order1', concept).locator('[data-o4-order-number]')).toContainText(
        number,
      );
      await expect(removeOf(page, 'order1', concept)).toHaveCount(1);
    }
    await expect(page.locator('[data-o4-begun]')).toHaveCount(0);
    await typeInto(page, 'assNote', 'Sample handed in at reception');
    await action(page, 'save').click();
    await expect.poll(async () => (await calls(page, 'editEncounter')).length).toBe(1);
    expect(await sentEdit(page)).not.toHaveProperty('orders');
  },
);

check(
  's6-screen-Of',
  'S6-Of: Creatinine removed, CD4 added, the CD4’s question answered: the saved encounter is read again, after Save and before the edit is sent; then one edit that strikes out the one order and adds the other; the viral load is not in it (S6 48; planted fault 15)',
  async ({ page }) => {
    await openEdit(page);
    await removeOf(page, 'order1', CREATININE).click();
    await addTest(page, CD4);
    await input(page, 'cd4just').selectOption(labAnswer('cd4just', 'Baseline for new client'));
    const before = (await calls(page, 'readEncounter')).length;
    await action(page, 'save').click();
    await expect.poll(async () => (await calls(page, 'editEncounter')).length).toBe(1);
    const order_ = await callOrder(page, 'readEncounter', 'editEncounter');
    expect(order_.indexOf('editEncounter')).toBeGreaterThan(before);
    expect((await sentEdit(page))['orders']).toEqual({
      void: [{ uuid: 'order-ORD-335', concept: CREATININE }],
      add: [
        {
          question: 'order1',
          concept: CD4,
          type: 'testorder',
          careSetting: CARE_SETTING,
          orderer: 'provider-made-up-1',
        },
      ],
    });
  },
);

check(
  's6-screen-Og',
  'S6-Og: the laboratory has begun the viral load: its row says so, with its number, and has no "Remove"; the creatinine’s has one; axe clean (S6 47; planted fault 14)',
  async ({ page }) => {
    await openEdit(page, edit({ saved: savedLab([order(VIRAL_LOAD, 'ORD-336', true), CREAT]) }));
    const vl = chosen(page, 'order1', VIRAL_LOAD);
    await expect(vl.locator('[data-o4-begun]')).toHaveText(BEGUN);
    await expect(vl.locator('[data-o4-order-number]')).toContainText('ORD-336');
    await expect(removeOf(page, 'order1', VIRAL_LOAD)).toHaveCount(0);
    await expect(chosen(page, 'order1', CREATININE).locator('[data-o4-begun]')).toHaveCount(0);
    await expect(removeOf(page, 'order1', CREATININE)).toHaveCount(1);
    expect(await axeProblems(page)).toEqual([]);
  },
);

check(
  's6-screen-Oh',
  'S6-Oh: Creatinine removed; the laboratory begins it before Save: O4 reads the encounter again and sends nothing; the state is `saveHeld`; the row is back, begun, with the reason; the other change is still there; axe clean (S6 49; planted faults 14 and 15)',
  async ({ page }) => {
    await openEdit(page);
    await typeInto(page, 'assNote', 'Sample handed in at reception');
    await removeOf(page, 'order1', CREATININE).click();
    await expect(chosen(page, 'order1', CREATININE)).toHaveCount(0);
    const before = (await calls(page, 'readEncounter')).length;
    await page.evaluate(
      (now) => {
        window.__o4.setup.saved = now;
      },
      savedLab([VL, order(CREATININE, 'ORD-335', true)]),
    );
    await action(page, 'save').click();
    await expect(panel(page)).toHaveAttribute('data-o4-form-state', 'saveHeld');
    expect((await calls(page, 'readEncounter')).length).toBeGreaterThan(before);
    expect(await calls(page, 'editEncounter')).toEqual([]);
    const back = chosen(page, 'order1', CREATININE);
    await expect(back.locator('[data-o4-begun]')).toHaveText(BEGUN);
    await expect(removeOf(page, 'order1', CREATININE)).toHaveCount(0);
    await expect(row(page, 'order1')).toContainText(
      'Creatinine has been begun by the laboratory and cannot be removed here. Speak to the laboratory.',
    );
    await expect(input(page, 'assNote')).toHaveValue('Sample handed in at reception');
    expect(await axeProblems(page)).toEqual([]);
  },
);

check(
  's6-screen-Oh-other',
  'S6-Oh, S6-Og: the laboratory begins the viral load, which nobody removed, while the creatinine is removed: the second look stops nothing; the creatinine alone is struck out',
  async ({ page }) => {
    await openEdit(page);
    await removeOf(page, 'order1', CREATININE).click();
    await page.evaluate(
      (now) => {
        window.__o4.setup.saved = now;
      },
      savedLab([order(VIRAL_LOAD, 'ORD-336', true), CREAT]),
    );
    await action(page, 'save').click();
    await expect.poll(async () => (await calls(page, 'editEncounter')).length).toBe(1);
    expect((await sentEdit(page))['orders']).toEqual({
      void: [{ uuid: 'order-ORD-335', concept: CREATININE }],
      add: [],
    });
  },
);

check(
  's6-screen-Oi',
  'S6-Oi: an order placed elsewhere, for a test the form does not list, is not in the question; the creatinine removed: it alone is struck out (S6 47; planted fault 10)',
  async ({ page }) => {
    const elsewhere = order('12AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA', 'ORD-340'); // CIEL 12, X-ray, chest
    await openEdit(page, edit({ saved: savedLab([VL, CREAT, elsewhere]) }));
    await expect(chosen(page, 'order1')).toHaveCount(2);
    await removeOf(page, 'order1', CREATININE).click();
    await action(page, 'save').click();
    await expect.poll(async () => (await calls(page, 'editEncounter')).length).toBe(1);
    expect((await sentEdit(page))['orders']).toEqual({
      void: [{ uuid: 'order-ORD-335', concept: CREATININE }],
      add: [],
    });
  },
);

check(
  's6-screen-Ok',
  'S6-Ok: the visit’s date changed in an edit of a form with tests: the words before sending add that tests already ordered keep their own date; confirmed, no order is in the edit (S4 21)',
  async ({ page }) => {
    await openEdit(page, edit({ visitStartDatetime: '2026-12-20T07:00:00.000+0000' }));
    await expect(chosen(page, 'order1')).toHaveCount(2);
    await input(page, 'encDate').fill('2026-12-21');
    await input(page, 'encDate').blur();
    await action(page, 'save').click();
    await expect(panel(page)).toHaveAttribute('data-o4-form-state', 'confirmDateOrLocation');
    await expect(panel(page)).toContainText('Tests already ordered keep their own date.');
    expect(await calls(page, 'editEncounter')).toEqual([]);
    await action(page, 'confirm').click();
    await expect.poll(async () => (await calls(page, 'editEncounter')).length).toBe(1);
    expect(await sentEdit(page)).not.toHaveProperty('orders');
  },
);
