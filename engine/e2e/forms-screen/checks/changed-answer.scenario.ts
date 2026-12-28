// A changed answer beside a diagnosis and a test, on the screen, once one press sends the answers first and
// the diagnoses and tests after them (docs/forms/nested-groups-finding.md, at the top of the repository,
// section 19, parts (1) and (3), checks 24 and 26, and section 20, part (3)). Written from that page before it was built; the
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
  WARD,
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
import {
  DIAGNOSIS,
  PULSE_90,
  answersSavedRestNotKnown,
  answersThen,
  correct,
  correctAndAdd,
  correctAndSave,
} from '../support/changed-answer.js';
import { FRAGMENT, PARTLY, WORDS } from '../support/refused-words.js';
import { HYPERTENSION } from '../../forms/support/s6.js';
import { NAMES, chosen } from '../support/s6.js';
import { PIECE, input, titled } from '../support/screen.js';

const REST = ['diagnoses', 'orders'];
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
  expect(held).toMatch(PULSE_90);
  expect(held).not.toContain(TEST.viralLoad);
  expect(not).toContain(PARTLY.testNotOrdered(TEST.viralLoad));
  expect(not).not.toMatch(PULSE_90);
  expect(words).not.toContain(FRAGMENT.nothingRecorded);
  // The refusal was answered and the form read: what is held is known.
  expect(words).not.toContain(FRAGMENT.notKnown);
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
test(
  titled(
    'changed-26-refused',
    'check 26: the answer taken, and the diagnosis replaced and the test swapped after it refused with a 400: the form is read between the two and after the refusal; the two lists, the number as saved, the diagnosis and the test as not, and never "Nothing was recorded"; the next "Save changes" sends the diagnosis and the test alone, and all is held once. The faults: "nothing was recorded" is said of a save in part; or the struck test is told as gone when it stands',
  ),
  PIECE,
  async ({ page }) => {
    await correctAndSave(page, { guards: true, answers: [{}, { refused: 400 }] });
    await listsAll(page);
    await answersThen(page, REST);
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
    await answersThen(page, ['orders']);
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
test(
  titled(
    'changed-26-no-answer',
    'check 26, the other half: the answer taken, and no answer to the diagnosis and the test after it: the answer is told as saved, and of the diagnosis and the test that it is not known whether they were recorded, never "Not saved:" and never "Nothing was recorded"; the next "Save changes" sends the diagnosis and the test alone. The faults: a read made straight after no answer is taken as proof, and they are told as not saved; today’s words for no answer, which leave the whole save unknown, though the answer is known to be held; or the next save finds the answer held and takes it for somebody else’s change',
  ),
  PIECE,
  async ({ page }) => {
    await correctAndSave(page, { guards: true, answers: [{}, { noAnswer: 'lost' }] });
    await answersSavedRestNotKnown(page);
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
    await answersSavedRestNotKnown(page);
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

// ---- Section 20, part (3): the third request, the date or the place, not answered.

const THIRD = [
  ['date', 'date', { instant: at(NEW_DAY) }, (page: Page): Promise<unknown> => setDate(page)],
  ['place', 'location', { location: WARD }, (page: Page): Promise<unknown> => input(page, 'encLocation').selectOption(WARD)], // prettier-ignore
] as const;
/** The answers, the diagnosis and the test told as saved, and of the date or place that it is not known. */
async function onlyFieldNotKnown(page: Page, field: 'date' | 'place'): Promise<string> {
  await expect.poll(() => said(page), { timeout: 10_000 }).toContain(FRAGMENT.notKnown);
  const words = await said(page);
  // No page gives the sentence: a few words only. What is saved is said first, by name or by kind.
  const [known = '', ...rest] = words.split(FRAGMENT.notKnown);
  expect(known).toMatch(new RegExp(`\\banswers\\b|${PULSE_90.source}`, 'i'));
  expect(known).toMatch(new RegExp(`diagnos|${NEW_DIAGNOSIS}`, 'i'));
  expect(known).toMatch(new RegExp(`\\btests?\\b|${TEST.viralLoad}`, 'i'));
  expect(rest.join(' ')).toMatch(new RegExp(`\\b${field}\\b`));
  expect(rest.join(' ')).not.toMatch(/diagnos|\btests?\b/i);
  expect(words).not.toContain(PARTLY.notSaved);
  expect(words).not.toContain(FRAGMENT.nothingRecorded);
  return words;
}
for (const [what, field, held, change] of THIRD) {
  test(
    titled(
      `changed-26-${what}-no-answer`,
      `section 20, part (3), one step on: a number, a diagnosis, a test and the ${what} changed; the first two requests taken, and no answer to the ${what}: the answers, the diagnosis and the test are told as saved, and of the ${what} alone that it is not known, never "Not saved:" and never "Nothing was recorded"; the next "Save changes" reads the form first and sends the ${what} alone. The faults: the diagnosis and the test, known to be held, are not told as saved, or are told as not known; the ${what} is told as not saved; or they are sent again`,
    ),
    PIECE,
    async ({ page }) => {
      await correct(page, { guards: true, answers: [{}, {}, { noAnswer: 'lost' }] });
      await change(page);
      await saveConfirmed(page);
      await onlyFieldNotKnown(page, what);
      expect((await sentEdits(page)).map(carries)).toEqual([['answers'], REST, [field]]);
      const before = (await sinceFirstEdit(page)).length;
      await saveAgain(page);
      await allHeld(page);
      expect((await sinceFirstEdit(page))[before]).toBe('readEncounter');
      expect((await sentEdits(page)).map(carries)).toEqual([['answers'], REST, [field], [field]]);
      expect(await heldNow(page)).toMatchObject(held);
    },
  );
  test(
    titled(
      `changed-26-${what}-late`,
      `section 20, part (3), the same, and the ${what} comes through afterwards: the next "Save changes" reads, finds the ${what} changed, and sends nothing. The fault: the next press sends without a read`,
    ),
    PIECE,
    async ({ page }) => {
      await correct(page, { guards: true, answers: [{}, {}, { noAnswer: 'late' }] });
      await change(page);
      await saveConfirmed(page);
      const words = await onlyFieldNotKnown(page, what);
      await page.evaluate(() => {
        window.__o4Server.arrive();
      });
      const before = (await sinceFirstEdit(page)).length;
      await saveAgain(page);
      await expect.poll(async () => (await sinceFirstEdit(page))[before]).toBe('readEncounter');
      await expect.poll(async () => ['', words].includes(await said(page))).toBe(false);
      await saysNot(page, FRAGMENT.nothingRecorded);
      expect((await sentEdits(page)).map(carries)).toEqual([['answers'], REST, [field]]);
      expect(await heldNow(page)).toMatchObject(held);
    },
  );
}
