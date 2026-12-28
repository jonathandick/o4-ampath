// What she is told after saving a form for an earlier day, on a server whose times are not UTC's: a
// server on Africa/Nairobi's time holds the day sent as that day at 00:00 +0300. Every person is
// made up.
import { expect, test } from '@playwright/test';
import { C, number, onePage } from '../support/made-up.js';
import { save, state } from '../support/s7.js';
import { nine } from '../support/s9.js';
import { PIECE, input, open, panel, titled, typeInto } from '../support/screen.js';

const PULSE = onePage('a pulse', [number('pulse', 'Pulse', {}, { concept: C.pulse })]);

for (const [id, words, heldInstant, outcome] of [
  [
    'day-zone-screen-same',
    'the server gives back the day she chose, at 00:00 on its own clock: saved',
    '2026-12-18T00:00:00.000+0300',
    'saved',
  ],
  [
    'day-zone-screen-other-day',
    'the server gives back the day before the one she chose: she is told it was not saved as sent',
    '2026-12-17T00:00:00.000+0300',
    'notTheSame',
  ],
] as const)
  test(titled(id, words), PIECE, async ({ page }) => {
    await open(
      page,
      nine(PULSE, {
        now: '2026-12-23T10:00:00',
        visitStartDatetime: '2026-12-18T08:00:00.000+0300',
        heldInstant,
      }),
    );
    await input(page, 'encDate').fill('2026-12-18');
    await input(page, 'encDate').blur();
    await typeInto(page, 'pulse', '80');
    await save(page);
    await state(page, outcome);
    if (outcome === 'saved')
      await expect(panel(page)).not.toContainText(/not (saved|recorded) as/i);
  });
