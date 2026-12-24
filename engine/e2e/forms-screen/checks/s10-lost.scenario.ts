// An answer that the saved form has no place for: the form is not saved, and the error names the question
// (specs/o4-forms-issues-8-9-amendment.md, rows S10-Ca and Cb as restated; the owner's rule for a
// defective form, the decisions record, 24 Dec 2026). Before that rule these checks held a line at the
// question and the rest being saved; he allowed the change by name. Written from the amendment; the
// screen's code is not read. Every person is made up.
import { expect, test, type Page } from '@playwright/test';
import { refusal, save, state } from '../support/s7.js';
import { answerOf, nine, notices, outcome, outcomeInView, questionOf } from '../support/s9.js';
import {
  DISCHARGE,
  POST_MORTEM,
  cannotKeep,
  cutTo,
  formCannotKeep,
  lastPlan,
  noWayRound,
  saidWithBox,
  seen,
  shownAlways,
} from '../support/s10.js';
import {
  PIECE,
  axeProblems,
  calls,
  input,
  open,
  row,
  titled,
  typeInto,
} from '../support/screen.js';

/** One check, by its id, declared here so that the runner names this file. */
function check(id: string, words: string, body: (args: { page: Page }) => Promise<void>): void {
  test(titled(id, words), PIECE, body);
}

const FACILITY = 'OtherFacility';
const SIGNED = 'signedBy';
const REFERRED_OUT = '79928a07-ab17-45c2-93ba-f3c106b257b6';

/** Save was refused for this one answer: nothing sent, the question named, no way round, all kept. */
async function refusedFor(
  page: Page,
  id: string,
  label: string,
  what: 'place' | 'provider',
  given: string,
): Promise<void> {
  await outcomeInView(page, 'notSaved');
  expect(await seen(outcome(page))).toMatch(formCannotKeep(label));
  await expect(refusal(page, id)).toHaveCount(1);
  await expect(refusal(page, id)).toHaveText(cannotKeep(what));
  await saidWithBox(page, id, cannotKeep(what));
  await expect(page.locator('[data-o4-refusal]'), 'no other question').toHaveCount(1);
  await noWayRound(page);
  expect(await calls(page, 'createEncounter'), 'nothing is sent').toEqual([]);
  expect(await notices(page)).toEqual([]);
  await expect(input(page, id)).toHaveValue(given);
}

check(
  's10-screen-Ca',
  'S10-Ca: inpatient discharge v1.0 opens; sent to another facility, "Name of facility" is asked and can be answered as before, and nothing is said at it before Save; answered, Save sends nothing: the question is named, at it that the form keeps one place only and whom to tell, read out with its box, no other question is refused and no way round is told; not sent to another facility after all, the form is saved in the place at the top; axe clean (planted fault 3)',
  async ({ page }) => {
    const sentElsewhere = async (): Promise<void> => {
      await expect(row(page, FACILITY)).toHaveCount(0);
      await input(page, 'dischargeStatus').selectOption(REFERRED_OUT);
      await input(page, 'referredTo').selectOption(
        answerOf(DISCHARGE, 'referredTo', 'Another Health Facility'),
      );
      await expect(input(page, FACILITY)).toHaveValue('');
      await expect(input(page, FACILITY)).toBeEnabled();
      await noWayRound(page);
      await input(page, FACILITY).selectOption('location-made-up-2');
      await expect(input(page, FACILITY)).toHaveValue('location-made-up-2');
      await expect(refusal(page, FACILITY), 'nothing is said before Save').toHaveCount(0);
      await noWayRound(page);
    };
    // The form whole: it opens, and the question is asked and answered as before.
    await open(page, nine(DISCHARGE));
    await sentElsewhere();
    expect(await axeProblems(page)).toEqual([]);
    // Its three questions word for word, with their own hides, so that nothing else holds Save.
    const three = ['dischargeStatus', 'referredTo', FACILITY].map((q) => questionOf(DISCHARGE, q));
    await open(page, nine(cutTo(DISCHARGE, three)));
    await sentElsewhere();
    await save(page);
    await refusedFor(page, FACILITY, 'Name of facility', 'place', 'location-made-up-2');
    expect(await axeProblems(page)).toEqual([]);
    // Not sent to another facility after all: the question goes, and the form saves as before.
    await input(page, 'referredTo').selectOption('');
    await expect(row(page, FACILITY)).toHaveCount(0);
    await save(page);
    await state(page, 'saved');
    expect(await calls(page, 'createEncounter')).toHaveLength(1);
    const plan = await lastPlan(page);
    expect(plan['location']).toBe('location-made-up-1');
    expect(JSON.stringify(plan)).not.toContain('location-made-up-2');
  },
);

check(
  's10-screen-Ca-required',
  'S10-Ca: the same question, which the form requires: left empty, Save is held for it as before, in the words for an answer that is missing; answered, with another place or with the one at the top, Save sends nothing and the question is named (planted fault 3)',
  async ({ page }) => {
    await open(page, nine(cutTo(DISCHARGE, [shownAlways(DISCHARGE, FACILITY)])));
    await save(page);
    await expect(outcome(page, 'needs')).toHaveCount(1);
    await expect(refusal(page, FACILITY)).toHaveCount(1);
    await expect(refusal(page, FACILITY)).toContainText('is required');
    await noWayRound(page);
    expect(await calls(page, 'createEncounter')).toEqual([]);
    for (const place of ['location-made-up-2', 'location-made-up-1']) {
      await input(page, FACILITY).selectOption(place);
      await save(page);
      await refusedFor(page, FACILITY, 'Name of facility', 'place', place);
    }
  },
);

check(
  's10-screen-Cb',
  'S10-Cb: post-mortem v1.0 opens; nothing is said at "Signed by" before Save, and it can be answered as before; answered, Save sends nothing: the question is named, at it that the form keeps one provider only and whom to tell, read out with its box, no other question is refused and no way round is told; axe clean (planted fault 3)',
  async ({ page }) => {
    await open(page, nine(POST_MORTEM));
    await expect(input(page, SIGNED)).toHaveValue('');
    await expect(input(page, SIGNED)).toBeEnabled();
    await noWayRound(page);
    await typeInto(page, 'deathCertificateNo', 'made-up 12');
    await input(page, SIGNED).selectOption('provider-made-up-2');
    await expect(input(page, SIGNED)).toHaveValue('provider-made-up-2');
    await expect(refusal(page, SIGNED), 'nothing is said before Save').toHaveCount(0);
    await noWayRound(page);
    expect(await axeProblems(page)).toEqual([]);
    await save(page);
    await refusedFor(page, SIGNED, 'Signed by', 'provider', 'provider-made-up-2');
    await expect(input(page, 'deathCertificateNo')).toHaveValue('made-up 12');
    expect(await axeProblems(page)).toEqual([]);
  },
);

check(
  's10-screen-Cb-saved',
  'S10-Cb: post-mortem v1.0 with "Signed by" not answered is saved as before, with the provider at the top; answered, it is not saved, and once that answer is taken away it is, with the provider at the top alone (planted fault 3)',
  async ({ page }) => {
    const saved = async (): Promise<void> => {
      await save(page);
      await state(page, 'saved');
      expect(await calls(page, 'createEncounter')).toHaveLength(1);
      const plan = await lastPlan(page);
      expect(plan['provider']).toBe('provider-made-up-1');
      expect(JSON.stringify(plan)).toContain('made-up 12');
      expect(JSON.stringify(plan)).not.toContain('provider-made-up-2');
    };
    await open(page, nine(POST_MORTEM));
    await typeInto(page, 'deathCertificateNo', 'made-up 12');
    await saved();
    await open(page, nine(POST_MORTEM));
    await typeInto(page, 'deathCertificateNo', 'made-up 12');
    await input(page, SIGNED).selectOption('provider-made-up-2');
    await save(page);
    await refusedFor(page, SIGNED, 'Signed by', 'provider', 'provider-made-up-2');
    await input(page, SIGNED).selectOption('');
    await saved();
  },
);
