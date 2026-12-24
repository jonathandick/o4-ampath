// Sprint 10 on the screen: an answer that the saved form has no place for is told at its question
// (specs/o4-forms-s10-amendment.md, rows S10-Ca and Cb; the mockups S10 114 and 115). Written from those
// and section 22i, item 4, of the design note alone; the screen's code is not read.
// What becomes of the two questions is not here: only the line is built. Every person is made up.
import { expect, test, type Page } from '@playwright/test';
import { refusal, save, state } from '../support/s7.js';
import { answerOf, nine, outcome } from '../support/s9.js';
import {
  DISCHARGE,
  POST_MORTEM,
  cutTo,
  lastPlan,
  notKept,
  saidWithBox,
  shownAlways,
} from '../support/s10.js';
import { PIECE, axeProblems, calls, input, open, row, titled } from '../support/screen.js';

/** One check, by its id, declared here so that the runner names this file. */
function check(id: string, words: string, body: (args: { page: Page }) => Promise<void>): void {
  test(titled(id, words), PIECE, body);
}

const line = (what: 'place' | 'provider'): string =>
  `This form can keep one ${what} only, the one at the top. What you choose here is not saved. Write it in the notes.`;
const FACILITY = 'OtherFacility';

check(
  's10-screen-Ca',
  'S10-Ca: inpatient discharge v1.0, sent to another facility: "Name of facility" is asked, and at it, before anything is chosen, that the form keeps one place only and that what is chosen is not saved; read out with its box; not at the first place, and nowhere until the question is asked; the question can be answered as today, and the line stays; axe clean (S10 114; planted fault 3)',
  async ({ page }) => {
    await open(page, nine(DISCHARGE));
    await expect(row(page, FACILITY)).toHaveCount(0);
    await expect(notKept(page)).toHaveCount(0);
    await input(page, 'dischargeStatus').selectOption('79928a07-ab17-45c2-93ba-f3c106b257b6');
    await expect(notKept(page)).toHaveCount(0);
    await input(page, 'referredTo').selectOption(
      answerOf(DISCHARGE, 'referredTo', 'Another Health Facility'),
    );
    await expect(input(page, FACILITY)).toHaveValue('');
    await expect(notKept(page, FACILITY)).toHaveText(line('place'));
    await expect(notKept(page, FACILITY)).toBeVisible();
    await expect(notKept(page)).toHaveCount(1);
    await saidWithBox(page, FACILITY, line('place'));
    expect(await axeProblems(page)).toEqual([]);
    // As today: it can be answered.
    await expect(input(page, FACILITY)).toBeEnabled();
    await input(page, FACILITY).selectOption('location-made-up-2');
    await expect(input(page, FACILITY)).toHaveValue('location-made-up-2');
    await expect(notKept(page, FACILITY)).toHaveText(line('place'));
    // Not sent to another facility after all: the question goes, and its line with it.
    await input(page, 'referredTo').selectOption('');
    await expect(notKept(page)).toHaveCount(0);
  },
);

check(
  's10-screen-Ca-required',
  'S10-Ca: the same question, which the form requires: left empty, Save is held for it as today; answered, the form is saved in the place at the top, and the other place is nowhere in what is sent (S10 114; planted fault 3)',
  async ({ page }) => {
    await open(page, nine(cutTo(DISCHARGE, [shownAlways(DISCHARGE, FACILITY)])));
    await expect(notKept(page, FACILITY)).toHaveText(line('place'));
    await save(page);
    await expect(outcome(page, 'needs')).toHaveCount(1);
    await expect(refusal(page, FACILITY)).toHaveCount(1);
    await expect(notKept(page, FACILITY)).toHaveText(line('place'));
    expect(await calls(page, 'createEncounter')).toEqual([]);
    await input(page, FACILITY).selectOption('location-made-up-2');
    await save(page);
    await state(page, 'saved');
    const plan = await lastPlan(page);
    expect(plan['location']).toBe('location-made-up-1');
    expect(JSON.stringify(plan)).not.toContain('location-made-up-2');
  },
);

check(
  's10-screen-Cb',
  'S10-Cb: post-mortem v1.0: at "Signed by", before anything is chosen, that the form keeps one provider only and that what is chosen is not saved; read out with its box; not at the first provider; it can be answered as today; axe clean (S10 115; planted fault 3)',
  async ({ page }) => {
    await open(page, nine(POST_MORTEM));
    await expect(notKept(page, 'signedBy')).toHaveText(line('provider'));
    await expect(notKept(page, 'signedBy')).toBeVisible();
    await expect(notKept(page)).toHaveCount(1);
    await saidWithBox(page, 'signedBy', line('provider'));
    await expect(input(page, 'signedBy')).toHaveValue('');
    await input(page, 'signedBy').selectOption('provider-made-up-2');
    await expect(input(page, 'signedBy')).toHaveValue('provider-made-up-2');
    await expect(notKept(page, 'signedBy')).toHaveText(line('provider'));
    expect(await axeProblems(page)).toEqual([]);
  },
);

check(
  's10-screen-Cb-saved',
  'S10-Cb: the same question answered with another person, and the form saved: the provider at the top alone is sent (S10 115)',
  async ({ page }) => {
    await open(page, nine(cutTo(POST_MORTEM, [shownAlways(POST_MORTEM, 'signedBy')])));
    await expect(notKept(page, 'signedBy')).toHaveText(line('provider'));
    await input(page, 'signedBy').selectOption('provider-made-up-2');
    await save(page);
    await state(page, 'saved');
    const plan = await lastPlan(page);
    expect(plan['provider']).toBe('provider-made-up-1');
    expect(JSON.stringify(plan)).not.toContain('provider-made-up-2');
  },
);
