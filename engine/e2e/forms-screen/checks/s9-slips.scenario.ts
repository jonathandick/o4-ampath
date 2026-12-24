// The screen's side of the mistakes planted in sprint 9 that no check caught (docs/design/
// the design note.md, section 22g, items 3 and 5; docs/proposals/forms-sprint-9-faults.md, slips
// 44c and 6b). Each stands beside the check that let it through, which is not changed. Written from the
// rows S9-Za and S9-Cc and what was planted; the screen's code was not read. Every person is made up.
import { expect, test, type Page } from '@playwright/test';
import { C, number, onePage } from '../support/made-up.js';
import { save, state } from '../support/s7.js';
import { because, nine } from '../support/s9.js';
import { PIECE, calls, input, open, panel, row, titled, typeInto } from '../support/screen.js';

/** One check, by its id, declared here so that the runner names this file. */
function check(id: string, words: string, body: (args: { page: Page }) => Promise<void>): void {
  test(titled(id, words), PIECE, body);
}

// ---- The day a visit began, in New York.

test.describe('the browser’s clock in America/New_York', () => {
  test.use({ timezoneId: 'America/New_York' });
  /** 20:40 on 23 Dec there, in a visit that began at 20:00: 01:00 of the 24th by the server's clock. */
  const evening = async (page: Page): Promise<void> => {
    await page.clock.setSystemTime(new Date('2026-12-23T20:40:00-05:00'));
    await open(
      page,
      nine(onePage('a pulse', [number('pulse', 'Pulse', {}, { concept: C.pulse })]), {
        now: '2026-12-23T20:40:00',
        visitStartDatetime: '2026-12-24T01:00:00.000+0000',
      }),
    );
    await typeInto(page, 'pulse', '80');
  };
  check(
    's9-screen-Za-visit',
    'S9-Za: New York, a visit begun at 20:00 there on 23 Dec, a new form filled and saved the same evening: its date is 23 Dec, it is not refused as before the visit began, and it is saved',
    async ({ page }) => {
      await evening(page);
      await expect(input(page, 'encDate')).toHaveValue('2026-12-23');
      await save(page);
      await state(page, 'saved');
      expect(await calls(page, 'createEncounter')).toHaveLength(1);
      await expect(panel(page)).not.toContainText(/before this visit began/);
    },
  );
  check(
    's9-screen-Za-visit-words',
    'S9-Za: the same visit, the form dated 20 Dec: refused at the date as before the visit began, which is said by the clock where she is: 23 Dec 2026, 20:00; nothing is sent',
    async ({ page }) => {
      await evening(page);
      await input(page, 'encDate').fill('2026-12-20');
      await input(page, 'encDate').blur();
      await save(page);
      await expect(row(page, 'encDate')).toHaveAttribute('data-o4-refused', /beforeVisit/);
      await expect(row(page, 'encDate').locator('[data-o4-refusal]')).toContainText(
        '23 Dec 2026, 20:00',
      );
      expect(await calls(page, 'createEncounter')).toEqual([]);
    },
  );
});

// ---- A sum that fails for a reason with no sentence of its own.

const HEIGHT = 'a8a6619c-1350-11df-a1f1-0026b9348838';
const BMI = 'a89c60c0-1350-11df-a1f1-0026b9348838';
/** What the core gives beside an answer not worked out, for the same form and answers. */
const coreSays = (
  page: Page,
  text: string,
  answers: Record<string, unknown>,
): Promise<{ because?: string; cause?: { kind: string } }> =>
  page.evaluate(
    ({ text, answers }) => {
      const { forms, dictionary } = window.__o4;
      const f = forms as {
        readForm(text: string, d: unknown): { model: unknown };
        workOut(model: unknown, input: unknown): { questions: Record<string, unknown>[] };
      };
      const { questions } = f.workOut(f.readForm(text, dictionary).model, {
        patient: { sex: 'F', birthDate: { year: 1999, month: 6, day: 15 } },
        encounterDate: { year: 2026, month: 12, day: 22 },
        answers,
      });
      return questions.find((q) => q['id'] === 'bmi')?.['calculation'] ?? {};
    },
    { text, answers },
  );

check(
  's9-screen-Cc-no-sentence',
  'S9-Cc: a height of 0, for which the core gives a reason of no kind that has a sentence of its own: the BMI is not calculated and she is told so in one plain sentence, which has none of the core’s words, no question’s name and no sign in it, and asks for no answer',
  async ({ page }) => {
    const form = onePage('a height of nothing', [
      number('theHeight', 'Height (cm)', {}, { concept: HEIGHT }),
      number('theWeight', 'Weight (Kg)'),
      number(
        'bmi',
        'BMI',
        {},
        { concept: BMI, calculate: { calculateExpression: 'calcBMI(theHeight, theWeight)' } },
      ),
    ]);
    await open(page, nine(form));
    await typeInto(page, 'theHeight', '0');
    await typeInto(page, 'theWeight', '60');
    const core = await coreSays(page, form, { theHeight: 0, theWeight: 60 });
    expect(core.cause, 'a reason with no sentence of its own').toEqual({ kind: 'other' });
    expect(core.because?.trim()).toBeTruthy();
    await expect(input(page, 'bmi')).toHaveValue('Not calculated');
    const text = (await because(page, 'bmi').innerText()).trim();
    expect(text).toMatch(/^[A-Z][^.]*\.$/);
    expect(text.toLowerCase()).not.toContain((core.because ?? '').toLowerCase().trim());
    expect(text).not.toMatch(/theHeight|theWeight|\w\(|[=<>!&|]{2}|must be above|\bis empty\b/);
    expect(text).not.toMatch(/^Needs/);
    // With a height it is worked out, and the sentence goes.
    await input(page, 'theHeight').fill('');
    await typeInto(page, 'theHeight', '160');
    await expect(because(page, 'bmi')).toHaveCount(0);
  },
);
