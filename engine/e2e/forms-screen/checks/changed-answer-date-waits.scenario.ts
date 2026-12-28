// The diagnoses and tests got no answer, and a changed date is still to be sent after them
// (docs/forms/nested-groups-finding.md, at the top of the repository, section 19, part (1), "each only after
// the one before is taken", and section 20, part (3)). changed-answer.scenario.ts has the second request
// unanswered with nothing after it, and the third unanswered; this is the case between them. The screen's
// code decides nothing here. Each check names the fault it is there to catch.
//
// Of the date itself, still to be sent, no page gives any words: nothing is asked for here but that it is
// not told as changed. The fragments asserted are of the sentence approved for a second half with no answer.
import { expect, test, type Page } from '@playwright/test';
import { CD4, HELD, HELD_DAY, MALARIA, NEW_DAY, ORDERED, VIRAL_LOAD, at, canSaveAgain, carries, heldFor, heldNow, inOrder, openEdit, said, saveAgain, saveConfirmed, saved, sentEdits, setDate, sinceFirstEdit, stateIs } from '../support/refused.js'; // prettier-ignore
import { correct } from '../support/changed-answer.js';
import { FRAGMENT, PARTLY } from '../support/refused-words.js';
import { HYPERTENSION } from '../../forms/support/s6.js';
import { addTest } from '../support/s6.js';
import { PIECE, input, titled, typeInto } from '../support/screen.js';

/** What is in force beside the answers: the concepts of the diagnoses, and of the tests. */
interface Beside {
  diagnoses: string[];
  orders: string[];
}
async function besideNow(page: Page): Promise<Beside> {
  const held = await heldNow(page);
  const conceptsOf = (of: string): string[] =>
    ((held[of] ?? []) as { concept: string }[]).map((each) => each.concept);
  return { diagnoses: conceptsOf('diagnoses'), orders: conceptsOf('orders') };
}
/** The date changed with the rest, and saved: the answers are taken, and the second request gets no answer. */
async function restNotAnswered(page: Page, rest: string[], stays: Beside): Promise<void> {
  await setDate(page);
  await saveConfirmed(page);

  await expect.poll(() => said(page), { timeout: 10_000 }).toContain(FRAGMENT.notKnown);
  const words = await said(page);
  inOrder(words, [FRAGMENT.answersSaved, FRAGMENT.notKnown, 'the diagnoses and tests']);
  expect(words).not.toContain(PARTLY.notSaved);
  expect(words).not.toContain(FRAGMENT.nothingRecorded);
  expect(words).not.toContain(PARTLY.dateNow(NEW_DAY));

  // The date is not sent, and the server has the form's old day; the new one is still on the screen.
  await canSaveAgain(page);
  expect((await sentEdits(page)).map(carries)).toEqual([['answers'], rest]);
  const firstPress = ['editEncounter', 'readEncounter', 'editEncounter'];
  expect((await sinceFirstEdit(page)).slice(0, 3)).toEqual(firstPress);
  expect((await heldNow(page))['instant']).toBe(at(HELD_DAY));
  expect(await besideNow(page)).toEqual(stays);
  expect(await heldFor(page, 'pulse')).toEqual([90]);
  await expect(input(page, 'encDate')).toHaveValue(NEW_DAY);
  await expect(input(page, 'pulse')).toHaveValue('90');
}
/** The next press: the form is read before anything is sent, and all is then held, once. */
async function nextPress(page: Page, sent: string[][], then: Beside): Promise<void> {
  const before = (await sinceFirstEdit(page)).length;
  await saveAgain(page);
  await stateIs(page, 'editSaved');
  expect((await sinceFirstEdit(page))[before], 'read first').toBe('readEncounter');
  expect((await sentEdits(page)).slice(2).map(carries)).toEqual(sent);
  expect((await heldNow(page))['instant']).toBe(at(NEW_DAY));
  expect(await besideNow(page)).toEqual(then);
  expect(await heldFor(page, 'pulse')).toEqual([90]);
}

test(
  titled(
    'changed-26-rest-no-answer-date-waits',
    'section 20, part (3), with the date still to be sent: a number, a diagnosis, a test and the date changed; the answer taken, and no answer to the diagnosis and the test: the date is not sent; the answers are told as saved, and of the diagnoses and tests that it is not known, never "Not saved:" and never "Nothing was recorded"; the next "Save changes" reads the form first, and sends the diagnosis and the test and then the date, and no answer again. The faults: the date is sent though it is not known what became of the request before it; it goes beside the diagnosis and the test; or it is forgotten by the next press',
  ),
  PIECE,
  async ({ page }) => {
    const rest = ['diagnoses', 'orders'];
    await correct(page, { guards: true, answers: [{}, { noAnswer: 'lost' }] });
    await restNotAnswered(page, rest, { diagnoses: [MALARIA], orders: [CD4] });
    await nextPress(page, [rest, ['date']], { diagnoses: [HYPERTENSION], orders: [VIRAL_LOAD] });
  },
);
// Nothing is struck out here: before a test is struck out the form is read again whatever came before,
// which would hide a next press planned on what was read too early (../support/changed-answer.ts).
test(
  titled(
    'changed-26-rest-late-date-waits',
    'the same with a number changed, a test added and the date changed, and the test comes through afterwards: the next "Save changes" reads, finds the test there, and sends the date alone: the test is ordered once. The faults: the next press sends without a read, or on what was read before, and the test is ordered twice; or, with the test found, the date is taken as sent too',
  ),
  PIECE,
  async ({ page }) => {
    const server = { guards: true, answers: [{}, { noAnswer: 'late' as const }] };
    await openEdit(page, saved(HELD.scores, { orders: [ORDERED] }), server);
    await typeInto(page, 'pulse', '90');
    await addTest(page, VIRAL_LOAD);
    await restNotAnswered(page, ['orders'], { diagnoses: [], orders: [CD4] });
    await page.evaluate(() => {
      window.__o4Server.arrive();
    });
    await nextPress(page, [['date']], { diagnoses: [], orders: [CD4, VIRAL_LOAD] });
  },
);
