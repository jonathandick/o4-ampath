// The third form, POC Lab Order v1.3, in O3's chart on the Docker backend: cases A and B step by
// step (specs/o4-forms-s6-amendment.md, part 5, and S6-Oa to S6-Oj, as mended in its part 0a; the
// mockups S6 46 to 49 and 63). The counts of questions are part 5's, without the form's two groups.
// Written by session 6E from those and sections 20 (item 3) and 20a of the design note alone; the
// screen's code is not read. Both women are made up, and removed. A picture is kept of each state.
import { expect, test, type Page } from '@playwright/test';
import { listed } from '../../forms/support/backend.js';
import { CD4, CREATININE, HPV, VIRAL_LOAD, choice, labJson } from '../../forms/support/s6.js';
import { addTest, chosen, chosenIds, removeOf } from '../../forms-screen/support/s6.js';
import { dayFrom, openNewestEncounter, typeDate } from '../support/s5.js';
import {
  GROUPS,
  drawn,
  heldOrders,
  laboratoryBegins,
  laboratoryList,
  newest,
  openSix,
  orderOf,
  withWoman,
  writesOf,
} from '../support/s6.js';
import {
  PIECE,
  action,
  axeProblems,
  banner,
  browserDay,
  encountersOf,
  expectState,
  input,
  login,
  panel,
  picture,
  row,
  setAnswer,
  titled,
} from '../support/site.js';

test.beforeEach(async ({ context }) => {
  await login(context);
});

const answer = (id: string, label: string): string => choice(labJson, id, label);
const refused = (page: Page, id: string) => row(page, id).locator('[data-o4-refusal]');
const gone = (page: Page) => expect(panel(page)).toHaveCount(0, { timeout: 15_000 });
/** The answers held, by question, without the two groups. */
async function answers(patient: string): Promise<string[]> {
  const { obs } = await listed(await newest(patient));
  return obs
    .map((o) => (o.path ?? '').replace(/^o4-forms-/, ''))
    .filter((id) => !GROUPS.includes(id))
    .sort();
}
async function save(page: Page, state: string): Promise<void> {
  await action(page, 'save').click();
  await expectState(page, state);
}

/** A0 to A5: the form filled and saved, with what each step must show. */
async function saveCaseA(page: Page, patient: string, looks = true): Promise<void> {
  await openSix(page, patient, 'lab');
  if (looks) expect(await drawn(page)).toHaveLength(6); // A0
  await addTest(page, VIRAL_LOAD); // A1
  if (looks) {
    expect(await drawn(page)).toHaveLength(7);
    expect(await drawn(page)).toContain('vljust');
  }
  await addTest(page, CREATININE); // A2
  if (looks) {
    expect(await drawn(page)).toHaveLength(7);
    await picture(page, 'S6-46-tests-chosen');
    const writes = writesOf(page);
    await save(page, 'saveHeld'); // A3
    await expect(refused(page, 'vljust')).toContainText('Viral load required.');
    expect(writes).toEqual([]);
  }
  await setAnswer(page, 'vljust', answer('vljust', 'Follow up VL')); // A4
  await setAnswer(page, 'followupCategory', answer('followupCategory', 'Routine VL'));
  if (looks) {
    expect(await drawn(page)).toHaveLength(8);
    await expect(page.locator('[data-o4-refusal]')).toHaveCount(0);
  }
  await save(page, 'saved'); // A5
}

test(
  titled(
    's6-browser-case-A-new',
    'Case A, steps A0 to A5, S6-Ob, S6-Oc, S6-We: 6 questions; a viral load: 7; a creatinine: 7; Save held for the viral load’s reason and nothing sent; two answers: 8 and nothing refused; saved with one write: 2 orders, 2 answers, no group; the laboratory’s list has both; the banner names them (S6 46, S6 63)',
  ),
  PIECE,
  async ({ page }) => {
    await withWoman('A', async (made) => {
      const writes = writesOf(page);
      await saveCaseA(page, made.patient);
      await expect(banner(page)).toContainText('2 tests ordered: Viral load, Creatinine.');
      await picture(page, 'S6-63-saved-case-A');
      expect(writes.map((w) => w.to)).toEqual(['encounter']);
      expect(await encountersOf(made.patient)).toHaveLength(1);
      const orders = await heldOrders(made.patient);
      expect(orders.map((o) => o.concept).sort()).toEqual([VIRAL_LOAD, CREATININE].sort());
      const { obs } = await listed(await newest(made.patient));
      expect(obs.map((o) => o.path).sort()).toEqual([
        'o4-forms-followupCategory',
        'o4-forms-vljust',
      ]);
      expect(await laboratoryList(made.patient)).toEqual([VIRAL_LOAD, CREATININE].sort());
    });
  },
);

test(
  titled(
    's6-browser-case-A-edit',
    'Case A, steps A6 to A8, S6-Oe, S6-Of: opened to edit, both tests with their numbers; saved with no change: "Nothing changed", no write; the creatinine removed and a CD4 added: 9 questions, its reason required; saved with one write: the creatinine struck out, the CD4 ordered, the viral load the same order; 3 answers; the laboratory’s list is the viral load and the CD4 (S6 47, S6 48)',
  ),
  PIECE,
  async ({ page }) => {
    await withWoman('A', async (made) => {
      await saveCaseA(page, made.patient, false);
      await gone(page);
      const before = await heldOrders(made.patient);
      await openNewestEncounter(page, made.patient); // A6
      expect((await chosenIds(page, 'order1')).sort()).toEqual([VIRAL_LOAD, CREATININE].sort());
      for (const o of before)
        await expect(
          chosen(page, 'order1', o.concept).locator('[data-o4-order-number]'),
        ).toContainText(o.number);
      expect(await axeProblems(page)).toEqual([]);
      const writes = writesOf(page);
      await save(page, 'nothingChanged');
      expect(writes).toEqual([]);
      await openNewestEncounter(page, made.patient);
      await removeOf(page, 'order1', CREATININE).click(); // A7
      await addTest(page, CD4);
      expect(await drawn(page)).toHaveLength(9);
      await save(page, 'saveHeld');
      await expect(refused(page, 'cd4just')).toBeVisible();
      expect(writes).toEqual([]);
      await setAnswer(page, 'cd4just', answer('cd4just', 'Baseline for new client')); // A8
      await picture(page, 'S6-48-removed-and-added');
      await save(page, 'editSaved');
      expect(writes.map((w) => w.to)).toEqual(['encounter']);
      const after = await heldOrders(made.patient);
      expect(after.map((o) => o.concept).sort()).toEqual([VIRAL_LOAD, CD4].sort());
      expect(orderOf(after, VIRAL_LOAD)).toEqual(orderOf(before, VIRAL_LOAD));
      expect(await answers(made.patient)).toEqual(['cd4just', 'followupCategory', 'vljust']);
      expect(await laboratoryList(made.patient)).toEqual([VIRAL_LOAD, CD4].sort());
    });
  },
);

test(
  titled(
    's6-browser-Oh',
    'S6-Oh, on case A: the creatinine removed in an edit; the laboratory begins it before Save: held, no write; the row is back with its reason; both orders are on the server as they were (S6 49; planted faults 14 and 15)',
  ),
  PIECE,
  async ({ page }) => {
    await withWoman('A', async (made) => {
      await saveCaseA(page, made.patient, false);
      await gone(page);
      const before = await heldOrders(made.patient);
      await openNewestEncounter(page, made.patient);
      await removeOf(page, 'order1', CREATININE).click();
      await laboratoryBegins(orderOf(before, CREATININE).uuid);
      const writes = writesOf(page);
      await save(page, 'saveHeld');
      expect(writes).toEqual([]);
      const back = chosen(page, 'order1', CREATININE);
      await expect(back.locator('[data-o4-begun]')).toHaveText('Begun by the laboratory');
      await expect(removeOf(page, 'order1', CREATININE)).toHaveCount(0);
      await expect(row(page, 'order1')).toContainText('Speak to the laboratory.');
      await picture(page, 'S6-49-begun-meanwhile');
      expect(await heldOrders(made.patient)).toEqual(before);
    });
  },
);

test(
  titled(
    's6-browser-case-B',
    'Case B, steps B1 to B7: an HPV test: 11 questions; "Other" and its text: 12; a viral load added: the entry point and its text go, 11; removed: the entry point is back, empty and required, 11; a collection date of tomorrow is refused in the form’s words; saved: 1 order and 8 answers, 3 of them in the two groups; the laboratory begins it: no "Remove"; the note changed: 1 answer changed, the same order (S6 47)',
  ),
  PIECE,
  async ({ page }) => {
    await withWoman('B', async (made) => {
      const entry = async (): Promise<void> => {
        await setAnswer(page, 'hpventrypoint', answer('hpventrypoint', 'Other'));
        await setAnswer(page, 'hpvorder', 'Outreach camp');
      };
      await openSix(page, made.patient, 'lab');
      const today = await browserDay(page);
      await addTest(page, HPV); // B1
      expect(await drawn(page)).toHaveLength(11);
      expect(await drawn(page)).toEqual(
        expect.arrayContaining([
          'hpventrypoint',
          'hivstatus',
          'screentype',
          'collecttype',
          'collectdate',
        ]),
      );
      await entry(); // B2
      expect(await drawn(page)).toHaveLength(12);
      await addTest(page, VIRAL_LOAD); // B3
      expect(await drawn(page)).toHaveLength(11);
      expect(await drawn(page)).not.toContain('hpventrypoint');
      expect(await drawn(page)).toContain('vljust');
      await removeOf(page, 'order1', VIRAL_LOAD).click(); // B4
      expect(await drawn(page)).toHaveLength(11);
      await expect(input(page, 'hpventrypoint')).toHaveValue('');
      const writes = writesOf(page);
      await save(page, 'saveHeld');
      await expect(refused(page, 'hpventrypoint')).toBeVisible();
      await entry(); // B5
      await setAnswer(page, 'hivstatus', answer('hivstatus', 'Non-Reactive'));
      await setAnswer(page, 'screentype', answer('screentype', 'Initial screening'));
      await setAnswer(page, 'collecttype', answer('collecttype', 'Self collected'));
      await typeDate(page, 'collectdate', dayFrom(today, 1));
      await save(page, 'saveHeld');
      await expect(refused(page, 'collectdate')).toContainText(
        'Date should be before the encounter date.',
      );
      expect(writes).toEqual([]);
      await typeDate(page, 'collectdate', today); // B6
      await setAnswer(page, 'otherOrder', 'Vitamin B12');
      await setAnswer(page, 'assNote', 'Sample handed in at reception');
      await save(page, 'saved');
      expect(writes.map((w) => w.to)).toEqual(['encounter']);
      await gone(page);
      const before = await heldOrders(made.patient);
      expect(before.map((o) => o.concept)).toEqual([HPV]);
      const eight = [
        'assNote',
        'collectdate',
        'collecttype',
        'hivstatus',
        'hpventrypoint',
        'hpvorder',
        'otherOrder',
        'screentype',
      ];
      expect(await answers(made.patient)).toEqual(eight);
      await laboratoryBegins(orderOf(before, HPV).uuid); // B7
      await openNewestEncounter(page, made.patient);
      await expect(chosen(page, 'order1', HPV).locator('[data-o4-begun]')).toHaveText(
        'Begun by the laboratory',
      );
      await expect(removeOf(page, 'order1', HPV)).toHaveCount(0);
      await picture(page, 'S6-47-begun');
      await setAnswer(page, 'assNote', 'Sample sent on');
      await save(page, 'editSaved');
      await expect(banner(page)).toContainText(/1 answer changed/);
      expect(await heldOrders(made.patient)).toEqual(before);
      expect(await answers(made.patient)).toEqual(eight);
    });
  },
);
