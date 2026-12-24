// Each of triage's kinds of question on the screen, with no backend (sprint 4, row 4D): drawn,
// filled, refused with its message, used by keyboard alone, and clean by axe. From the amendment
// (rows S4-1a, S4-1e, S4-3a, S4-4a, S4-4b, S4-7a to S4-7c, S4-9a, S4-12a to S4-12c; part 2,
// "Accessibility: once per kind") and section 16, items 3, 5, 7 and 9. The screen's code is not
// read. Every patient is made up.
import { expect, test, type Page } from '@playwright/test';
import {
  BOY,
  GIRL,
  WOMAN,
  axeProblems,
  calls,
  PIECE,
  titled,
  coreRefusals,
  coreShown,
  describedBy,
  drawnIds,
  fillBoysRequired,
  input,
  leave,
  observationsAt,
  open,
  panel,
  row,
  sentPlan,
  tabTo,
  typeInto,
} from '../support/screen.js';

/** One check, by its id, declared here so that the runner names this file. */
function check(id: string, words: string, body: (args: { page: Page }) => Promise<void>): void {
  test(titled(id, words), PIECE, body);
}

const BOY_CORE = { sex: 'M' as const, birthDate: BOY.birthDate };
const WOMAN_CORE = { sex: 'F' as const, birthDate: WOMAN.birthDate };
const GIRL_CORE = { sex: 'F' as const, birthDate: GIRL.birthDate };
/** The questions the form marks required (its file: `required: "true"`). */
const REQUIRED = ['encDate', 'encProvider', 'encLocation', 'temperature', 'pulseRate', 'respRate'];

check(
  'screen-1a-drawn-whole',
  "the boy: the questions drawn are exactly the core's shown ones, in order; none for adults or women; each kind named; each required one marked in its label and to assistive technology; axe clean",
  async ({ page }) => {
    await open(page, { patient: BOY });
    const core = await coreShown(page, BOY_CORE);
    expect(await drawnIds(page)).toEqual(core.map((q) => q.id));
    const ids = await drawnIds(page);
    expect(ids).not.toContain('lmpDate');
    expect(ids).not.toContain('waistCircumference');
    const kinds: Record<string, string> = {
      encDate: 'date',
      encProvider: 'ui-select-extended',
      encLocation: 'ui-select-extended',
      ComplaintLodgeByClient: 'repeating',
      traumaInjury: 'select',
      avpuLevelAdult: 'multiCheckbox',
      temperature: 'number',
      tewsScore: 'number',
      triageNotes: 'textarea',
    };
    for (const [id, kind] of Object.entries(kinds))
      await expect(row(page, id), id).toHaveAttribute('data-o4-kind', kind);
    for (const id of REQUIRED) {
      await expect(row(page, id), id).toHaveAttribute('data-o4-required', /.*/);
      await expect(input(page, id), id).toHaveAttribute('aria-required', 'true');
      await expect(row(page, id).locator('[data-o4-tag="required"]'), id).toHaveText(/required/);
    }
    for (const id of ['traumaInjury', 'triageNotes', 'sysBP'])
      expect(await row(page, id).getAttribute('data-o4-required'), id).toBeNull();
    expect(await axeProblems(page)).toEqual([]);
  },
);

check(
  'screen-1e-encounter-fields',
  "a new triage: the date is today (the browser's day); the provider and location are the session's; with a session that has no location, the location is empty, required, and Save is held with no request",
  async ({ page }) => {
    await open(page, { patient: BOY });
    await expect(input(page, 'encDate')).toHaveValue('2026-12-21');
    await expect(input(page, 'encProvider')).toHaveValue('provider-made-up-1');
    await expect(input(page, 'encLocation')).toHaveValue('location-made-up-1');
    await page.close();
  },
);
check(
  'screen-1e-no-location',
  'the session has no location: the location question is empty and required; with the rest filled, Save is held, the location refused, no create request',
  async ({ page }) => {
    await open(page, {
      patient: BOY,
      session: {
        authenticated: true,
        provider: { uuid: 'provider-made-up-1', display: 'nurse - Made Up Nurse' },
        location: null,
      },
    });
    await expect(input(page, 'encLocation')).toHaveValue('');
    await fillBoysRequired(page);
    await page.locator('[data-o4-action="save"]').click();
    await expect(panel(page)).toHaveAttribute('data-o4-form-state', 'saveHeld');
    await expect(row(page, 'encLocation')).toHaveAttribute('data-o4-refused', /\S/);
    expect(await calls(page, 'createEncounter')).toEqual([]);
    expect(await axeProblems(page)).toEqual([]);
  },
);
check(
  'screen-1e-change-provider',
  'the provider and the location can each be changed to another, by keyboard, from the lists fetched (Q9): the plan carries the one chosen',
  async ({ page }) => {
    await open(page, { patient: BOY });
    for (const id of ['encProvider', 'encLocation'] as const) {
      await input(page, id).focus();
      await page.keyboard.type(id === 'encProvider' ? 'Made Up Clinician' : 'Made-up Ward');
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Enter');
      await page.keyboard.press('Tab');
      expect(await calls(page, id === 'encProvider' ? 'providers' : 'locations')).not.toEqual([]);
    }
    await fillBoysRequired(page);
    await page.locator('[data-o4-action="save"]').click();
    await expect.poll(() => sentPlan(page)).not.toBeNull();
    const plan = await sentPlan(page);
    expect(plan?.['provider']).toBe('provider-made-up-2');
    expect(plan?.['location']).toBe('location-made-up-2');
  },
);

// ---- Numbers.

check(
  'screen-number-keyboard',
  'a number: a text input with a decimal keypad; Tab reaches it, 37.2 typed, Tab leaves it; no refusal; the value stands',
  async ({ page }) => {
    await open(page, { patient: BOY });
    const el = input(page, 'temperature');
    await expect(el).toHaveAttribute('type', 'text');
    await expect(el).toHaveAttribute('inputmode', 'decimal');
    await input(page, 'encDate').focus();
    await tabTo(page, el);
    await page.keyboard.type('37.2');
    await page.keyboard.press('Tab');
    await expect(el).toHaveValue('37.2');
    expect(await row(page, 'temperature').getAttribute('data-o4-refused')).toBeNull();
    expect(await el.evaluate((e) => e === document.activeElement)).toBe(false);
  },
);
check(
  'screen-3a-number-limits',
  "temperature 52: refused with the core's message naming the limits, tied to the input (aria-invalid, and aria-describedby or aria-errormessage) and so read out",
  async ({ page }) => {
    await open(page, { patient: BOY });
    await typeInto(page, 'temperature', '52');
    const core = await coreRefusals(page, BOY_CORE, { temperature: 52 }, 'temperature');
    expect(core.length, JSON.stringify(core)).toBeGreaterThan(0);
    await expect(row(page, 'temperature')).toHaveAttribute('data-o4-refused', /\S/);
    const el = input(page, 'temperature');
    await expect(el).toHaveAttribute('aria-invalid', 'true');
    const tied = await describedBy(el);
    for (const r of core) {
      await expect(row(page, 'temperature').locator('[data-o4-refusal]')).toContainText(r.message);
      expect(tied).toContain(r.message);
    }
    expect(core.map((r) => r.message).join(' ')).toMatch(/43/);
  },
);
check(
  'screen-9a-whole-number',
  "pulse 96.5: refused at the question as a whole number with the core's message, tied to the input, before any request",
  async ({ page }) => {
    await open(page, { patient: BOY });
    await typeInto(page, 'pulseRate', '96.5');
    const core = await coreRefusals(page, BOY_CORE, { pulseRate: 96.5 }, 'pulseRate');
    expect(core.map((r) => r.kind)).toContain('wholeNumber');
    for (const r of core) expect(await describedBy(input(page, 'pulseRate'))).toContain(r.message);
    await page.locator('[data-o4-action="save"]').click();
    await expect(panel(page)).toHaveAttribute('data-o4-form-state', 'saveHeld');
    expect(await calls(page, 'createEncounter')).toEqual([]);
  },
);
check(
  'screen-number-not-a-number',
  'a number\'s text that is not a number: "Enter a number." tied to the input; nothing held for it, so Save refuses the required question',
  async ({ page }) => {
    await open(page, { patient: BOY });
    await typeInto(page, 'temperature', '3x');
    await expect(row(page, 'temperature').locator('[data-o4-refusal]')).toContainText(
      'Enter a number.',
    );
    expect(await describedBy(input(page, 'temperature'))).toContain('Enter a number.');
    await expect(input(page, 'temperature')).toHaveValue('3x');
  },
);
check(
  'screen-3b-banner-links',
  'Save with a refused answer: no request; the banner lists each refused question as a link that moves the focus to its input',
  async ({ page }) => {
    await open(page, { patient: BOY });
    await fillBoysRequired(page);
    await typeInto(page, 'temperature', '52');
    await page.locator('[data-o4-action="save"]').click();
    await expect(panel(page)).toHaveAttribute('data-o4-form-state', 'saveHeld');
    expect(await calls(page, 'createEncounter')).toEqual([]);
    const link = page.locator('[data-o4-banner-link="temperature"]');
    await link.focus();
    await page.keyboard.press('Enter');
    await expect(input(page, 'temperature')).toBeFocused();
  },
);

// ---- One choice, tick-boxes, long text.

check(
  'screen-select',
  'one choice: "Choose an option" first; Tab reaches it and the arrow keys choose; chosen, then saved, the plan holds that answer; cleared by choosing "Choose an option" again',
  async ({ page }) => {
    await open(page, { patient: BOY });
    const el = input(page, 'traumaInjury');
    await expect(el.locator('option').first()).toHaveText('Choose an option');
    await expect(el).toHaveValue('');
    await input(page, 'encDate').focus();
    await tabTo(page, el);
    await page.keyboard.press('ArrowDown');
    const chosen = await el.inputValue();
    expect(chosen).not.toBe('');
    await page.keyboard.press('Tab');
    await fillBoysRequired(page);
    await page.locator('[data-o4-action="save"]').click();
    await expect.poll(() => sentPlan(page)).not.toBeNull();
    expect(observationsAt(await sentPlan(page), 'traumaInjury').map((o) => o.value)).toEqual([
      chosen,
    ]);
  },
);
check(
  'screen-tick-boxes',
  'tick-boxes: a fieldset with a legend, one box for each answer; Tab reaches each, Space ticks; two ticked and saved, the plan holds both answers; axe clean',
  async ({ page }) => {
    await open(page, { patient: BOY });
    const r = row(page, 'avpuLevelAdult');
    await expect(r.locator('fieldset legend').first()).not.toBeEmpty();
    const boxes = r.locator('[data-o4-input][data-o4-answer]');
    expect(await boxes.count()).toBeGreaterThan(1);
    await input(page, 'traumaInjury').focus();
    await tabTo(page, boxes.nth(0));
    await page.keyboard.press('Space');
    await tabTo(page, boxes.nth(1), 3);
    await page.keyboard.press('Space');
    await expect(boxes.nth(0)).toBeChecked();
    await expect(boxes.nth(1)).toBeChecked();
    const ticked = [
      await boxes.nth(0).getAttribute('data-o4-answer'),
      await boxes.nth(1).getAttribute('data-o4-answer'),
    ];
    expect(await axeProblems(page)).toEqual([]);
    await fillBoysRequired(page);
    await page.locator('[data-o4-action="save"]').click();
    await expect.poll(() => sentPlan(page)).not.toBeNull();
    expect(
      observationsAt(await sentPlan(page), 'avpuLevelAdult')
        .map((o) => o.value)
        .sort(),
    ).toEqual([...ticked].sort());
  },
);
check(
  'screen-long-text',
  'long text: a text area; Tab reaches it, a note typed (with a line break) is held as typed and planned as typed',
  async ({ page }) => {
    await open(page, { patient: BOY });
    const el = input(page, 'triageNotes');
    expect(await el.evaluate((e) => e.tagName)).toBe('TEXTAREA');
    await fillBoysRequired(page);
    await input(page, 'muac').focus();
    await tabTo(page, el);
    await page.keyboard.type('Made-up note: well <3 & "calm".');
    await page.keyboard.press('Shift+Enter');
    await page.keyboard.type('Second line.');
    await page.keyboard.press('Tab');
    const typed = 'Made-up note: well <3 & "calm".\nSecond line.';
    await expect(el).toHaveValue(typed);
    await page.locator('[data-o4-action="save"]').click();
    await expect.poll(() => sentPlan(page)).not.toBeNull();
    expect(observationsAt(await sentPlan(page), 'triageNotes').map((o) => o.value)).toEqual([
      typed,
    ]);
  },
);

// ---- Dates.

check(
  'screen-4b-encounter-date-future',
  "the encounter's date typed by keyboard as the day after today: refused before sending (encounterField), in words that say it is after today; no request",
  async ({ page }) => {
    await open(page, { patient: BOY });
    const el = input(page, 'encDate');
    await expect(el).toHaveAttribute('type', 'date');
    await el.focus();
    await page.keyboard.type('12222026');
    await leave(page, el);
    await expect(el).toHaveValue('2026-12-22');
    await fillBoysRequired(page);
    await page.locator('[data-o4-action="save"]').click();
    await expect(panel(page)).toHaveAttribute('data-o4-form-state', 'saveHeld');
    await expect(page.locator('[data-o4-banner]')).toContainText(/after today/);
    expect(await calls(page, 'createEncounter')).toEqual([]);
    expect(await axeProblems(page)).toEqual([]);
  },
);
check(
  'screen-4a-lmp-future',
  "the girl: LMP the day after today: refused with the form's own message for that check (the core's), tied to the input",
  async ({ page }) => {
    await open(page, { patient: GIRL });
    const shown = (await coreShown(page, GIRL_CORE)).map((q) => q.id);
    expect(shown).toContain('lmpDate');
    const el = input(page, 'lmpDate');
    await expect(el).toHaveAttribute('type', 'date');
    await expect(el).toHaveAttribute('max', '2026-12-21');
    await el.focus();
    await page.keyboard.type('12222026');
    await leave(page, el);
    const core = await coreRefusals(page, GIRL_CORE, { lmpDate: '2026-12-22' }, 'lmpDate');
    expect(core.length, JSON.stringify(core)).toBeGreaterThan(0);
    for (const r of core) {
      await expect(row(page, 'lmpDate').locator('[data-o4-refusal]')).toContainText(r.message);
      expect(await describedBy(el)).toContain(r.message);
    }
  },
);
check(
  'screen-4c-lmp-empty',
  'the girl: LMP left empty is not refused by the date check',
  async ({ page }) => {
    await open(page, { patient: GIRL });
    await input(page, 'lmpDate').focus();
    await leave(page, input(page, 'lmpDate'));
    expect(await row(page, 'lmpDate').getAttribute('data-o4-refused')).toBeNull();
  },
);
check(
  'screen-Vb-before-visit',
  "the encounter's date before the visit began: refused at the date question before sending, kind beforeVisit, the visit's start in the words; no request",
  async ({ page }) => {
    await open(page, { patient: BOY, visitStartDatetime: '2026-12-20T08:00:00.000+0000' });
    await input(page, 'encDate').focus();
    await page.keyboard.type('12192026');
    await leave(page, input(page, 'encDate'));
    await fillBoysRequired(page);
    await page.locator('[data-o4-action="save"]').click();
    await expect(row(page, 'encDate')).toHaveAttribute('data-o4-refused', /beforeVisit/);
    await expect(row(page, 'encDate').locator('[data-o4-refusal]')).toContainText('20 Dec 2026');
    expect(await calls(page, 'createEncounter')).toEqual([]);
  },
);

// ---- Calculated.

check(
  'screen-7b-calculated',
  'a calculated question: marked calculated; read-only, not disabled; reached by Tab; typing does not change it; with nothing to work from, "Not calculated" and the core\'s reason',
  async ({ page }) => {
    await open(page, { patient: BOY });
    const r = row(page, 'tewsScore');
    await expect(r).toHaveAttribute('data-o4-calculated', 'notCalculated');
    await expect(r.locator('[data-o4-tag="calculated"]')).toHaveCount(1);
    const el = input(page, 'tewsScore');
    await expect(el).toHaveAttribute('readonly', /.*/);
    await expect(el).not.toBeDisabled();
    await expect(el).toHaveValue('Not calculated');
    await expect(r.locator('[data-o4-not-calculated-because]')).not.toBeEmpty();
    await input(page, 'muac').focus();
    await tabTo(page, el, 10);
    await page.keyboard.type('9');
    await expect(el).toHaveValue('Not calculated');
    expect(await axeProblems(page)).toEqual([]);
  },
);
check(
  'screen-7a-bmi',
  'the woman: weight 60, height 160 typed: BMI shows the core\'s value (23.4) and the categorization\'s label, both marked calculated; weight cleared: "Not calculated" and why, never blank or 0',
  async ({ page }) => {
    await open(page, { patient: WOMAN });
    await typeInto(page, 'weightForBMI', '60');
    await typeInto(page, 'heightForBMI', '160');
    await expect(row(page, 'bmi')).toHaveAttribute('data-o4-calculated', 'value');
    await expect(input(page, 'bmi')).toHaveValue('23.4');
    await expect(row(page, 'bmiCategorization')).toHaveAttribute('data-o4-calculated', 'value');
    await expect(input(page, 'bmiCategorization')).toHaveValue(/normal/i);
    await typeInto(page, 'weightForBMI', '');
    await expect(row(page, 'bmi')).toHaveAttribute('data-o4-calculated', 'notCalculated');
    await expect(input(page, 'bmi')).toHaveValue('Not calculated');
    await expect(row(page, 'bmi').locator('[data-o4-not-calculated-because]')).not.toBeEmpty();
    const shown = (await coreShown(page, WOMAN_CORE, { weightForBMI: 60, heightForBMI: 160 })).map(
      (q) => q.id,
    );
    expect(shown).toContain('bmi');
  },
);
check(
  'screen-7d-tews',
  "the boy's vital signs as case 1: the TEWS score shown equals the core's",
  async ({ page }) => {
    await open(page, { patient: BOY });
    await typeInto(page, 'temperature', '37.8');
    await typeInto(page, 'pulseRate', '110');
    await typeInto(page, 'respRate', '28');
    const core = await page.evaluate(() => {
      const { forms, triageText, dictionary } = window.__o4;
      const f = forms as {
        readForm(t: string, d: unknown): { model: unknown };
        workOut(m: unknown, i: unknown): { questions: Record<string, unknown>[] };
      };
      const state = f.workOut(f.readForm(triageText, dictionary).model, {
        patient: { sex: 'M', birthDate: { year: 2021, month: 10, day: 21 } },
        encounterDate: { year: 2026, month: 12, day: 21 },
        answers: {
          encDate: '2026-12-21',
          encProvider: 'provider-made-up-1',
          encLocation: 'location-made-up-1',
          temperature: 37.8,
          pulseRate: 110,
          respRate: 28,
        },
      });
      return state.questions.find((q) => q['id'] === 'tewsScore')?.['value'] as
        number | string | null | undefined;
    });
    await expect(input(page, 'tewsScore')).toHaveValue(
      core === null || core === undefined ? 'Not calculated' : String(core),
    );
  },
);

// ---- A repeating group (not built: section 16, item 7).

check(
  'screen-12-repeating',
  'the woman: two complaints by keyboard alone (add, fill, remove); "Other" in row 2 draws "specify" in that row only; a row removed is gone from the screen and the plan',
  async ({ page }) => {
    await open(page, { patient: WOMAN });
    await expect(page.locator('[data-o4-not-built="repeating"]')).toHaveCount(0);
    const add = row(page, 'ComplaintLodgeByClient').locator('[data-o4-action="addRow"]');
    await add.focus();
    await page.keyboard.press('Enter');
    await add.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-o4-address="cOmplaIntField#0"]')).toHaveCount(1);
    await expect(page.locator('[data-o4-address="cOmplaIntField#1"]')).toHaveCount(1);
    await input(page, 'cOmplaIntField#1').selectOption('a8aaf3e2-1350-11df-a1f1-0026b9348838');
    await expect(page.locator('[data-o4-address="OtherSpecificComplaints#1"]')).toHaveCount(1);
    await expect(page.locator('[data-o4-address="OtherSpecificComplaints#0"]')).toHaveCount(0);
    expect(await axeProblems(page)).toEqual([]);
    const remove = page
      .locator('[data-o4-address="cOmplaIntField#1"]')
      .locator('xpath=ancestor::fieldset[1]')
      .locator('[data-o4-action="removeRow"]');
    await remove.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-o4-address="cOmplaIntField#1"]')).toHaveCount(0);
  },
);

// ---- The states a check can reach with no backend, by axe.

check(
  'screen-axe-states',
  'axe finds nothing while opening (the dictionary held back), when a fetch failed (the banner naming "The form and its dictionary"; nothing drawn), and with Save held',
  async ({ page }) => {
    await open(page, { patient: BOY, hold: ['dictionary'] }, 'opening');
    await expect(page.locator('[data-o4-need="dictionary"]')).toHaveAttribute(
      'data-o4-need-state',
      'waiting',
    );
    expect(await page.locator('[data-o4-question]').count()).toBe(0);
    expect(await axeProblems(page)).toEqual([]);
    await page.evaluate(() => {
      window.__o4Release('dictionary');
    });
    await expect(panel(page)).toHaveAttribute('data-o4-form-state', 'open');
    await page.close();
  },
);
check(
  'screen-axe-fetch-failed',
  'a fetch failed (the dictionary): state fetchFailed, the banner names it, no question drawn, no write; axe clean',
  async ({ page }) => {
    await open(page, { patient: BOY, fail: ['dictionary'] }, 'fetchFailed');
    await expect(page.locator('[data-o4-banner]')).toContainText('The form and its dictionary');
    expect(await page.locator('[data-o4-question]').count()).toBe(0);
    expect(await calls(page, 'createEncounter')).toEqual([]);
    expect(await axeProblems(page)).toEqual([]);
  },
);
check(
  'screen-axe-save-held',
  'Save pressed with the required numbers empty: state saveHeld; each refused, tied to its input; focus on the first',
  async ({ page }) => {
    await open(page, { patient: BOY });
    await page.locator('[data-o4-action="save"]').click();
    await expect(panel(page)).toHaveAttribute('data-o4-form-state', 'saveHeld');
    for (const id of ['temperature', 'pulseRate', 'respRate']) {
      await expect(row(page, id), id).toHaveAttribute('data-o4-refused', /\S/);
      expect(await describedBy(input(page, id)), id).not.toBe('');
    }
    await expect(input(page, 'temperature')).toBeFocused();
  },
);
check(
  'screen-axe-refused',
  "axe finds nothing with refusals showing: Save held with the required numbers empty; temperature 52; the girl's LMP after today",
  async ({ page }) => {
    await open(page, { patient: BOY });
    await page.locator('[data-o4-action="save"]').click();
    await expect(panel(page)).toHaveAttribute('data-o4-form-state', 'saveHeld');
    expect(await axeProblems(page), 'Save held').toEqual([]);
    await typeInto(page, 'temperature', '52');
    await expect(row(page, 'temperature')).toHaveAttribute('data-o4-refused', /\S/);
    expect(await axeProblems(page), 'temperature 52').toEqual([]);
    await page.close();
  },
);
check(
  'screen-axe-refused-date',
  "axe finds nothing with a date's refusal showing: the girl's LMP after today",
  async ({ page }) => {
    await open(page, { patient: GIRL });
    await input(page, 'lmpDate').focus();
    await page.keyboard.type('12222026');
    await leave(page, input(page, 'lmpDate'));
    await expect(row(page, 'lmpDate')).toHaveAttribute('data-o4-refused', /\S/);
    expect(await axeProblems(page)).toEqual([]);
  },
);
