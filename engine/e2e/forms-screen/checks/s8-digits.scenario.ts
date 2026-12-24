// Sprint 8 on the screen: the digits of a number (specs/o4-forms-s8-amendment.md, row S8-Tc; the
// mockup S8 88, "Six digits"). Written from those and sections 22 and 22a of
// the design note alone; the screen's code is not read. Every person is made up.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { onePage, type Json } from '../support/made-up.js';
import {
  refusal,
  report,
  save,
  sentObs,
  seven,
  showReport,
  state,
  visitOf,
} from '../support/s7.js';
import {
  PIECE,
  axeProblems,
  calls,
  describedBy,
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
const REFILL = readFileSync(
  path.join(
    import.meta.dirname,
    '../../../harness/forms/ampath/poc medication refill encounter form v1.6.json',
  ),
  'utf8',
);
const TOO_MANY = 'MFL code should not have more than 5 digits';
/** A kind of visit the form asks where the drugs were picked in; its name is made up. */
const REFILL_VISIT = {
  uuid: 'fcc9a836-0200-45f2-81b4-b4a687a10247',
  display: 'Medication refill (made up)',
};
const questions = (
  JSON.parse(REFILL) as { pages: { sections: { questions: Json[] }[] }[] }
).pages.flatMap((p) => p.sections.flatMap((s) => s.questions));
function lifted(id: string): Json {
  const found = questions.find((q) => q['id'] === id);
  if (!found) throw new Error(`no question ${id}`);
  return found;
}
/** The two questions word for word, the first less its hide, which is by the kind of visit. */
const TWO = onePage('the digits of a number', [
  Object.fromEntries(Object.entries(lifted('facilityDrugs')).filter(([key]) => key !== 'hide')),
  lifted('mfl'),
]);
const MFL = (lifted('mfl')['questionOptions'] as { concept: string }).concept;

check(
  's8-screen-Tc',
  'S8-Tc: medication refill v1.6 opens; drugs picked outside AMRS, "Facility MFL code:" is asked; 12345 typed, nothing is said; 123456, "MFL code should not have more than 5 digits" at the box and read out with it; 1234 and 012345 are taken; its report names the rule; axe clean (S8 88; planted fault 27)',
  async ({ page }) => {
    await open(page, seven(REFILL, visitOf(REFILL_VISIT)));
    await expect(row(page, 'mfl')).toHaveCount(0);
    await input(page, 'facilityDrugs').selectOption({ label: 'NON AMRS' });
    await expect(row(page, 'mfl')).toContainText('Facility MFL code');
    await typeInto(page, 'mfl', '12345');
    await expect(refusal(page, 'mfl')).toHaveCount(0);
    await typeInto(page, 'mfl', '123456');
    await expect(refusal(page, 'mfl')).toContainText(TOO_MANY);
    expect(await describedBy(input(page, 'mfl'))).toContain(TOO_MANY);
    expect(await axeProblems(page)).toEqual([]);
    // A number has no leading zero: six characters typed, five in the number.
    for (const taken of ['1234', '012345']) {
      await typeInto(page, 'mfl', taken);
      await expect(refusal(page, 'mfl'), taken).toHaveCount(0);
    }
    await showReport(page);
    for (const words of ['mfl', '(myValue).length > 5'])
      await expect(report(page)).toContainText(words);
  },
);

check(
  's8-screen-Tc-saved',
  'S8-Tc: with six digits "Save" sends nothing and the message stays; put right to 12345 it is saved, one number, 12345; with the box empty this rule says nothing (S8 88; planted fault 27)',
  async ({ page }) => {
    await open(page, seven(TWO));
    await input(page, 'facilityDrugs').selectOption({ label: 'NON AMRS' });
    await typeInto(page, 'mfl', '123456');
    await save(page);
    await expect(refusal(page, 'mfl')).toContainText(TOO_MANY);
    expect(await calls(page, 'createEncounter')).toEqual([]);
    await typeInto(page, 'mfl', '');
    await expect(row(page, 'mfl')).not.toContainText(TOO_MANY);
    await typeInto(page, 'mfl', '12345');
    await expect(refusal(page, 'mfl')).toHaveCount(0);
    await save(page);
    await state(page, 'saved');
    const sent = (await sentObs(page)).filter((o) => o.concept === MFL);
    expect(sent.map((o) => [o.kind, o.value])).toEqual([['number', 12345]]);
  },
);
