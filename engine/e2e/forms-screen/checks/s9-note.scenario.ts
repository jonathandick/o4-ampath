// Sprint 9 on the screen: a note from earlier in this same visit, offered beside the question that asks
// for it (specs/o4-forms-s9-amendment.md, rows S9-Ga, Gc, Gd and Ge, with part 0a's mends 1 to 3; the
// mockup S9 103). Written from those, section 22e of the design note (item 4,
// "Fixed by the slice") and AMPATH's own form file alone; the screen's code is not read. The page's
// made-up `sameVisitNote` answers from the check's set-up: which of a visit's notes it is, one struck
// out and one of an earlier visit are the data layer's, held on the backend. Every person is made up.
import { expect, test, type Page } from '@playwright/test';
import { heldEncounter, saidIn } from '../support/made-up.js';
import { action } from '../support/s6.js';
import { DISCHARGE, nine, note, questionOf, typeOver, useNote } from '../support/s9.js';
import {
  PIECE,
  axeProblems,
  calls,
  input,
  open,
  row,
  tabTo,
  titled,
  type Setup,
} from '../support/screen.js';

/** One check, by its id, declared here so that the runner names this file. */
function check(id: string, words: string, body: (args: { page: Page }) => Promise<void>): void {
  test(titled(id, words), PIECE, body);
}

const RESULTS = 'investigationResultsReceived';
/** The clinical addendum's kind of encounter, and the concept of its results, as the form names them. */
const ADDENDUM = '4e346fd8-d326-4399-aa4f-a0c0b489f029';
const CONCEPT = questionOf(DISCHARGE, RESULTS).questionOptions.concept ?? '';
const TEXT = 'Haemoglobin 9.1. Chest X-ray clear.';
const GIVEN = { text: TEXT, instant: '2026-12-22T09:10:00.000+0000', from: 'Clinical addendum' };
const OFFER = `From Clinical addendum, today, 09:10, in this visit: “${TEXT}”`;
const FAILED = 'An earlier note could not be looked for. Type the results.';
const WOMAN_52 = { gender: 'female', birthDate: '1974-05-02' };
const discharge = (more: Setup = {}): Setup =>
  nine(DISCHARGE, { patient: WOMAN_52, note: GIVEN, ...more });
/** The browser's own clock, by which "today" is told, set to the page's day (22e, item 1). */
const clockAt = (page: Page, when: string): Promise<void> =>
  page.clock.setSystemTime(new Date(`${when}Z`));
/** Nothing is offered and nothing is said of a note. */
async function silent(page: Page): Promise<void> {
  await expect(input(page, RESULTS)).toHaveValue('');
  await expect(note(page, RESULTS)).toHaveCount(0);
  await expect(useNote(page, RESULTS)).toHaveCount(0);
  await expect(page.locator('[data-o4-form]')).not.toContainText(/in this visit:|earlier note/i);
}

check(
  's9-screen-Ga',
  'S9-Ga: inpatient discharge v1.0 opens; the visit’s note is asked for once, by its kind and concept; its text is offered beside "Investigation results received" with the kind of note, "today" and the hour, and is not filled in; pressed with the mouse, "Use this value" puts the whole text in the box, the focus in it, and says so once; what she types goes on after it; axe clean (S9 103; planted fault 14)',
  async ({ page }) => {
    await clockAt(page, '2026-12-22T09:30:00');
    await open(page, discharge());
    expect((await calls(page, 'sameVisitNote')).map((c) => c.args)).toEqual([
      ['visit-made-up-1', ADDENDUM, CONCEPT],
    ]);
    const offered = note(page, RESULTS, 'offered');
    await expect(offered).toContainText(OFFER);
    await expect(input(page, RESULTS)).toHaveValue('');
    const button = useNote(page, RESULTS);
    await expect(button).toHaveText('Use this value');
    await expect(button).toHaveAccessibleDescription(new RegExp('Haemoglobin 9\\.1'));
    expect(await axeProblems(page)).toEqual([]);
    await button.click();
    await expect(input(page, RESULTS)).toHaveValue(TEXT);
    await expect(input(page, RESULTS)).toBeFocused();
    expect(await saidIn(page, `Investigation results received: ${TEXT}`)).toBe(1);
    await page.keyboard.press('ControlOrMeta+End');
    await page.keyboard.type(' Repeat Hb in one week.');
    await expect(input(page, RESULTS)).toHaveValue(`${TEXT} Repeat Hb in one week.`);
    expect(await calls(page, 'sameVisitNote')).toHaveLength(1);
    expect(await axeProblems(page)).toEqual([]);
  },
);

for (const key of ['Enter', 'Space'] as const)
  check(
    `s9-screen-Ga-${key.toLowerCase()}`,
    `S9-Ga by keyboard alone: Tab from the box to "Use this value", and ${key} puts the text in the box with the focus in it; Tab on the way, and the arrows on the button, take nothing (S9 103; planted fault 14)`,
    async ({ page }) => {
      await open(page, discharge());
      await input(page, RESULTS).focus();
      await tabTo(page, useNote(page, RESULTS), 4);
      for (const arrow of ['ArrowDown', 'ArrowUp']) await page.keyboard.press(arrow);
      await expect(input(page, RESULTS)).toHaveValue('');
      await page.keyboard.press(key);
      await expect(input(page, RESULTS)).toHaveValue(TEXT);
      await expect(input(page, RESULTS)).toBeFocused();
    },
  );

check(
  's9-screen-Ga-empty-box',
  'S9-Ga, as mended: the offer and its button stand while the box is empty; a letter typed takes them away, and the box emptied brings them back; taken and then emptied, they are back again (planted fault 14)',
  async ({ page }) => {
    await open(page, discharge());
    const there = async (n: 0 | 1): Promise<void> => {
      await expect(note(page, RESULTS, 'offered')).toHaveCount(n);
      await expect(useNote(page, RESULTS)).toHaveCount(n);
    };
    await there(1);
    await input(page, RESULTS).focus();
    await page.keyboard.type('H');
    await there(0);
    await expect(input(page, RESULTS)).toHaveValue('H');
    await page.keyboard.press('Backspace');
    await there(1);
    // By keyboard: with the focus still in the box, a click is the lost one of S9-Ra (s9-screen-Ra-note).
    await useNote(page, RESULTS).focus();
    await page.keyboard.press('Enter');
    await expect(input(page, RESULTS)).toHaveValue(TEXT);
    await there(0);
    await typeOver(page, input(page, RESULTS), '');
    await there(1);
  },
);

check(
  's9-screen-Ga-yesterday',
  'S9-Ga, as mended: a note of this visit written on another day is offered with its day, "22 Dec 2026, 09:10", and not "today" (planted fault 14)',
  async ({ page }) => {
    await clockAt(page, '2026-12-23T08:00:00');
    await open(
      page,
      discharge({
        now: '2026-12-23T08:00:00',
        visitStartDatetime: '2026-12-21T07:00:00.000+0000',
      }),
    );
    await expect(note(page, RESULTS, 'offered')).toContainText(
      `From Clinical addendum, 22 Dec 2026, 09:10, in this visit: “${TEXT}”`,
    );
    await expect(note(page, RESULTS, 'offered')).not.toContainText('today');
  },
);

check(
  's9-screen-Gc',
  'S9-Gc: there is no such note in this visit: the form opens, nothing is offered and nothing is said (S9 103; planted fault 15)',
  async ({ page }) => {
    await open(page, discharge({ note: null }));
    expect(await calls(page, 'sameVisitNote')).toHaveLength(1);
    await silent(page);
    expect(await axeProblems(page)).toEqual([]);
  },
);

for (const [id, words, more] of [
  ['refused', 'the server does not answer that one read', { fail: ['sameVisitNote'] }],
  ['throws', 'the call throws', { noteThrows: true }],
] as [string, string, Setup][])
  check(
    `s9-screen-Gd-${id}`,
    `S9-Gd: ${words}: the form opens all the same; "${FAILED}", with no button; what she types is taken; axe clean (S9 103; planted fault 16)`,
    async ({ page }) => {
      await open(page, discharge(more));
      await expect(note(page, RESULTS, 'failed')).toHaveText(FAILED);
      await expect(note(page, RESULTS, 'offered')).toHaveCount(0);
      await expect(useNote(page, RESULTS)).toHaveCount(0);
      expect(await axeProblems(page)).toEqual([]);
      await typeOver(page, input(page, RESULTS), 'Hb 9.1');
      await expect(input(page, RESULTS)).toHaveValue('Hb 9.1');
      await expect(action(page, 'save')).toBeEnabled();
    },
  );

check(
  's9-screen-Ge-edit',
  'S9-Ge: a saved discharge form with no results on it opened to edit, in the same visit: nothing is looked up and nothing is offered (planted fault 15)',
  async ({ page }) => {
    const { encounterType } = JSON.parse(DISCHARGE) as { encounterType: string };
    const saved = {
      ...heldEncounter('2026-12-22T08:00:00.000+0000', [
        ['lengthOfStay', questionOf(DISCHARGE, 'lengthOfStay').questionOptions.concept ?? '', 3],
      ]),
      encounterType,
    };
    await open(page, discharge({ saved, encounterUuid: saved.uuid }), 'editOpen');
    await expect(row(page, RESULTS)).toHaveCount(1);
    expect(await calls(page, 'sameVisitNote')).toEqual([]);
    await silent(page);
  },
);

check(
  's9-screen-Ge-no-visit',
  'S9-Ge: the form opened for a patient with no visit: nothing is looked up and nothing is offered (planted fault 15)',
  async ({ page }) => {
    const setup: Setup = {
      ...discharge(),
      visitUuid: '',
      visitStartDatetime: '',
      visit: null,
    };
    delete setup.visitTypeUuid;
    await open(page, setup);
    await expect(row(page, RESULTS)).toHaveCount(1);
    expect(await calls(page, 'sameVisitNote')).toEqual([]);
    await silent(page);
  },
);
