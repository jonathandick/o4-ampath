// Sprint 5 on the screen: a date that cannot be right, a rule's warning, decimals, the start date
// and the short hide, a question disabled by a rule, a drop-down's greyed answer, and the form
// report's new lines (specs/o4-forms-s5-amendment.md, parts 0a and 4; the mockups S5 29, 33 to 35,
// 37, 38 and 40). Written by session 5E from those and section 18 of the design note alone; the
// screen's code is not read. Every patient is made up.
import { expect, test, type Page } from '@playwright/test';
import {
  C,
  MAN,
  NEWBORN,
  NO,
  S,
  SECOND,
  TRIAGE_1_1,
  YES,
  choose,
  coded,
  lifted,
  number,
  onePage,
  saidIn,
  save,
} from '../support/made-up.js';
import {
  BOY,
  PIECE,
  WOMAN,
  axeProblems,
  calls,
  describedBy,
  fillBoysRequired,
  input,
  observationsAt,
  open,
  panel,
  row,
  sentPlan,
  tabTo,
  titled,
  typeInto,
} from '../support/screen.js';

/** One check, by its id, declared here so that the runner names this file. */
function check(id: string, words: string, body: (args: { page: Page }) => Promise<void>): void {
  test(titled(id, words), PIECE, body);
}
const refusal = (page: Page, id: string) => row(page, id).locator('[data-o4-refusal]');
async function typeDate(page: Page, id: string, day: string): Promise<void> {
  await input(page, id).fill(day);
  await input(page, id).blur();
}

// ---- Scenario 4: dates.

const NEXT_VISIT = 'Next visit date must be on or after the review date.';

check(
  's5-screen-4a-next-visit',
  "S5-4a to S5-4c: the newborn review on 21 Dec 2026: next visit 20 Dec: refused at the question in the form's words, tied to the input; Save holds and sends nothing; 21 Dec, 4 Jan 2027 and empty are not refused; axe clean while refused (S5 33)",
  async ({ page }) => {
    await open(page, { patient: NEWBORN, formText: SECOND });
    await choose(page, 'postpartumTiming', S.days);
    await typeDate(page, 'nextVisitDate', '2026-12-20');
    await expect(refusal(page, 'nextVisitDate')).toContainText(NEXT_VISIT);
    expect(await describedBy(input(page, 'nextVisitDate'))).toContain(NEXT_VISIT);
    expect(await axeProblems(page)).toEqual([]);
    await save(page);
    await expect(panel(page)).toHaveAttribute('data-o4-form-state', 'saveHeld');
    expect(await calls(page, 'createEncounter')).toEqual([]);
    for (const day of ['2026-12-21', '2027-01-04', '']) {
      await typeDate(page, 'nextVisitDate', day);
      await expect(refusal(page, 'nextVisitDate'), day).toHaveCount(0);
    }
  },
);

check(
  's5-screen-4d-review-moved',
  'S5-4d: next visit 4 Jan 2027, not refused; the review date moved to 5 Jan 2027: the next visit is refused at once, without being touched, and the review date, in the future, when saving (S5 33)',
  async ({ page }) => {
    await open(page, { patient: NEWBORN, formText: SECOND });
    await choose(page, 'postpartumTiming', S.days);
    await typeDate(page, 'nextVisitDate', '2027-01-04');
    await expect(refusal(page, 'nextVisitDate')).toHaveCount(0);
    await typeDate(page, 'encDate', '2027-01-05');
    await expect(refusal(page, 'nextVisitDate')).toContainText(NEXT_VISIT);
    // The review date itself is refused when saving, as sprint 4 has it (S4-4b).
    await save(page);
    await expect(panel(page)).toHaveAttribute('data-o4-form-state', 'saveHeld');
    await expect(page.locator('[data-o4-banner]')).toContainText(/after today|future/i);
    expect(await calls(page, 'createEncounter')).toEqual([]);
  },
);

const IN_FUTURE = 'The date cannot be in the future.';

check(
  's5-screen-4d-future-beside',
  'S5-4d, section 18b, item 7: the review date moved to tomorrow: nothing while it has the focus; once left, and before any Save, "The date cannot be in the future." beside that date, tied to its input, axe clean; at Save the banner stands too and nothing is sent; today again: the words go (S5 33; planted fault 33)',
  async ({ page }) => {
    await open(page, { patient: NEWBORN, formText: SECOND });
    const el = input(page, 'encDate');
    await expect(refusal(page, 'encDate')).toHaveCount(0);
    await el.fill('2026-12-22');
    await expect(el).toBeFocused();
    await expect(refusal(page, 'encDate')).toHaveCount(0);
    await el.blur();
    await expect(refusal(page, 'encDate')).toContainText(IN_FUTURE);
    await expect(panel(page)).toHaveAttribute('data-o4-form-state', 'open');
    expect(await describedBy(el)).toContain(IN_FUTURE);
    expect(await axeProblems(page)).toEqual([]);
    await save(page);
    await expect(panel(page)).toHaveAttribute('data-o4-form-state', 'saveHeld');
    await expect(page.locator('[data-o4-banner]')).toContainText(/after today|future/i);
    await expect(refusal(page, 'encDate')).toContainText(IN_FUTURE);
    expect(await calls(page, 'createEncounter')).toEqual([]);
    await typeDate(page, 'encDate', '2026-12-21');
    await expect(row(page, 'encDate')).not.toContainText(IN_FUTURE);
  },
);

// ---- Scenario 5: a rule's warning.

const TEMPERATURE = 'Temperature is out of range (Normal range 35-37)';

check(
  's5-screen-5a-rule-alert',
  "S5-5a: triage v1.1: temperature 37.4: no alert; 37.5: the form's own words, not a refusal; empty: none; 37.5 again: the form saves with the alert showing (planted fault 7)",
  async ({ page }) => {
    await open(page, { patient: BOY, formText: TRIAGE_1_1 });
    const words = row(page, 'temperature').locator('[data-o4-alert-text]');
    await typeInto(page, 'temperature', '37.4');
    await expect(words).toHaveCount(0);
    await typeInto(page, 'temperature', '37.5');
    await expect(words).toContainText(TEMPERATURE);
    await expect(refusal(page, 'temperature')).toHaveCount(0);
    await typeInto(page, 'temperature', '');
    await expect(words).toHaveCount(0);
    await fillBoysRequired(page);
    await typeInto(page, 'temperature', '37.5');
    await expect(words).toContainText(TEMPERATURE);
    await save(page);
    await expect(panel(page)).toHaveAttribute('data-o4-form-state', 'saved');
    expect(observationsAt(await sentPlan(page), 'temperature').map((o) => o.value)).toEqual([37.5]);
  },
);

check(
  's5-screen-5b-announced-once',
  "S5-5b: the rule's alert appears while the question still has the focus: its words are in one live region, not two, and are tied to the input; the focus has not moved; axe clean (S5 34)",
  async ({ page }) => {
    await open(page, { patient: BOY, formText: TRIAGE_1_1 });
    const el = input(page, 'temperature');
    await el.focus();
    expect(await saidIn(page, TEMPERATURE)).toBe(0);
    await page.keyboard.type('37.5');
    await expect(row(page, 'temperature').locator('[data-o4-alert-text]')).toContainText(
      TEMPERATURE,
    );
    await expect(el).toBeFocused();
    await expect.poll(() => saidIn(page, TEMPERATURE)).toBe(1);
    expect(await describedBy(el)).toContain(TEMPERATURE);
    expect(await axeProblems(page)).toEqual([]);
  },
);

// ---- Scenario 9: decimals.

const DECIMAL = { validators: [{ type: 'decimal', decimalPlace: 1 }] };
for (const [id, row9, form] of [
  ['s5-screen-9a-decimals', 'S5-9a', onePage('decimals', [number('hb', 'Haemoglobin', DECIMAL)])],
  [
    's5-screen-9b-decimals-misplaced',
    'S5-9b (L1, the check written inside questionOptions)',
    onePage('decimals, misplaced', [number('hb', 'Haemoglobin', {}, DECIMAL)]),
  ],
] as const)
  check(
    id,
    `${row9}: one place allowed: 12.34 refused, "Value must have at most 1 decimal place", tied to the input, the typed text left as it is, nothing sent; 12.3 and 12 not refused, and 12.3 is saved; axe clean while refused (S5 35)`,
    async ({ page }) => {
      await open(page, { patient: WOMAN, formText: form });
      await typeInto(page, 'hb', '12.34');
      await expect(refusal(page, 'hb')).toContainText('Value must have at most 1 decimal place');
      await expect(input(page, 'hb')).toHaveValue('12.34');
      await expect(input(page, 'hb')).toHaveAttribute('aria-invalid', 'true');
      expect(await describedBy(input(page, 'hb'))).toContain('at most 1 decimal place');
      expect(await axeProblems(page)).toEqual([]);
      await save(page);
      await expect(panel(page)).toHaveAttribute('data-o4-form-state', 'saveHeld');
      expect(await calls(page, 'createEncounter')).toEqual([]);
      for (const text of ['12', '12.3']) {
        await typeInto(page, 'hb', text);
        await expect(refusal(page, 'hb'), text).toHaveCount(0);
      }
      await save(page);
      await expect.poll(() => sentPlan(page)).not.toBeNull();
      expect(observationsAt(await sentPlan(page), 'hb').map((o) => o.value)).toEqual([12.3]);
    },
  );

// ---- Scenario 17: the start date, adult initial v1.8's two questions word for word (less the
// first one's own hide, which names questions this form does not have, and their last-visit rules).

check(
  's5-screen-17-start-date',
  'S5-17a to S5-17d: "3-year implant": the start date shows, and Save refuses it, "Start date is required."; "Undecided" and no method: not on the page, and the form is not refused for it; the combined pill: shown, not refused (S5 38)',
  async ({ page }) => {
    const form = onePage('start date', [lifted('fpMethod', true), lifted('appStartDate')]);
    await open(page, { patient: WOMAN, formText: form });
    const start = row(page, 'appStartDate');
    await expect(start).toHaveCount(0);
    await choose(page, 'fpMethod', 'a123d949-31f3-4abf-98e3-8504e17ebc00');
    await expect(start).toHaveCount(1);
    await save(page);
    await expect(refusal(page, 'appStartDate')).toContainText('Start date is required.');
    expect(await calls(page, 'createEncounter')).toEqual([]);
    await choose(page, 'fpMethod', null);
    await expect(start).toHaveCount(0);
    await choose(page, 'fpMethod', 'a8aff1b2-1350-11df-a1f1-0026b9348838');
    await expect(start).toHaveCount(1);
    await expect(refusal(page, 'appStartDate')).toHaveCount(0);
    await choose(page, 'fpMethod', '856a7f0d-8359-4316-97c1-2d37813414f0');
    await expect(start).toHaveCount(0);
    await save(page);
    await expect.poll(() => sentPlan(page)).not.toBeNull();
    expect(observationsAt(await sentPlan(page), 'appStartDate')).toEqual([]);
  },
);

// ---- Scenario 18: the short hide, and one answer that decides about another.

const DOSE = '__EtoxCKpwt';
check(
  's5-screen-18-short-hide',
  'S5-18a, S5-18b: the TB dose and regimen word for word: the dose is on the page for a regimen its hide names, and not for another or for none; a dose typed, then the regimen changed: gone from the page and from the save, and the focus stays (S5 38; planted fault 22)',
  async ({ page }) => {
    const form = onePage('short hide', [lifted('tb_current', true), lifted(DOSE)]);
    await open(page, { patient: WOMAN, formText: form });
    await expect(row(page, DOSE)).toHaveCount(0);
    await choose(page, 'tb_current', 'a899f51a-1350-11df-a1f1-0026b9348838');
    await expect(row(page, DOSE)).toHaveCount(1);
    await typeInto(page, DOSE, '3');
    await choose(page, 'tb_current', 'a899e19c-1350-11df-a1f1-0026b9348838');
    await expect(row(page, DOSE)).toHaveCount(0);
    await save(page);
    await expect.poll(() => sentPlan(page)).not.toBeNull();
    const plan = await sentPlan(page);
    expect(observationsAt(plan, 'tb_current')).toHaveLength(1);
    expect(observationsAt(plan, DOSE)).toEqual([]);
  },
);

// ---- Scenario 20: a question disabled by a rule.

const disabledForm = (reset: string): string =>
  onePage('disabled by a rule', [
    number('switchNumber', 'Weight (made up: over 100 disables the next)'),
    number(
      'dose',
      'Dose',
      { disable: 'switchNumber > 100', resetValueOnDisable: reset },
      { concept: C.pulse },
    ),
  ]);

check(
  's5-screen-20a-emptied',
  'S5-20a: a dose answered, then disabled by a rule with resetValueOnDisable "true": still on the page, empty, cannot be typed in, says "Its answer was cleared.", and is not saved; enabled again: empty, and can be typed in (S5 37; planted fault 26)',
  async ({ page }) => {
    await open(page, { patient: WOMAN, formText: disabledForm('true') });
    await expect(input(page, 'dose')).toBeEditable();
    await typeInto(page, 'dose', '60');
    await typeInto(page, 'switchNumber', '150');
    await expect(row(page, 'dose')).toHaveCount(1);
    await expect(input(page, 'dose')).not.toBeEditable();
    await expect(input(page, 'dose')).not.toHaveValue('60');
    await expect(row(page, 'dose')).toContainText('Its answer was cleared.');
    await typeInto(page, 'switchNumber', '50');
    await expect(input(page, 'dose')).toBeEditable();
    await expect(input(page, 'dose')).toHaveValue('');
    await typeInto(page, 'dose', '60');
    await typeInto(page, 'switchNumber', '150');
    await save(page);
    await expect.poll(() => sentPlan(page)).not.toBeNull();
    const plan = await sentPlan(page);
    expect(observationsAt(plan, 'switchNumber').map((o) => o.value)).toEqual([150]);
    expect(observationsAt(plan, 'dose')).toEqual([]);
  },
);

check(
  's5-screen-20b-kept',
  'S5-20b: the same with "false": it keeps its answer, cannot be typed in by keyboard, says "Cannot be changed now. It will be saved.", and is saved (S5 37)',
  async ({ page }) => {
    await open(page, { patient: WOMAN, formText: disabledForm('false') });
    await typeInto(page, 'dose', '60');
    await typeInto(page, 'switchNumber', '150');
    await expect(input(page, 'dose')).not.toBeEditable();
    await expect(input(page, 'dose')).toHaveValue('60');
    await input(page, 'dose').evaluate((e) => {
      (e as HTMLElement).focus();
    });
    await page.keyboard.type('9');
    await expect(input(page, 'dose')).toHaveValue('60');
    await expect(row(page, 'dose')).toContainText('Cannot be changed now. It will be saved.');
    await save(page);
    await expect.poll(() => sentPlan(page)).not.toBeNull();
    expect(observationsAt(await sentPlan(page), 'dose').map((o) => o.value)).toEqual([60]);
  },
);

check(
  's5-screen-20-axe',
  'S5-Fb: a disabled question, emptied and kept: axe finds no WCAG 2.1 AA violation; it is read out by its label as one that cannot be changed; Tab goes past it to Save, and the focus was not moved when it became disabled',
  async ({ page }) => {
    for (const reset of ['true', 'false']) {
      await open(page, { patient: WOMAN, formText: disabledForm(reset) });
      await typeInto(page, 'dose', '60');
      const el = input(page, 'switchNumber');
      await el.focus();
      await page.keyboard.type('150');
      await expect(input(page, 'dose')).not.toBeEditable();
      await expect(el).toBeFocused();
      const said = await row(page, 'dose')
        .getByRole('textbox', { name: /Dose/ })
        .evaluate((e) => {
          const box = e as HTMLInputElement;
          return box.disabled || box.readOnly || box.getAttribute('aria-disabled') === 'true';
        });
      expect(said, reset).toBe(true);
      expect(await axeProblems(page), reset).toEqual([]);
      await tabTo(page, page.locator('[data-o4-action="save"]'));
    }
  },
);

// ---- Scenario 6 on a drop-down.

const dropDown = (rule: string) =>
  onePage('a drop-down answer with a rule', [
    coded('choice', 'Made-up choice', C.injury, [
      { concept: YES, label: 'Made-up answer A' },
      { concept: NO, label: 'Made-up answer B', disableWhenExpression: rule },
    ]),
  ]);

check(
  's5-screen-6h-by-sex',
  "S5-6h: a drop-down's answer with sex !== 'F': for a man it is in the list and cannot be chosen; for a woman it can; axe clean (S5 29)",
  async ({ page }) => {
    await open(page, { patient: MAN, formText: dropDown("sex !== 'F'") });
    const option = (concept: string) => input(page, 'choice').locator(`option[value="${concept}"]`);
    await expect(option(NO)).toHaveCount(1);
    await expect(option(NO)).toBeDisabled();
    await expect(option(YES)).toBeEnabled();
    expect(await axeProblems(page)).toEqual([]);
    await input(page, 'choice').focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await expect(input(page, 'choice')).toHaveValue(YES);
  },
);

check(
  's5-screen-6h-woman',
  "S5-6h: the same drop-down for a woman: both answers can be chosen; and S5-6g: a drop-down with the tick-boxes' pattern greys nothing, whatever is chosen",
  async ({ page }) => {
    const both = JSON.parse(dropDown("sex !== 'F'")) as {
      pages: { sections: { questions: unknown[] }[] }[];
    };
    both.pages[1]?.sections[0]?.questions.push(
      coded('pattern', 'Made-up pattern', C.injury, [
        { concept: YES, label: 'Made-up answer A' },
        {
          concept: NO,
          label: 'Made-up answer B',
          disableWhenExpression: `myValue === '${YES}'`,
        },
      ]),
    );
    await open(page, { patient: WOMAN, formText: JSON.stringify(both) });
    await choose(page, 'choice', NO);
    await expect(input(page, 'choice')).toHaveValue(NO);
    for (const now of [YES, NO]) {
      await choose(page, 'pattern', now);
      await expect(input(page, 'pattern')).toHaveValue(now);
      await expect(input(page, 'pattern').locator('option:disabled')).toHaveCount(0);
    }
  },
);

// ---- The form report (S5 40).

async function showReport(page: Page): Promise<void> {
  await page.locator('[data-o4-action="showReport"]').click();
  await expect(panel(page)).toHaveAttribute('data-o4-form-state', 'report');
}

check(
  's5-screen-40-misplaced',
  'S5-9b, S5-La: the report of an open form with a check written inside questionOptions names the question, the place as written and that it does nothing today (S5 40)',
  async ({ page }) => {
    const form = onePage('decimals, misplaced', [number('hb', 'Haemoglobin', {}, DECIMAL)]);
    await open(page, { patient: WOMAN, formText: form });
    await showReport(page);
    await expect(panel(page)).toContainText('questionOptions.validators');
    await expect(panel(page)).toContainText(/\bhb\b|Haemoglobin/);
    await expect(panel(page)).toContainText(/today/i);
    expect(await axeProblems(page)).toEqual([]);
  },
);

check(
  's5-screen-40-does-nothing',
  "S5-11a, S5-6g: the report of an open form names a section's hide and an answer's rule that name a question not there, each with the name, and a drop-down's pattern that is not acted on; the section is drawn and nothing is greyed (S5 40)",
  async ({ page }) => {
    const form = JSON.parse(
      onePage('rules that do nothing', [
        coded('missing', 'Made-up choice', C.injury, [
          { concept: YES, label: 'A' },
          { concept: NO, label: 'B', disableWhenExpression: "answerNames !== 'x'" },
        ]),
        coded('pattern', 'Made-up pattern', C.injury, [
          { concept: YES, label: 'A' },
          { concept: NO, label: 'B', disableWhenExpression: `myValue === '${YES}'` },
        ]),
      ]),
    ) as { pages: { sections: Record<string, unknown>[] }[] };
    Object.assign(form.pages[1]?.sections[0] ?? {}, {
      hide: { hideWhenExpression: 'isEmpty(sectionNames)' },
    });
    await open(page, { patient: WOMAN, formText: JSON.stringify(form) });
    await expect(row(page, 'missing')).toHaveCount(1);
    await expect(input(page, 'missing').locator('option:disabled')).toHaveCount(0);
    await showReport(page);
    for (const name of ['sectionNames', 'answerNames', 'pattern'])
      await expect(panel(page), name).toContainText(name);
  },
);

// ---- F060: a rule that asks the visit's type (session 5H's finding 1; 327 uses in 26 forms).

const VISIT_TYPE = '00000000-0000-4000-8000-00000000f1f1';
const OTHER_VISIT_TYPE = '00000000-0000-4000-8000-00000000f1f2';

check(
  's5-screen-visit-type',
  'F060: a question hidden when visitTypeUuid is one type: opened in a visit of that type, it is not on the page; in a visit of another type it is; the question with no rule is there in both (planted fault F060)',
  async ({ page }) => {
    const form = onePage('the type of visit', [
      number('weight', 'Weight'),
      number(
        'pulse',
        'Pulse',
        { hide: { hideWhenExpression: `visitTypeUuid === '${VISIT_TYPE}'` } },
        { concept: C.pulse },
      ),
    ]);
    await open(page, { patient: WOMAN, formText: form, visitTypeUuid: OTHER_VISIT_TYPE });
    await expect(row(page, 'weight')).toHaveCount(1);
    await expect(row(page, 'pulse')).toHaveCount(1);
    await open(page, { patient: WOMAN, formText: form, visitTypeUuid: VISIT_TYPE });
    expect(await page.evaluate(() => window.__o4.setup.visitTypeUuid)).toBe(VISIT_TYPE);
    await expect(row(page, 'weight')).toHaveCount(1);
    await expect(row(page, 'pulse')).toHaveCount(0);
  },
);
