// Sprint 10 in O3's chart on the Docker backend: what a nurse is told before she saves (the day of a
// form whose date is a list, an answer that is not kept, the place O4 takes from her login), digits,
// the server's refusals and its own words, the visit ended, and the two clocks
// (specs/o4-forms-s10-amendment.md, rows S10-Aa to Ac, Cb, Fa, Ga, Gc, Ib, Ja to Jc, Kb, Kc, Ma and Mb;
// the mockups S10 112 to 123). Written from those and section 22i, item 4, of
// the design note alone; the screen's code is not read. Every patient is made up,
// and removed.
import { expect, test, type Page, type Route } from '@playwright/test';
import { refusal } from '../../forms-screen/support/s7.js';
import { prescribe } from '../../forms-screen/support/s8.js';
import { outcome, spoken } from '../../forms-screen/support/s9.js';
import {
  REFUSED_HERE,
  cannotKeep,
  dateLine,
  filledWords,
  fold,
  foldedInside,
  formCannotKeep,
  noWayRound,
  realPress,
  seen,
  serverRefused,
} from '../../forms-screen/support/s10.js';
import { restOk } from '../../forms/support/s6-backend.js';
import { gone, openEight, openEightToEdit, save } from '../support/s8.js';
import { endedAgo, hourOf, plainlySeen, reopen, stopped } from '../support/s9.js';
import { daysAgo, heldOf, inCity, savedEarlier, written } from '../support/s10.js';
import {
  PIECE,
  action,
  axeProblems,
  browserDay,
  countWrites,
  encountersOf,
  fixtures,
  heldProviders,
  input,
  login,
  otherProvider,
  panel,
  picture,
  row,
  sessionProvider,
  titled,
  withCase,
} from '../support/site.js';
import { serverDay } from '../support/zones.js';

test.beforeEach(async ({ context }) => {
  await login(context);
});

const MUAC = 'a89c6188-1350-11df-a1f1-0026b9348838';
const FORMS = 'Clinical forms';
const LAUNCHERS = ['drugsWorkspaceLauncher', 'ordersWorkspaceLauncher'] as const;
/** The one encounter the server holds for the patient. */
async function theOne(patient: string): Promise<string> {
  const [one, ...others] = await encountersOf(patient);
  if (!one || others.length > 0) throw new Error('not one encounter');
  return one;
}
async function type(page: Page, id: string, text: string): Promise<void> {
  await input(page, id).focus();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.press('Backspace');
  await page.keyboard.type(text);
  await page.keyboard.press('Tab');
}

// ---- Told before she saves.

test(
  titled(
    's10-browser-Aa',
    'S10-Aa: a form whose visit date is a list, opened in O3’s chart: under the list, that it will be dated today, by the browser’s day, and cannot be given another day here; saved, the server holds today; axe clean (S10 112; planted fault 1)',
  ),
  PIECE,
  async ({ page }) => {
    await withCase('1', async (made) => {
      await openEight(page, made.patient, FORMS, 'told');
      const today = await browserDay(page);
      await expect(dateLine(page)).toHaveText(
        `This form will be dated today, ${written(today)}. It cannot be given another day here.`,
      );
      expect(await axeProblems(page)).toEqual([]);
      await picture(page, 'S10-112-today');
      await type(page, 'muac', '250');
      await action(page, 'save').click();
      await gone(page);
      expect((await heldOf(await theOne(made.patient))).at.slice(0, 10)).toBe(
        await serverDay(Date.now()),
      );
    });
  },
);

test(
  titled(
    's10-browser-Ab',
    'S10-Ab: the same form, saved two days ago and opened to edit from the chart: the line says that day and that it cannot be changed here; a changed answer is saved, and the server holds the same day and time (S10 112; planted fault 1)',
  ),
  PIECE,
  async ({ page }) => {
    await withCase(
      '1',
      async (made) => {
        const at = `${daysAgo(2)}T09:10:00.000+0000`;
        const uuid = await savedEarlier(made, at, [
          { question: 'muac', concept: MUAC, value: 250 },
        ]);
        const before = await heldOf(uuid);
        await openEightToEdit(page, made.patient, 'told');
        await expect(dateLine(page)).toHaveText(
          `This form is dated ${written(daysAgo(2))}. The day cannot be changed here.`,
        );
        await picture(page, 'S10-112-edit');
        await type(page, 'muac', '260');
        await save(page, 'editSaved');
        const after = await heldOf(uuid);
        expect(after.at).toBe(before.at);
        expect(after.answers).toEqual({ muac: 260 });
      },
      { visitMinutesAgo: 3 * 24 * 60 },
    );
  },
);

test(
  titled(
    's10-browser-Ac',
    'S10-Ac: a form given yesterday’s date and saved in O3’s chart: the line after Save ends "Dated", with that day, in the window and under nothing; the server holds yesterday (S10 122; planted fault 2)',
  ),
  PIECE,
  async ({ page }) => {
    await withCase(
      '1',
      async (made) => {
        await openEight(page, made.patient, FORMS, 'orders');
        const yesterday = daysAgo(1);
        await input(page, 'encDate').fill(yesterday);
        await input(page, 'encDate').blur();
        await type(page, 'muac', '250');
        await action(page, 'save').click();
        // The form closes by itself two seconds later, so the words and their place are read in one go.
        let words = '';
        await expect
          .poll(
            async () => {
              if ((await outcome(page, 'saved').count()) !== 1) return false;
              words = await seen(outcome(page, 'saved'));
              return plainlySeen(outcome(page, 'saved'));
            },
            { timeout: 30_000, intervals: [50] },
          )
          .toBe(true);
        await gone(page);
        expect((await heldOf(await theOne(made.patient))).at.slice(0, 10)).toBe(yesterday);
        expect(words).toMatch(
          new RegExp(`1 answer recorded\\. Dated ${written(yesterday)}\\.$`, 'i'),
        );
      },
      { visitMinutesAgo: 3 * 24 * 60 },
    );
  },
);

test(
  titled(
    's10-browser-Cb',
    'S10-Cb: at "Signed by", a second question of the provider, nothing is said before Save; another person chosen, Save writes nothing and the server holds nothing: the question is named, at it that the form keeps one provider only and whom to tell, and no way round is told; that answer taken away, the form is saved with the provider at the top alone (planted fault 3)',
  ),
  PIECE,
  async ({ page }) => {
    await withCase('1', async (made) => {
      await openEight(page, made.patient, FORMS, 'told');
      await noWayRound(page);
      await input(page, 'signedBy').selectOption(await otherProvider(page));
      await type(page, 'muac', '250');
      await expect(refusal(page, 'signedBy'), 'nothing is said before Save').toHaveCount(0);
      const writes = countWrites(page);
      await action(page, 'save').click();
      await expect(outcome(page, 'notSaved')).toHaveCount(1, { timeout: 30_000 });
      expect(await seen(outcome(page))).toMatch(formCannotKeep('Signed by'));
      await expect(refusal(page, 'signedBy')).toHaveText(cannotKeep('provider'));
      await noWayRound(page);
      await picture(page, 'S10-115-signed-by');
      expect(writes.writes, 'nothing is sent').toBe(0);
      expect(await encountersOf(made.patient)).toEqual([]);
      await input(page, 'signedBy').selectOption('');
      await action(page, 'save').click();
      await gone(page);
      expect((await heldOf(await theOne(made.patient))).answers).toEqual({ muac: 250 });
      expect(await heldProviders(made.patient)).toEqual([await sessionProvider()]);
    });
  },
);

test(
  titled(
    's10-browser-Fa',
    'S10-Fa: a form that asks for no place, for a nurse logged in at a place: the top says that place by its name, that she is logged in there and that the form does not ask; saved, the server holds that place; axe clean (S10 116; planted fault 9 of the second list)',
  ),
  PIECE,
  async ({ page }) => {
    const { location } = (await fixtures()) as unknown as {
      location: { uuid: string; display: string };
    };
    await withCase('1', async (made) => {
      await openEight(page, made.patient, FORMS, 'noPlace');
      expect(await filledWords(page)).toBe(
        `Place: ${location.display}, where you are logged in. This form does not ask for it.`,
      );
      expect(await axeProblems(page)).toEqual([]);
      await picture(page, 'S10-116-place');
      await type(page, 'muac', '250');
      await action(page, 'save').click();
      await gone(page);
      expect((await heldOf(await theOne(made.patient))).place).toBe(location.uuid);
    });
  },
);

// ---- Digits.

test(
  titled(
    's10-browser-Gc',
    'S10-Gc: "30 weeks" in a box of text whose concept the server keeps as a number: refused at the question before Save, and Save sends nothing; "30" is taken and the server holds 30 (S10 119; planted fault 8)',
  ),
  PIECE,
  async ({ page }) => {
    await withCase('1', async (made) => {
      await openEight(page, made.patient, FORMS, 'told');
      const writes = countWrites(page);
      await type(page, 'gestAge', '30 weeks');
      await expect(refusal(page, 'gestAge')).toContainText(
        'This answer is kept as a number. Enter digits only, for example 30.',
      );
      await picture(page, 'S10-119-digits-only');
      await action(page, 'save').click();
      await expect(outcome(page, 'needs')).toHaveCount(1);
      expect(writes.writes).toBe(0);
      await type(page, 'gestAge', '30');
      await action(page, 'save').click();
      await gone(page);
      expect((await heldOf(await theOne(made.patient))).answers).toEqual({ gestAge: 30 });
    });
  },
);

test(
  titled(
    's10-browser-Ib',
    'S10-Ia, S10-Ib: "Facility contact number" typed as 0712345678 in a number box whose concept the server keeps as a text: told as saved, held with its first 0, and shown so when it is opened to edit; nothing changed, nothing is written (S10 119; planted faults 9 and 10)',
  ),
  PIECE,
  async ({ page }) => {
    await withCase('1', async (made) => {
      await openEight(page, made.patient, FORMS, 'told');
      await type(page, 'facContactNumber', '0712345678');
      await save(page, 'saved');
      const uuid = await theOne(made.patient);
      expect((await heldOf(uuid)).answers).toEqual({ facContactNumber: '0712345678' });
      await openEightToEdit(page, made.patient, 'told');
      await expect(input(page, 'facContactNumber')).toHaveValue('0712345678');
      const writes = countWrites(page);
      await save(page, 'nothingChanged');
      expect(writes.writes).toBe(0);
    });
  },
);

// ---- The server refuses, or does not hold what was entered.

const post = async (page: Page, change: (route: Route) => Promise<void>): Promise<void> => {
  await page.route(/\/ws\/rest\/v1\/encounter$/, (route) =>
    route.request().method() === 'POST' ? change(route) : route.continue(),
  );
};

test(
  titled(
    's10-browser-Ga',
    'S10-Ga: "Urine microscopy", a box of text whose concept the server keeps as a list, answered with a text: the server really refuses, and the question is named by its label, at it that the server does not take an answer there and whom to tell, and nowhere a way round it; nothing is held; cleared, the rest is saved (S10 117; planted fault 6)',
  ),
  PIECE,
  async ({ page }) => {
    await withCase('1', async (made) => {
      await openEight(page, made.patient, FORMS, 'told');
      await type(page, 'muac', '250');
      await type(page, 'urineMiscroscopy', 'no growth');
      await action(page, 'save').click();
      await expect(outcome(page, 'notSaved')).toHaveCount(1, { timeout: 30_000 });
      expect(await seen(outcome(page))).toMatch(serverRefused('Urine microscopy'));
      await expect(refusal(page, 'urineMiscroscopy')).toHaveText(REFUSED_HERE);
      await noWayRound(page);
      await picture(page, 'S10-117-named');
      expect(await encountersOf(made.patient)).toEqual([]);
      await type(page, 'urineMiscroscopy', '');
      await action(page, 'save').click();
      await gone(page);
      expect((await heldOf(await theOne(made.patient))).answers).toEqual({ muac: 250 });
    });
  },
);

test(
  titled(
    's10-browser-Ja',
    'S10-Ja: the server really refuses a form for an answer that O4 sent rightly (the check spoils it on the way): her sentence and "Tell your administrator."; the server’s own words, whatever they are, are inside the message, closed, under "For the form’s author", and are read once it is opened; nothing is held; axe clean (S10 120; planted fault 11)',
  ),
  PIECE,
  async ({ page }) => {
    await withCase('1', async (made) => {
      await openEight(page, made.patient, FORMS, 'orders');
      await type(page, 'muac', '250');
      let said = '';
      await post(page, async (route) => {
        const body = (route.request().postData() ?? '').replace(/"value":\s*250/, '"value":"many"');
        const answered = await route.fetch({ postData: body });
        const { error } = (await answered.json()) as { error?: { message?: string } };
        said = error?.message ?? '';
        await route.fulfill({ response: answered });
      });
      await action(page, 'save').click();
      await expect(outcome(page, 'notSaved')).toHaveCount(1, { timeout: 30_000 });
      expect(said, 'the server gave its own words').not.toBe('');
      expect(await seen(outcome(page))).toMatch(
        /^Not saved\. Nothing was recorded\. The server refused the form, and the server did not say which answer\. Your answers are still here\. Tell your administrator\. For the form['’]s author$/,
      );
      await foldedInside(page, said.replace(/\s+/g, ' ').trim().slice(0, 60));
      await realPress(page, fold(page));
      await picture(page, 'S10-120-opened');
      expect(await axeProblems(page)).toEqual([]);
      expect(await encountersOf(made.patient)).toEqual([]);
    });
  },
);

test(
  titled(
    's10-browser-Jb',
    'S10-Jb: the form is taken, and the server fails when it is read back: today’s sentence and "Tell your administrator."; the server’s words inside the message, closed; the form is on the server once (S10 120; planted fault 11)',
  ),
  PIECE,
  async ({ page }) => {
    await withCase('1', async (made) => {
      await openEight(page, made.patient, FORMS, 'orders');
      await type(page, 'muac', '250');
      await page.route(/\/ws\/rest\/v1\/encounter\/[0-9a-f-]{36}/, (route) =>
        route.request().method() === 'GET'
          ? route.fulfill({
              status: 500,
              json: { error: { message: 'Synthetic failure in org.openmrs', code: 'x' } },
            })
          : route.continue(),
      );
      await action(page, 'save').click();
      await expect(outcome(page)).toContainText('could not be read back', { timeout: 30_000 });
      expect(await seen(outcome(page))).toMatch(
        /^Sent, but what the server holds could not be read back, so it is not confirmed as saved\. Do not save again\. Tell your administrator\. For the form['’]s author$/,
      );
      await foldedInside(page, 'Synthetic failure in org.openmrs');
      expect(await encountersOf(made.patient)).toHaveLength(1);
    });
  },
);

test(
  titled(
    's10-browser-Jc',
    'S10-Jc: the server really holds 205 where 250 was entered (the check changes it on the way): "“MUAC”: you entered 250, the server holds 205.", with no id seen; O4’s own line with ids is inside the message, closed (S10 120; planted fault 12)',
  ),
  PIECE,
  async ({ page }) => {
    await withCase('1', async (made) => {
      await openEight(page, made.patient, FORMS, 'orders');
      await type(page, 'muac', '250');
      await post(page, (route) =>
        route.continue({
          postData: (route.request().postData() ?? '').replace(/"value":\s*250/, '"value":205'),
        }),
      );
      await action(page, 'save').click();
      await expect(outcome(page)).toContainText('Not confirmed as saved.', { timeout: 30_000 });
      const words = (await seen(outcome(page))).replace(/:”/g, '”');
      expect(words).toContain('“MUAC”: you entered 250, the server holds 205.');
      expect(words).not.toMatch(/o4-forms|[0-9a-f]{8}/);
      await foldedInside(page, 'o4-forms-muac');
      expect((await heldOf(await theOne(made.patient))).answers).toEqual({ muac: 205 });
    });
  },
);

// ---- The visit ended.

const endedWords = (at: string): RegExp =>
  spoken(
    `Not available: this visit was ended at ${at}. Your answers here are kept. Start a visit, or prescribe from the patient's chart. To save this form too, ask for the visit to be opened again.`,
  );

test(
  titled(
    's10-browser-Kb',
    'S10-Kb: the visit ended on the server and "Prescribe drug" pressed: today’s words and one more sentence, to have the visit opened again to save this form too; no panel of O3’s opens (S10 121; planted fault 13)',
  ),
  PIECE,
  async ({ page }) => {
    await withCase('1', async (made) => {
      await openEight(page, made.patient, FORMS, 'orders');
      await type(page, 'muac', '250');
      await endedAgo(made.visit ?? '');
      const at = hourOf((await stopped(made.visit ?? '')) ?? '');
      await realPress(page, prescribe(page));
      await expect(row(page, LAUNCHERS[0])).toContainText(endedWords(at));
      await expect(page.getByText('Add drug order', { exact: true })).toHaveCount(0);
      await expect(input(page, 'muac')).toHaveValue('250');
      await picture(page, 'S10-121-pressed');
    });
  },
);

test(
  titled(
    's10-browser-Kc',
    'S10-Kc: the visit ended on the server and Save refused for it: the buttons of the two order panels say so at once, neither having been pressed, and a press on each opens nothing; the visit opened again, the form is saved once; axe clean (S10 121; planted fault 13)',
  ),
  PIECE,
  async ({ page }) => {
    await withCase('1', async (made) => {
      await openEight(page, made.patient, FORMS, 'orders');
      await type(page, 'muac', '250');
      await endedAgo(made.visit ?? '');
      const at = hourOf((await stopped(made.visit ?? '')) ?? '');
      await action(page, 'save').click();
      await expect(outcome(page, 'notSaved')).toContainText(`This visit was ended at ${at}`, {
        timeout: 30_000,
      });
      for (const id of LAUNCHERS) {
        await expect(prescribe(page, id)).toHaveAttribute('aria-disabled', 'true');
        await expect(row(page, id)).toContainText(endedWords(at));
      }
      await picture(page, 'S10-121-learned');
      expect(await axeProblems(page)).toEqual([]);
      for (const id of LAUNCHERS) await realPress(page, prescribe(page, id));
      await page.waitForTimeout(1_000);
      await expect(panel(page)).toBeVisible();
      await expect(page.getByText(/^(Add drug order|Order basket)$/)).toHaveCount(0);
      await reopen(made.visit ?? '');
      await action(page, 'save').click();
      await gone(page);
      expect((await heldOf(await theOne(made.patient))).answers).toEqual({ muac: 250 });
    });
  },
);

// ---- The two clocks.

const WALKING = '47e7d083-eafd-4fb4-b8c6-7f91fbaa0d3f';
const MOBILITY = 'e64230be-5bf1-4f1e-800d-d2a510e65530';
const DETECTED = 'a896f3a6-1350-11df-a1f1-0026b9348838';
const GENEXPERT = '741517cf-8bac-4755-b289-8dd2a2df7962';
for (const [city, timezoneId] of [
  ['New-York', 'America/New_York'],
  ['Nairobi', 'Africa/Nairobi'],
] as const)
  test.describe(`the browser's clock in ${city}`, () => {
    test.use({ timezoneId });
    test(
      titled(
        `s10-browser-Ma-${city}`,
        `S10-Ma, ${city}: a visit begun at 01:00 UTC yesterday, a new form dated four days ago: refused as before the visit began, with the day and the hour it began by the clock there; nothing is sent (S10 123; planted fault 15)`,
      ),
      PIECE,
      async ({ page }) => {
        const began = Date.parse(`${daysAgo(1)}T01:00:00Z`);
        await withCase(
          '1',
          async (made) => {
            const { startDatetime } = await restOk<{ startDatetime: string }>(
              'GET',
              `/visit/${made.visit ?? ''}?v=custom:(startDatetime)`,
            );
            const there = inCity(startDatetime, timezoneId);
            await openEight(page, made.patient, FORMS, 'orders');
            await type(page, 'muac', '250');
            const writes = countWrites(page);
            await input(page, 'encDate').fill(daysAgo(4));
            await input(page, 'encDate').blur();
            await action(page, 'save').click();
            await expect(refusal(page, 'encDate')).toContainText(
              `The date is before this visit began, ${written(there.day)}, ${there.hour}`,
            );
            expect(writes.writes).toBe(0);
          },
          { visitMinutesAgo: (Date.now() - began) / 60_000 },
        );
      },
    );
    test(
      titled(
        `s10-browser-Mb-${city}`,
        `S10-Mb, ${city}: a saved form opened to edit, one answer’s own date held as a day (00:00:00) and another’s recorded by another page at 01:00 UTC two days ago: the first shows the day that was written, the second the day it was there, ${city === 'Nairobi' ? 'the same day' : 'the day before'}; nothing changed, nothing is written (planted fault 15)`,
      ),
      PIECE,
      async ({ page }) => {
        await withCase(
          '1',
          async (made) => {
            const day = daysAgo(2);
            await savedEarlier(made, `${day}T09:10:00.000+0000`, [
              { question: 'muac', concept: MUAC, value: 250 },
              { question: 'genexpertResult', concept: GENEXPERT, value: DETECTED, at: day },
              {
                question: 'mobility',
                concept: MOBILITY,
                value: WALKING,
                at: `${day}T01:00:00.000+0000`,
              },
            ]);
            await openEightToEdit(page, made.patient, 'told');
            await expect(input(page, 'genexpertResult')).toHaveValue(DETECTED);
            await expect(input(page, 'mobility')).toHaveValue(WALKING);
            await expect(input(page, 'genexpertResult-date')).toHaveValue(day);
            await expect(input(page, 'mobility-date')).toHaveValue(
              city === 'Nairobi' ? day : daysAgo(3),
            );
            const writes = countWrites(page);
            await save(page, 'nothingChanged');
            expect(writes.writes).toBe(0);
          },
          { visitMinutesAgo: 4 * 24 * 60 },
        );
      },
    );
  });
