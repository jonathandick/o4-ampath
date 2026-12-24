// Sprint 8 on the screen: "Prescribe drug" opens O3's order panel (specs/o4-forms-s8-amendment.md,
// rows S8-Pa to Pg; the mockups S8 93 and 94). Written from those and section 22 (items 3 and 6) of
// the design note alone; the screen's code is not read. O3's panel is not here:
// the page's made-up `openPanel` stands for it, and takes the form's place as O3's does. The panel
// itself, and an order signed in it, are the browser suite's. Every person is made up.
import { expect, test, type Page } from '@playwright/test';
import { onePage } from '../support/made-up.js';
import {
  PATIENT_C,
  answer,
  conceptOf,
  give,
  heldNow,
  lifted,
  openSaved,
  save,
  sentObs,
  seven,
  state,
  v21,
} from '../support/s7.js';
import { DRUG_PANEL, LAUNCHER, LINE, launcher, prescribe } from '../support/s8.js';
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

const OPENED = [DRUG_PANEL, { patient: 'patient-made-up-1', visit: 'visit-made-up-1' }];
const opened = async (page: Page): Promise<unknown[][]> =>
  (await calls(page, 'openPanel')).map((e) => e.args);
const release = (page: Page): Promise<void> =>
  page.evaluate(() => {
    window.__o4Release('openPanel');
  });
/** A number that need not be answered, and v2.1's own button. */
const SMALL = onePage('prescribe', [lifted('muac'), launcher(LAUNCHER, DRUG_PANEL)]);
/** The button is off, and neither a click nor a key opens anything. */
async function off(page: Page, line: RegExp, id = LAUNCHER): Promise<void> {
  const button = prescribe(page, id);
  await expect(button).toBeDisabled();
  await expect(row(page, id)).toContainText(line);
  await expect(row(page, id)).not.toContainText(LINE.opens);
  await button.click({ force: true });
  await button.focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  await page.waitForTimeout(200);
  expect(await opened(page)).toEqual([]);
}

check(
  's8-screen-Pa',
  'S8-Pa: v2.1 for a man of 52 with hypertension, in an open visit: under "Prescribe drug:" a line says what the button does before it is pressed; pressed, the panel the form names is asked for once, for this patient and this visit, and nothing is asked for before; axe clean (S8 93; planted fault 37)',
  async ({ page }) => {
    await open(page, v21(PATIENT_C.sex, PATIENT_C.born));
    await give(page, 'comorbidIllness', [answer('comorbidIllness', 'Hypertension')]);
    await expect(prescribe(page)).toHaveText('Prescribe Drug');
    await expect(prescribe(page)).toBeEnabled();
    await expect(row(page, LAUNCHER)).toContainText(LINE.opens);
    expect(await axeProblems(page)).toEqual([]);
    expect(await opened(page)).toEqual([]);
    await prescribe(page).click();
    await expect.poll(() => opened(page)).toEqual([OPENED]);
  },
);

check(
  's8-screen-Pa-each',
  'S8-Pa, Q15: three buttons on one form, for the order basket, a drug and a test: each opens the panel its own question names and no other (S8 93; planted fault 37)',
  async ({ page }) => {
    const names = ['order-basket', 'add-drug-order', 'add-lab-order'];
    const buttons = names.map((name, i) => launcher(`button${String(i)}`, name));
    await open(page, seven(onePage('three buttons', buttons)));
    for (const i of [2, 0, 1]) {
      await expect(row(page, `button${String(i)}`)).toContainText(LINE.opens);
      await prescribe(page, `button${String(i)}`).click();
      await expect(prescribe(page, `button${String(i)}`)).toBeVisible();
    }
    expect((await opened(page)).map(([name]) => name)).toEqual([
      'add-lab-order',
      'order-basket',
      'add-drug-order',
    ]);
  },
);

check(
  's8-screen-Pb',
  'S8-Pb: v2.1 with a number, a choice, a tick and a date given, the button pressed: while the panel is open the form is not closed, saved or marked as having nothing unsaved; the panel closed, the form is back by itself, open, with every answer as it was (S8 93; planted fault 37)',
  async ({ page }) => {
    await open(page, { ...v21(PATIENT_C.sex, PATIENT_C.born), hold: ['openPanel'] });
    await typeInto(page, 'muac', '250');
    await give(page, 'physical', answer('physical', 'No'));
    await give(page, 'comorbidIllness', [answer('comorbidIllness', 'Hypertension')]);
    await give(page, 'rtc', '2027-01-08');
    // Every input as it stands, by its id: what is typed, and what is ticked or chosen.
    const held = () =>
      panel(page)
        .locator('input, select, textarea')
        .evaluateAll((all) =>
          all.map((e) => {
            const at = e as HTMLInputElement;
            return `${at.id}|${at.dataset['o4Answer'] ?? ''}: ${at.value} ${String(at.checked)}`;
          }),
        );
    const before = await held();
    expect(before.filter((l) => l.includes(': 250 '))).toHaveLength(1);
    await prescribe(page).click();
    await expect.poll(() => opened(page)).toEqual([OPENED]);
    await expect(panel(page)).toBeHidden();
    await release(page);
    await expect(panel(page)).toBeVisible();
    await state(page, 'open');
    expect(await held()).toEqual(before);
    await expect(input(page, 'muac')).toHaveValue('250');
    await expect(input(page, 'rtc')).toHaveValue('2027-01-08');
    expect((await calls(page, 'setHasUnsavedChanges')).at(-1)?.args).toEqual([true]);
    for (const name of [
      'closeWorkspace',
      'closeWorkspaceWithSavedChanges',
      'handlePostResponse',
      'createEncounter',
      'editEncounter',
    ])
      expect(await calls(page, name), name).toEqual([]);
  },
);

check(
  's8-screen-Pc',
  'S8-Pc: an answer given, the panel opened and closed, and the form saved: the request holds the one answer and no order, and "answers recorded" counts one; the form is saved once, by Save alone (planted fault 38)',
  async ({ page }) => {
    await open(page, seven(SMALL));
    await typeInto(page, 'muac', '250');
    await prescribe(page).click();
    await expect.poll(() => opened(page)).toEqual([OPENED]);
    await expect(prescribe(page)).toBeVisible();
    expect(await calls(page, 'createEncounter')).toEqual([]);
    await save(page);
    await state(page, 'saved');
    expect(await calls(page, 'createEncounter')).toHaveLength(1);
    expect((await sentObs(page)).map((o) => [o.concept, o.value])).toEqual([
      [conceptOf('muac'), 250],
    ]);
    const plan = await sentPlan(page);
    expect(plan?.['orders'] ?? []).toEqual([]);
    expect(JSON.stringify(plan)).not.toMatch(/add-drug-order|drugsWorkspaceLauncher/);
    await expect(page.locator('[data-o4-banner]')).toContainText(/\b1 answers? recorded/);
    await expect(page.locator('[data-o4-banner]')).not.toContainText(/order/i);
  },
);

check(
  's8-screen-Pe-no-visit',
  'S8-Pe: a patient with no open visit: the button is off, a line says so and what to do, and nothing opens it; axe clean (S8 94; planted fault 39)',
  async ({ page }) => {
    const none: Setup = { ...seven(SMALL), visitUuid: '', visitStartDatetime: '', visit: null };
    delete none.visitTypeUuid;
    await open(page, none);
    await off(page, LINE.noVisit);
    expect(await axeProblems(page)).toEqual([]);
  },
);

check(
  's8-screen-Pe-ended',
  'S8-Pe: a new form in a visit that has ended is not in an open visit: the button is off with the same line, since O3’s panel would order into another visit (S8 94; planted fault 39)',
  async ({ page }) => {
    await open(page, seven(SMALL, { visitStopDatetime: '2026-12-22T08:30:00.000+0000' }));
    await off(page, LINE.noVisit);
  },
);

check(
  's8-screen-Pe-edit',
  'S8-Pe, Q16: a saved form opened to edit, its visit still open: the button is off, a line gives the reason, and nothing opens it; the rest of the form can be edited; axe clean (S8 94; planted fault 39)',
  async ({ page }) => {
    const setup = seven(SMALL);
    await open(page, setup);
    await typeInto(page, 'muac', '250');
    await save(page);
    await state(page, 'saved');
    const edit = await openSaved(page, setup, await heldNow(page));
    await off(edit, LINE.editing);
    await expect(input(edit, 'muac')).toBeEnabled();
    expect(await axeProblems(edit)).toEqual([]);
  },
);

check(
  's8-screen-Pe-panel',
  'S8-Pe, Q15: buttons that name the appointments panel, the attachments and a panel nobody has: each is off with the line that it is not available from this form, and its name is never handed on; the drug button beside them opens (S8 94; planted fault 39)',
  async ({ page }) => {
    const others = ['appointments-form-workspace', 'patient-attachments', 'no-such-panel'];
    await open(
      page,
      seven(
        onePage('panels not on the list', [
          ...others.map((name, i) => launcher(`other${String(i)}`, name)),
          launcher(LAUNCHER, DRUG_PANEL),
        ]),
      ),
    );
    for (const i of others.keys()) await off(page, LINE.notHere, `other${String(i)}`);
    expect(await axeProblems(page)).toEqual([]);
    await prescribe(page).click();
    await expect.poll(() => opened(page)).toEqual([OPENED]);
  },
);

check(
  's8-screen-Pe-site',
  'S8-Pe: a site that hands the form no way to open a panel: the button is off with the line that it is not available from this form (S8 94; planted fault 39)',
  async ({ page }) => {
    await open(page, seven(SMALL, { noOpenPanel: true }));
    await off(page, LINE.notHere);
  },
);

for (const [how, words] of [
  ['refused', 'the framework answers "no"'],
  ['throws', 'the framework throws'],
] as const)
  check(
    `s8-screen-Pf-${how}`,
    `S8-Pf: pressed, and ${words}: the form says that the order panel could not be opened and where to prescribe; the answers are untouched, nothing is closed or sent, and the button can be pressed again; axe clean (S8 94; planted fault 39)`,
    async ({ page }) => {
      await open(page, seven(SMALL, { panel: how }));
      await typeInto(page, 'muac', '250');
      await expect(row(page, LAUNCHER)).not.toContainText(LINE.failed);
      await prescribe(page).click();
      await expect(row(page, LAUNCHER)).toContainText(LINE.failed);
      await expect(row(page, LAUNCHER)).not.toContainText(/made-up failure/);
      await state(page, 'open');
      await expect(input(page, 'muac')).toHaveValue('250');
      expect(await axeProblems(page)).toEqual([]);
      expect(await calls(page, 'closeWorkspace')).toEqual([]);
      expect(await calls(page, 'createEncounter')).toEqual([]);
      await prescribe(page).click();
      await expect.poll(async () => (await opened(page)).length).toBe(2);
    },
  );

check(
  's8-screen-Pg',
  'S8-Pg: by keyboard alone: the button is reached by Tab from the question before it and opens the panel by Enter, and again by Space, once each; when the form comes back the focus is on the button both times (S8 93; planted fault 39)',
  async ({ page }) => {
    await open(page, seven(SMALL));
    await input(page, 'muac').focus();
    await tabTo(page, prescribe(page), 8);
    for (const [n, key] of [
      [1, 'Enter'],
      [2, 'Space'],
    ] as const) {
      await page.keyboard.press(key);
      await expect.poll(async () => (await opened(page)).length, key).toBe(n);
      await expect(prescribe(page)).toBeFocused();
    }
    await page.waitForTimeout(200);
    expect(await opened(page)).toEqual([OPENED, OPENED]);
  },
);
