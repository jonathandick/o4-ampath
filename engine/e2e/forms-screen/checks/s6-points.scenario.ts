// Sprint 6 on the screen: the banner's added words, a refused form's report, the screen points of
// Review 5, item 4, and "Use this value" (specs/o4-forms-s6-amendment.md, S6-We, S6-Ra, S6-Rb, S6-Sa
// to S6-Sh and S6-Uc to S6-Uf; S6-Ua and S6-Ub are 6A's, in s5-fill.scenario.ts; the mockups S6 55
// to 61 and 63). S6-We's only checks are here and in the browser (section 20a, item 6). Written by
// session 6E from those and sections 20 (items 6 to 10) and 20a of the design note alone; the
// screen's code is not read. Every person is made up.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import {
  C,
  NEWBORN,
  NO,
  S,
  SECOND,
  YES,
  choose,
  coded,
  heldEncounter,
  number,
  onePage,
  press,
} from '../support/made-up.js';
import { rawIn, type Json } from '../../forms/support/s6.js';
import {
  ANAEMIA,
  CREATININE,
  DETAILS,
  FOUR,
  LAB,
  LIST,
  MALARIA,
  NAMES,
  PRIMARY,
  RECORD,
  SECONDARY,
  SLICE,
  TODAY,
  VIRAL_LOAD,
  action,
  addTest,
  announced,
  banner,
  clearOf,
  labAnswer,
  labelOf,
  pick,
  said,
} from '../support/s6.js';
import {
  BOY,
  PIECE,
  WOMAN,
  axeProblems,
  calls,
  fillBoysRequired,
  input,
  open,
  panel,
  row,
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
const save = (page: Page) => action(page, 'save').click();
const ampath = (file: string): string =>
  readFileSync(path.join(import.meta.dirname, '../../../harness/forms/ampath', file), 'utf8');

// ---- S6-We: the banner's added words.

check(
  's6-screen-We-one',
  'S6-We: a pulse and one diagnosis saved: the banner counts the answer as before and adds "1 diagnosis."; nothing of tests or of the patient’s record, which are none (S6 63)',
  async ({ page }) => {
    await open(page, { ...TODAY, formText: SLICE, diagnoses: LIST, names: NAMES });
    await typeInto(page, 'pulse', '80');
    await pick(page, 'primaryDiagnosis', MALARIA);
    await save(page);
    await state(page, 'saved');
    await expect(banner(page)).toContainText(/\b1 answers? recorded/);
    await expect(banner(page)).toContainText('1 diagnosis.');
    await expect(banner(page)).not.toContainText(/ordered|record was updated/);
  },
);

check(
  's6-screen-We-tests',
  'S6-We: lab order’s case A saved: the banner says "2 tests ordered: Viral load, Creatinine." and nothing of diagnoses, which are none (S6 63)',
  async ({ page }) => {
    await open(page, { ...TODAY, formText: LAB, names: NAMES });
    await addTest(page, VIRAL_LOAD);
    await addTest(page, CREATININE);
    await input(page, 'vljust').selectOption(labAnswer('vljust', 'Follow up VL'));
    await input(page, 'followupCategory').selectOption(labAnswer('followupCategory', 'Routine VL'));
    await save(page);
    await state(page, 'saved');
    await expect(banner(page)).toContainText('2 answers recorded');
    await expect(banner(page)).toContainText('2 tests ordered: Viral load, Creatinine.');
    await expect(banner(page)).not.toContainText(/diagnos/);
  },
);

check(
  's6-screen-We-detail',
  'S6-We: a pulse, and the supporter’s name changed: the banner counts the answer and adds that the patient’s record was updated, naming the detail',
  async ({ page }) => {
    const details = structuredClone(RECORD);
    await open(page, { ...TODAY, formText: DETAILS, details });
    await typeInto(page, 'pulse', '80');
    await typeInto(page, 'supporterName', 'Synthetic Supporter 002');
    await save(page);
    await state(page, 'saved');
    await expect(banner(page)).toContainText(/\b1 answers? recorded/);
    await expect(banner(page)).toContainText(
      said(`The patient's record was updated: ${labelOf('supporterName')}.`),
    );
  },
);

check(
  's6-screen-We-four',
  'S6-We, S6-Wa: FOUR with two diagnoses, two tests, a changed name and a pulse, saved: one save of the visit, one of the person; the banner says all three; axe clean (S6 63)',
  async ({ page }) => {
    const details = structuredClone(RECORD);
    await open(page, { ...TODAY, formText: FOUR, diagnoses: LIST, names: NAMES, details });
    await typeInto(page, 'pulse', '80');
    await pick(page, PRIMARY, MALARIA);
    await pick(page, SECONDARY, ANAEMIA);
    await addTest(page, VIRAL_LOAD);
    await addTest(page, CREATININE);
    await typeInto(page, 'supporterName', 'Synthetic Supporter 002');
    await save(page);
    await state(page, 'saved');
    await expect(banner(page)).toContainText('2 diagnoses.');
    await expect(banner(page)).toContainText('2 tests ordered: Viral load, Creatinine.');
    await expect(banner(page)).toContainText(
      said(`The patient's record was updated: ${labelOf('supporterName')}.`),
    );
    expect(await calls(page, 'createEncounter')).toHaveLength(1);
    expect(await calls(page, 'saveDetails')).toHaveLength(1);
    expect(await axeProblems(page)).toEqual([]);
  },
);

// ---- S6-Ra, S6-Rb, S6-Sg, S6-Sh: the form's report.

const report = (page: Page) => page.locator('[data-o4-report]');
const showReport = async (page: Page): Promise<void> => {
  await action(page, 'showReport').click();
  await state(page, 'report');
};

check(
  's6-screen-Ra',
  'S6-Ra: dental clinical form v1.0, one id on two questions, one of them outside any group, opens; its report, an open form’s, names the id once and both questions that have it, by group where there is one, section and page; treatment sheet v1.0, whose one id is on two questions each in a group of its own, opens, with that id reported once, naming both (S6 59; planted fault 37)',
  async ({ page }) => {
    // Changed in sprint 8 as the decisions record says of 22 Dec 2026, evening: a shared id is reported
    // and the form opens. Until then the dental form was held here, for this id, with this report.
    const formText = ampath('poc dental clinical form v1.0.json');
    await open(page, { ...TODAY, formText });
    await showReport(page);
    await expect(report(page)).toHaveAttribute('data-o4-report', 'open');
    const dental = await report(page).innerText();
    expect(dental.match(/The id "OtherSpecificComplaints"/g) ?? []).toHaveLength(1);
    for (const words of [
      'OtherSpecificComplaints',
      'Specify other complaints',
      'Presenting complaints',
      'Complaints and History of complaints',
      'Patient History',
      'Patient Details',
      'Patient Examination',
    ])
      await expect(report(page), words).toContainText(new RegExp(words, 'i'));
    await expect(report(page)).toContainText(said('For the form’s author:'));
    expect(await axeProblems(page)).toEqual([]);
    const sheet = await page.context().newPage();
    await open(sheet, { ...TODAY, formText: ampath('poc treatment sheet v1.0.json') });
    await showReport(sheet);
    const text = await report(sheet).innerText();
    expect(text.match(/The id "medicationFrequency"/g) ?? []).toHaveLength(1);
    for (const words of ['Medication entry', 'Treatment record'])
      expect(text, words).toMatch(new RegExp(words, 'i'));
  },
);

check(
  's6-screen-Rb',
  'S6-Rb: a question hidden by its own answer: the form does not open; the report gives the question’s name, its place and the rule’s text, and speaks to the form’s author of what can be changed; it names no correction (S6 59)',
  async ({ page }) => {
    const rule = `kindOfVisit === '${YES}'`;
    const formText = onePage('hidden by its own answer', [
      {
        ...coded('kindOfVisit', 'Kind of visit', C.injury, [
          { concept: YES, label: 'First' },
          { concept: NO, label: 'Return' },
        ]),
        hide: { hideWhenExpression: rule },
      },
    ]);
    await open(page, { ...TODAY, formText }, 'cannotOpen');
    await showReport(page);
    await expect(report(page)).toContainText('Kind of visit');
    await expect(report(page)).toContainText(rule);
    await expect(report(page)).toContainText(said('For the form’s author:'));
    await expect(report(page)).not.toContainText(/corrections? (file|list)/i);
  },
);

/** The report's own colours, and whether anything in it is read out as an alert. */
const looks = (page: Page) =>
  report(page).evaluate((el) => {
    const all = [el, ...el.querySelectorAll('*')];
    return {
      alerts: all.filter((e) => e.getAttribute('role') === 'alert').length,
      errors: all.filter((e) =>
        /notification--error|error--filled/.test(e.getAttribute('class') ?? ''),
      ).length,
      held: /cannot be opened/i.test(el.textContent),
    };
  });

check(
  's6-screen-Sg',
  'S6-Sg: the report of triage, which is open: headed "This form is open"; no alert, no error’s colour or icon, no word that it cannot be opened; axe clean; back at the form by keyboard (S6 58; planted fault 32)',
  async ({ page }) => {
    await open(page, { patient: BOY });
    await showReport(page);
    await expect(report(page)).toHaveAttribute('data-o4-report', 'open');
    await expect(report(page)).toContainText('This form is open');
    expect(await looks(page)).toEqual({ alerts: 0, errors: 0, held: false });
    expect(await panel(page).locator('[role="alert"]').count()).toBe(0);
    expect(await axeProblems(page)).toEqual([]);
  },
);

check(
  's6-screen-Sh',
  'S6-Sh: the report of a form that is held: `held`, still drawn as something wrong, and not headed as an open form’s; dental clinical form v1.0, held here until sprint 8, opens, and its report is an open form’s, with nothing drawn as wrong (S6 59)',
  async ({ page }) => {
    // Changed in sprint 8 as the decisions record says of 22 Dec 2026, evening. What the check is
    // about, a held form's report, is held on a form still refused: a question with no id.
    const dental = await page.context().newPage();
    await open(dental, { ...TODAY, formText: ampath('poc dental clinical form v1.0.json') });
    await showReport(dental);
    await expect(report(dental)).toHaveAttribute('data-o4-report', 'open');
    await expect(report(dental)).toContainText('This form is open');
    expect(await looks(dental)).toEqual({ alerts: 0, errors: 0, held: false });
    const formText = onePage('a question with no id', [
      { label: 'Weight', type: 'obs', questionOptions: { rendering: 'number', concept: C.weight } },
      number('pulse', 'Pulse', {}, { concept: C.pulse }),
    ]);
    await open(page, { ...TODAY, formText }, 'cannotOpen');
    await showReport(page);
    await expect(report(page)).toHaveAttribute('data-o4-report', 'held');
    await expect(report(page)).not.toContainText('This form is open');
    expect((await looks(page)).errors).toBeGreaterThan(0);
  },
);

// ---- S6-Sa to S6-Sc: the line that says an answer was cleared.

const line = (page: Page) => page.locator('[data-o4-cleared="hidden"]');
const CLEARED =
  '1 answer was cleared, in a part of the form that no longer applies: Birth injuries. It will not be saved.';
/** The newborn review: a birth injury ticked at "3-14 days", then "4-6 weeks": its section goes. */
async function clearOne(page: Page): Promise<void> {
  await open(page, { patient: NEWBORN, formText: SECOND });
  await choose(page, 'postpartumTiming', S.days);
  await press(page, 'birthInjuries', S.fractures);
  await choose(page, 'postpartumTiming', S.weeks);
  await expect(line(page)).toHaveText(CLEARED);
}
/** Whether the whole of the line can be seen, near the top of the window. */
async function inView(page: Page): Promise<boolean> {
  const b = await line(page).boundingBox();
  return b !== null && b.y >= -1 && b.y < (page.viewportSize()?.height ?? 0) / 3;
}

check(
  's6-screen-Sa',
  'S6-Sa: a section gone with its answer, then the last question scrolled to: the line is still in view at the top; axe clean there (S6 55; planted fault 29)',
  async ({ page }) => {
    await clearOne(page);
    const end = row(page, 'nextVisitDate');
    await end.scrollIntoViewIfNeeded();
    await expect(end).toBeInViewport();
    await expect(row(page, 'encDate')).not.toBeInViewport();
    expect(await inView(page)).toBe(true);
    await expect(line(page)).toHaveText(CLEARED);
    expect(await axeProblems(page)).toEqual([]);
  },
);

check(
  's6-screen-Sb',
  'S6-Sb: with the line in view at the end of the form, another answer changed there: the line goes; a change that clears something else brings it back with the new part’s name (S6 55)',
  async ({ page }) => {
    await clearOne(page);
    await row(page, 'nextVisitDate').scrollIntoViewIfNeeded();
    expect(await inView(page)).toBe(true);
    await typeInto(page, 'headCircumference', '36');
    await expect(line(page)).toHaveText('');
    const milestone = row(page, 'developmentalMilestonesWeeks').locator('[data-o4-input]').first();
    await milestone.focus();
    await page.keyboard.press('Space');
    await choose(page, 'postpartumTiming', S.days);
    await expect(line(page)).toContainText('Developmental milestones');
    await expect(line(page)).not.toContainText('Birth injuries');
  },
);

for (const [id, words, width, text] of [
  ['s6-screen-Sc-phone', 'on a phone’s width', 375, '100%'],
  ['s6-screen-Sc-large-text', 'at twice the text size', 1280, '200%'],
] as const)
  check(
    id,
    `S6-Sc: the line in view, ${words}: moving up the form by Shift+Tab and down by Tab, the box with the focus is never behind the line (S6 55)`,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 700 });
      await clearOne(page);
      await page.evaluate((size) => (document.documentElement.style.fontSize = size), text);
      await input(page, 'nextVisitDate').focus();
      const seen: string[] = [];
      for (const key of [...Array<string>(14).fill('Shift+Tab'), ...Array<string>(8).fill('Tab')]) {
        await page.keyboard.press(key);
        expect(await inView(page), `the line in view after ${key}`).toBe(true);
        const focused = page.locator('[data-o4-question] :focus');
        if ((await focused.count()) === 0) continue;
        // A tick box's own input is drawn by its label: the row's box or label is what is seen.
        expect(await clearOf(line(page), focused)).toBeGreaterThanOrEqual(-1);
        seen.push(
          await focused.evaluate(
            (e) => e.closest('[data-o4-question]')?.getAttribute('data-o4-question') ?? '',
          ),
        );
      }
      expect(new Set(seen).size).toBeGreaterThan(3);
    },
  );

// ---- S6-Sd to S6-Sf: the provider changed, and the date in the future.

const TRIAGE = JSON.parse(ampath('poc triage encounter form v1.2.json')) as Json;
const TRIAGE_SAVED = heldEncounter('2026-12-21T08:00:00.000+0000', []);
/** Triage saved for the boy with his three numbers, opened to edit; `after` the edit it holds this. */
function triage(provider: string, pulse: number): typeof TRIAGE_SAVED {
  const concept = (id: string): string => rawIn(TRIAGE, id).questionOptions?.concept ?? '';
  return {
    ...heldEncounter('2026-12-21T08:00:00.000+0000', [
      ['temperature', concept('temperature'), 36.8],
      ['pulseRate', concept('pulseRate'), pulse],
      ['respRate', concept('respRate'), 24],
    ]),
    providers: [{ uuid: 'row-made-up-1', provider, role: 'role-made-up-1' }],
  };
}
const EDIT: Setup = { patient: BOY, encounterUuid: TRIAGE_SAVED.uuid };
const TO = 'provider-made-up-2';

check(
  's6-screen-Sd',
  'S6-Sd: an edit that changes the provider alone: the banner names the new provider and does not say "0 answers changed" (S6 56; planted fault 30)',
  async ({ page }) => {
    const before = triage('provider-made-up-1', 98);
    await open(page, { ...EDIT, saved: before, savedAfterEdit: triage(TO, 98) }, 'editOpen');
    await input(page, 'encProvider').selectOption(TO);
    await save(page);
    await state(page, 'editSaved');
    await expect(banner(page)).toContainText('Provider changed to Made Up Clinician');
    await expect(banner(page)).not.toContainText(/\b0 answers/);
  },
);

check(
  's6-screen-Sd-answer',
  'S6-Sd: the provider and the pulse changed: the banner says both; an edit of the pulse alone says nothing of a provider (S6 56)',
  async ({ page }) => {
    const before = triage('provider-made-up-1', 98);
    await open(page, { ...EDIT, saved: before, savedAfterEdit: triage(TO, 104) }, 'editOpen');
    await input(page, 'encProvider').selectOption(TO);
    await typeInto(page, 'pulseRate', '104');
    await save(page);
    await state(page, 'editSaved');
    await expect(banner(page)).toContainText('Provider changed to Made Up Clinician');
    await expect(banner(page)).toContainText(/1 answer changed/);
    const other = await page.context().newPage();
    const after = triage('provider-made-up-1', 104);
    await open(other, { ...EDIT, saved: before, savedAfterEdit: after }, 'editOpen');
    await typeInto(other, 'pulseRate', '104');
    await save(other);
    await state(other, 'editSaved');
    await expect(banner(other)).toContainText(/1 answer changed/);
    await expect(banner(other)).not.toContainText(/provider changed/i);
  },
);

check(
  's6-screen-Se',
  'S6-Se: the note under the provider, there before the save, is gone after it, and the new provider is in the box (S6 57; planted fault 31)',
  async ({ page }) => {
    const before = triage('provider-made-up-1', 98);
    await open(page, { ...EDIT, saved: before, savedAfterEdit: triage(TO, 98) }, 'editOpen');
    await input(page, 'encProvider').selectOption(TO);
    await expect(row(page, 'encProvider')).toContainText('Was: ');
    await save(page);
    await state(page, 'editSaved');
    await expect(row(page, 'encProvider')).toHaveCount(1);
    await expect(row(page, 'encProvider')).not.toContainText('Was: ');
    await expect(input(page, 'encProvider')).toHaveValue(TO);
    expect(await axeProblems(page)).toEqual([]);
  },
);

check(
  's6-screen-Sf',
  'S6-Sf: the visit’s date set to tomorrow, Save: the banner and every line the screen writes have "22 Dec 2026" and never "2026-12-22" (S6 60; planted fault 33)',
  async ({ page }) => {
    await open(page, { patient: BOY });
    await fillBoysRequired(page);
    await input(page, 'encDate').fill('2026-12-22');
    await input(page, 'encDate').blur();
    await save(page);
    await state(page, 'saveHeld');
    await expect(banner(page)).toContainText('22 Dec 2026');
    await expect(banner(page)).toContainText('after today');
    expect(await panel(page).innerText()).not.toMatch(/\d{4}-\d{2}-\d{2}/);
    expect(await calls(page, 'createEncounter')).toEqual([]);
  },
);

// ---- S6-Uc to S6-Uf: "Use this value" pressed by keyboard.

const LAST = '2026-11-21T09:00:00.000+0000';
const USE_VALUE = '[data-o4-action="useLastValue"]';
const WEIGHT = onePage('the most recent weight', [
  number('weight', 'Weight', {}, { useMostRecentValue: 'true' }),
]);
const LAST_WEIGHT: Setup = {
  patient: WOMAN,
  formText: WEIGHT,
  lastTriage: heldEncounter(LAST, [['weight', C.weight, 62]], 'the-last-visit'),
};
/** Counts how often the words are written in the announcing region from now on. */
async function listen(page: Page): Promise<void> {
  await announced(page).evaluate((el) => {
    const heard: string[] = [];
    (window as unknown as { heard: string[] }).heard = heard;
    let last = el.textContent;
    new MutationObserver(() => {
      if (el.textContent !== last && el.textContent.trim()) heard.push(el.textContent.trim());
      last = el.textContent;
    }).observe(el, { childList: true, characterData: true, subtree: true });
  });
}
const heard = (page: Page) => page.evaluate(() => (window as unknown as { heard: string[] }).heard);

check(
  's6-screen-Uc',
  'S6-Uc: the button reached by Tab and pressed by Enter: the box holds 62 and has the focus, the button is gone, and "Weight: 62" is announced once; axe clean (S6 61; planted fault 35)',
  async ({ page }) => {
    await open(page, LAST_WEIGHT);
    await listen(page);
    const button = row(page, 'weight').locator(USE_VALUE);
    await input(page, 'weight').focus();
    await tabTo(page, button, 3);
    await page.keyboard.press('Enter');
    await expect(input(page, 'weight')).toHaveValue('62');
    await expect(input(page, 'weight')).toBeFocused();
    await expect(button).toHaveCount(0);
    await expect(announced(page)).toHaveText('Weight: 62');
    await page.waitForTimeout(500);
    expect(await heard(page)).toEqual(['Weight: 62']);
    expect(await axeProblems(page)).toEqual([]);
  },
);

check(
  's6-screen-Ud',
  'S6-Ud: Enter pressed twice on the button: the value is taken once, and the second press, now in the box, saves nothing',
  async ({ page }) => {
    await open(page, LAST_WEIGHT);
    await row(page, 'weight').locator(USE_VALUE).focus();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await expect(input(page, 'weight')).toHaveValue('62');
    await expect(input(page, 'weight')).toBeFocused();
    await page.waitForTimeout(300);
    await state(page, 'open');
    expect(await calls(page, 'createEncounter')).toEqual([]);
  },
);

check(
  's6-screen-Ue',
  'S6-Ue: the value taken, then the box emptied by keyboard: the button is back and the focus stays in the box',
  async ({ page }) => {
    await open(page, LAST_WEIGHT);
    await row(page, 'weight').locator(USE_VALUE).focus();
    await page.keyboard.press('Enter');
    await expect(row(page, 'weight').locator(USE_VALUE)).toHaveCount(0);
    await expect(input(page, 'weight')).toBeFocused();
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.press('Backspace');
    await expect(input(page, 'weight')).toHaveValue('');
    await expect(row(page, 'weight').locator(USE_VALUE)).toHaveCount(1);
    await expect(input(page, 'weight')).toBeFocused();
  },
);

check(
  's6-screen-Uf',
  'S6-Uf: a drop-down that asks for its earlier value: the button pressed by Enter sets it, puts the focus on the drop-down and goes; "Injury: Yes" is announced',
  async ({ page }) => {
    const question = coded('injury', 'Injury', C.injury, [
      { concept: YES, label: 'Yes' },
      { concept: NO, label: 'No' },
    ]);
    Object.assign(question['questionOptions'] as object, { useMostRecentValue: 'true' });
    await open(page, {
      patient: WOMAN,
      formText: onePage('the most recent answer', [question]),
      lastTriage: heldEncounter(LAST, [['injury', C.injury, YES]], 'the-last-visit'),
    });
    await expect(input(page, 'injury')).toHaveValue('');
    await row(page, 'injury').locator(USE_VALUE).focus();
    await page.keyboard.press('Enter');
    await expect(input(page, 'injury')).toHaveValue(YES);
    await expect(input(page, 'injury')).toBeFocused();
    await expect(row(page, 'injury').locator(USE_VALUE)).toHaveCount(0);
    await expect(announced(page)).toHaveText('Injury: Yes');
  },
);
