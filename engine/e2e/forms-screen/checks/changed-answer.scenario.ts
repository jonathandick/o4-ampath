// A changed answer beside a diagnosis and a test, on the screen, once one press sends the answers first and
// the diagnoses and tests after them (docs/forms/nested-groups-finding.md, at the top of the repository,
// section 19, parts (1) and (3), checks 24 and 26). Written from that page before it was built; the
// screen's code decides nothing here. What the server refuses is the request the data layer makes of the
// panel's edit (../page/guard.ts). Each check names the fault it is there to catch. Nothing here speaks of
// the hint to save the answers first: that is changed-answer-no-hint.scenario.ts's, which waits.
import { expect, test, type Page } from '@playwright/test';
import {
  CD4,
  HELD_DAY,
  LABEL,
  MALARIA,
  NEW_DAY,
  TEST,
  VIRAL_LOAD,
  at,
  canSaveAgain,
  carries,
  heldFor,
  heldNow,
  inOrder,
  said,
  saveAgain,
  saveConfirmed,
  saysNot,
  sentEdits,
  setDate,
  sinceFirstEdit,
  stateIs,
} from '../support/refused.js';
import { DIAGNOSIS, correct, correctAndAdd, correctAndSave } from '../support/changed-answer.js';
import { FRAGMENT, PARTLY, WORDS } from '../support/refused-words.js';
import { HYPERTENSION } from '../../forms/support/s6.js';
import { NAMES, chosen } from '../support/s6.js';
import { PIECE, input, titled } from '../support/screen.js';

const REST = ['diagnoses', 'orders'];
const PULSE_SAVED = /Pulse \(made up\)[^;.]*\b90\b/;
const NEW_DIAGNOSIS = NAMES[HYPERTENSION] ?? 'no name';

test(
  titled(
    'changed-24-screen',
    'check 24, on the screen: a number changed, a diagnosis replaced and a test swapped in one press, on a server that refuses a held answer changed in place beside them: told as saved, the number as "label, old to new", though the server holds it under another identity; the answer and then the diagnosis and the test, and nothing sent twice. The faults: the edit is refused as it is today; or the compare after the save looks for the old identity and says "Not confirmed as saved"',
  ),
  PIECE,
  async ({ page }) => {
    await correctAndSave(page, { guards: true });
    await expect.poll(() => said(page)).not.toBe('');
    await saysNot(page, WORDS.nothingRecorded);
    await stateIs(page, 'editSaved');
    const words = await said(page);
    expect(words).toContain(`${LABEL.pulse}, 80 to 90`);
    expect(words).toContain(TEST.viralLoad);
    expect(words).not.toContain(FRAGMENT.notConfirmed);
    const held = await heldNow(page);
    expect(await heldFor(page, 'pulse')).toEqual([90]);
    expect(held.observations.map((o) => o['uuid'])).not.toContain('held pulse');
    expect(held).toMatchObject({
      diagnoses: [{ concept: HYPERTENSION }],
      orders: [{ concept: VIRAL_LOAD }],
    });
    // Two requests: section 19, part (1). It was one when section 18 had the answer struck out and added.
    expect((await sentEdits(page)).map(carries)).toEqual([['answers'], REST]);
  },
);

// ---- Check 26: the first request taken, the second not.

/** What the form still holds, and what is on the screen: the answer saved, the rest as it was. */
async function halfHeld(page: Page): Promise<void> {
  expect(await heldFor(page, 'pulse')).toEqual([90]);
  const held = await heldNow(page);
  expect(held).toMatchObject({ instant: at(HELD_DAY) });
  expect(held).toMatchObject({ diagnoses: [{ concept: MALARIA }], orders: [{ concept: CD4 }] });
  await expect(input(page, 'pulse')).toHaveValue('90');
  await expect(chosen(page, DIAGNOSIS, HYPERTENSION)).toHaveCount(1);
  await expect(chosen(page, 'order1', VIRAL_LOAD)).toHaveCount(1);
  await canSaveAgain(page);
}
/** After the next save: all of it held, once. */
async function allHeld(page: Page): Promise<void> {
  await stateIs(page, 'editSaved');
  expect(await heldFor(page, 'pulse')).toEqual([90]);
  const held = await heldNow(page);
  expect(held['diagnoses']).toMatchObject([{ concept: HYPERTENSION }]);
  expect(held['orders']).toMatchObject([{ concept: VIRAL_LOAD }]);
}
/** The two lists: the pulse in the first and not the second, and the new test the other way about. */
async function listsBoth(page: Page): Promise<{ held: string; not: string }> {
  await expect.poll(() => said(page), { timeout: 10_000 }).toContain(PARTLY.notSaved);
  const words = await said(page);
  inOrder(words, [PARTLY.saved, PARTLY.notSaved]);
  const [held = '', not = ''] = words.slice(words.indexOf(PARTLY.saved)).split(PARTLY.notSaved);
  expect(held).toMatch(PULSE_SAVED);
  expect(held).not.toContain(TEST.viralLoad);
  expect(not).toContain(PARTLY.testNotOrdered(TEST.viralLoad));
  expect(not).not.toMatch(PULSE_SAVED);
  expect(words).not.toContain(FRAGMENT.nothingRecorded);
  return { held, not };
}
/** The same, with the diagnosis replaced among what is not saved, and the held test not told as gone. */
async function listsAll(page: Page): Promise<string> {
  const { held, not } = await listsBoth(page);
  expect(held).not.toContain(NEW_DIAGNOSIS);
  expect(held).not.toContain(PARTLY.testStruck(TEST.cd4));
  expect(not).toContain(NEW_DIAGNOSIS);
  return not;
}
const TWICE = ['editEncounter', 'readEncounter', 'editEncounter', 'readEncounter'];
test(
  titled(
    'changed-26-refused',
    'check 26: the answer taken, and the diagnosis replaced and the test swapped after it refused with a 400: the form is read between the two and after the refusal; the two lists, the number as saved, the diagnosis and the test as not, and never "Nothing was recorded"; the next "Save changes" sends the diagnosis and the test alone, and all is held once. The faults: "nothing was recorded" is said of a save in part; or the struck test is told as gone when it stands',
  ),
  PIECE,
  async ({ page }) => {
    await correctAndSave(page, { guards: true, answers: [{}, { refused: 400 }] });
    await listsAll(page);
    expect(await sinceFirstEdit(page)).toEqual(TWICE);
    await halfHeld(page);
    await saveAgain(page);
    await allHeld(page);
    expect((await sentEdits(page)).map(carries)).toEqual([['answers'], REST, REST]);
  },
);
/** The number as entered, and the tests in force. */
async function holdsTests(page: Page, ...tests: string[]): Promise<void> {
  expect(await heldFor(page, 'pulse')).toEqual([90]);
  const orders = (await heldNow(page))['orders'] as { concept: string }[];
  expect(orders.map((o) => o.concept)).toEqual(tests);
}
test(
  titled(
    'changed-26-refused-added',
    'check 26, with nothing struck out and a 500: a number changed and a test added; the answer taken and the test refused: the two lists, and the next "Save changes" sends the test alone, and it is ordered once. The fault: the next save is planned on the form as it was opened, and the answer is sent a second time, by an identity the server no longer holds',
  ),
  PIECE,
  async ({ page }) => {
    await correctAndAdd(page, { guards: true, answers: [{}, { refused: 500 }] });
    await listsBoth(page);
    expect(await sinceFirstEdit(page)).toEqual(TWICE);
    await holdsTests(page, CD4);
    await canSaveAgain(page);
    await saveAgain(page);
    await stateIs(page, 'editSaved');
    expect((await sentEdits(page)).map(carries)).toEqual([['answers'], ['orders'], ['orders']]);
    await holdsTests(page, CD4, VIRAL_LOAD);
  },
);
test(
  titled(
    'changed-26-date',
    'check 26 with the date changed too, and section 19, part (1), "each only after the one before is taken": the answer taken, and the diagnosis and the test refused: the date is not sent, the form keeps its day, and the date is told as not saved beside the diagnosis and the test; the next "Save changes" sends the diagnosis and the test and then the date, and no answer. The fault: the date is sent whatever became of the request before it, or is not spoken of',
  ),
  PIECE,
  async ({ page }) => {
    await correct(page, { guards: true, answers: [{}, { refused: 400 }] });
    await setDate(page);
    await saveConfirmed(page);
    expect(await listsAll(page)).toMatch(/\bdate\b/);
    expect((await sentEdits(page)).map(carries)).toEqual([['answers'], REST]);
    await halfHeld(page);
    await expect(input(page, 'encDate')).toHaveValue(NEW_DAY);
    await saveAgain(page);
    await allHeld(page);
    expect((await sentEdits(page)).map(carries)).toEqual([['answers'], REST, REST, ['date']]);
    expect((await heldNow(page))['instant']).toBe(at(NEW_DAY));
  },
);
/**
 * Section 19 has the diagnoses and tests told as not saved after no answer too; section 17, part (1), has
 * it that after no answer they are not known to be. The page does not say which words stand, so either
 * does here: what comes after them must name the diagnosis and the test, by name or by kind.
 */
const NOT_KNOWN_OR_NOT = new RegExp(`${FRAGMENT.notKnown}|${PARTLY.notSaved}`);
/** The answer told as saved, before the words for the rest; gives what follows them. */
async function answerSavedRestNot(page: Page): Promise<string> {
  await expect.poll(() => said(page), { timeout: 10_000 }).toMatch(NOT_KNOWN_OR_NOT);
  const words = await said(page);
  const from = words.search(NOT_KNOWN_OR_NOT);
  expect(words.slice(0, from)).toMatch(new RegExp(`${FRAGMENT.answersSaved}|${PULSE_SAVED.source}`)); // prettier-ignore
  expect(words).not.toContain(FRAGMENT.nothingRecorded);
  const rest = words.slice(from);
  expect(rest).toMatch(new RegExp(`\\btests?\\b|${TEST.viralLoad}`, 'i'));
  return rest;
}
test(
  titled(
    'changed-26-no-answer',
    'check 26, the other half: the answer taken, and no answer to the diagnosis and the test after it: the answer is told as saved, the diagnosis and the test as not, or as not known to be, and never "Nothing was recorded"; the next "Save changes" sends the diagnosis and the test alone. The faults: today’s words for no answer, which leave the whole save unknown, though the answer is known to be held; or the next save finds the answer held and takes it for somebody else’s change',
  ),
  PIECE,
  async ({ page }) => {
    await correctAndSave(page, { guards: true, answers: [{}, { noAnswer: 'lost' }] });
    expect(await answerSavedRestNot(page)).toMatch(new RegExp(`diagnos|${NEW_DIAGNOSIS}`, 'i'));
    await halfHeld(page);
    await saveAgain(page);
    await allHeld(page);
    expect((await sentEdits(page)).map(carries)).toEqual([['answers'], REST, REST]);
  },
);
test(
  titled(
    'changed-26-late',
    'check 26, and section 17’s check 10 for a second request: a number changed and a test added; the answer taken, no answer to the test, and the test comes through afterwards: the next "Save changes" reads the form before it sends, finds the test there and sends nothing: it is ordered once. The fault: the next press sends blind, and the test is ordered twice',
  ),
  PIECE,
  async ({ page }) => {
    await correctAndAdd(page, { guards: true, answers: [{}, { noAnswer: 'late' }] });
    await answerSavedRestNot(page);
    await page.evaluate(() => {
      window.__o4Server.arrive();
    });
    const [words, before] = [await said(page), (await sinceFirstEdit(page)).length];
    await saveAgain(page);
    await expect.poll(async () => (await sinceFirstEdit(page))[before]).toBe('readEncounter');
    // The save is over when something else is said than before it.
    await expect.poll(async () => ['', words].includes(await said(page))).toBe(false);
    await saysNot(page, FRAGMENT.nothingRecorded);
    expect((await sentEdits(page)).map(carries)).toEqual([['answers'], ['orders']]);
    await holdsTests(page, CD4, VIRAL_LOAD);
  },
);
