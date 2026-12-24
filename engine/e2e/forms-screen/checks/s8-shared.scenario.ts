// Sprint 8 on the screen: two questions with one name; a rule that means one of them, and a rule that
// could mean either; what the report says; and a refused form that would have been stopped by its
// reference ranges (specs/o4-forms-s8-amendment.md as mended in its part 0c, rows S8-Aa, Ab, Ae, Ah,
// Ba to Bd, Bg, Ca to Ck, Da, Db and Xa; the mockups S8 80 to 85). Written from those and section 22
// of the design note alone; the screen's code is not read. Every person is made
// up.
import { expect, test, type Page } from '@playwright/test';
import { C, NO, YES, formOf, number, onePage, section as made } from '../support/made-up.js';
import { action, said } from '../support/s6.js';
import { report, save, section, sentObs, seven, showReport, state } from '../support/s7.js';
import {
  DENTAL,
  EITHER,
  PAEDIATRIC,
  TWIN,
  addRow,
  all,
  at,
  chooseLabel,
  conceptAt,
  eitherLine,
  nth,
  paediatric,
} from '../support/s8.js';
import {
  PIECE,
  axeProblems,
  calls,
  describedBy,
  input,
  open,
  panel,
  sentPlan,
  tabTo,
  titled,
  typeInto,
} from '../support/screen.js';

/** One check, by its id, declared here so that the runner names this file. */
function check(id: string, words: string, body: (args: { page: Page }) => Promise<void>): void {
  test(titled(id, words), PIECE, body);
}
const refusalAt = (page: Page, address: string) => at(page, address).locator('[data-o4-refusal]');
const OTHER = 'a8aaf3e2-1350-11df-a1f1-0026b9348838';

// ---- A shared name that no rule uses (S8 80 to 82).

check(
  's8-screen-Aa',
  'S8-Aa, S8-Db: dental clinical form v1.0 opens; "Specify other complaints:" is drawn in its row of "Presenting complaints" when that row’s complaint is "Other", and in "Patient Details" when the findings hold "Other", each where the author put it, and neither for the other’s sake; the form’s report is offered, as sprint 6 drew it; axe clean (S8 80; planted fault 1)',
  async ({ page }) => {
    await open(page, seven(DENTAL));
    await expect(action(page, 'showReport')).toBeVisible();
    const both = page.locator('[data-o4-question="OtherSpecificComplaints"]');
    const inHistory = section(page, 'Complaints and History of complaints').locator(both);
    const inDetails = section(page, 'Patient Details').locator(both);
    await expect(both).toHaveCount(0);
    await addRow(page, 'ComplaintLodgeByClient');
    await section(page, 'Complaints and History of complaints')
      .locator('[data-o4-question="cOmplaIntField"] select')
      .first()
      .selectOption(OTHER);
    await expect(inHistory).toHaveCount(1);
    await expect(inDetails).toHaveCount(0);
    await section(page, 'Patient Details')
      .locator(`[data-o4-question="examFindings"] [data-o4-answer="${OTHER}"]`)
      .focus();
    await page.keyboard.press('Space');
    await expect(inHistory).toHaveCount(1);
    await expect(inDetails).toHaveCount(1);
    expect(await axeProblems(page)).toEqual([]);
  },
);

const [PLAN_1, PLAN_2] = ['cryptoPlan', `cryptoPlan${TWIN}`];
/** The paediatric AHD form's twin and its follow-up, less the checks that name other questions. */
const TWINS = onePage('one question written twice', [
  ...all('ahd', 'cryptoPlan', 'validators', 'historicalExpression'),
  nth('ahd', 'MeningitisMedication', 0, 'historicalExpression'),
]);

check(
  's8-screen-Ab',
  'S8-Ab, S8-Ac: a question written twice side by side, both required: both are drawn, in order, with the same words; each takes its own answer and neither copies the other; with the second empty, Save is refused at it and at no other; saved, two answers on the one concept; axe clean (S8 81; planted faults 2 and 3)',
  async ({ page }) => {
    await open(page, seven(TWINS));
    const twins = page.locator('[data-o4-question="cryptoPlan"]');
    await expect(twins).toHaveCount(2);
    for (const i of [0, 1])
      await expect(twins.nth(i)).toContainText('Cryptococcal meningitis treatment plan');
    expect(
      await twins.evaluateAll((els) => els.map((e) => e.getAttribute('data-o4-address'))),
    ).toEqual([PLAN_1, PLAN_2]);
    await chooseLabel(page, PLAN_1, 'Stop');
    await expect(input(page, PLAN_2)).toHaveValue('');
    await save(page);
    await state(page, 'saveHeld');
    await expect(page.locator('[data-o4-question]:has([data-o4-refusal])')).toHaveCount(1);
    await expect(refusalAt(page, PLAN_2)).toHaveCount(1);
    expect(await calls(page, 'createEncounter')).toEqual([]);
    expect(await axeProblems(page)).toEqual([]);
    await chooseLabel(page, PLAN_2, 'None');
    await expect(input(page, PLAN_1).locator('option:checked')).toHaveText('Stop');
    await expect(input(page, PLAN_2).locator('option:checked')).toHaveText('None');
    await save(page);
    await state(page, 'saved');
    const sent = await sentObs(page);
    expect(sent).toHaveLength(2);
    expect(new Set(sent.map((o) => o.concept)).size).toBe(1);
    expect(new Set(sent.map((o) => o.value)).size).toBe(2);
  },
);

check(
  's8-screen-Ae',
  'S8-Ae: PNC return v1.1’s group and the question in it, both named "muac": the form opens, the question takes a number, and it is saved inside its group (S8 82; planted fault 5)',
  async ({ page }) => {
    const [group] = all('pnc', 'muac');
    if (!group) throw new Error('no group');
    const question = nth('pnc', 'muac', 1);
    await open(
      page,
      seven(onePage('a group and its question', [{ ...group, questions: [question] }])),
    );
    const box = page.getByLabel(/^MUAC/);
    await expect(box).toHaveCount(1);
    await box.focus();
    await page.keyboard.type('245');
    await box.blur();
    await save(page);
    await state(page, 'saved');
    const top = ((await sentPlan(page))?.['observations'] ?? []) as {
      concept: string;
      members?: { concept: string; value: unknown }[];
    }[];
    expect(top.map((o) => [o.concept, o.members?.map((m) => [m.concept, m.value])])).toEqual([
      [conceptAt(group), [[conceptAt(question), 245]]],
    ]);
  },
);

// ---- Still refused (S8 83), and a refused form whose ranges cannot be read (S8-Xa).

const NO_ID = {
  label: 'Return to clinic date:',
  type: 'obs',
  questionOptions: { rendering: 'number', concept: C.weight },
};

check(
  's8-screen-Ah',
  'S8-Ah, S8-Ck: a question that takes an answer and has no id: refused, and the report names it by its label; a calculation that names an id of two questions in one section, which cannot be told: refused, and the report names the id and says why; each report is a held form’s and speaks to its author; axe clean (S8 83; planted faults 7 and 17)',
  async ({ page }) => {
    await open(
      page,
      seven(onePage('a question with no id', [NO_ID, number('pulse', 'Pulse')])),
      'cannotOpen',
    );
    await showReport(page);
    await expect(report(page)).toHaveAttribute('data-o4-report', 'held');
    await expect(report(page)).toContainText(NO_ID.label);
    await expect(report(page)).toContainText(said('For the form’s author:'));
    expect(await axeProblems(page)).toEqual([]);
    const value = await page.context().newPage();
    const twice = number('weightNow', 'Weight');
    const sum = number('sum', 'Sum', {}, { calculate: { calculateExpression: 'weightNow * 2' } });
    await open(
      value,
      seven(onePage('a value that cannot be told', [twice, twice, sum])),
      'cannotOpen',
    );
    await showReport(value);
    await expect(report(value)).toHaveAttribute('data-o4-report', 'held');
    await expect(report(value)).toContainText('"weightNow"');
    await expect(report(value)).toContainText('cannot be told by place');
    await expect(report(value)).toContainText(said('For the form’s author:'));
  },
);

check(
  's8-screen-Xa',
  'S8-Xa: a refused form whose number question names a concept the server lacks, where the server refuses the ranges: "cannot be opened" with its reason, as for any refused form; never that the reference ranges could not be read, and no ranges are asked for; axe clean (S8 83; planted fault 46)',
  async ({ page }) => {
    const lacking = number(
      'lacking',
      'A number',
      {},
      { concept: '7e000000-0000-4000-8000-0000000002a0' },
    );
    await open(
      page,
      seven(onePage('refused, and a concept lacked', [NO_ID, lacking]), { fail: ['ranges'] }),
      'cannotOpen',
    );
    await expect(panel(page)).not.toContainText(/could not be read|reference ranges/i);
    expect(await calls(page, 'ranges')).toEqual([]);
    expect(await axeProblems(page)).toEqual([]);
    await showReport(page);
    await expect(report(page)).toHaveAttribute('data-o4-report', 'held');
    await expect(report(page)).toContainText(NO_ID.label);
  },
);

// ---- A rule on one of the two, or beside it (S8 80, S8 84).

check(
  's8-screen-Ba',
  'S8-Ba, S8-Bb, S8-Bg: the paediatric initial form’s two "eGFR:": the first given 90 asks for the date of its result and requires it, and the second does not; the first emptied and the second given 60: the other way round; no line stands at either, and the report says that each rule was taken to mean its own question; axe clean (S8 80; planted faults 8 and 11)',
  async ({ page }) => {
    // The first less its checks, one of which names a question this form does not have.
    const formText = formOf('two of one test', [
      {
        label: 'Test Results',
        sections: [
          made('Chemistry Lab Tests', [nth('paediatric', 'egfr', 0, 'validators')]),
          made('CBC', [nth('paediatric', 'egfr', 1, 'validators')]),
        ],
      },
    ]);
    await open(page, seven(formText));
    const [ONE, TWO] = ['egfr', `egfr${TWIN}`];
    const asks = async (here: string, notHere: string) => {
      await expect(input(page, `${here}-date`)).toHaveCount(1);
      await expect(input(page, `${notHere}-date`)).toHaveCount(0);
      await save(page);
      await state(page, 'saveHeld');
      await expect(at(page, here)).toContainText('Date of result is required.');
      await expect(at(page, notHere)).not.toContainText('Date of result is required.');
      await expect(page.locator('[data-o4-either-way]')).toHaveCount(0);
    };
    await typeInto(page, ONE, '90');
    await asks(ONE, TWO);
    expect(await axeProblems(page)).toEqual([]);
    await typeInto(page, ONE, '');
    await typeInto(page, TWO, '60');
    await asks(TWO, ONE);
    expect(await calls(page, 'createEncounter')).toEqual([]);
    await showReport(page);
    await expect(report(page)).toContainText('The id "egfr"');
    await expect(report(page)).toContainText('taken to mean its own question (question 1)');
    await expect(report(page)).toContainText('taken to mean its own question (question 2)');
    await expect(report(page)).not.toContainText('cannot be told by place');
  },
);

check(
  's8-screen-Bc',
  'S8-Bc, S8-Bd, S8-Bg: the paediatric AHD form’s home visit. "…done?" Yes and "…made?" No: the number of visits and the findings are asked, the social worker is not; "…done?" No and "…made?" Yes: the social worker is asked, the other two are not; no line at any of them; the report says which question each rule was taken to mean, and why; axe clean (S8 84; planted faults 9 and 11)',
  async ({ page }) => {
    // Each less the rules that name questions this form does not have.
    const follow = (id: string) => nth('ahd', id, 0, 'historicalExpression');
    const FOLLOW = ['noVisits', 'homeVisitFinindgs', 'socialworkRef'] as const;
    const formText = formOf('one name in two sections', [
      {
        label: 'Current Medication',
        sections: [
          made('Enhanced Adherence', [
            nth('ahd', 'homeVisit', 0, 'historicalExpression', 'hide'),
            ...FOLLOW.map(follow),
          ]),
          made('Third Line Adherence Questions', [nth('ahd', 'homeVisit', 1, 'hide')]),
        ],
      },
    ]);
    await open(page, seven(formText));
    const [DONE, MADE] = ['homeVisit', `homeVisit${TWIN}`];
    const asked = async () => {
      const drawn = await page
        .locator('[data-o4-question]')
        .evaluateAll((els) => els.map((e) => e.getAttribute('data-o4-question') ?? ''));
      return FOLLOW.filter((id) => drawn.includes(id));
    };
    await input(page, DONE).selectOption(YES);
    await input(page, MADE).selectOption(NO);
    await expect.poll(asked).toEqual(['noVisits', 'homeVisitFinindgs']);
    await expect(page.locator('[data-o4-either-way]')).toHaveCount(0);
    expect(await axeProblems(page)).toEqual([]);
    await input(page, DONE).selectOption(NO);
    await input(page, MADE).selectOption(YES);
    await expect.poll(asked).toEqual(['socialworkRef']);
    await expect(page.locator('[data-o4-either-way]')).toHaveCount(0);
    await showReport(page);
    await expect(report(page)).toContainText('The id "homeVisit"');
    await expect(report(page)).toContainText(
      'taken to mean question 1, the only one in its own section',
    );
    await expect(report(page)).not.toContainText('cannot be told by place');
  },
);

// ---- A rule that could mean either (S8 85), on the paediatric initial form as AMPATH wrote it.

const [MOTHER, FATHER] = ['motherDeceased', 'fatherDeceased'];
const HISTORY = '__w71wrnxxy';
const inRow = (id: string, n: number): string => `${id}@${HISTORY}#${String(n)}`;
const [OF_MOTHER, OF_FATHER] = ['hivCauseofDeathofMo', 'hivCauseofDeathofFa'];
const drawnOf = (page: Page, id: string) => page.locator(`[data-o4-question="${id}"]`);

check(
  's8-screen-Ca',
  'S8-Ca, S8-Db: the paediatric initial form v2.0 opens; the first "Mother deceased:" and "Father deceased:" are drawn, the second of each in every row of "Family History" and with no row not at all; neither follow-up is asked; the form’s report is offered, as sprint 6 drew it; axe clean (S8 85; planted fault 1)',
  async ({ page }) => {
    test.setTimeout(120_000);
    await open(page, paediatric());
    await expect(action(page, 'showReport')).toBeVisible();
    for (const rows of [0, 1, 2]) {
      if (rows > 0) await addRow(page, HISTORY);
      for (const id of [MOTHER, FATHER]) {
        await expect(drawnOf(page, id)).toHaveCount(1 + rows);
        await expect(at(page, id)).toHaveCount(1);
        for (let n = 0; n < rows; n++) await expect(at(page, inRow(id, n))).toHaveCount(1);
      }
    }
    for (const id of [OF_MOTHER, OF_FATHER]) await expect(drawnOf(page, id)).toHaveCount(0);
    expect(await axeProblems(page)).toEqual([]);
  },
);

check(
  's8-screen-Cb',
  'S8-Cb to S8-Cf, on the paediatric initial form: the first "Mother deceased:" Yes, or a row of Family History Yes, or the second of two rows alone: "HIV cause of death of mother:" is asked, with the line; none of them Yes, or no row: it is not asked; the father’s never moves; axe clean with the line (S8 85; planted faults 12, 13 and 14)',
  async ({ page }) => {
    test.setTimeout(120_000);
    await open(page, paediatric());
    const asked = async (yes: boolean, when: string) => {
      await expect(at(page, OF_MOTHER), when).toHaveCount(yes ? 1 : 0);
      if (yes) await expect(eitherLine(page, OF_MOTHER), when).toHaveText(EITHER);
      await expect(at(page, OF_FATHER), `${when}: the father’s`).toHaveCount(0);
    };
    const set = (address: string, value: string) => input(page, address).selectOption(value);
    await asked(false, 'nothing answered');
    await set(MOTHER, YES);
    await asked(true, 'the first Yes, no row');
    expect(await axeProblems(page)).toEqual([]);
    await set(MOTHER, NO);
    await asked(false, 'the first No, no row');
    await addRow(page, HISTORY);
    await set(inRow(MOTHER, 0), YES);
    await asked(true, 'the first No, a row Yes');
    await set(inRow(MOTHER, 0), NO);
    await asked(false, 'both No');
    await addRow(page, HISTORY);
    await set(inRow(MOTHER, 1), YES);
    await asked(true, 'the first No, two rows, the second Yes');
    await set(inRow(MOTHER, 1), '');
    await asked(false, 'the second row emptied');
    await set(MOTHER, YES);
    await asked(true, 'the first Yes, the rows No and empty');
  },
);

check(
  's8-screen-Ci',
  'S8-Ci, S8-Cj: by keyboard alone on the paediatric initial form: Tab to the first "Mother deceased:", Yes typed: the follow-up appears and the focus does not move; the follow-up is reached by Tab in the form’s order; the line is inside the question, after its control, and is named in the control’s `aria-describedby` (S8 85; planted fault 16)',
  async ({ page }) => {
    test.setTimeout(120_000);
    await open(page, paediatric());
    await tabTo(page, input(page, MOTHER), 80);
    await page.keyboard.type('Yes');
    await expect(input(page, MOTHER)).toHaveValue(YES);
    await expect(at(page, OF_MOTHER)).toHaveCount(1);
    await expect(input(page, MOTHER)).toBeFocused();
    const line = eitherLine(page, OF_MOTHER);
    await expect(line).toHaveText(EITHER);
    await expect(line).toBeVisible();
    const control = input(page, OF_MOTHER);
    expect(await control.getAttribute('aria-describedby')).toContain(await line.getAttribute('id'));
    expect(await describedBy(control)).toContain(EITHER);
    const after = await control.evaluate(
      (el, id) =>
        Boolean(
          el.compareDocumentPosition(document.getElementById(id) as Node) &
          Node.DOCUMENT_POSITION_FOLLOWING,
        ),
      (await line.getAttribute('id')) ?? '',
    );
    expect(after, 'the line is after the control').toBe(true);
    // In the form's order: every question between the two, and none after, is passed on the way.
    const passed: string[] = [];
    for (let i = 0; i < 30; i++) {
      await page.keyboard.press('Tab');
      const id = await page.evaluate(
        () =>
          document.activeElement?.closest('[data-o4-question]')?.getAttribute('data-o4-address') ??
          '',
      );
      passed.push(id);
      if (id === OF_MOTHER) break;
    }
    expect(passed.at(-1)).toBe(OF_MOTHER);
    const order = await page
      .locator('[data-o4-question]')
      .evaluateAll((els) => els.map((e) => e.getAttribute('data-o4-address') ?? ''));
    const places = passed.filter((id) => id !== '').map((id) => order.indexOf(id));
    expect(places).toEqual([...places].sort((a, b) => a - b));
  },
);

const REGIMEN = 'MeningitisMedication';
const WORDS = 'You indicated patient is starting/changing regimen. Please select regimen.';

check(
  's8-screen-Cg',
  'S8-Cg, S8-Ch, S8-Ci: the twin "Cryptococcal meningitis treatment plan:". One "Start", the other "None": the regimen is asked, with the line, and Save is not refused for it; the line is in no request. Both "Start" and the regimen empty: refused once, in AMPATH’s words, and the line is in no refusal and not in the banner; axe clean (S8 81; planted faults 15 and 16)',
  async ({ page }) => {
    await open(page, seven(TWINS));
    await chooseLabel(page, PLAN_1, 'Start induction');
    await chooseLabel(page, PLAN_2, 'Start induction');
    await expect(eitherLine(page, REGIMEN)).toHaveText(EITHER);
    await save(page);
    await state(page, 'saveHeld');
    await expect(refusalAt(page, REGIMEN)).toHaveCount(1);
    await expect(refusalAt(page, REGIMEN)).toContainText(WORDS);
    await expect(refusalAt(page, REGIMEN)).not.toContainText('one name for two questions');
    await expect(page.locator('[data-o4-banner]')).not.toContainText('one name for two questions');
    await expect(page.locator('[data-o4-question]:has([data-o4-refusal])')).toHaveCount(1);
    expect(await calls(page, 'createEncounter')).toEqual([]);
    expect(await axeProblems(page)).toEqual([]);
    await chooseLabel(page, PLAN_2, 'None');
    await expect(eitherLine(page, REGIMEN)).toHaveText(EITHER);
    await expect(refusalAt(page, REGIMEN)).toHaveCount(0);
    await save(page);
    await state(page, 'saved');
    expect(await sentObs(page)).toHaveLength(2);
    expect(JSON.stringify(await calls(page, 'createEncounter'))).not.toContain('one name');
  },
);

check(
  's8-screen-hidden-not-sent',
  'S8-Ce: the regimen given while one of the twins said "Start"; then both "None": it is not asked, and what was given is not sent (S8 85; planted fault 14)',
  async ({ page }) => {
    await open(page, seven(TWINS));
    await chooseLabel(page, PLAN_1, 'Start induction');
    await chooseLabel(page, PLAN_2, 'None');
    await input(page, REGIMEN).selectOption({ index: 1 });
    const given = await input(page, REGIMEN).inputValue();
    expect(given).not.toBe('');
    await chooseLabel(page, PLAN_1, 'None');
    await expect(at(page, REGIMEN)).toHaveCount(0);
    await save(page);
    await state(page, 'saved');
    expect(JSON.stringify(await calls(page, 'createEncounter'))).not.toContain(given);
  },
);

// ---- What the author is told (S8 80).

check(
  's8-screen-Da',
  'S8-Da: the paediatric initial form’s report, an open form’s: one entry for each of "motherDeceased", "fatherDeceased" and "egfr", naming the questions by label, group, section and page, each rule that names it and how it was taken, and what the author is to do; axe clean (S8 80; planted fault 11)',
  async ({ page }) => {
    test.setTimeout(120_000);
    expect(PAEDIATRIC).toContain('"motherDeceased"');
    await open(page, paediatric());
    await showReport(page);
    await expect(report(page)).toHaveAttribute('data-o4-report', 'open');
    const text = (await report(page).innerText()).replace(/\s+/g, ' ');
    for (const id of [MOTHER, FATHER, 'egfr'])
      expect(text.split(`The id "${id}" is on`), id).toHaveLength(2);
    for (const words of [
      'Family Information',
      'Family History',
      'Chemistry Lab Tests',
      'CBC',
      'HIV cause of death of mother:',
      'HIV cause of death of father:',
      "motherDeceased !== 'a899b35c-1350-11df-a1f1-0026b9348838'",
      'cannot be told by place: worked out once for each of question 1, question 2',
      'taken to mean its own question (question 1)',
      'taken to mean its own question (question 2)',
      'give each question an id of its own',
    ])
      expect(text, words).toContain(words);
    expect(await axeProblems(page)).toEqual([]);
  },
);
