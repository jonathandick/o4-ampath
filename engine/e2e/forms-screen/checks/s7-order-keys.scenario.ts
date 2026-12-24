// The list "Add a test" by keyboard, as a hand uses it, on POC Lab Order v1.3 (sprint 7, session 7K).
// From Review 6, item 8 (the design note, section 20d), sprint 6's amendment
// (specs/o4-forms-s6-amendment.md, S6-Oa, S6-Ob, S6-Of and part 5's case B) with its mockups S6 46
// to 48, section 21a's rulings (D and E), and the cause sitting 7X found, in the words the
// coordinating session passed on. The screen's code is not read. The people are made up.
//
// Not held, because nothing written says: what Tab does on an open list (today it orders the test it
// stands on, as Chromium does with any drop-down); a click on a test in the open list, which this
// suite cannot reach.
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
  calls,
  drawnIds,
  input,
  open,
  panel,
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
/** A test of the form's list, by its name. */
const testNamed = (name: string): string => {
  const found = TESTS.find((t) => t.label.trim() === name);
  if (!found) throw new Error(`the form lists no "${name}"`);
  return found.concept;
};
const HPV = testNamed('HPV');
const DNA_PCR = testNamed('HIV DNA PCR');

// ---- A hand on a keyboard: a key held a moment, a pause after it. The screen moves the focus a
// moment after a change, so a press with no pause is not what a nurse does.

async function key(page: Page, name: string): Promise<void> {
  await page.keyboard.press(name, { delay: 60 });
  await page.waitForTimeout(300);
}
async function letters(page: Page, words: string): Promise<void> {
  await page.keyboard.type(words, { delay: 90 });
  await page.waitForTimeout(300);
}
/** Longer than a browser remembers the letters typed on a list (a second), so a new name is new. */
const pause = (page: Page): Promise<void> => page.waitForTimeout(1_300);
/** To "Add a test" by Tab, from the question above it. */
async function toTheList(page: Page): Promise<void> {
  await input(page, 'provider').focus();
  await tabTo(page, input(page, 'order1'), 12);
}

check(
  's7-screen-list-arrow',
  'Review 6, item 8 (1): on "Add a test", reached by Tab and not opened, the down arrow orders nothing, once or twice; left by Tab it has ordered nothing, and the save has no order in it; Enter after the arrow orders one test, and one only',
  async ({ page }) => {
    await open(page, NEW);
    await toTheList(page);
    const before = await drawnIds(page);
    await key(page, 'ArrowDown');
    expect(await chosenIds(page, 'order1'), 'one press').toEqual([]);
    await key(page, 'ArrowDown');
    expect(await chosenIds(page, 'order1'), 'two presses').toEqual([]);
    expect(await drawnIds(page), 'no question of a test nobody chose').toEqual(before);
    // Escape first: if the arrow opened the list, it is closed with nothing chosen.
    await key(page, 'Escape');
    await key(page, 'Tab');
    expect(await chosenIds(page, 'order1'), 'left by Tab').toEqual([]);
    await typeInto(page, 'assNote', 'Synthetic note');
    await action(page, 'save').click();
    await expect(panel(page)).toHaveAttribute('data-o4-form-state', 'saved');
    expect(await sentPlan(page)).not.toHaveProperty('orders');

    // Again, and chosen with Enter. Which test two presses reach is one of the first two: a list
    // the first press opens is one behind a list that stays closed.
    const again = await page.context().newPage();
    await open(again, NEW);
    await toTheList(again);
    await key(again, 'ArrowDown');
    await key(again, 'ArrowDown');
    await key(again, 'Enter');
    const got = await chosenIds(again, 'order1');
    expect(got).toHaveLength(1);
    expect([VIRAL_LOAD, CD4]).toContain(got[0]);
  },
);

check(
  's7-screen-list-typed',
  'Review 6, item 8 (1): on "Add a test", reached by Tab and not opened, a test’s name typed orders nothing until Enter, and then that test and no other: "Creatinine" is not also CD4, "CD4" not also "CD4 %", "HPV" not also the DNA PCR',
  async ({ page }) => {
    await open(page, NEW);
    await toTheList(page);
    const so: string[] = [];
    for (const name of ['Creatinine', 'CD4', 'HPV']) {
      await letters(page, name);
      expect(await chosenIds(page, 'order1'), `"${name}" typed, not yet chosen`).toEqual(so);
      await key(page, 'Enter');
      so.push(testNamed(name));
      expect(await chosenIds(page, 'order1'), `"${name}", then Enter`).toEqual(so);
      await expect(input(page, 'order1')).toBeFocused();
      await pause(page);
    }
  },
);

check(
  's7-screen-list-escape',
  'Review 6, item 8 (1): "Add a test" opened with Space, moved through with the down arrow and closed again with Escape: nothing is ordered; opened again, a name typed and Enter: that test and no other',
  async ({ page }) => {
    await open(page, NEW);
    await toTheList(page);
    await key(page, 'Space');
    await key(page, 'ArrowDown');
    await key(page, 'Escape');
    expect(await chosenIds(page, 'order1'), 'closed with Escape').toEqual([]);
    await pause(page);
    await key(page, 'Space');
    await letters(page, 'Creatinine');
    await key(page, 'Enter');
    expect(await chosenIds(page, 'order1'), '"Creatinine", then Enter').toEqual([CREATININE]);
  },
);

/** Every answer of an HPV test's form as case B has it, with what its box must hold. */
const TYPED: Record<string, string> = {
  hpventrypoint: labAnswer('hpventrypoint', 'Other'),
  hpvorder: 'Outreach camp',
  hivstatus: labAnswer('hivstatus', 'Non-Reactive'),
  screentype: labAnswer('screentype', 'Initial screening'),
  collecttype: labAnswer('collecttype', 'Self collected'),
  collectdate: '2026-12-22',
  otherOrder: 'Vitamin B12',
  assNote: 'Sample handed in at reception',
};
const ENTRY = ['hpventrypoint', 'hpvorder'];
async function answerHpv(page: Page): Promise<void> {
  await addTest(page, HPV);
  for (const id of ['hpventrypoint', 'hivstatus', 'screentype', 'collecttype'])
    await input(page, id).selectOption(TYPED[id] ?? '');
  for (const id of ['hpvorder', 'otherOrder', 'assNote']) await typeInto(page, id, TYPED[id] ?? '');
  await input(page, 'collectdate').fill(TYPED['collectdate'] ?? '');
  await input(page, 'collectdate').blur();
}
async function holds(page: Page, ids: string[], when: string): Promise<void> {
  for (const id of ids)
    await expect(input(page, id), `${id}, ${when}`).toHaveValue(TYPED[id] ?? '');
}

check(
  's7-screen-add-keeps',
  'Review 6, item 8 (3): an HPV test with every question answered; the DNA PCR added by typing its name on the closed list, and Enter: that test and no other, and every answer is still there, the entry point and its text by name (the form asks for them of both tests); a viral load added the same way: every answer the form still asks for is there',
  async ({ page }) => {
    await open(page, NEW);
    await answerHpv(page);
    const all = Object.keys(TYPED);
    await holds(page, all, 'before');
    await toTheList(page);
    await letters(page, 'HIV DNA PCR');
    await key(page, 'Enter');
    expect(await chosenIds(page, 'order1')).toEqual([HPV, DNA_PCR]);
    await holds(page, all, 'the DNA PCR added');
    await pause(page);
    await letters(page, 'Viral load');
    await key(page, 'Enter');
    expect(await chosenIds(page, 'order1')).toEqual([HPV, DNA_PCR, VIRAL_LOAD]);
    // The entry point goes by the form's own rule (the amendment's part 5, step B3).
    await holds(
      page,
      all.filter((id) => !ENTRY.includes(id)),
      'the viral load added',
    );
  },
);

check(
  's7-screen-hidden-answer-said',
  'Section 21a, E: an HPV test’s entry point and its text answered, a viral load added: the form’s own rule takes the two away (part 5, step B3), and above Save one line for each, in a status, says it is no longer asked and will not be saved; nothing is said of an answer that stays; at the next change the lines go, and a question that went unanswered has none',
  async ({ page }) => {
    await open(page, NEW);
    const said = page.locator('[data-o4-said="hidden-answer"]').filter({ hasText: /\S/ });
    await answerHpv(page);
    await expect(said).toHaveCount(0);
    await addTest(page, VIRAL_LOAD);
    expect(await drawnIds(page)).not.toContain('hpventrypoint');
    await expect(said).toHaveCount(2);
    // The form's labels end in a colon; with it or without it.
    for (const label of ['Entry point', 'Other specify, freetext'])
      await expect(
        said.filter({
          hasText: new RegExp(
            `^\\s*${label}:? is no longer asked\\. What you entered there will not be saved\\.\\s*$`,
          ),
        }),
        label,
      ).toHaveCount(1);
    for (const line of await said.all()) {
      await expect(line).toHaveAttribute('role', 'status');
      expect(
        await line.evaluate((el) => {
          const save = document.querySelector('[data-o4-action="save"]');
          return save
            ? (el.compareDocumentPosition(save) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0
            : false;
        }),
        'above Save',
      ).toBe(true);
    }
    // The next change; the viral load's own question goes with it, and nobody had answered it.
    await removeOf(page, 'order1', VIRAL_LOAD).click();
    expect(await drawnIds(page)).not.toContain('vljust');
    await expect(said).toHaveCount(0);
  },
);

// ---- Two tests already ordered. The server gives them back in either order (sitting 7X).

const VL = order(VIRAL_LOAD, 'ORD-336');
const CREAT = order(CREATININE, 'ORD-335');
const BOTH_WAYS = [
  ['the viral load first', [VL, CREAT]],
  ['the creatinine first', [CREAT, VL]],
] as const;
async function openEdit(page: Page, orders: readonly (typeof VL)[]): Promise<Page> {
  // A page of its own for each, so that each opens the form afresh.
  const fresh = await page.context().newPage();
  const saved = savedLab([...orders]);
  await open(fresh, { ...NEW, encounterUuid: saved.uuid, saved }, 'editOpen');
  return fresh;
}

check(
  's7-screen-held-in-list-order',
  '7X (a), as section 21a, "D1, revisited", rules it: two orders opened to edit, given by the server in the one order and in the other: both times the rows are in the order of the form’s own list, the viral load above the creatinine',
  async ({ page }) => {
    for (const [which, orders] of BOTH_WAYS) {
      const fresh = await openEdit(page, orders);
      await expect(chosen(fresh, 'order1')).toHaveCount(2);
      expect(await chosenIds(fresh, 'order1'), `given ${which}`).toEqual([VIRAL_LOAD, CREATININE]);
    }
  },
);

for (const [which, orders] of BOTH_WAYS)
  check(
    `s7-screen-remove-one-${orders[0] === VL ? 'vl' : 'creatinine'}-first`,
    `7X, half 2, the server giving ${which}: by keyboard alone, Space on the creatinine’s "Remove": the focus is on "Add a test" (the owner, 22 Dec 2026) and the removal is announced; Space again removes nothing; "CD4" typed and Enter adds CD4 only; its question answered, Save: the edit strikes out the creatinine’s order only and adds CD4 only`,
    async ({ page }) => {
      const fresh = await openEdit(page, orders);
      await input(fresh, 'provider').focus();
      await tabTo(fresh, removeOf(fresh, 'order1', CREATININE), 12);
      await key(fresh, 'Space');
      expect(await chosenIds(fresh, 'order1')).toEqual([VIRAL_LOAD]);
      await expect(input(fresh, 'order1')).toBeFocused();
      await expect(announced(fresh)).toHaveText('Creatinine removed');
      await key(fresh, 'Space');
      expect(await chosenIds(fresh, 'order1'), 'Space again').toEqual([VIRAL_LOAD]);
      await letters(fresh, 'CD4');
      await key(fresh, 'Enter');
      expect(await chosenIds(fresh, 'order1')).toEqual([VIRAL_LOAD, CD4]);
      await tabTo(fresh, input(fresh, 'cd4just'));
      await letters(fresh, 'Baseline');
      await expect(input(fresh, 'cd4just')).toHaveValue(
        labAnswer('cd4just', 'Baseline for new client'),
      );
      await tabTo(fresh, action(fresh, 'save'));
      await key(fresh, 'Space');
      await expect.poll(async () => (await calls(fresh, 'editEncounter')).length).toBe(1);
      expect((await sentEdit(fresh))['orders']).toEqual({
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
