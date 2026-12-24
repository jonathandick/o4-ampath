// Sprint 6 on the screen: a detail of the person, and an answer's own date
// (specs/o4-forms-s6-amendment.md, S6-Pa to S6-Pl and S6-Ta to S6-Td, as mended in its part 0a: a
// cleared detail removes nothing; the mockups S6 50, 51, 54 and 62). S6-Ph, S6-Pi, S6-Pk and S6-Pl
// are the panel's own steps, and these are their only checks (section 20a, item 6; planted faults
// 19, 20 and 22). Written by session 6E from those and sections 20 (items 4 and 5) and 20a (item 1)
// of the design note alone; the screen's code is not read. Every person is made up.
import { expect, test, type Page } from '@playwright/test';
import { DETECTED } from '../../forms/support/s6.js';
import {
  DATED,
  DETAILS,
  MOTHER,
  RECORD,
  RESULT,
  TODAY,
  TYPES,
  action,
  banner,
  callOrder,
  labelOf,
  observation,
  said,
  savedSlice,
  sentEdit,
} from '../support/s6.js';
import {
  PIECE,
  axeProblems,
  calls,
  describedBy,
  input,
  observationsAt,
  open,
  panel,
  row,
  sentPlan,
  tabTo,
  titled,
  typeInto,
  type Setup,
} from '../support/screen.js';

/** One check, by its id, declared here so that the runner names this file. */
function check(id: string, words: string, body: (args: { page: Page }) => Promise<void>): void {
  test(titled(id, words), PIECE, body);
}
const state = (page: Page, name: string) =>
  expect(panel(page)).toHaveAttribute('data-o4-form-state', name);

// ---- A detail of the person.

const FIRST = 'Synthetic Supporter 001';
const SECOND = 'Synthetic Supporter 002';
const NAME = 'supporterName';
const LABEL = labelOf(NAME); // "Treatment supporter's name"
const FROM = 'From the patient’s record';
const PLACE = 'location-made-up-2';
const setupOf = (more: Setup = {}): Setup => ({
  ...TODAY,
  formText: DETAILS,
  details: structuredClone(RECORD),
  ...more,
});
const mark = (page: Page, id: string) => row(page, id).locator('[data-o4-from-record]');
const note = (page: Page, id: string) => row(page, id).locator('[data-o4-detail-note]');
const STEPS = ['createEncounter', 'editEncounter', 'readEncounter', 'personDetails', 'saveDetails'];
/** The calls of a save, in order: those made after `from`. */
const stepsSince = async (page: Page, from: number) =>
  (await callOrder(page, ...STEPS)).slice(from);
const sentDetails = async (page: Page) => (await calls(page, 'saveDetails')).map((c) => c.args[1]);

check(
  's6-screen-Pa',
  'S6-Pa: a new form for a woman whose record holds a supporter’s name and relationship: each is in its box, marked as from the patient’s record; the health centre is empty and not marked; asked for once, for the three types; axe clean (S6 50; planted fault 23)',
  async ({ page }) => {
    await open(page, setupOf());
    await expect(input(page, NAME)).toHaveValue(FIRST);
    await expect(input(page, 'supporterRela')).toHaveValue(MOTHER);
    await expect(input(page, 'healthCenter')).toHaveValue('');
    for (const id of [NAME, 'supporterRela']) await expect(mark(page, id)).toHaveText(said(FROM));
    await expect(mark(page, 'healthCenter')).toHaveCount(0);
    const asked = await calls(page, 'personDetails');
    expect(asked).toHaveLength(1);
    expect([...(asked[0]?.args[1] as string[])].sort()).toEqual(Object.values(TYPES).sort());
    expect(await axeProblems(page)).toEqual([]);
  },
);

check(
  's6-screen-Pa-waits',
  'S6-Pa, section 20, item 4: "The patient’s details" is one of the things the form waits for, named while it waits',
  async ({ page }) => {
    await open(page, setupOf({ hold: ['personDetails'] }), null);
    await expect(page.locator('[data-o4-need="details"]')).toContainText(
      said('The patient’s details'),
    );
    await expect(row(page, NAME)).toHaveCount(0);
    await page.evaluate(() => {
      window.__o4Release('personDetails');
    });
    await state(page, 'open');
    await expect(input(page, NAME)).toHaveValue(FIRST);
  },
);

check(
  's6-screen-Pa-old-visit',
  'S6-Pa, part 0a, Q5: the form opened from a visit of 3 Aug 2026: the name is the record’s of today, and the mark says so (S6 50)',
  async ({ page }) => {
    const saved = savedSlice({ instant: '2026-08-03T08:00:00.000+0000' });
    await open(page, setupOf({ encounterUuid: saved.uuid, saved }), 'editOpen');
    await expect(input(page, NAME)).toHaveValue(FIRST);
    await expect(mark(page, NAME)).toContainText(said(FROM));
    await expect(mark(page, NAME)).toContainText('As it is today, not as it was on 3 Aug 2026.');
  },
);

check(
  's6-screen-Pb',
  'S6-Pb: a pulse, no detail touched, saved: "saved", and no request that writes to the person (planted fault 4)',
  async ({ page }) => {
    await open(page, setupOf());
    await expect(input(page, NAME)).toHaveValue(FIRST);
    await typeInto(page, 'pulse', '80');
    await action(page, 'save').click();
    await state(page, 'saved');
    expect(await sentDetails(page)).toEqual([]);
    await expect(banner(page)).not.toContainText(said('patient’s record'));
  },
);

check(
  's6-screen-Pc',
  'S6-Pc: the name changed and a health centre chosen: the note under each says it changes the patient’s record; saved: the encounter first, read back; then the record looked at, written once with the two changed details alone, and read back; "saved" (S6 50; planted fault 19)',
  async ({ page }) => {
    await open(page, setupOf());
    await typeInto(page, NAME, SECOND);
    await expect(mark(page, NAME)).toHaveCount(0);
    await expect(note(page, NAME)).toHaveText(
      said(`Was: ${FIRST}. Saving changes the patient's record, on every form.`),
    );
    await input(page, 'healthCenter').selectOption(PLACE);
    await expect(note(page, 'supporterRela')).toHaveCount(0);
    expect(await axeProblems(page)).toEqual([]);
    const from = (await callOrder(page, ...STEPS)).length;
    await action(page, 'save').click();
    await state(page, 'saved');
    expect(await stepsSince(page, from)).toEqual([
      'createEncounter',
      'readEncounter',
      'personDetails',
      'saveDetails',
      'personDetails',
    ]);
    const sent = (await sentDetails(page))[0] as { attributeType: string; value: string }[];
    expect(sent).toHaveLength(2);
    expect(sent.map((d) => [d.attributeType, d.value]).sort()).toEqual(
      [
        [TYPES.name, SECOND],
        [TYPES.clinic, PLACE],
      ].sort(),
    );
    await expect(banner(page)).toContainText(said('The patient’s record was updated: '));
    await expect(banner(page)).toContainText(said(LABEL));
    await expect(banner(page)).toContainText('Health Center');
  },
);

check(
  's6-screen-Pd',
  'S6-Pd: a saved form opened, nothing changed, Save: "Nothing changed", and no request that writes, for the visit or the person',
  async ({ page }) => {
    const saved = savedSlice();
    await open(page, setupOf({ encounterUuid: saved.uuid, saved }), 'editOpen');
    await expect(input(page, NAME)).toHaveValue(FIRST);
    await action(page, 'save').click();
    await state(page, 'nothingChanged');
    expect(await callOrder(page, 'editEncounter', 'saveDetails')).toEqual([]);
  },
);

check(
  's6-screen-Pe',
  'S6-Pe: a saved form opened and the name alone changed, saved: one request for the person, none for the visit; the banner names the detail and says that no answer of the visit was changed (S6 50)',
  async ({ page }) => {
    const saved = savedSlice();
    await open(page, setupOf({ encounterUuid: saved.uuid, saved }), 'editOpen');
    await typeInto(page, NAME, SECOND);
    await action(page, 'save').click();
    await state(page, 'editSaved');
    await expect(banner(page)).toContainText(
      said(`The patient's record was updated: ${LABEL}. No answer of this visit was changed.`),
    );
    expect(await calls(page, 'editEncounter')).toEqual([]);
    expect(await sentDetails(page)).toEqual([[{ attributeType: TYPES.name, value: SECOND }]]);
  },
);

check(
  's6-screen-Pf',
  'S6-Pf as mended in part 0a: the name’s box and the relationship emptied: a line under each says that clearing it does not remove what the record holds; saved: nothing is sent for the person; axe clean (S6 50 as mended; planted fault 21)',
  async ({ page }) => {
    await open(page, setupOf());
    await typeInto(page, NAME, '');
    await input(page, 'supporterRela').selectOption('');
    for (const [id, held] of [
      [NAME, FIRST],
      ['supporterRela', 'Mother'],
    ] as const)
      await expect(note(page, id)).toHaveText(
        said(`Clearing this box does not remove ${held} from the patient's record.`),
      );
    expect(await axeProblems(page)).toEqual([]);
    await action(page, 'save').click();
    await state(page, 'saved');
    expect(await sentDetails(page)).toEqual([]);
  },
);

check(
  's6-screen-Ph',
  'S6-Ph: the visit is taken and the person’s request is not: the banner says which is saved and which is not; "Try again", by keyboard, sends the person’s half alone; then "saved", one visit sent in all; axe clean (S6 51; planted fault 20)',
  async ({ page }) => {
    await open(page, setupOf({ saveDetailsFails: 1 }));
    await typeInto(page, NAME, SECOND);
    await action(page, 'save').click();
    await state(page, 'detailNotSaved');
    await expect(banner(page)).toContainText(said(`The visit is saved. ${LABEL} is not.`));
    await expect(panel(page)).toContainText(SECOND);
    expect(await axeProblems(page)).toEqual([]);
    const from = (await callOrder(page, ...STEPS)).length;
    await action(page, 'tryAgainDetail').focus();
    await page.keyboard.press('Enter');
    await state(page, 'saved');
    expect(await stepsSince(page, from)).toEqual(['personDetails', 'saveDetails', 'personDetails']);
    expect(await calls(page, 'createEncounter')).toHaveLength(1);
    const once = [{ attributeType: TYPES.name, value: SECOND }];
    expect(await sentDetails(page)).toEqual([once, once]);
  },
);

check(
  's6-screen-Pi',
  'S6-Pi: the visit is refused, with the name changed: no request that writes to the person was made, and the name typed is still in its box (S4 17a; planted fault 19)',
  async ({ page }) => {
    await open(page, setupOf({ refuseCreate: true }));
    // Red today at this line, and not at the end, where a screen that sends no detail ever is green.
    await expect(mark(page, NAME)).toHaveCount(1);
    await typeInto(page, NAME, SECOND);
    await action(page, 'save').click();
    await expect.poll(async () => (await calls(page, 'createEncounter')).length).toBe(1);
    await expect(action(page, 'save')).toBeEnabled();
    await expect(input(page, NAME)).toHaveValue(SECOND);
    expect(await sentDetails(page)).toEqual([]);
  },
);

for (const [id, value, words] of [
  ['s6-screen-Pj-other', 'Synthetic Supporter 007', 'another value'],
  ['s6-screen-Pj-empty', '', 'an empty value'],
] as const)
  check(
    id,
    `S6-Pj: the record holds ${words} after the detail was taken: not "saved": the server holds something else (S4 27)`,
    async ({ page }) => {
      const held = { [TYPES.name]: { value, display: value } };
      await open(page, setupOf({ detailsHeldAs: held }));
      await typeInto(page, NAME, SECOND);
      await action(page, 'save').click();
      await state(page, 'notTheSame');
      expect(await sentDetails(page)).toHaveLength(1);
    },
  );

check(
  's6-screen-Pk',
  'S6-Pk: the server has no such type as the supporter’s name asks for: the form does not open; the words name the question and the type; no question is drawn and nothing can be saved; axe clean (S6 62)',
  async ({ page }) => {
    await open(page, setupOf({ detailsMissing: [TYPES.name] }), 'detailTypeMissing');
    await expect(panel(page)).toContainText('This form cannot be opened');
    await expect(panel(page)).toContainText(said(LABEL));
    await expect(panel(page)).toContainText(TYPES.name);
    await expect(panel(page)).not.toContainText('Health Center');
    await expect(page.locator('[data-o4-question]')).toHaveCount(0);
    await expect(action(page, 'save')).toHaveCount(0);
    expect(await axeProblems(page)).toEqual([]);
  },
);

check(
  's6-screen-Pl',
  'S6-Pl: somebody else changed the name while the form was open, and it is changed here too: the visit is saved; the record is looked at before anything is sent to it, and the name is not sent; both names are shown; axe clean (S6 51; planted fault 22)',
  async ({ page }) => {
    const THEIRS = 'Synthetic Supporter 009';
    await open(page, setupOf());
    await typeInto(page, NAME, SECOND);
    await page.evaluate(
      ([type, value]) => {
        const record = window.__o4.setup.details;
        if (record && type && value) record[type] = { value, display: value };
      },
      [TYPES.name, THEIRS],
    );
    await action(page, 'save').click();
    await state(page, 'detailChangedElsewhere');
    expect(await calls(page, 'createEncounter')).toHaveLength(1);
    expect(await sentDetails(page)).toEqual([]);
    await expect(page.locator('[data-o4-detail-theirs]')).toContainText(THEIRS);
    await expect(page.locator('[data-o4-detail-yours]')).toContainText(SECOND);
    await expect(panel(page)).toContainText(said(LABEL));
    expect(await axeProblems(page)).toEqual([]);
  },
);

check(
  's6-screen-Pl-untouched',
  'S6-Pl, S6-Pb: the name changed elsewhere and not touched here: "saved", and nothing is sent for the person: theirs stands',
  async ({ page }) => {
    await open(page, setupOf());
    await expect(mark(page, NAME)).toHaveCount(1);
    await page.evaluate((type) => {
      const record = window.__o4.setup.details;
      if (record) record[type] = { value: 'Synthetic Supporter 009', display: '009' };
    }, TYPES.name);
    await typeInto(page, 'pulse', '80');
    await action(page, 'save').click();
    await state(page, 'saved');
    expect(await sentDetails(page)).toEqual([]);
  },
);

// Section 20b, item J, written by session 6H-C from that paragraph and mockup S6 51; the screen's
// code was not read. Two details are changed by somebody else while the form is open, and here too.
const THEIR_NAME = 'Synthetic Supporter 009';
const THEIR_CLINIC = 'location-made-up-1';
/**
 * The visit saved with the name, or the name and the health centre, changed on both sides: state
 * `detailChangedElsewhere`, nothing sent for the person yet. Gives the number of calls made so far.
 */
async function changedOnBothSides(page: Page, clinicToo = false): Promise<number> {
  await open(page, setupOf());
  await typeInto(page, NAME, SECOND);
  if (clinicToo) await input(page, 'healthCenter').selectOption(PLACE);
  const theirs = [[TYPES.name, THEIR_NAME, THEIR_NAME]];
  if (clinicToo) theirs.push([TYPES.clinic, THEIR_CLINIC, 'Made-up Clinic']);
  await page.evaluate((all) => {
    const held = window.__o4.setup.details;
    for (const [type, value, display] of all)
      if (held && type && value && display) held[type] = { value, display };
  }, theirs);
  await action(page, 'save').click();
  await state(page, 'detailChangedElsewhere');
  expect(await sentDetails(page)).toEqual([]);
  return (await callOrder(page, ...STEPS)).length;
}
const record = (page: Page, type: string) =>
  page.evaluate((t) => window.__o4.setup.details?.[t]?.value, type);

check(
  's6-screen-Pl-keep-theirs',
  'S6-Pl, section 20b, item J: the two buttons beside each detail changed elsewhere, the focus on the first "Keep theirs"; "Keep theirs" pressed for the one: nothing is sent, its box takes their value marked as from the patient’s record, and the record keeps it; "saved", the banner naming the detail as kept; the visit sent once (S6 51; planted fault J1)',
  async ({ page }) => {
    await changedOnBothSides(page);
    await expect(action(page, 'keepTheirs')).toHaveCount(1);
    await expect(action(page, 'keepTheirs')).toHaveText('Keep theirs');
    await expect(action(page, 'useMine')).toHaveText('Use mine');
    await expect(action(page, 'keepTheirs')).toBeFocused();
    expect(await axeProblems(page)).toEqual([]);
    await page.keyboard.press('Enter');
    await state(page, 'saved');
    expect(await sentDetails(page)).toEqual([]);
    expect(await record(page, TYPES.name)).toBe(THEIR_NAME);
    await expect(row(page, NAME)).toContainText(THEIR_NAME);
    await expect(mark(page, NAME)).toHaveText(said(FROM));
    await expect(banner(page)).toContainText(said(LABEL));
    await expect(banner(page)).toContainText(/kept/i);
    expect(await calls(page, 'createEncounter')).toHaveLength(1);
  },
);

check(
  's6-screen-Pl-use-mine',
  'S6-Pl, section 20b, item J: "Use mine" pressed: that detail alone is sent, once, and read back once; "saved", the banner naming it as updated; the visit is not sent again (S6 51)',
  async ({ page }) => {
    const from = await changedOnBothSides(page);
    await action(page, 'useMine').click();
    await state(page, 'saved');
    expect(await stepsSince(page, from)).toEqual(['saveDetails', 'personDetails']);
    expect(await sentDetails(page)).toEqual([[{ attributeType: TYPES.name, value: SECOND }]]);
    expect(await record(page, TYPES.name)).toBe(SECOND);
    await expect(banner(page)).toContainText(said(`The patient's record was updated: ${LABEL}`));
    expect(await calls(page, 'createEncounter')).toHaveLength(1);
  },
);

check(
  's6-screen-Pl-one-of-each',
  'S6-Pl, section 20b, item J: two details changed elsewhere: nothing is sent until each is answered; then theirs kept for the one and mine used for the other: one request with the other alone, read back once; "saved", the banner naming both; the visit is not sent again (S6 51; planted fault J1)',
  async ({ page }) => {
    const from = await changedOnBothSides(page, true);
    await expect(action(page, 'keepTheirs')).toHaveCount(2);
    await expect(action(page, 'useMine')).toHaveCount(2);
    await expect(action(page, 'keepTheirs').first()).toBeFocused();
    // Which of the two is drawn first is not stated: read from the lines beside the buttons.
    const theirs = await page.locator('[data-o4-detail-theirs]').allTextContents();
    const nameAt = theirs.findIndex((t) => t.includes(THEIR_NAME));
    expect(nameAt).toBeGreaterThanOrEqual(0);
    await action(page, 'keepTheirs').nth(nameAt).click();
    await page.waitForTimeout(300);
    expect(await stepsSince(page, from)).toEqual([]);
    await state(page, 'detailChangedElsewhere');
    // Whether a detail already answered keeps its buttons is not stated: either is taken.
    const mine = action(page, 'useMine');
    await mine.nth((await mine.count()) === 2 ? 1 - nameAt : 0).click();
    await state(page, 'saved');
    expect(await stepsSince(page, from)).toEqual(['saveDetails', 'personDetails']);
    expect(await sentDetails(page)).toEqual([[{ attributeType: TYPES.clinic, value: PLACE }]]);
    expect(await record(page, TYPES.name)).toBe(THEIR_NAME);
    expect(await record(page, TYPES.clinic)).toBe(PLACE);
    await expect(banner(page)).toContainText(said(LABEL));
    await expect(banner(page)).toContainText('Health Center');
    expect(await calls(page, 'createEncounter')).toHaveLength(1);
  },
);

// ---- An answer's own date, on "GeneXpert result".

const OWN = `${RESULT}-date`;
const REQUIRED = 'Date of result is required.';
const DATE_ROW: Setup = { ...TODAY, formText: DATED };
const typeDate = async (page: Page, day: string): Promise<void> => {
  await input(page, OWN).fill(day);
  await input(page, OWN).blur();
};
const inRow = (page: Page) => row(page, RESULT).locator(`[id="o4q-${OWN}"]`);

check(
  's6-screen-Ta',
  'S6-Ta: no date’s box while there is no answer; one chosen: the box is in the question’s row, under the answer, reached by Tab from it; left empty and Save: held with the form’s own words, under that box and read out with it, nothing sent; axe clean (S6 54)',
  async ({ page }) => {
    await open(page, DATE_ROW);
    await expect(input(page, RESULT)).toBeVisible();
    await expect(input(page, OWN)).toHaveCount(0);
    await input(page, RESULT).selectOption(DETECTED);
    await expect(inRow(page)).toBeVisible();
    await input(page, RESULT).focus();
    await tabTo(page, input(page, OWN), 3);
    await action(page, 'save').click();
    await state(page, 'saveHeld');
    await expect(row(page, RESULT)).toContainText(REQUIRED);
    expect(await describedBy(input(page, OWN))).toContain(REQUIRED);
    const box = await input(page, OWN).boundingBox();
    const answer = await input(page, RESULT).boundingBox();
    const words = await row(page, RESULT).getByText(REQUIRED).first().boundingBox();
    expect(box?.y ?? 0).toBeGreaterThan(answer?.y ?? Infinity);
    expect(words?.y ?? 0).toBeGreaterThan(box?.y ?? Infinity);
    expect(await calls(page, 'createEncounter')).toEqual([]);
    expect(await axeProblems(page)).toEqual([]);
  },
);

check(
  's6-screen-Tb',
  'S6-Tb: 23 Dec, the day after the visit, and 31 Mar 1992, the day before she was born: each refused under the date’s box and Save sends nothing; the visit’s day and the day of birth are not refused (S6 54)',
  async ({ page }) => {
    await open(page, DATE_ROW);
    await input(page, RESULT).selectOption(DETECTED);
    for (const day of ['2026-12-23', '1992-03-31']) {
      await typeDate(page, day);
      await action(page, 'save').click();
      await state(page, 'saveHeld');
      expect((await describedBy(input(page, OWN))).trim(), day).not.toBe('');
      await expect(input(page, OWN), day).toHaveAttribute('aria-invalid', 'true');
    }
    for (const day of ['1992-04-01', '2026-12-22']) {
      await typeDate(page, day);
      await expect(input(page, OWN), day).not.toHaveAttribute('aria-invalid', 'true');
    }
    expect(await calls(page, 'createEncounter')).toEqual([]);
  },
);

check(
  's6-screen-Tc',
  'S6-Tc: a date of 20 Dec under a visit of 22 Dec, saved: the answer goes with its own date, and no other does; opened to edit, the date is in its box; changed alone, it is an edit',
  async ({ page }) => {
    await open(page, DATE_ROW);
    await typeInto(page, 'pulse', '80');
    await input(page, RESULT).selectOption(DETECTED);
    await typeDate(page, '2026-12-20');
    await action(page, 'save').click();
    await state(page, 'saved');
    const plan = await sentPlan(page);
    expect(observationsAt(plan, RESULT)).toEqual([
      expect.objectContaining({ value: DETECTED, date: '2026-12-20' }),
    ]);
    expect(observationsAt(plan, 'pulse')).toEqual([
      expect.not.objectContaining({ date: expect.anything() }),
    ]);
    const concept = observationsAt(plan, RESULT)[0]?.concept ?? '';
    const held = { ...observation(RESULT, concept, DETECTED), date: '2026-12-20' };
    const saved = savedSlice({ observations: [held] });
    const other = await page.context().newPage();
    await open(other, { ...DATE_ROW, encounterUuid: saved.uuid, saved }, 'editOpen');
    await expect(input(other, OWN)).toHaveValue('2026-12-20');
    await typeDate(other, '2026-12-19');
    await action(other, 'save').click();
    await expect.poll(async () => (await calls(other, 'editEncounter')).length).toBe(1);
    expect(JSON.stringify(await sentEdit(other))).toContain('2026-12-19');
  },
);

check(
  's6-screen-Td',
  'S6-Td: the answer emptied: the date’s box goes; an answer chosen again: the box is back and empty; emptied again and saved: neither is in the save',
  async ({ page }) => {
    await open(page, DATE_ROW);
    await typeInto(page, 'pulse', '80');
    await input(page, RESULT).selectOption(DETECTED);
    await typeDate(page, '2026-12-20');
    await input(page, RESULT).selectOption('');
    await expect(input(page, OWN)).toHaveCount(0);
    await input(page, RESULT).selectOption(DETECTED);
    await expect(input(page, OWN)).toHaveValue('');
    await input(page, RESULT).selectOption('');
    await action(page, 'save').click();
    await state(page, 'saved');
    expect(observationsAt(await sentPlan(page), RESULT)).toEqual([]);
  },
);
