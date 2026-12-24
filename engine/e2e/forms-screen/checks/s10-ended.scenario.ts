// Sprint 10 on the screen: after the visit was ended (specs/o4-forms-s10-amendment.md, rows S10-Kb and
// Kc; the mockup S10 121, way B). Written from those and section 22i, item 4, of
// the design note alone; the screen's code is not read. `s9-screen-Ka`, which holds
// that the button pressed can be pressed again, is not touched: what is said here of a press is of the
// other buttons. Every person is made up.
import { expect, test, type Page } from '@playwright/test';
import { onePage } from '../support/made-up.js';
import { lifted, save, seven, state } from '../support/s7.js';
import { DRUG_PANEL, LAUNCHER, launcher, prescribe } from '../support/s8.js';
import { outcome, spoken } from '../support/s9.js';
import { realPress } from '../support/s10.js';
import {
  PIECE,
  axeProblems,
  calls,
  input,
  open,
  row,
  titled,
  typeInto,
  type Setup,
} from '../support/screen.js';

/** One check, by its id, declared here so that the runner names this file. */
function check(id: string, words: string, body: (args: { page: Page }) => Promise<void>): void {
  test(titled(id, words), PIECE, body);
}

const ORDERS = 'ordersWorkspaceLauncher';
const TWO = onePage('an arm, a drug and orders', [
  lifted('muac'),
  launcher(LAUNCHER, DRUG_PANEL),
  launcher(ORDERS, 'order-basket'),
]);
const LATER: Setup = { now: '2026-12-22T13:45:00' };
const ENDED = '2026-12-22T13:20:00.000+0000';
const change = (page: Page, setup: Setup): Promise<void> =>
  page.evaluate((s) => {
    Object.assign(window.__o4.setup, s);
  }, setup);
const WORDS = spoken(
  "Not available: this visit was ended at 13:20. Your answers here are kept. Start a visit, or prescribe from the patient's chart. To save this form too, ask for the visit to be opened again.",
);
const ended = async (page: Page, id: string): Promise<void> => {
  await expect(prescribe(page, id)).toHaveAttribute('aria-disabled', 'true');
  await expect(row(page, id)).toContainText(WORDS);
};

check(
  's10-screen-Kb',
  'S10-Kb: "Prescribe drug" pressed after the visit was ended: today’s words, and one more sentence: to save this form too, ask for the visit to be opened again; no panel opens and the answer is kept; axe clean (S10 121; planted fault 13)',
  async ({ page }) => {
    await open(page, seven(TWO, { ...LATER, visitStopped: ENDED }));
    await typeInto(page, 'muac', '250');
    await realPress(page, prescribe(page));
    await expect(row(page, LAUNCHER)).toContainText(WORDS);
    expect(await calls(page, 'openPanel')).toEqual([]);
    await expect(input(page, 'muac')).toHaveValue('250');
    expect(await axeProblems(page)).toEqual([]);
  },
);

check(
  's10-screen-Kc',
  'S10-Kc: a save refused because the visit was ended: both buttons that open a panel say so at once, neither having been pressed, and cannot be pressed, by mouse or by keyboard; the visit opened again and the save taken, neither says it any more; axe clean (S10 121; planted fault 13)',
  async ({ page }) => {
    await open(page, seven(TWO, { ...LATER, refuseCreate: true, visitStopped: ENDED }));
    await typeInto(page, 'muac', '250');
    for (const id of [LAUNCHER, ORDERS]) {
      await expect(prescribe(page, id)).not.toHaveAttribute('aria-disabled', 'true');
      await expect(row(page, id)).not.toContainText('Not available');
    }
    await save(page);
    await expect(outcome(page, 'notSaved')).toContainText('This visit was ended at 13:20');
    for (const id of [LAUNCHER, ORDERS]) await ended(page, id);
    expect(await axeProblems(page)).toEqual([]);
    for (const id of [LAUNCHER, ORDERS]) {
      await realPress(page, prescribe(page, id));
      await prescribe(page, id).focus();
      await page.keyboard.press('Enter');
      await page.keyboard.press('Space');
      await page.waitForTimeout(200);
      await ended(page, id);
    }
    expect(await calls(page, 'openPanel')).toEqual([]);
    await change(page, { refuseCreate: false, visitStopped: null });
    await save(page);
    await state(page, 'saved');
    for (const id of [LAUNCHER, ORDERS])
      await expect(row(page, id)).not.toContainText('this visit was ended');
  },
);

check(
  's10-screen-Kc-press',
  'S10-Kc: one button pressed after the visit was ended: the other, not pressed, says so at once and cannot be pressed (S10 121; planted fault 13)',
  async ({ page }) => {
    await open(page, seven(TWO, { ...LATER, visitStopped: ENDED }));
    await realPress(page, prescribe(page));
    await expect(row(page, LAUNCHER)).toContainText('this visit was ended at 13:20');
    await ended(page, ORDERS);
    await realPress(page, prescribe(page, ORDERS));
    await page.waitForTimeout(200);
    expect(await calls(page, 'openPanel')).toEqual([]);
  },
);

check(
  's10-screen-Kc-open',
  'S10-Kc: a save refused for another reason, the visit still open: no button says that the visit was ended, and each can be pressed (planted fault 13)',
  async ({ page }) => {
    await open(page, seven(TWO, { ...LATER, refuseCreate: true }));
    await typeInto(page, 'muac', '250');
    await save(page);
    await expect(outcome(page, 'notSaved')).toHaveCount(1);
    await expect.poll(async () => (await calls(page, 'visitEnded')).length).toBe(1);
    for (const id of [LAUNCHER, ORDERS]) {
      await expect(prescribe(page, id)).not.toHaveAttribute('aria-disabled', 'true');
      await expect(row(page, id)).not.toContainText('Not available');
    }
    await realPress(page, prescribe(page, ORDERS));
    await expect.poll(async () => (await calls(page, 'openPanel')).length).toBe(1);
  },
);
