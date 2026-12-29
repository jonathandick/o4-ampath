// Sprint 9 in O3's chart on the Docker backend: what is said after Save and the notice that stays on
// the chart, the kind of visit an earlier value came from, a visit ended and a login gone while the
// form is open, and the diagnosis search after the nurse changes her language
// (specs/o4-forms-s9-amendment.md, rows S9-Aa, Ab, Ba, Ea, Eb, Ka, Kc, La, Lb and Nb; the mockups S9 97,
// 98, 101, 105 and 106). Written from those and section 22e of the design note
// alone; the screen's code is not read. Every patient is made up, and removed.
import { expect, test, type Page } from '@playwright/test';
import { answer, conceptOf, give, result } from '../../forms-screen/support/s7.js';
import { search } from '../../forms-screen/support/s6.js';
import { prescribe } from '../../forms-screen/support/s8.js';
import { next, outcome, spoken } from '../../forms-screen/support/s9.js';
import { fixtures6 } from '../../forms/support/s6-backend.js';
import { answersHeld, fixtures7, openSeven, withPerson } from '../support/s7.js';
import { gone, halves, listed, openEight } from '../support/s8.js';
import { inCity } from '../support/s10.js';
import { earlier, endedAgo, plainlySeen, reopen, stopped } from '../support/s9.js';
import { browserZone } from '../support/zones.js';
import {
  PIECE,
  action,
  axeProblems,
  caseSteps,
  countWrites,
  encountersOf,
  expectState,
  fillSteps,
  fixtures,
  input,
  login,
  openTriage,
  panel,
  picture,
  row,
  titled,
  withCase,
} from '../support/site.js';

test.beforeEach(async ({ context }) => {
  await login(context);
});

const MAN = { gender: 'M', birthdate: '1974-03-14' } as const;
const SMALL = 'orders'; // a made-up form of sprint 8's: an arm to measure, and three buttons

// ---- After Save.

test(
  titled(
    's9-browser-Aa',
    'S9-Aa: triage for the boy of case 1 filled in O3’s chart and Save pressed at the bottom: that it was saved, with the day, the time and the count, just above the buttons, in the window and under nothing, with no scrolling by the check (S9 97; planted fault 1)',
  ),
  PIECE,
  async ({ page }) => {
    await withCase('1', async (made) => {
      await openTriage(page, made.patient);
      await fillSteps(page, caseSteps('1'));
      await action(page, 'save').click();
      // The form closes by itself two seconds later, so both are looked at in one go.
      await expect
        .poll(
          async () =>
            (await outcome(page, 'saved').count()) === 1 &&
            (await plainlySeen(outcome(page, 'saved'))),
          { timeout: 30_000, intervals: [50] },
        )
        .toBe(true);
      // The row's words, whichever word the line begins with (section 22g, item 3).
      await expect(outcome(page)).toContainText(
        /\bsaved \d+ \w{3} \d{4}, \d\d:\d\d\. \d+ answers recorded/i,
      );
      await gone(page);
    });
  },
);

test(
  titled(
    's9-browser-Ab',
    'S9-Ab: a form saved: it closes as today, and a notice stands on the chart that says which form, for which patient, the day and hour, and that 1 answer was recorded; it is still there 8 seconds later, it does not hold the focus, and it goes when she closes it (S9 97; planted fault 2)',
  ),
  PIECE,
  async ({ page }) => {
    await withPerson(MAN, async (made) => {
      await openEight(page, made.patient, 'Clinical forms', SMALL);
      await input(page, 'muac').fill('250');
      await action(page, 'save').click();
      await gone(page);
      const close = page.getByRole('button', { name: /close/i });
      // The innermost thing on the page that says it and can be closed.
      const notice = page
        .locator('div')
        .filter({ hasText: /\b1 answer recorded/ })
        .filter({ has: close })
        .last();
      await expect(notice).toBeVisible();
      await expect(notice).toContainText(/orders made from a form/);
      await expect(notice).toContainText(/Synthetic Formscaseseven/);
      await expect(notice).toContainText(/\d+ \w{3} \d{4}, \d\d:\d\d/);
      const focusIn = () => notice.evaluate((el) => el.contains(document.activeElement));
      expect(await focusIn()).toBe(false);
      await page.waitForTimeout(8_000);
      await expect(notice).toBeVisible();
      expect(await focusIn()).toBe(false);
      await notice.getByRole('button', { name: /close/i }).click();
      await expect(page.getByText(/\b1 answer recorded/)).toHaveCount(0);
    });
  },
);

test(
  titled(
    's9-browser-Ba',
    'S9-Ba, S9-Bb: v2.1 in O3’s chart, nothing filled, Save pressed at the bottom: the focus is in the first question that needs an answer, and the count and "Next" are in the window and under nothing; "Next" moves on, and they still are; nothing is sent; axe clean (S9 98; planted fault 4)',
  ),
  PIECE,
  async ({ page }) => {
    const { unnamedKind } = await fixtures7();
    await withPerson({ ...MAN, kind: unnamedKind }, async (made) => {
      await openSeven(page, made.patient, 'return');
      const writes = countWrites(page);
      await action(page, 'save').click();
      await expect(input(page, 'nhif')).toBeFocused();
      await expect(outcome(page, 'needs')).toContainText(
        /Not saved yet: \d+ answers need attention\./,
      );
      const seen = async (id: string): Promise<void> => {
        await expect.poll(() => plainlySeen(outcome(page)), id).toBe(true);
        await expect.poll(() => plainlySeen(next(page)), id).toBe(true);
        await expect.poll(() => plainlySeen(input(page, id)), id).toBe(true);
      };
      await seen('nhif');
      await next(page).click();
      await expect(input(page, '__oLrvrLMn8')).toBeFocused();
      await seen('__oLrvrLMn8');
      expect(writes.writes).toBe(0);
      expect(await axeProblems(page)).toEqual([]);
    });
  },
);

// ---- Where an earlier value came from.

const line = (page: Page, id: string) => row(page, id).locator('[data-o4-last-value]');
/** An earlier weight of 64 from a return visit, and an earlier height of 171 from triage. */
async function twoKinds(page: Page, patient: string) {
  const zone = await browserZone(page);
  const { returnEncounterType } = (await fixtures7()) as unknown as { returnEncounterType: string };
  const { encounterType } = await fixtures();
  const height = await earlier(patient, encounterType, 180, conceptOf('height'), 171, zone);
  const weight = await earlier(patient, returnEncounterType, 90, conceptOf('weight'), 64, zone);
  expect(height.from).not.toBe(weight.from);
  return { weight, height };
}

test(
  titled(
    's9-browser-Ea',
    'S9-Ea: a man with an earlier weight from a return visit and an earlier height from triage: on v2.1 the weight, and on triage the height, each with the kind of visit it came from as the server names it, and its own day (S9 101; planted fault 9)',
  ),
  PIECE,
  async ({ page }) => {
    const { unnamedKind } = await fixtures7();
    await withPerson({ ...MAN, kind: unnamedKind }, async (made) => {
      const { weight, height } = await twoKinds(page, made.patient);
      await openSeven(page, made.patient, 'return');
      await expect(line(page, 'weight')).toContainText(
        `Last value: 64, from ${weight.from}, ${weight.day}`,
      );
      await picture(page, 'S9-101-last-values');
      await openTriage(page, made.patient);
      await expect(line(page, 'heightForBMI')).toContainText(
        `Last value: 171, from ${height.from}, ${height.day}`,
      );
    });
  },
);

test(
  titled(
    's9-browser-Ea-two-kinds',
    'S9-Ea as the row and the mockup have it: on v2.1 alone, the weight from the return visit and the height from triage, each with its own kind of visit and its own day (S9 101; planted fault 9)',
  ),
  PIECE,
  async ({ page }) => {
    const { unnamedKind } = await fixtures7();
    await withPerson({ ...MAN, kind: unnamedKind }, async (made) => {
      const { weight, height } = await twoKinds(page, made.patient);
      await openSeven(page, made.patient, 'return');
      await expect(line(page, 'height')).toContainText(
        `Last value: 171, from ${height.from}, ${height.day}`,
      );
      await expect(line(page, 'weight')).toContainText(
        `Last value: 64, from ${weight.from}, ${weight.day}`,
      );
    });
  },
);

test(
  titled(
    's9-browser-Eb',
    'S9-Eb: the server gives the kinds of visit no name: the weight and its day, "Last value: 64, 24 Sep 2026", with no "from" and never "triage" (S9 101; planted fault 9)',
  ),
  PIECE,
  async ({ page }) => {
    const { unnamedKind } = await fixtures7();
    await withPerson({ ...MAN, kind: unnamedKind }, async (made) => {
      const { weight } = await twoKinds(page, made.patient);
      await page.route(/\/ws\/rest\/v1\/(encounter|obs)\b/, async (route) => {
        if (route.request().method() !== 'GET') return route.continue();
        const answered = await route.fetch();
        const nameless = (v: unknown): unknown => {
          if (Array.isArray(v)) return v.map(nameless);
          if (v === null || typeof v !== 'object') return v;
          return Object.fromEntries(
            Object.entries(v).map(([k, x]) => [
              k,
              k === 'encounterType' && x !== null && typeof x === 'object'
                ? { uuid: (x as { uuid?: string }).uuid }
                : nameless(x),
            ]),
          );
        };
        const json = nameless(await answered.json().catch(() => ({})));
        return route.fulfill({ response: answered, json });
      });
      await openSeven(page, made.patient, 'return');
      await expect(line(page, 'weight')).toContainText(`Last value: 64, ${weight.day}`);
      await expect(line(page, 'weight')).not.toContainText(/triage|from /i);
    });
  },
);

// ---- The visit ended while the form was open.

test(
  titled(
    's9-browser-Ka',
    'S9-Ka: v2.1 open for a man with hypertension, and his visit ended on the server: "Prescribe drug" pressed: the server is asked of the visit once, no panel of O3’s opens, and the line says at what hour the visit was ended and that the answers are kept, which they are; nothing is written (S9 105; planted fault 29)',
  ),
  PIECE,
  async ({ page }) => {
    const { unnamedKind } = await fixtures7();
    await withPerson({ ...MAN, kind: unnamedKind }, async (made) => {
      await openSeven(page, made.patient, 'return');
      await input(page, 'muac').fill('250');
      await give(page, 'comorbidIllness', [answer('comorbidIllness', 'Hypertension')]);
      await endedAgo(made.visit);
      const at = inCity((await stopped(made.visit)) ?? '', await browserZone(page)).hour;
      const writes = countWrites(page);
      const looks: string[] = [];
      page.on('request', (r) => {
        if (r.method() === 'GET' && r.url().includes(`/visit/${made.visit}`)) looks.push(r.url());
      });
      await prescribe(page).click();
      await expect(row(page, 'drugsWorkspaceLauncher')).toContainText(
        spoken(
          `Not available: this visit was ended at ${at}. Your answers here are kept. Start a visit, or prescribe from the patient's chart.`,
        ),
      );
      expect(looks).toHaveLength(1);
      await expect(page.getByText('Add drug order', { exact: true })).toHaveCount(0);
      await expect(input(page, 'muac')).toHaveValue('250');
      expect(writes.writes).toBe(0);
      await picture(page, 'S9-105-ended');
    });
  },
);

test(
  titled(
    's9-browser-Kc',
    'S9-Kc: a form filled, its visit ended on the server, and Save pressed: refused, "This visit was ended at" the hour, "while the form was open", and not that the server did not say which answer; nothing is on the server and the answer is still there; the visit opened again, Save saves it once, in that visit (S9 105; planted fault 30)',
  ),
  PIECE,
  async ({ page }) => {
    await withPerson(MAN, async (made) => {
      await openEight(page, made.patient, 'Clinical forms', SMALL);
      await input(page, 'muac').fill('250');
      await endedAgo(made.visit);
      const at = inCity((await stopped(made.visit)) ?? '', await browserZone(page)).hour;
      await action(page, 'save').click();
      await expect(outcome(page, 'notSaved')).toContainText(
        `Not saved. Nothing was recorded. This visit was ended at ${at}, while the form was open, so the server does not take a form dated after that. Your answers are still here. Ask for the visit to be opened again, then save.`,
        { timeout: 30_000 },
      );
      await expect(panel(page)).not.toContainText(/which answer/i);
      await picture(page, 'S9-105-not-saved');
      expect(await encountersOf(made.patient)).toEqual([]);
      await expect(input(page, 'muac')).toHaveValue('250');
      await reopen(made.visit);
      await action(page, 'save').click();
      await gone(page);
      const [held, ...others] = await encountersOf(made.patient);
      expect(others).toEqual([]);
      expect((await answersHeld(held ?? '')).map((o) => o.value)).toEqual([250]);
    });
  },
);

// ---- The login gone before the second sending.

for (const [id, words] of [
  ['before', 'it never reached the server'],
  ['after', 'the server had taken it'],
] as const)
  test(
    titled(
      `s9-browser-La-Lb-${id}`,
      `S9-La, S9-Lb: no answer came to a save (${words}), and then she is logged out: "Look and save" says that she is no longer logged in and that it is not known whether the form was recorded, and sends nothing; logged in again and pressed again, the form is on the server once (S9 106; planted fault 31)`,
    ),
    PIECE,
    async ({ page, context }) => {
      await withPerson(MAN, async (made) => {
        await openEight(page, made.patient, 'Clinical forms', SMALL);
        await input(page, 'muac').fill('250');
        let once = true;
        await page.route(/\/ws\/rest\/v1\/encounter$/, async (route) => {
          if (route.request().method() !== 'POST' || !once) return route.continue();
          once = false;
          if (id === 'after') await route.fetch();
          return route.abort('connectionreset');
        });
        await action(page, 'save').click();
        await expectState(page, 'noAnswer');
        const arrived = id === 'after' ? 1 : 0;
        expect(await encountersOf(made.patient)).toHaveLength(arrived);
        await context.request.delete('/openmrs/ws/rest/v1/session');
        const writes = countWrites(page);
        await action(page, 'look').click();
        await expect(outcome(page, 'notSaved')).toContainText(
          'You are no longer logged in. It is not known whether this form was recorded. Your answers are still here.',
          { timeout: 30_000 },
        );
        expect(writes.creates).toBe(0);
        await expect(input(page, 'muac')).toHaveValue('250');
        if (id === 'before') await picture(page, 'S9-106-logged-out');
        await login(context);
        await action(page, 'look').click();
        await expectState(page, id === 'after' ? 'lookFoundSame' : 'saved');
        expect(writes.creates).toBe(1 - arrived);
        const held = await encountersOf(made.patient);
        expect(held).toHaveLength(1);
        expect((await answersHeld(held[0] ?? '')).map((o) => o.value)).toEqual([250]);
      });
    },
  );

// ---- The diagnosis search in the nurse's language.

const ONE = 'primaryDiagnosis';
const ids = (list: { uuid: string }[]): string[] => list.map((c) => c.uuid);
/** Sprint 6's form of one diagnosis, from the chart in either language. */
async function openDiagnosis(page: Page, patient: string): Promise<void> {
  await fixtures6();
  await page.goto(`/openmrs/spa/patient/${patient}/chart/Patient%20Summary`);
  await page
    .getByRole('button', { name: /Clinical forms|Formulaires cliniques/i })
    .first()
    .click({ timeout: 60_000 });
  await page.getByText('Synthetic form, one diagnosis (6C)').first().click({ timeout: 60_000 });
  await expectState(page, 'open');
}

test(
  titled(
    's9-browser-Nb',
    'S9-Nb, S8-Ld for the diagnosis search: the nurse changes her language to French in O3’s own menu and searches a diagnosis, "cou": the neck injuries come first, by their French names, and Whooping cough is not among them; in the server’s order, exactly what it gives a French session, and nothing is chosen (planted fault 34)',
  ),
  PIECE,
  async ({ page }) => {
    const session = async () =>
      (await (await page.context().request.get('/openmrs/ws/rest/v1/session')).json()) as {
        locale: string;
        user: { uuid: string; userProperties: Record<string, string> };
      };
    await withPerson(MAN, async (made) => {
      await openDiagnosis(page, made.patient);
      const english = await halves(page, 'cou', 'diagnosis');
      const neck = english.also.find((c) => c.display === 'Neck sprain');
      const cough = english.first.find((c) => c.display === 'Whooping cough');
      if (!neck || !cough) throw new Error('the backend lacks the two diagnoses');
      const { user } = await session();
      try {
        await page.goto('/openmrs/spa/home');
        await page
          .getByRole('button', { name: /^(My Account|User)/i })
          .first()
          .click({ timeout: 60_000 });
        await page
          .getByRole('button', { name: /^Change( language)?$/i })
          .first()
          .click();
        await page
          .getByText(/français/i)
          .first()
          .click();
        await page
          .locator('.omrs-modals-container')
          .getByRole('button', { name: /change|apply|save/i })
          .last()
          .click();
        await expect.poll(async () => (await session()).locale, { timeout: 20_000 }).toBe('fr');
        await openDiagnosis(page, made.patient);
        const { first, also } = await halves(page, 'cou', 'diagnosis');
        expect(ids(first)).toContain(neck.uuid);
        expect(ids(first)).not.toContain(cough.uuid);
        await search(page, ONE, 'cou');
        await expect
          .poll(() => listed(page, ONE), { timeout: 20_000 })
          .toEqual(ids([...first, ...also]));
        const name = first.find((c) => c.uuid === neck.uuid)?.display ?? '';
        expect(name).not.toBe(neck.display);
        await expect(result(page, ONE, neck.uuid)).toContainText(name);
        await expect(row(page, ONE).locator('[data-o4-chosen]')).toHaveCount(0);
      } finally {
        // The test user's own language, as it was.
        await page.context().request.post(`/openmrs/ws/rest/v1/user/${user.uuid}`, {
          data: { userProperties: { ...user.userProperties, defaultLocale: 'en' } },
        });
      }
    });
  },
);
