// Sprint 10 on the screen: what day a form will have and what O4 fills by itself
// (specs/o4-forms-s10-amendment.md, rows S10-Aa to Ac, Ea, Fa to Fc and Ma; the mockups S10 112, 116, 122
// and 123). Written from those, section 22i, item 4, of the design note, and
// AMPATH's own form files alone; the engine's and the screen's code are not read. The three ways with
// the date drawn as a list are the project owner's: only the line is held. Every person is made up.
import { expect, test, type Page } from '@playwright/test';
import { C, heldEncounter, number, onePage } from '../support/made-up.js';
import { refusal, save, state, writesOfEdit } from '../support/s7.js';
import { ampath, nine, outcome, outcomeInView } from '../support/s9.js';
import {
  EIGHT,
  EYES,
  MATERNITY,
  PRE_AUTHORIZATION,
  REVIEW,
  atTheTop,
  cutTo,
  dateLine,
  filled,
  filledWords,
  lastPlan,
  neither,
  noPlace,
  noProvider,
  saidWithBox,
  seen,
} from '../support/s10.js';
import {
  PIECE,
  axeProblems,
  calls,
  input,
  open,
  panel,
  row,
  titled,
  typeInto,
} from '../support/screen.js';

/** One check, by its id, declared here so that the runner names this file. */
function check(id: string, words: string, body: (args: { page: Page }) => Promise<void>): void {
  test(titled(id, words), PIECE, body);
}

const PULSE = number('pulse', 'Pulse', {}, { concept: C.pulse });
const SMALL = onePage('a pulse', [PULSE]);

// ---- The date drawn as a list.

const TODAYS = 'This form will be dated today, 22 Dec 2026. It cannot be given another day here.';

check(
  's10-screen-Aa',
  'S10-Aa: each of the eight forms that draw the visit’s date as a list, opened new: under the list, that it will be dated today and cannot be given another day here, once, seen, and read out with the list; axe clean on the first (S10 112; planted fault 1)',
  async ({ page }) => {
    const said: Record<string, string[]> = {};
    for (const [i, file] of EIGHT.entries()) {
      if (i === 0) await open(page, nine(ampath(file)));
      else {
        await page.evaluate((text) => {
          window.__o4Draw(text);
        }, ampath(file));
        await expect(panel(page)).toHaveAttribute('data-o4-form-state', 'open');
        await expect(row(page, 'encDate')).toHaveCount(1);
      }
      said[file] = await dateLine(page).allInnerTexts();
      if (said[file].length !== 1) continue;
      await expect(row(page, 'encDate').locator('[data-o4-date-line]')).toBeVisible();
      await saidWithBox(page, 'encDate', TODAYS);
      if (i === 0) expect(await axeProblems(page)).toEqual([]);
    }
    expect(said).toEqual(Object.fromEntries(EIGHT.map((file) => [file, [TODAYS]])));
  },
);

check(
  's10-screen-Aa-saved',
  'S10-Aa: mental health review v1.1, its date a list: nothing else changes: with the list left as it is Save is not held for it, and the form is sent dated today; and a form whose date is a date box has no such line (S10 112; planted fault 1)',
  async ({ page }) => {
    await open(page, nine(cutTo(REVIEW, [PULSE])));
    await expect(dateLine(page)).toHaveText(TODAYS);
    await typeInto(page, 'pulse', '80');
    await save(page);
    await state(page, 'saved');
    const { sent } = (await lastPlan(page))['date'] as { sent: string };
    expect(sent.slice(0, 10)).toBe('2026-12-22');
    const plain = await page.context().newPage();
    await open(plain, nine(SMALL));
    await expect(input(plain, 'encDate')).toHaveValue('2026-12-22');
    await expect(dateLine(plain)).toHaveCount(0);
  },
);

for (const [id, timezoneId, zone, held] of [
  ['UTC', 'UTC', 'Z', '2026-12-20T09:10:00.000+0000'],
  // 19:28 on 20 Dec there: the 21st by the server's clock.
  ['New-York', 'America/New_York', '-05:00', '2026-12-21T00:28:00.000+0000'],
] as const)
  test.describe(`the browser's clock in ${timezoneId}`, () => {
    test.use({ timezoneId });
    check(
      `s10-screen-Ab-${id}`,
      `S10-Ab, ${id === 'UTC' ? 'the browser in UTC' : 'New York, saved at 19:28 there'}: mental health review v1.1 saved on 20 Dec and opened to edit: "This form is dated 20 Dec 2026. The day cannot be changed here.", and nothing of today; a changed answer is saved, and nothing is sent of the day; axe clean (S10 112; planted fault 1)`,
      async ({ page }) => {
        await page.clock.setSystemTime(new Date(`2026-12-22T09:30:00${zone}`));
        const saved = (pulse: number) => heldEncounter(held, [['pulse', C.pulse, pulse]]);
        const before = saved(80);
        await open(
          page,
          nine(cutTo(REVIEW, [PULSE]), {
            visitStartDatetime: '2026-12-20T07:00:00.000+0000',
            saved: before,
            encounterUuid: before.uuid,
            savedAfterEdit: saved(96),
          }),
          'editOpen',
        );
        const words = 'This form is dated 20 Dec 2026. The day cannot be changed here.';
        await expect(dateLine(page)).toHaveText(words);
        await saidWithBox(page, 'encDate', words);
        expect(await axeProblems(page)).toEqual([]);
        await typeInto(page, 'pulse', '96');
        await save(page);
        await state(page, 'editSaved');
        expect(Object.keys(await writesOfEdit(page))).not.toContain('encounter');
      },
    );
  });

// ---- The day in the saved line.

test.describe('the evening in New York, the server’s clock a day ahead', () => {
  test.use({ timezoneId: 'America/New_York' });
  check(
    's10-screen-Ac',
    'S10-Ac: at 20:40 on 22 Dec in New York, a form given yesterday’s date and saved: the line is as it was and ends "Dated 21 Dec 2026."; one left at today’s date is as now, and no day is added; axe clean (S10 122; planted fault 2)',
    async ({ page }) => {
      const saved = async (on: Page, day: string | null): Promise<string> => {
        await on.clock.setSystemTime(new Date('2026-12-22T20:40:00-05:00'));
        await open(
          on,
          nine(SMALL, {
            now: '2026-12-22T20:40:00',
            visitStartDatetime: '2026-12-19T13:00:00.000+0000',
          }),
        );
        if (day) {
          await input(on, 'encDate').fill(day);
          await input(on, 'encDate').blur();
        }
        await typeInto(on, 'pulse', '80');
        await save(on);
        await state(on, 'saved');
        return seen(outcome(on, 'saved'));
      };
      const other = await page.context().newPage();
      expect(await saved(other, null)).toMatch(/saved 22 Dec 2026, 20:40\. 1 answer recorded\.$/i);
      expect(await saved(page, '2026-12-21')).toMatch(
        /saved 22 Dec 2026, 20:40\. 1 answer recorded\. Dated 21 Dec 2026\.$/i,
      );
      expect(await axeProblems(page)).toEqual([]);
    },
  );
});

// ---- When the visit began, by the clock where she is.

test.describe('the browser’s clock in Africa/Nairobi', () => {
  test.use({ timezoneId: 'Africa/Nairobi' });
  check(
    's10-screen-Ma-Nairobi',
    'S10-Ma: Nairobi, a visit begun at 01:00 UTC on 24 Dec, the form dated 22 Dec: "The date is before this visit began, 24 Dec 2026, 04:00", and nothing is sent. New York is `s9-screen-Za-visit-words` (S10 123; planted fault 15)',
    async ({ page }) => {
      await page.clock.setSystemTime(new Date('2026-12-24T09:30:00+03:00'));
      await open(
        page,
        nine(SMALL, {
          now: '2026-12-24T09:30:00',
          visitStartDatetime: '2026-12-24T01:00:00.000+0000',
        }),
      );
      await typeInto(page, 'pulse', '80');
      await input(page, 'encDate').fill('2026-12-22');
      await input(page, 'encDate').blur();
      await save(page);
      await expect(refusal(page, 'encDate')).toContainText(
        'The date is before this visit began, 24 Dec 2026, 04:00',
      );
      expect(await calls(page, 'createEncounter')).toEqual([]);
    },
  );
});

// ---- What O4 fills by itself, and says at the top.

const PLACE = 'Place: Made-up Clinic, where you are logged in.';
const NOT_ASKED = /This form does not ask for (it|them)\./;
const PROVIDER = /Provider: [^.]*Made Up Nurse[^.]*you are logged in\./;

check(
  's10-screen-Ea',
  'S10-Ea: ophthalmology v1.0, whose author locked the visit’s date: the box shows today and cannot be typed in; it is not said that it cannot be typed into or that it is required, when the form opens or when Save is pressed; axe clean (S10 116; planted fault 5)',
  async ({ page }) => {
    await open(page, nine(EYES));
    const fine = async (when: string): Promise<void> => {
      await expect(input(page, 'encDate'), when).toHaveValue('2026-12-22');
      await expect(input(page, 'encDate'), when).not.toBeEditable();
      await expect(refusal(page, 'encDate'), when).toHaveCount(0);
      const words = `${await seen(row(page, 'encDate'))} ${await seen(panel(page))}`;
      expect(words, when).not.toMatch(/cannot be typed|Visit date:?”? (is required|needs)/i);
    };
    await fine('opened');
    expect(await axeProblems(page)).toEqual([]);
    await save(page);
    await fine('after Save');
  },
);

check(
  's10-screen-Fa',
  'S10-Fa: maternity admission v1.0, which asks no place: at the top, above every question, that the place is that of the login and that the form does not ask for it, and nothing of a date or a provider, which it asks; saved, that place is sent; axe clean (S10 116; planted fault 9 of the second list)',
  async ({ page }) => {
    await open(page, nine(MATERNITY));
    await atTheTop(page);
    expect(await filledWords(page)).toBe(`${PLACE} This form does not ask for it.`);
    expect(await axeProblems(page)).toEqual([]);
    const small = await page.context().newPage();
    await open(small, nine(cutTo(MATERNITY, [PULSE])));
    expect(await filledWords(small)).toBe(`${PLACE} This form does not ask for it.`);
    await typeInto(small, 'pulse', '80');
    await save(small);
    await state(small, 'saved');
    expect((await lastPlan(small))['location']).toBe('location-made-up-1');
  },
);

check(
  's10-screen-Fb',
  'S10-Fb: pre-authorization v1.0, which asks no date: at the top, "Date: today, 22 Dec 2026. This form does not ask for it, and cannot be given another day."; saved, it is dated today (S10 116; planted fault 9 of the second list)',
  async ({ page }) => {
    const words =
      'Date: today, 22 Dec 2026. This form does not ask for it, and cannot be given another day.';
    await open(page, nine(PRE_AUTHORIZATION));
    await atTheTop(page);
    expect(await filledWords(page)).toBe(words);
    expect(await axeProblems(page)).toEqual([]);
    const small = await page.context().newPage();
    await open(small, nine(cutTo(PRE_AUTHORIZATION, [PULSE])));
    expect(await filledWords(small)).toBe(words);
    await typeInto(small, 'pulse', '80');
    await save(small);
    await state(small, 'saved');
    const { sent } = (await lastPlan(small))['date'] as { sent: string };
    expect(sent.slice(0, 10)).toBe('2026-12-22');
  },
);

check(
  's10-screen-Fc',
  'S10-Fc: ophthalmology v1.0, which hides its place and its provider as soon as it has a date: both are said at the top as those of the login, and not the date, which it asks; saved, both are sent and it is dated today; axe clean (S10 116; planted fault 9 of the second list)',
  async ({ page }) => {
    const told = async (on: Page): Promise<void> => {
      await atTheTop(on);
      const words = await filledWords(on);
      expect(words).toContain(PLACE);
      expect(words).toMatch(PROVIDER);
      expect(words).toMatch(NOT_ASKED);
      expect(words).not.toMatch(/Date:/);
    };
    await open(page, nine(EYES));
    await told(page);
    expect(await axeProblems(page)).toEqual([]);
    const small = await page.context().newPage();
    await open(small, nine(cutTo(EYES, [PULSE])));
    await told(small);
    await typeInto(small, 'pulse', '80');
    await save(small);
    await state(small, 'saved');
    const plan = await lastPlan(small);
    expect(plan).toMatchObject({ location: 'location-made-up-1', provider: 'provider-made-up-1' });
    expect((plan['date'] as { sent: string }).sent.slice(0, 10)).toBe('2026-12-22');
  },
);

check(
  's10-screen-F-all-asked',
  'S10-Fa to Fc: a form that asks for its date, its place and its provider says nothing at the top, though each of them is filled in (planted fault 9 of the second list)',
  async ({ page }) => {
    await open(page, nine(SMALL));
    for (const [id, value] of [
      ['encDate', '2026-12-22'],
      ['encProvider', 'provider-made-up-1'],
      ['encLocation', 'location-made-up-1'],
    ] as const)
      await expect(input(page, id)).toHaveValue(value);
    await expect(filled(page)).toHaveCount(0);
  },
);

const CHOOSE = 'Choose your place at login first.';
const NO_RECORD = 'Your login has no provider record. Tell your administrator.';
for (const [id, form, login, words, who] of [
  ['place', MATERNITY, noPlace, [CHOOSE], 'maternity admission v1.0, logged in with no place'],
  [
    'provider',
    EYES,
    noProvider,
    [NO_RECORD],
    'ophthalmology v1.0, logged in with a place and no provider record',
  ],
  [
    'neither',
    EYES,
    neither,
    [CHOOSE, NO_RECORD],
    'ophthalmology v1.0, logged in with neither a place nor a provider record',
  ],
] as const)
  check(
    `s10-screen-F-no-${id}`,
    `S10-Fa, S10-Fc: ${who}: nothing at the top says that what is missing was taken; Save is held, and ${words.map((w) => `"${w}"`).join(' or ')} is said just above the buttons; nothing is sent, and the answer is kept; axe clean (S10 116; planted fault 9 of the second list)`,
    async ({ page }) => {
      await open(page, nine(cutTo(form, [PULSE]), login));
      const top = await filledWords(page);
      if (id !== 'provider') expect(top).not.toContain('Place:');
      if (id !== 'place') expect(top).not.toContain('Provider:');
      await typeInto(page, 'pulse', '80');
      await save(page);
      await expect(outcome(page)).toHaveCount(1);
      const kind = await outcome(page).getAttribute('data-o4-outcome');
      expect(kind).toMatch(/^(needs|notSaved)$/);
      await outcomeInView(page, kind as 'needs' | 'notSaved');
      const said = await seen(outcome(page));
      expect(words.filter((w) => said.includes(w)).length, said).toBeGreaterThan(0);
      expect(await calls(page, 'createEncounter')).toEqual([]);
      await expect(input(page, 'pulse')).toHaveValue('80');
      expect(await axeProblems(page)).toEqual([]);
    },
  );
