// Sprint 8 on the screen: a list whose answers are numbers, the dose (specs/o4-forms-s8-amendment.md,
// rows S8-Sa, Sf and Sg; the mockup S8 86). Written from those and section 22 of
// the design note alone; the screen's code is not read. Every person is made up.
import { expect, test, type Page } from '@playwright/test';
import { YES, onePage } from '../support/made-up.js';
import { heldNow, openSaved, save, sentObs, seven, state, writesOfEdit } from '../support/s7.js';
import { chooseLabel, conceptAt, nth } from '../support/s8.js';
import {
  PIECE,
  axeProblems,
  calls,
  input,
  open,
  row,
  titled,
  type Setup,
} from '../support/screen.js';

/** One check, by its id, declared here so that the runner names this file. */
function check(id: string, words: string, body: (args: { page: Page }) => Promise<void>): void {
  test(titled(id, words), PIECE, body);
}

// ---- The dose: a choice of words that is a number (S8 86).

const DOSE = nth('paediatric', 'dose', 0);
const DOSE_CONCEPT = conceptAt(DOSE);
/** The paediatric initial form's vaccine and dose; the vaccine less its hide, which is by her age. */
const VACCINE = nth('paediatric', 'hpvVaccine', 0, 'hide');
const DOSES = onePage('the dose', [VACCINE, DOSE]);

check(
  's8-screen-Sa',
  'S8-Sa, S8-Sf: "Dose received:" offers "First dose" and "Second dose" by those words and in that order; "Second dose" chosen and saved: one answer is sent on its concept, the number 2; opened to edit it shows "Second dose" and no number; changed to "First dose": the number 1 is written; axe clean (S8 86; planted faults 19 and 20)',
  async ({ page }) => {
    const setup = seven(DOSES);
    await open(page, setup);
    await input(page, 'hpvVaccine').selectOption(YES);
    const offered = async (p: Page) =>
      (await input(p, 'dose').locator('option').allInnerTexts()).map((t) => t.trim()).slice(-2);
    expect(await offered(page)).toEqual(['First dose', 'Second dose']);
    expect(await axeProblems(page)).toEqual([]);
    await chooseLabel(page, 'dose', 'Second dose');
    await expect(input(page, 'dose').locator('option:checked')).toHaveText('Second dose');
    await save(page);
    await state(page, 'saved');
    const sent = (await sentObs(page)).filter((o) => o.concept === DOSE_CONCEPT);
    expect(sent.map((o) => [o.kind, o.value])).toEqual([['number', 2]]);
    const edit = await openSaved(page, setup, await heldNow(page));
    await expect(input(edit, 'dose').locator('option:checked')).toHaveText('Second dose');
    await chooseLabel(edit, 'dose', 'First dose');
    await save(edit);
    await expect.poll(async () => (await calls(edit, 'editEncounter')).length).toBe(1);
    const { replace } = (await writesOfEdit(edit)) as {
      replace?: { concept: string; value: unknown }[];
    };
    expect(replace?.map((o) => [o.concept, o.value])).toEqual([[DOSE_CONCEPT, 1]]);
  },
);

check(
  's8-screen-Sg',
  'S8-Sg: the last visit held dose 1: it is given beside the question as "First dose", and "Use this value", by keyboard, chooses it; the last visit held 7, which is no choice: nothing is offered (S8 86; planted fault 20)',
  async ({ page }) => {
    // The form asks for no earlier dose; here it does, in the words its other questions use.
    const value = `HD.getObject('prevEnc').getValue('${DOSE_CONCEPT}')`;
    const asks = { ...DOSE, historicalExpression: `_.isEmpty(${value}) ? undefined : ${value}` };
    const last = (held: number): Setup =>
      seven(onePage('the last dose', [VACCINE, asks]), {
        lastTriage: {
          instant: '2026-11-21T09:00:00.000+0000',
          observations: [
            {
              uuid: 'last-dose',
              namespace: 'o4-forms',
              path: null,
              concept: DOSE_CONCEPT,
              value: held,
              group: null,
            },
          ],
        },
      });
    const USE = '[data-o4-action="useLastValue"]';
    await open(page, last(1));
    await input(page, 'hpvVaccine').selectOption(YES);
    await expect(row(page, 'dose').locator('[data-o4-last-value]')).toContainText('First dose');
    await row(page, 'dose').locator(USE).focus();
    await page.keyboard.press('Enter');
    await expect(input(page, 'dose').locator('option:checked')).toHaveText('First dose');
    const other = await page.context().newPage();
    await open(other, last(7));
    await input(other, 'hpvVaccine').selectOption(YES);
    await expect(input(other, 'dose')).toHaveCount(1);
    await expect(row(other, 'dose').locator(USE)).toHaveCount(0);
    await expect(row(other, 'dose').locator('[data-o4-last-value]')).toHaveCount(0);
  },
);
