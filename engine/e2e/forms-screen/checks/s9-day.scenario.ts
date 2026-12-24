// Sprint 9 on the screen: the day of a saved encounter opened to edit, by the clock of the browser she
// is at (the design note, section 22f, item 1, rows S9-Za to Zc), and what is said
// at an answer the server does not take (S9-Ma; the mockup S9 107; section 22f, item 4; its words since
// 24 Dec 2026: specs/o4-forms-issues-8-9-amendment.md). Written from
// that section, the page it names (docs/proposals/forms-s8-zd-new-york-red-24-dec.md) and AMPATH's own
// form file alone; the mend was not written. Every person is made up.
import { expect, test, type Page } from '@playwright/test';
import { C, heldEncounter, number, onePage } from '../support/made-up.js';
import { heldNow, refusal, save, sentObs, state, writesOfEdit } from '../support/s7.js';
import { ampath, answerOf, nine, outcome, outcomeInView, questionOf } from '../support/s9.js';
import { REFUSED_HERE, noWayRound, seen, serverRefused } from '../support/s10.js';
import {
  PIECE,
  axeProblems,
  calls,
  input,
  open,
  panel,
  titled,
  typeInto,
} from '../support/screen.js';

/** One check, by its id, declared here so that the runner names this file. */
function check(id: string, words: string, body: (args: { page: Page }) => Promise<void>): void {
  test(titled(id, words), PIECE, body);
}

const PULSE = onePage('a pulse', [number('pulse', 'Pulse', {}, { concept: C.pulse })]);

for (const [id, timezoneId, words, held, began, now, day] of [
  [
    'Za',
    'America/New_York',
    'New York, a form saved at 19:28 on 23 Dec there, 00:28 of the 24th in UTC, opened to edit at 19:40: the date is 23 Dec 2026',
    '2026-12-24T00:28:00.000+0000',
    '2026-12-23T22:00:00.000+0000',
    '2026-12-23T19:40:00',
    '2026-12-23',
  ],
  [
    'Zb',
    'Africa/Nairobi',
    'Nairobi, a form saved at 01:00 on 24 Dec there, 22:00 of the 23rd in UTC, opened to edit at 01:10: the date is 24 Dec 2026',
    '2026-12-23T22:00:00.000+0000',
    '2026-12-23T21:30:00.000+0000',
    '2026-12-24T01:10:00',
    '2026-12-24',
  ],
  [
    'Zc',
    'America/New_York',
    'New York, a form saved for a day in the past, 20 Dec, which the server holds as that day at 00:00 UTC, opened to edit on the 23rd: the date is 20 Dec 2026, and the save is not refused as before the visit began',
    '2026-12-20T00:00:00.000+0000',
    '2026-12-20T14:00:00.000+0000',
    '2026-12-23T19:40:00',
    '2026-12-20',
  ],
] as const)
  test.describe(`the browser's clock in ${timezoneId}`, () => {
    test.use({ timezoneId });
    check(
      `s9-screen-${id}`,
      `S9-${id}: ${words}; a changed answer saves, and nothing is sent of the encounter's date or time`,
      async ({ page }) => {
        const saved = (pulse: number) => heldEncounter(held, [['pulse', C.pulse, pulse]]);
        const before = saved(80);
        // The browser's own clock and the panel's say the same (`now` is a local time).
        const zone = timezoneId === 'Africa/Nairobi' ? '+03:00' : '-05:00';
        await page.clock.setSystemTime(new Date(`${now}${zone}`));
        await open(
          page,
          nine(PULSE, {
            now,
            visitStartDatetime: began,
            saved: before,
            encounterUuid: before.uuid,
            savedAfterEdit: saved(96),
          }),
          'editOpen',
        );
        await expect(input(page, 'encDate')).toHaveValue(day);
        await typeInto(page, 'pulse', '96');
        await save(page);
        await state(page, 'editSaved');
        const written = await writesOfEdit(page);
        expect(Object.keys(written)).not.toContain('encounter');
        expect(JSON.stringify(written)).toContain('96');
        await expect(panel(page)).not.toContainText(/is after today|before this visit began/);
      },
    );
  });

// ---- An answer the server does not take (S9 107).

const ANC = ampath('poc anc initial visit form v1.0.json');

check(
  's9-screen-Ma',
  'S9-Ma: ANC initial v1.0’s two hepatitis B questions, the prophylaxis answered, and the server refuses the form: just above the buttons, that nothing was recorded and that the server refused “Hepatitis B prophylaxis”; at the question, that it does not take an answer there and whom to tell, and nowhere a way round it; the answers are kept; that answer cleared, the rest is saved; axe clean (S9 107; planted fault 32)',
  async ({ page }) => {
    await open(
      page,
      nine(
        onePage('hepatitis B', [
          questionOf(ANC, 'hepB'),
          questionOf(ANC, 'hpvProphy'),
          number('pulse', 'Pulse', {}, { concept: C.pulse }),
        ]),
        { refuseCreate: true },
      ),
    );
    const positive = 'a896f3a6-1350-11df-a1f1-0026b9348838';
    const [first] = questionOf(ANC, 'hpvProphy').questionOptions.answers ?? [];
    expect(first && answerOf(ANC, 'hpvProphy', first.label.trim())).toBe(first?.concept);
    await input(page, 'hepB').selectOption(positive);
    // The form asks for the date of that result and requires it.
    await input(page, 'hepB-date').fill('2026-12-20');
    await input(page, 'hepB-date').blur();
    await input(page, 'hpvProphy').selectOption(first?.concept ?? '');
    await typeInto(page, 'pulse', '80');
    await save(page);
    await outcomeInView(page, 'notSaved');
    await expect(outcome(page)).toContainText(
      /Not saved\. Nothing was recorded\. The server refused “Hepatitis B prophylaxis:?”\. Your answers are still here\./,
    );
    expect(await seen(outcome(page))).toMatch(serverRefused('Hepatitis B prophylaxis'));
    await expect(refusal(page, 'hpvProphy')).toHaveText(REFUSED_HERE);
    await noWayRound(page);
    for (const id of ['hepB', 'pulse']) await expect(refusal(page, id)).toHaveCount(0);
    await expect(input(page, 'hpvProphy')).toHaveValue(first?.concept ?? '');
    expect(await axeProblems(page)).toEqual([]);
    await page.evaluate(() => {
      window.__o4.setup.refuseCreate = false;
    });
    await input(page, 'hpvProphy').selectOption('');
    await save(page);
    await state(page, 'saved');
    expect(await calls(page, 'createEncounter')).toHaveLength(2);
    const held = (await heldNow(page))['observations'] as { value: unknown }[];
    expect(held.map((o) => o.value)).toEqual([positive, 80]);
    expect((await sentObs(page)).map((o) => o.value)).toEqual([positive, first?.concept, 80]);
  },
);
