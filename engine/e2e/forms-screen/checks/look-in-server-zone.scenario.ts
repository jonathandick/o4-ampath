// The look after a save that got no answer, for a form of an earlier day, on a server on
// Africa/Nairobi's time, which holds that day as 00:00 +0300 and finds an encounter only at the
// instant it holds. Every person is made up.
import { expect, test } from '@playwright/test';
import { C, number, onePage } from '../support/made-up.js';
import { save, state } from '../support/s7.js';
import { nine } from '../support/s9.js';
import { action } from '../support/s6.js';
import { PIECE, calls, input, open, titled, typeInto } from '../support/screen.js';

const PULSE = onePage('a pulse', [number('pulse', 'Pulse', {}, { concept: C.pulse })]);

for (const [id, words, loseCreate, outcome, sendings] of [
  [
    'look-zone-screen-held',
    'the first sending had arrived: the look finds it and nothing is sent twice',
    'after',
    'lookFoundSame',
    1,
  ],
  [
    'look-zone-screen-none',
    'the first sending never arrived: the look finds none and it is sent again',
    'before',
    'saved',
    2,
  ],
] as const)
  test(titled(id, words), PIECE, async ({ page }) => {
    await open(
      page,
      nine(PULSE, {
        now: '2026-12-23T10:00:00',
        visitStartDatetime: '2026-12-18T08:00:00.000+0300',
        heldInstant: '2026-12-18T00:00:00.000+0300',
        loseCreate,
      }),
    );
    await input(page, 'encDate').fill('2026-12-18');
    await input(page, 'encDate').blur();
    await typeInto(page, 'pulse', '80');
    await save(page);
    await state(page, 'noAnswer');
    await action(page, 'look').click();
    await state(page, outcome);
    expect(await calls(page, 'createEncounter')).toHaveLength(sendings);
  });
