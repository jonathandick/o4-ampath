// A "date" question marked `timer` on a concept that holds a time of day, on the screen
// (docs/forms/in-use-forms-triage.md, cause B1). The form is made up from the surgical checklist,
// its "Sign in time" written as such a question; every person is made up.
import { expect, test } from '@playwright/test';
import type { Json } from '../support/made-up.js';
import { heldNow, openSaved, refusal, save, sentObs, state } from '../support/s7.js';
import { SIGN_IN, nine, questionOf, typeOver } from '../support/s9.js';
import { PIECE, axeProblems, calls, input, open, titled } from '../support/screen.js';

const TIME = 'anesthesiaDateTime';
const CONCEPT = questionOf(SIGN_IN, TIME).questionOptions.concept ?? '';
const NOT_A_TIME = 'Enter a time from 00:00 to 23:59, for example 14:05.';

/** The checklist with its time question written as a date marked `timer`. */
function timerForm(): string {
  const mark = (value: unknown): void => {
    if (value === null || typeof value !== 'object') return;
    const q = value as Json;
    if (q['id'] === TIME) {
      q['datePickerFormat'] = 'timer';
      (q['questionOptions'] as Json)['rendering'] = 'date';
    }
    Object.values(q).forEach(mark);
  };
  const form = JSON.parse(SIGN_IN) as Json;
  mark(form);
  return JSON.stringify(form);
}

test(
  titled(
    'timer-screen',
    'a date question marked "timer" on a time: a box for a time and no day; a date is refused in the words of a time; 10:30 is sent as 10:30 and opens as 10:30; axe clean',
  ),
  PIECE,
  async ({ page }) => {
    const setup = nine(timerForm(), { serverTimes: true });
    await open(page, setup);
    const box = input(page, TIME);
    await expect(box).toHaveAttribute('type', 'text');
    await typeOver(page, box, '2026-12-22');
    await save(page);
    await expect(refusal(page, TIME)).toContainText(NOT_A_TIME);
    expect(await calls(page, 'createEncounter')).toEqual([]);
    await box.fill('10:30');
    await box.blur();
    await expect(refusal(page, TIME)).toHaveCount(0);
    expect(await axeProblems(page)).toEqual([]);
    await save(page);
    await state(page, 'saved');
    const sent = (await sentObs(page)).filter((o) => o.concept === CONCEPT);
    expect(sent.map((o) => o.value)).toEqual(['10:30']);
    const same = await openSaved(page, setup, await heldNow(page));
    await expect(input(same, TIME)).toHaveValue('10:30');
  },
);
