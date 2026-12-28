// A refused edit, piece 2, the read after every refusal: the form is read again whatever the refusal's
// status, and the screen says only what the read shows (docs/forms/nested-groups-finding.md, at the top
// of the repository: section 16, part (b) and checks 7, 9 and 10; section 17, part (1) and checks 16, 17,
// 18 and 20; section 18, part (4), checks 16, 18 and 22). Written from that page before the piece was built; the screen's code is not read.
// Seven of them change an answer and a test in one press, which section 19 has sent as two requests, the
// answers first. They were re-shaped for that by section 20, part (2): what the made-up server refuses,
// loses or keeps is of the request that carries the tests, the second, with the first taken. What each is
// there to catch is as it was. They are on ../pending.json until the two requests are built. The words
// are in ../support/refused-words.ts. Each check names the fault it is there to catch.
import { expect, test, type Page } from '@playwright/test';
import {
  AGGRESSION,
  CD4,
  CLINICIAN,
  HELD,
  MALARIA,
  NEW_DAY,
  NURSE,
  ORDERED,
  TEST,
  VIRAL_LOAD,
  at,
  canSaveAgain,
  carries,
  heldFor,
  heldNow,
  inOrder,
  openEdit,
  said,
  saveAgain,
  saveConfirmed,
  saved,
  says,
  saysNot,
  sentEdits,
  setDate,
  sinceFirstEdit,
  stateIs,
} from '../support/refused.js';
import {
  PULSE_90,
  answersSavedRestNotKnown,
  answersThen,
  correctAndAdd,
} from '../support/changed-answer.js';
import { FRAGMENT, PARTLY, WORDS } from '../support/refused-words.js';
import { action, addTest, chosen, pick, removeOf } from '../support/s6.js';
import { PIECE, input, isPending, titled, typeInto } from '../support/screen.js';
import type { EditAnswer } from '../support/types.js';

/** One check, by its id, declared here so that the runner names this file. */
function check(id: string, words: string, body: (args: { page: Page }) => Promise<void>): void {
  test(titled(id, words), PIECE, body);
}
/** One number changed and saved, on a server that answers the edits as said. */
async function changePulse(page: Page, ...answers: EditAnswer[]): Promise<void> {
  await openEdit(page, saved(HELD.scores), { answers });
  await typeInto(page, 'pulse', '90');
  await action(page, 'save').click();
}
/** The answers typed are on the screen, and can be sent again. */
async function answersKept(page: Page): Promise<void> {
  await expect(input(page, 'pulse')).toHaveValue('90');
  await canSaveAgain(page);
}
/** As if somebody else had changed the form on the server, or a lost request had come through. */
const arrive = (page: Page): Promise<void> => page.evaluate(() => { window.__o4Server.arrive(); }); // prettier-ignore
const readsAgain = (page: Page): Promise<void> => page.evaluate(() => { window.__o4Server.readsAgain(); }); // prettier-ignore

// ---- The read shows the form as it was.

for (const [id, status] of [
  ['refused-7-unchanged-500', 500],
  ['refused-16-unchanged-400', 400],
] as const)
  check(
    id,
    `check ${id === 'refused-7-unchanged-500' ? '7' : '16, first half'}: an edit refused with a ${String(status)}, and the form read and found as it was opened: the screen says that nothing was recorded, the answers stay, and "Save changes" sends the edit again and saves it. The faults: "it is not known" is said of what is known; or the words are said without a read`,
    async ({ page }) => {
      await changePulse(page, { refused: status });
      await says(page, WORDS.nothingRecorded);
      expect(await sinceFirstEdit(page)).toEqual(['editEncounter', 'readEncounter']);
      await answersKept(page);
      await saveAgain(page);
      await stateIs(page, 'editSaved');
      expect(await heldFor(page, 'pulse')).toEqual([90]);
      expect(await sentEdits(page)).toHaveLength(2);
    },
  );

// ---- The read shows that part was kept.

/**
 * Section 17's own case: the date, the provider, a test off and a test on, in one save. The answer beside
 * them is a new one and not a changed one: this server refuses a changed answer beside a test, until the
 * engine sends it otherwise (section 18, part (1)), and the save of the rest must be one it takes.
 */
async function partlyKept(page: Page): Promise<void> {
  await openEdit(page, saved(HELD.scores, { orders: [ORDERED] }), {
    answers: [{ refused: 400, keeping: { struckOrders: true, date: NEW_DAY } }],
  });
  await setDate(page);
  await input(page, 'encProvider').selectOption(CLINICIAN.uuid);
  await typeInto(page, 'three', '55');
  await removeOf(page, 'order1', CD4).click();
  await addTest(page, VIRAL_LOAD);
  await saveConfirmed(page);
}
check(
  'refused-16-partly',
  'check 16, second half: an edit refused with a 400, and the form read and found with a test struck out and the date changed: the two lists, the struck test before anything else, the new test, the provider and the answer as not saved, and never "Nothing was recorded". The fault: a 400 is taken as "nothing was recorded"',
  async ({ page }) => {
    await partlyKept(page);
    await says(page, PARTLY.opening);
    const words = await said(page);
    inOrder(words, [
      PARTLY.opening,
      `${PARTLY.saved} ${PARTLY.testStruck(TEST.cd4)}`,
      PARTLY.dateNow(NEW_DAY),
      PARTLY.notSaved,
      PARTLY.closing,
    ]);
    const [, notSaved = ''] = words.split(PARTLY.notSaved);
    expect(notSaved).toContain(PARTLY.testNotOrdered(TEST.viralLoad));
    expect(notSaved).toContain(PARTLY.providerStill(NURSE));
    // The page gives no words for an answer that was not saved: its label and what was entered.
    expect(notSaved).toMatch(/Score three.*\b55\b/);
    expect(words).not.toContain(FRAGMENT.nothingRecorded);
    await canSaveAgain(page);
    await expect(input(page, 'three')).toHaveValue('55');
    await expect(input(page, 'encDate')).toHaveValue(NEW_DAY);
    await expect(input(page, 'encProvider')).toHaveValue(CLINICIAN.uuid);
    await expect(chosen(page, 'order1', VIRAL_LOAD)).toHaveCount(1);
  },
);
check(
  'refused-17-the-rest',
  'check 17: after a change kept in part, "Save changes" sends only what is not held: the new test, the provider and the answer, by the identities read after the refusal, and neither the struck test nor the date a second time; it is taken, and all is held once. The faults: the next plan is made against the form as it was opened, or the whole edit is sent again',
  async ({ page }) => {
    await partlyKept(page);
    await says(page, PARTLY.opening);
    const group = (await heldNow(page)).observations.find((o) => o['path'] === 'o4-forms-scores');
    await action(page, 'save').click();
    await stateIs(page, 'editSaved');
    const [, second, ...more] = await sentEdits(page);
    expect(more).toEqual([]);
    expect(carries(second)).toEqual(['answers', 'orders', 'provider']);
    expect(second?.orders?.void).toEqual([]);
    expect(second?.orders?.add).toMatchObject([{ concept: VIRAL_LOAD }]);
    expect(second?.replace).toEqual([]);
    expect(second?.add).toMatchObject([{ inGroup: group?.['uuid'], value: 55 }]);
    const held = await heldNow(page);
    expect(held).toMatchObject({
      instant: at(NEW_DAY),
      providers: [{ provider: CLINICIAN.uuid }],
      orders: [{ concept: VIRAL_LOAD }],
    });
    expect(held['orders']).toHaveLength(1);
  },
);
check(
  'refused-17-identities',
  'check 17, where no test is struck out, so that nothing else has the form read before the next edit: the date was kept of a refused change, which gave every answer a new identity: "Save changes" sends the answer alone, by its new identity, and not the date. The fault: the next plan is made against the form as it was opened',
  async ({ page }) => {
    await openEdit(page, saved(HELD.scores), {
      answers: [{ refused: 400, keeping: { date: NEW_DAY } }],
    });
    await typeInto(page, 'pulse', '90');
    await setDate(page);
    await saveConfirmed(page);
    await says(page, PARTLY.opening);
    await saysNot(page, FRAGMENT.nothingRecorded);
    await action(page, 'save').click();
    await stateIs(page, 'editSaved');
    const edits = await sentEdits(page);
    expect(edits.slice(1).map(carries)).toEqual([['answers']]);
    expect(edits[1]?.replace).toMatchObject([{ value: 90 }]);
    expect(await heldFor(page, 'pulse')).toEqual([90]);
    expect((await heldNow(page))['instant']).toBe(at(NEW_DAY));
  },
);
// Section 18, and item 3 of the third trial (refusal-trial-3.md): an ordinary change, a number and one test
// taken off for another, with no change of provider. The refusal keeps the test taken off.
for (const [status, dateToo] of [
  [400, false],
  [500, true],
] as const)
  check(
    `refused-16-ordinary-${String(status)}`,
    `check 16, as sections 18 and 20 have it: a number changed and one test removed for another${dateToo ? ', and the date changed' : ''}; the number taken, the tests after it refused with a ${String(status)}, and the form read and found with the test struck out: the two lists, the struck test first and the number as saved, the new test${dateToo ? ' and the date, which was not sent,' : ''} as not, never "Nothing was recorded" and not "it is not known". The fault: ${status === 400 ? 'a refusal is looked into only where the provider was changed' : 'a 500 is taken for no answer'}`,
    async ({ page }) => {
      await openEdit(page, saved(HELD.scores, { orders: [ORDERED] }), {
        guards: true,
        answers: [{}, { refused: status, keeping: { struckOrders: true } }],
      });
      await typeInto(page, 'pulse', '90');
      await removeOf(page, 'order1', CD4).click();
      await addTest(page, VIRAL_LOAD);
      if (dateToo) {
        await setDate(page);
        await saveConfirmed(page);
      } else await action(page, 'save').click();
      await says(page, PARTLY.opening);
      const words = await said(page);
      inOrder(words, [`${PARTLY.saved} ${PARTLY.testStruck(TEST.cd4)}`, PARTLY.notSaved]);
      const [held = '', notSaved = ''] = words.split(PARTLY.notSaved);
      expect(held).toMatch(PULSE_90);
      expect(notSaved).not.toMatch(PULSE_90);
      expect(notSaved).toContain(PARTLY.testNotOrdered(TEST.viralLoad));
      if (dateToo) {
        expect(notSaved).toMatch(/\bdate\b/);
        expect(held).not.toContain(PARTLY.dateNow(NEW_DAY));
        await expect(input(page, 'encDate')).toHaveValue(NEW_DAY);
      }
      expect(words).not.toContain(FRAGMENT.nothingRecorded);
      expect(words).not.toContain(FRAGMENT.notKnown);
      // And the date is not sent after the refusal.
      await answersThen(page, ['orders']);
      await answersKept(page);
    },
  );
check(
  'refused-16-otherwise',
  'section 17, part (1), the third of the lists: an answer that the refused edit left as neither what was there nor what was entered is told with all three values, and not as saved. The fault: whatever has changed is told as saved',
  async ({ page }) => {
    await changePulse(page, { refused: 400, keeping: { values: { pulse: 77 } } });
    await says(page, 'Pulse (made up)');
    const words = await said(page);
    for (const value of [80, 90, 77]) expect(words).toMatch(new RegExp(`\\b${String(value)}\\b`));
    const listed = words.slice(words.indexOf(PARTLY.saved)).split(PARTLY.notSaved)[0] ?? '';
    if (words.includes(PARTLY.saved)) expect(listed).not.toMatch(/Pulse \(made up\)[^;.]*\b90\b/);
    expect(words).not.toContain(FRAGMENT.nothingRecorded);
  },
);

// ---- The hint, while a changed answer beside a diagnosis or a test may be refused (section 18, 2a).

/**
 * The hint goes when the answers are sent apart from the diagnoses and tests, by the project owner's yes of
 * 28 December 2026 (section 19, part (4)). True until that build takes the entry of
 * changed-22-no-hint off ../pending.json: refused-22-test and refused-22-diagnosis hold the hint, exactly as
 * before, while it is true, and that there is none from then on. The builder edits neither.
 */
const hintStands = isPending('changed-22-no-hint');

const changedPulse = (page: Page): Promise<void> => typeInto(page, 'pulse', '90');
const swap = async (page: Page): Promise<void> => {
  await removeOf(page, 'order1', CD4).click();
  await addTest(page, VIRAL_LOAD);
};
const HINTED: [string, string, (page: Page) => Promise<void>, boolean][] = [
  [
    'test',
    'a number changed and a test added',
    async (page) => {
      await changedPulse(page);
      await addTest(page, VIRAL_LOAD);
    },
    hintStands,
  ],
  [
    'diagnosis',
    'a number changed and a diagnosis added',
    async (page) => {
      await changedPulse(page);
      await pick(page, 'finalDiagnosisId', MALARIA);
    },
    hintStands,
  ],
  ['not-beside', 'a number changed, and no diagnosis and no test', changedPulse, false],
  [
    'not-changed',
    'an answer added and one test taken off for another, and no held answer changed',
    async (page) => {
      await typeInto(page, 'three', '55');
      await swap(page);
    },
    false,
  ],
];
for (const [id, what, change, hinted] of HINTED)
  check(
    `refused-22-${id}`,
    `check 22: ${what}, refused with a 400, and the form read and found as it was: "nothing was recorded", ${hinted ? 'and to save the changed answers first, then the diagnoses and tests' : 'and no such hint'}. The fault: ${hinted ? 'the same save is offered again, and is refused again, with no word of the way through' : 'the hint is given after every refusal, or for either half alone'}`,
    async ({ page }) => {
      await openEdit(page, saved(HELD.scores, { orders: [ORDERED] }), {
        answers: [{ refused: 400 }],
      });
      await change(page);
      await action(page, 'save').click();
      await says(page, WORDS.nothingRecorded);
      if (hinted) await says(page, WORDS.answersFirst);
      else await saysNot(page, WORDS.answersFirst);
    },
  );
check(
  'refused-22-partly',
  'section 18, part (2) a, as section 20, part (2), and the project owner’s yes have it: a number changed and one test taken off for another; the number taken, the tests after it refused, the test taken off kept so: the two lists, and no hint to save the answers first, for they are saved; the next "Save changes" sends the new test alone. The fault: the hint is left behind where part was kept',
  async ({ page }) => {
    await openEdit(page, saved(HELD.scores, { orders: [ORDERED] }), {
      guards: true,
      answers: [{}, { refused: 400, keeping: { struckOrders: true } }],
    });
    await changedPulse(page);
    await swap(page);
    await action(page, 'save').click();
    await says(page, PARTLY.opening);
    await saysNot(page, WORDS.answersFirst);
    await answersThen(page, ['orders']);
    await saveAgain(page);
    await stateIs(page, 'editSaved');
    const [, , third, ...more] = await sentEdits(page);
    expect(more).toEqual([]);
    expect(carries(third)).toEqual(['orders']);
    expect(third?.orders).toMatchObject({ void: [], add: [{ concept: VIRAL_LOAD }] });
  },
);

// ---- The read cannot be made.

check(
  'refused-9-not-read',
  'check 9: an edit refused with a 500 and the form not readable: "it is not known", the answers stay; the next "Save changes" reads the form before it sends anything, finds it as it was, and sends. The faults: "nothing was recorded" is said unread; the first plan is sent again blind',
  async ({ page }) => {
    await changePulse(page, { refused: 500, thenReadsFail: true });
    await says(page, WORDS.notRead);
    await saysNot(page, FRAGMENT.nothingRecorded);
    await answersKept(page);
    await readsAgain(page);
    const before = (await sinceFirstEdit(page)).length;
    await saveAgain(page);
    await stateIs(page, 'editSaved');
    expect((await sinceFirstEdit(page)).slice(before)).toEqual(['readEncounter', 'editEncounter', 'readEncounter']); // prettier-ignore
    expect(await heldFor(page, 'pulse')).toEqual([90]);
  },
);
check(
  'refused-9-changed',
  'check 9, its other end, and the same for a 400, as section 20 has it: a number changed and a test removed; the number taken and read as held, the test after it refused and kept struck out, and that could not be read, while somebody else has corrected another answer: the answers are told as saved, of the test that the form could not be read, never "Nothing was recorded"; the next "Save changes" reads, finds the form changed, sends nothing and says something else than before. The fault: a 400 needs no read, or a changed form is written over; or what is known of the answers is not said',
  async ({ page }) => {
    // The other answer is what a save sent without a read would write over: of this change nothing is left.
    const keeping = { struckOrders: true, values: { two: 38 } };
    await openEdit(page, saved(HELD.scores, { orders: [ORDERED] }), {
      guards: true,
      answers: [{}, { refused: 400, keeping, thenReadsFail: true }],
    });
    await typeInto(page, 'pulse', '90');
    await removeOf(page, 'order1', CD4).click();
    await action(page, 'save').click();
    // The page gives no whole sentence: the answers as saved, then the test, and that the form was not read.
    await expect
      .poll(() => said(page), { timeout: 10_000 })
      .toMatch(/could not (then )?(be )?read/);
    const words = await said(page);
    const from = words.search(new RegExp(`${FRAGMENT.answersSaved}|${PULSE_90.source}`));
    expect(from, `the answers told as saved in: ${words}`).toBeGreaterThanOrEqual(0);
    expect(words.slice(0, from)).not.toContain(FRAGMENT.notKnown);
    expect(words.slice(from)).toMatch(new RegExp(`\\btests?\\b|${TEST.cd4}`, 'i'));
    // Today's sentence says it of all the changes, the answers too.
    expect(words).not.toContain('whether your changes were saved');
    expect(words).not.toContain(FRAGMENT.nothingRecorded);
    await answersThen(page, ['orders']);
    await readsAgain(page);
    const before = (await sinceFirstEdit(page)).length;
    await saveAgain(page);
    await expect.poll(async () => (await sinceFirstEdit(page)).length).toBeGreaterThan(before);
    await expect.poll(async () => ['', words].includes(await said(page))).toBe(false);
    await saysNot(page, FRAGMENT.nothingRecorded);
    expect(await sentEdits(page)).toHaveLength(2);
    expect(await heldFor(page, 'two')).toEqual([38]);
    await expect(input(page, 'pulse')).toHaveValue('90');
  },
);

// ---- No answer at all.

for (const [id, answer] of [
  ['refused-10-no-answer', { noAnswer: 'lost' }],
  ['refused-10-no-answer-503', { noAnswer: 'lost', noAnswerStatus: 503 }],
] as [string, EditAnswer][])
  check(
    id,
    `check 10: no answer comes to the edit${answer.noAnswerStatus ? ' but a 503 from what stands before the server' : ''}, and the form, read straight after, would be as it was: "it is not known", and never "nothing was recorded"; the next "Save changes" reads before it sends, and then it is saved. The faults: a read made straight after is taken as proof; the next press sends blind`,
    async ({ page }) => {
      await changePulse(page, answer);
      await says(page, FRAGMENT.notKnown);
      await saysNot(page, FRAGMENT.nothingRecorded);
      await answersKept(page);
      const before = (await sinceFirstEdit(page)).length;
      await saveAgain(page);
      await stateIs(page, 'editSaved');
      expect((await sinceFirstEdit(page)).slice(before)).toEqual(['readEncounter', 'editEncounter', 'readEncounter']); // prettier-ignore
    },
  );
/** The test ordered once, and the number held once. */
async function onceEach(page: Page): Promise<void> {
  expect((await heldNow(page))['orders']).toMatchObject([{ concept: VIRAL_LOAD }]);
  expect(await heldFor(page, 'pulse')).toEqual([90]);
}
check(
  'refused-10-late',
  'check 10, why a read straight after proves nothing, as section 20 has it: a number changed and a test added; the number taken, no answer to the test, which comes through afterwards: the number is told as saved, and of the test it is not known; the next "Save changes" reads, finds the form changed, and sends nothing: the test is ordered once. The fault: the edit is sent a second time',
  async ({ page }) => {
    await correctAndAdd(page, { guards: true, answers: [{}, { noAnswer: 'late' }] }, []);
    await answersSavedRestNotKnown(page);
    await arrive(page);
    const [words, before] = [await said(page), (await sinceFirstEdit(page)).length];
    await saveAgain(page);
    await expect.poll(async () => (await sinceFirstEdit(page))[before]).toBe('readEncounter');
    await expect.poll(async () => ['', words].includes(await said(page))).toBe(false);
    await saysNot(page, FRAGMENT.nothingRecorded);
    expect((await sentEdits(page)).map(carries)).toEqual([['answers'], ['orders']]);
    await onceEach(page);
  },
);
check(
  'refused-10-late-first',
  'section 20, part (2), the twin of refused-10-late: the same change, and it is the first request, the number, that gets no answer and comes through afterwards: the test is not sent after it, "it is not known" is said, and never "Nothing was recorded"; the next "Save changes" reads, finds the number held, and sends the test alone, in that one press: the number is held once and the test ordered once. The faults: the test is sent though it is not known what came of the number; the number is sent a second time; or the press sends nothing, and the test is left out',
  async ({ page }) => {
    await correctAndAdd(page, { guards: true, answers: [{ noAnswer: 'late' }] }, []);
    await says(page, FRAGMENT.notKnown);
    await saysNot(page, FRAGMENT.nothingRecorded);
    await saysNot(page, FRAGMENT.answersSaved);
    expect((await sentEdits(page)).map(carries)).toEqual([['answers']]);
    await arrive(page);
    const before = (await sinceFirstEdit(page)).length;
    await saveAgain(page);
    await stateIs(page, 'editSaved');
    expect((await sinceFirstEdit(page))[before]).toBe('readEncounter');
    expect((await sentEdits(page)).map(carries)).toEqual([['answers'], ['orders']]);
    await onceEach(page);
  },
);

// ---- The session or the visit ended: said first, and nothing said of what was recorded.

for (const status of [400, 500]) {
  check(
    `refused-18-session-${String(status)}`,
    `check 18, a ${String(status)}: an edit refused and the session ended, so that the form cannot be read: the screen says that she is no longer logged in, and does not say "Nothing was recorded". The fault: today’s sentence for an ended session says both, or a 500 is taken for no answer`,
    async ({ page }) => {
      await openEdit(page, saved(HELD.scores), {
        answers: [{ refused: status, thenReadsFail: true }],
      });
      await typeInto(page, 'pulse', '90');
      await page.evaluate(() => {
        window.__o4.setup.session = { authenticated: false, provider: null, location: null };
      });
      await action(page, 'save').click();
      await says(page, FRAGMENT.loggedOut);
      await saysNot(page, FRAGMENT.nothingRecorded);
      await expect(input(page, 'pulse')).toHaveValue('90');
    },
  );
  check(
    `refused-18-visit-${String(status)}`,
    `check 18, a ${String(status)}, for a visit that has ended (section 17, part (1), step 2): a test removed and a number changed; the number taken, the test after it refused and kept struck out (section 20, part (2)): the screen says that the visit was ended, and does not say "Nothing was recorded". The fault: today’s sentence for an ended visit says both, or a 500 is taken for no answer`,
    async ({ page }) => {
      await openEdit(
        page,
        saved(HELD.scores, { orders: [ORDERED] }),
        { guards: true, answers: [{}, { refused: status, keeping: { struckOrders: true } }] },
        { visitStopped: '2026-12-22T09:00:00.000+0000' },
      );
      await removeOf(page, 'order1', CD4).click();
      await typeInto(page, 'pulse', '90');
      await action(page, 'save').click();
      await says(page, FRAGMENT.visitEnded);
      await saysNot(page, FRAGMENT.nothingRecorded);
      await answersThen(page, ['orders']);
      await expect(input(page, 'pulse')).toHaveValue('90');
    },
  );
}

// ---- The read sees a group member's own date.

check(
  'refused-20-member-date',
  'check 20, on the screen: an answer in a group, held with another date of its own than the one on the screen: "Not confirmed as saved", and the answer’s date is named. The fault: a member’s own date is not looked at (the core suite’s refused-20 holds that it is asked of the server)',
  async ({ page }) => {
    await openEdit(page, saved(HELD.datedScores), {
      answers: [{ holds: { ownDates: { inGroup: '2026-12-01' } } }],
    });
    await typeInto(page, 'pulse', '90');
    await action(page, 'save').click();
    await says(page, FRAGMENT.notConfirmed);
    expect(await said(page)).toMatch(/inGroup|Result in the group/);
  },
);
