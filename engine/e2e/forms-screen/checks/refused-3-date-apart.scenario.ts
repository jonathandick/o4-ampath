// A refused edit, piece 3, the date sent apart: an edit that changes the form's date or place and
// anything else goes as two requests, the answers first, then the date and the place alone
// (docs/forms/nested-groups-finding.md, at the top of the repository: section 16, part (a) and checks 1,
// 2, 4, 5 and 6; section 17, part (3) and checks 14 and 19). Written from that page before the piece was
// built; the screen's code is not read. The words are in ../support/refused-words.ts. Each check names
// the fault it is there to catch.
import { expect, test, type Page } from '@playwright/test';
import {
  CLINICIAN,
  HELD,
  HELD_DAY,
  LABEL,
  LATER_DAY,
  MALARIA,
  NEW_DAY,
  OWN_DAY,
  VIRAL_LOAD,
  WARD,
  at,
  canSaveAgain,
  carries,
  confirmationSaid,
  heldFor,
  heldNow,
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
import { FRAGMENT, WORDS } from '../support/refused-words.js';
import { action, addTest, pick } from '../support/s6.js';
import { PIECE, input, titled, typeInto } from '../support/screen.js';
import type { EditAnswer, KeepingServer } from '../support/types.js';

/** One check, by its id, declared here so that the runner names this file. */
function check(id: string, words: string, body: (args: { page: Page }) => Promise<void>): void {
  test(titled(id, words), PIECE, body);
}
const toWard = (page: Page) => input(page, 'encLocation').selectOption(WARD);
const addScore = (page: Page): Promise<void> => typeInto(page, 'three', '55');
/** An answer added in a held group, and the date changed: the edit the trials were about. */
async function scoreAndDate(page: Page, server: KeepingServer = {}): Promise<void> {
  await openEdit(page, saved(HELD.scores), server);
  await addScore(page);
  await setDate(page);
  await saveConfirmed(page);
}
const APART = ['editEncounter', 'readEncounter', 'editEncounter', 'readEncounter'];

// ---- What is sent, and in what order.

const FIELDS: [string, string, (page: Page) => Promise<unknown>, string[]][] = [
  ['refused-1-date', 'check 1: the date changed', (page) => setDate(page), ['date']],
  ['refused-2-place', 'check 2: the place changed', toWard, ['location']],
  [
    'refused-2-both',
    'check 2: the date and the place changed',
    async (page) => {
      await setDate(page);
      await toWard(page);
    },
    ['date', 'location'],
  ],
];
for (const [id, what, change, fields] of FIELDS)
  check(
    id,
    `${what}, and an answer added in a held group: two requests, the first with the answer and with no date and no place, read back before the second, which has only those; it is told as saved. The faults: one request; the date first; the second carries answers, by identities the first has made old`,
    async ({ page }) => {
      await openEdit(page, saved(HELD.scores));
      await addScore(page);
      await change(page);
      await saveConfirmed(page);
      await stateIs(page, 'editSaved');
      const edits = await sentEdits(page);
      expect(edits.map(carries)).toEqual([['answers'], fields]);
      expect(edits[0]?.add).toMatchObject([{ inGroup: 'held scores', value: 55 }]);
      expect(await sinceFirstEdit(page)).toEqual(APART);
      expect(await heldNow(page)).toMatchObject({
        instant: at(fields.includes('date') ? NEW_DAY : HELD_DAY),
        location: fields.includes('location') ? WARD : 'location-made-up-1',
      });
      expect(await heldFor(page, 'three')).toEqual([55]);
    },
  );

const BESIDE: [string, string, (page: Page) => Promise<unknown>, string[]][] = [
  ['value', 'one value outside any group', (page) => typeInto(page, 'pulse', '90'), ['answers']],
  ['cleared', 'an answer cleared', (page) => typeInto(page, 'pulse', ''), ['answers']],
  [
    'provider',
    'the provider',
    (page) => input(page, 'encProvider').selectOption(CLINICIAN.uuid),
    ['provider'],
  ],
  ['diagnosis', 'a diagnosis', (page) => pick(page, 'finalDiagnosisId', MALARIA), ['diagnoses']],
  ['order', 'a test ordered', (page) => addTest(page, VIRAL_LOAD), ['orders']],
];
for (const [id, what, change, first] of BESIDE)
  check(
    `refused-14-${id}`,
    `check 14, and section 17, part (3), "why all": the date changed, and ${what}: two requests, the date alone in the second, and every answer held is under the new date. The fault: only the shapes the trials met are sent apart${id === 'order' ? '; in one request the server leaves the held answers under the old date, and says that all went well' : ''}`,
    async ({ page }) => {
      await openEdit(page, saved(HELD.scores));
      await change(page);
      await setDate(page);
      await saveConfirmed(page);
      await stateIs(page, 'editSaved');
      const edits = (await sentEdits(page)).map(carries);
      expect(edits).toHaveLength(2);
      // The unchanged answers may be sent again beside the change, by identity, or left out.
      expect(edits[0]?.filter((x) => x !== 'answers' || first.includes('answers'))).toEqual(first);
      expect(edits[1]).toEqual(['date']);
      const held = await heldNow(page);
      expect(held['instant']).toBe(at(NEW_DAY));
      expect(held.observations.filter((o) => o['date'] !== undefined)).toEqual([]);
    },
  );
check(
  'refused-14-one',
  'check 14, what stays one request: the date alone, and an answer added in a held group with the date as it was. The fault: every edit is sent as two, the second or the first with nothing in it',
  async ({ page }) => {
    await openEdit(page, saved(HELD.scores));
    await setDate(page);
    await saveConfirmed(page);
    await stateIs(page, 'editSaved');
    expect((await sentEdits(page)).map(carries)).toEqual([['date']]);
    const other = await page.context().newPage();
    await openEdit(other, saved(HELD.scores));
    await addScore(other);
    await action(other, 'save').click();
    await stateIs(other, 'editSaved');
    expect((await sentEdits(other)).map(carries)).toEqual([['answers']]);
  },
);

// ---- The second is not sent unless the first is held as meant.

const STOPPED: [string, string, EditAnswer, string][] = [
  ['refused', 'the first is refused', { refused: 500 }, WORDS.nothingRecorded],
  ['otherwise', 'the first is taken and held otherwise', { holds: { values: { pulse: 77 } } }, FRAGMENT.notConfirmed], // prettier-ignore
  ['not-read', 'the first is taken and cannot be read back', { thenReadsFail: true }, 'could not be read back'], // prettier-ignore
];
for (const [id, what, answer, words] of STOPPED)
  check(
    `refused-4-${id}`,
    `check 4: ${what}: the second request is not sent, the form keeps its date, the answers stay, and the screen says what became of the first. The fault: the date is sent whatever came of the answers`,
    async ({ page }) => {
      await scoreAndDate(page, { answers: [answer] });
      await says(page, words);
      expect((await sentEdits(page)).map(carries)).toEqual([['answers']]);
      expect((await heldNow(page))['instant']).toBe(at(HELD_DAY));
      await expect(input(page, 'three')).toHaveValue('55');
      await expect(input(page, 'encDate')).toHaveValue(NEW_DAY);
    },
  );

// ---- Told as saved only when both halves are held.

const UNTRUE: [string, string, EditAnswer][] = [
  ['date', 'the date is held as it was', { holds: { instant: at(HELD_DAY) } }],
  ['place', 'another place is held', { holds: { location: 'location-made-up-1' } }],
  ['answer', 'an answer is held otherwise', { holds: { values: { pulse: 77 } } }],
];
for (const [id, what, second] of UNTRUE)
  check(
    `refused-5-${id}`,
    `check 5: both requests taken, and ${what}: "Not confirmed as saved", and not told as saved. The fault: ${id === 'answer' ? 'the answers are not compared again after the date is changed' : 'the date and the place held are not compared with those sent'}`,
    async ({ page }) => {
      await openEdit(page, saved(HELD.scores), { answers: [{}, second] });
      await addScore(page);
      await setDate(page);
      await toWard(page);
      await saveConfirmed(page);
      await says(page, FRAGMENT.notConfirmed);
      expect((await sentEdits(page)).map(carries)).toEqual([['answers'], ['date', 'location']]);
      await stateIs(page, 'notTheSame');
    },
  );

// ---- The first taken, the second not.

check(
  'refused-6-date-refused',
  'check 6: the answers taken and the date refused: the screen says that the answers were saved and the date was not, and names the day still held; the new date stays on the screen; "Save changes" then sends the date alone, and it is saved. The faults: "Nothing was recorded" is said of a save in part; the answers are sent a second time',
  async ({ page }) => {
    await scoreAndDate(page, { answers: [{}, { refused: 500 }] });
    await says(page, WORDS.dateNotChanged(HELD_DAY));
    await saysNot(page, FRAGMENT.nothingRecorded);
    await expect(input(page, 'encDate')).toHaveValue(NEW_DAY);
    await expect(input(page, 'three')).toHaveValue('55');
    await canSaveAgain(page);
    await saveAgain(page);
    await stateIs(page, 'editSaved');
    expect((await sentEdits(page)).map(carries)).toEqual([['answers'], ['date'], ['date']]);
    expect((await heldNow(page))['instant']).toBe(at(NEW_DAY));
    expect(await heldFor(page, 'three')).toEqual([55]);
  },
);
for (const [id, what, second] of [
  ['refused-6-no-answer', 'no answer comes to the date', { noAnswer: 'lost' }],
  ['refused-6-not-read', 'the date is refused and the form cannot be read', { refused: 500, thenReadsFail: true }], // prettier-ignore
] as [string, string, EditAnswer][])
  check(
    id,
    `section 16, part (a), the third outcome: the answers taken, and ${what}: the screen says that the answers were saved, and that it is not known whether the date was changed; the next "Save changes" reads before it sends, and sends the date alone. The fault: what is known of the answers is not said, or is sent again`,
    async ({ page }) => {
      await scoreAndDate(page, { answers: [{}, second] });
      await says(page, FRAGMENT.answersSaved);
      await says(page, FRAGMENT.notKnown);
      await saysNot(page, FRAGMENT.nothingRecorded);
      await page.evaluate(() => {
        window.__o4Server.readsAgain();
      });
      const before = (await sinceFirstEdit(page)).length;
      await saveAgain(page);
      await stateIs(page, 'editSaved');
      expect((await sinceFirstEdit(page))[before]).toBe('readEncounter');
      expect((await sentEdits(page)).map(carries)).toEqual([['answers'], ['date'], ['date']]);
    },
  );

// ---- An answer's own date that is the form's old day.

const OWN = `[id="o4q-result-date"]`;
// The form's day is moved later. Moved earlier, as in the page's own example, the save is held before the
// confirmation: an answer's own date may not be after the form's day.
/** The new day, in the list of what was changed, with the answer it belongs to. */
const TOLD = /Date of GeneXpert result[^;]*\b20 Dec(ember)? 2026/;
check(
  'refused-19-own-date',
  'check 19: a date change on a form where one answer’s own date is the form’s old day, and another’s is not: the confirmation names the first with both days, and not the second; after the save the new day is told among the changes, the edit is told as saved, and the second keeps its day. The faults: the date moves unsaid; or the save is told as "Not confirmed"',
  async ({ page }) => {
    await openEdit(page, saved([...HELD.result, ...HELD.other]));
    await expect(page.locator(OWN)).toHaveValue(HELD_DAY);
    await setDate(page, LATER_DAY);
    await action(page, 'save').click();
    await stateIs(page, 'confirmDateOrLocation');
    const words = await confirmationSaid(page);
    expect(words).toContain(WORDS.ownDateMoves(LABEL.result, HELD_DAY, LATER_DAY));
    expect(words).not.toContain(`The date of '${LABEL.other}'`);
    await action(page, 'confirm').click();
    await stateIs(page, 'editSaved');
    expect(await said(page)).toMatch(TOLD);
    await saysNot(page, FRAGMENT.notConfirmed);
    const held = (await heldNow(page)).observations;
    const own = (id: string) => held.find((o) => o['path'] === `o4-forms-${id}`)?.['date'];
    expect([own('result'), own('other')]).toEqual([undefined, OWN_DAY]);
  },
);
check(
  'refused-19-entered',
  'check 19, "as held or as entered": an answer given in the same edit with the form’s old day as its own is named in the confirmation too, and the edit is told as saved. The fault: only what was held is looked at',
  async ({ page }) => {
    await openEdit(page, saved(HELD.scores));
    await input(page, 'result').selectOption({ index: 1 });
    await page.locator(OWN).fill(HELD_DAY);
    await page.locator(OWN).blur();
    await setDate(page, LATER_DAY);
    await action(page, 'save').click();
    await stateIs(page, 'confirmDateOrLocation');
    expect(await confirmationSaid(page)).toContain(
      WORDS.ownDateMoves(LABEL.result, HELD_DAY, LATER_DAY),
    );
    await action(page, 'confirm').click();
    await stateIs(page, 'editSaved');
    await saysNot(page, FRAGMENT.notConfirmed);
    expect((await sentEdits(page)).map(carries)).toEqual([['answers'], ['date']]);
  },
);
