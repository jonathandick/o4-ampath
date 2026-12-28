// A question whose kind is spelled `Time`, on a concept that holds a time of day, on the screen
// (docs/forms/forms-not-opening-triage.md, cause B1). The form is made up from the surgical
// checklist, its "Sign in time" written as such a question; every person is made up.
import { expect, test } from '@playwright/test';
import type { Json } from '../support/made-up.js';
import { heldNow, openSaved, save, sentObs, state } from '../support/s7.js';
import { SIGN_IN, nine, questionOf } from '../support/s9.js';
import { PIECE, axeProblems, input, open, titled } from '../support/screen.js';

const TIME = 'anesthesiaDateTime';
const CONCEPT = questionOf(SIGN_IN, TIME).questionOptions.concept ?? '';

/** The checklist with its time question written `Time`. */
function capitalForm(): string {
  const mark = (value: unknown): void => {
    if (value === null || typeof value !== 'object') return;
    const q = value as Json;
    if (q['id'] === TIME) (q['questionOptions'] as Json)['rendering'] = 'Time';
    Object.values(q).forEach(mark);
  };
  const form = JSON.parse(SIGN_IN) as Json;
  mark(form);
  return JSON.stringify(form);
}

test(
  titled(
    'time-spelled-screen',
    'a question spelled "Time" on a time: a box for a time; 10:30 is sent as 10:30 and opens as 10:30; axe clean',
  ),
  PIECE,
  async ({ page }) => {
    const setup = nine(capitalForm(), { serverTimes: true });
    await open(page, setup);
    await input(page, TIME).fill('10:30');
    await input(page, TIME).blur();
    expect(await axeProblems(page)).toEqual([]);
    await save(page);
    await state(page, 'saved');
    const sent = (await sentObs(page)).filter((o) => o.concept === CONCEPT);
    expect(sent.map((o) => o.value)).toEqual(['10:30']);
    const same = await openSaved(page, setup, await heldNow(page));
    await expect(input(same, TIME)).toHaveValue('10:30');
  },
);
