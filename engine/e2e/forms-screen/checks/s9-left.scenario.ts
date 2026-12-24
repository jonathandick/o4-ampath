// Sprint 9 on the screen: the visit ended or the login gone while the form is open, the diagnosis
// search's "Try again", and the click that was lost (specs/o4-forms-s9-amendment.md, rows S9-Ka to Kc,
// La, Lb, Na and Ra; the mockups S9 105, 106 and 108). Written from those and section 22e of
// the design note alone; the screen's code is not read. The same with a visit
// really ended and a login really gone is the browser's suite. Every person is made up.
import { expect, test, type Browser, type Page } from '@playwright/test';
import { onePage } from '../support/made-up.js';
import { LIST, NAMES, SLICE, TODAY, action, results, search, status } from '../support/s6.js';
import { conceptOf, heldNow, lifted, save, sentObs, seven, state } from '../support/s7.js';
import { DRUG_PANEL, LAUNCHER, launcher, prescribe } from '../support/s8.js';
import {
  DISCHARGE,
  nine,
  notices,
  outcome,
  outcomeInView,
  spoken,
  useNote,
} from '../support/s9.js';
import {
  PIECE,
  axeProblems,
  calls,
  input,
  open,
  row,
  tabTo,
  titled,
  typeInto,
  type Setup,
} from '../support/screen.js';

/** One check, by its id, declared here so that the runner names this file. */
function check(
  id: string,
  words: string,
  body: (args: { page: Page; browser: Browser }) => Promise<void>,
): void {
  test(titled(id, words), PIECE, body);
}

const MUAC = lifted('muac');
const BUTTON = launcher(LAUNCHER, DRUG_PANEL);
const SMALL = onePage('an arm and a drug', [MUAC, BUTTON]);
const ENDED = '2026-12-22T13:20:00.000+0000';
const LATER: Setup = { now: '2026-12-22T13:45:00' };
const change = (page: Page, setup: Setup): Promise<void> =>
  page.evaluate((s) => {
    Object.assign(window.__o4.setup, s);
  }, setup);

// ---- The visit ended while the form was open (S9 105).

check(
  's9-screen-Ka',
  'S9-Ka: the visit is ended on the server while the form is open: nothing is asked of it until "Prescribe drug" is pressed; then the server is asked once, no panel opens, and the line says when the visit was ended, that the answers are kept and what to do; the answer typed is still there; the visit open again, the button opens the panel; axe clean (S9 105; planted fault 29)',
  async ({ page }) => {
    await open(page, seven(SMALL, LATER));
    await typeInto(page, 'muac', '250');
    await change(page, { visitStopped: ENDED });
    expect(await calls(page, 'visitEnded')).toEqual([]);
    await prescribe(page).click();
    await expect(row(page, LAUNCHER)).toContainText(
      spoken(
        "Not available: this visit was ended at 13:20. Your answers here are kept. Start a visit, or prescribe from the patient's chart.",
      ),
    );
    expect((await calls(page, 'visitEnded')).map((c) => c.args)).toEqual([['visit-made-up-1']]);
    expect(await calls(page, 'openPanel')).toEqual([]);
    await expect(input(page, 'muac')).toHaveValue('250');
    expect(await axeProblems(page)).toEqual([]);
    await change(page, { visitStopped: null });
    await prescribe(page).click();
    await expect.poll(async () => (await calls(page, 'openPanel')).length).toBe(1);
    const order = (await calls(page))
      .map((c) => c.call)
      .filter((c) => /^(visitEnded|openPanel)$/.test(c));
    expect(order).toEqual(['visitEnded', 'visitEnded', 'openPanel']);
  },
);

check(
  's9-screen-Kb',
  'S9-Kb: "Prescribe drug" pressed, and the server does not answer whether the visit is open: no panel opens, and the line says that it could not be opened and where to prescribe; the answers are kept, and pressed again once the server answers it opens; axe clean (S9 105; planted fault 29)',
  async ({ page }) => {
    await open(page, seven(SMALL, { fail: ['visitEnded'] }));
    await typeInto(page, 'muac', '250');
    await prescribe(page).click();
    await expect(row(page, LAUNCHER)).toContainText(
      spoken("The order panel could not be opened. Prescribe from the patient's chart."),
    );
    expect(await calls(page, 'openPanel')).toEqual([]);
    await expect(input(page, 'muac')).toHaveValue('250');
    expect(await axeProblems(page)).toEqual([]);
    await change(page, { fail: [] });
    await prescribe(page).click();
    await expect.poll(async () => (await calls(page, 'openPanel')).length).toBe(1);
  },
);

check(
  's9-screen-Kc',
  'S9-Kc: Save refused by the server, the visit having been ended: "Not saved. Nothing was recorded. This visit was ended at 13:20, while the form was open …", just above the buttons and in view, and not that the server did not say which answer; every answer is still there; the visit open again, Save saves once; axe clean (S9 105; planted fault 30)',
  async ({ page }) => {
    await open(page, seven(SMALL, { ...LATER, refuseCreate: true, visitStopped: ENDED }));
    await typeInto(page, 'muac', '250');
    await save(page);
    await outcomeInView(page, 'notSaved');
    await expect(outcome(page)).toContainText(
      'Not saved. Nothing was recorded. This visit was ended at 13:20, while the form was open, so the server does not take a form dated after that. Your answers are still here. Ask for the visit to be opened again, then save.',
    );
    await expect(page.locator('[data-o4-form]')).not.toContainText(/which answer/i);
    expect(await calls(page, 'visitEnded')).toHaveLength(1);
    expect(await notices(page)).toEqual([]);
    await expect(input(page, 'muac')).toHaveValue('250');
    expect(await axeProblems(page)).toEqual([]);
    await change(page, { refuseCreate: false, visitStopped: null });
    await save(page);
    await state(page, 'saved');
    expect(await calls(page, 'createEncounter')).toHaveLength(2);
    expect((await notices(page)).length).toBe(1);
  },
);

check(
  's9-screen-Kc-open',
  'S9-Kc: Save refused by the server for another reason, the visit still open: the server is asked once whether it is, and nothing is said of a visit ended (planted fault 30)',
  async ({ page }) => {
    await open(page, seven(SMALL, { refuseCreate: true }));
    await typeInto(page, 'muac', '250');
    await save(page);
    await state(page, 'refusedGeneral');
    await expect.poll(async () => (await calls(page, 'visitEnded')).length).toBe(1);
    await expect(page.locator('[data-o4-form]')).not.toContainText(/visit was ended/i);
  },
);

// ---- The login gone before the second sending (S9 106).

for (const [id, words, loseCreate] of [
  ['before', 'the first sending never arrived', 'before'],
  ['after', 'the first sending had arrived', 'after'],
] as const)
  check(
    `s9-screen-La-Lb-${id}`,
    `S9-La, S9-Lb: no answer came to a save (${words}), and then the login is gone: "Look and save" says that she is no longer logged in and that it is not known whether the form was recorded, just above the buttons, and sends nothing; logged in again and pressed again, the look is made and the form is on the server once; axe clean (S9 106; planted fault 31)`,
    async ({ page }) => {
      await open(page, seven(SMALL, { loseCreate }));
      await typeInto(page, 'muac', '250');
      await save(page);
      await state(page, 'noAnswer');
      await change(page, {
        status: { findAt: 401 },
        session: { authenticated: false, provider: null, location: null },
      });
      await action(page, 'look').click();
      await expect(outcome(page, 'notSaved')).toContainText(
        'You are no longer logged in. It is not known whether this form was recorded. Your answers are still here. Log in again in another tab, then press “Look and save”: O4 looks for the form on the server first, so it is not recorded twice.',
      );
      expect(await calls(page, 'createEncounter')).toHaveLength(1);
      await expect(input(page, 'muac')).toHaveValue('250');
      expect(await notices(page)).toEqual([]);
      expect(await axeProblems(page)).toEqual([]);
      await page.evaluate(() => {
        delete window.__o4.setup.status;
        delete window.__o4.setup.session;
      });
      await action(page, 'look').click();
      await state(page, loseCreate === 'before' ? 'saved' : 'lookFoundSame');
      expect(await calls(page, 'createEncounter')).toHaveLength(loseCreate === 'before' ? 2 : 1);
      const held = await heldNow(page);
      expect(held['observations']).toMatchObject([{ concept: conceptOf('muac'), value: 250 }]);
      expect((await sentObs(page)).map((o) => o.value)).toEqual([250]);
    },
  );

// ---- The diagnosis search, its first part failing (S9 108).

for (const how of ['mouse', 'keyboard'] as const)
  check(
    `s9-screen-Na-${how}`,
    `S9-Na, by ${how}: "malar" typed in the diagnosis search and the list cannot be searched: the line and a button "Try again", as in the other two searches; pressed once the server answers, it searches for what is typed and lists it, and nothing is chosen; axe clean (S9 108; planted fault 33)`,
    async ({ page }) => {
      const ONE = 'primaryDiagnosis';
      await open(page, {
        ...TODAY,
        formText: SLICE,
        diagnoses: LIST,
        names: NAMES,
        fail: ['searchDiagnoses'],
      });
      await search(page, ONE, 'malar');
      const again = row(page, ONE).locator('[data-o4-action="tryAgain"]');
      await expect(status(page, ONE)).toContainText('The list could not be searched.');
      await expect(again).toHaveCount(1);
      await expect(again).toHaveText('Try again');
      expect(await axeProblems(page)).toEqual([]);
      const before = (await calls(page, 'searchDiagnoses')).length;
      await change(page, { fail: [] });
      if (how === 'mouse') await again.click();
      else {
        await input(page, ONE).focus();
        await tabTo(page, again, 5);
        await page.keyboard.press('Enter');
      }
      await expect(results(page, ONE)).toHaveCount(
        LIST.filter((d) => d.display.toLowerCase().includes('malar')).length,
      );
      await expect(again).toHaveCount(0);
      await expect(input(page, ONE)).toHaveValue('malar');
      const made = (await calls(page, 'searchDiagnoses')).slice(before).map((c) => c.args[0]);
      expect(made).toEqual(['malar']);
      await expect(row(page, ONE).locator('[data-o4-chosen]')).toHaveCount(0);
    },
  );

// ---- The click that was lost.

/** v2.1's "physical", which must be answered, and "Prescribe drug" under it, as v2.1 writes them. */
const LOST = onePage('a question left by a press on the button under it', [
  MUAC,
  lifted('physical'),
  BUTTON,
]);
const refused = (page: Page) => row(page, 'physical').locator('[data-o4-refusal]');

check(
  's9-screen-Ra-mouse',
  'S9-Ra: "physical" left unanswered by a real press on the button under it, held, and released: while the mouse is down no "needs an answer" line is drawn and nothing moves; on the release the line is drawn, and the button has done what it does, on the first press (planted fault 35)',
  async ({ page }) => {
    await open(page, seven(LOST));
    await input(page, 'physical').focus();
    await expect(input(page, 'physical')).toBeFocused();
    const button = prescribe(page);
    await button.scrollIntoViewIfNeeded();
    const was = await button.boundingBox();
    if (!was) throw new Error('the button is not drawn');
    await page.mouse.move(was.x + was.width / 2, was.y + was.height / 2);
    await page.mouse.down();
    // As long as a slow press, and longer than a drawing takes.
    await page.waitForTimeout(300);
    await expect(input(page, 'physical')).not.toBeFocused();
    await expect(refused(page)).toHaveCount(0);
    expect(await button.boundingBox()).toEqual(was);
    expect(await calls(page, 'openPanel')).toEqual([]);
    await page.mouse.up();
    await expect.poll(async () => (await calls(page, 'openPanel')).length).toBe(1);
    await expect(refused(page)).toHaveCount(1);
    await page.waitForTimeout(300);
    expect(await calls(page, 'openPanel')).toHaveLength(1);
  },
);

check(
  's9-screen-Ra-note',
  'S9-Ra, on inpatient discharge v1.0 (S9-Ga): the focus in the empty box of "Investigation results received", which must be answered, and a real press and release on "Use this value" under it: the text is in the box on the first press, and no "needs an answer" line stands (planted fault 35)',
  async ({ page }) => {
    const RESULTS = 'investigationResultsReceived';
    await open(
      page,
      nine(DISCHARGE, {
        note: {
          text: 'Haemoglobin 9.1.',
          instant: '2026-12-22T09:10:00.000+0000',
          from: 'Clinical addendum',
        },
      }),
    );
    await input(page, RESULTS).focus();
    const button = useNote(page, RESULTS);
    await button.scrollIntoViewIfNeeded();
    const b = await button.boundingBox();
    if (!b) throw new Error('the button is not drawn');
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(150);
    await page.mouse.up();
    await expect(input(page, RESULTS)).toHaveValue('Haemoglobin 9.1.');
    await expect(row(page, RESULTS).locator('[data-o4-refusal]')).toHaveCount(0);
  },
);

check(
  's9-screen-Ra-finger',
  'S9-Ra, with a finger: "physical" left unanswered by a tap on the button under it: the button does what it does on the first tap, once, and the "needs an answer" line is drawn after it (planted fault 35)',
  async ({ browser }) => {
    const context = await browser.newContext({
      hasTouch: true,
      locale: 'en-US',
      timezoneId: 'UTC',
    });
    try {
      const page = await context.newPage();
      await open(page, seven(LOST));
      await input(page, 'physical').focus();
      const button = prescribe(page);
      await button.scrollIntoViewIfNeeded();
      const b = await button.boundingBox();
      if (!b) throw new Error('the button is not drawn');
      await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
      await expect.poll(async () => (await calls(page, 'openPanel')).length).toBe(1);
      await expect(refused(page)).toHaveCount(1);
    } finally {
      await context.close();
    }
  },
);

check(
  's9-screen-Ra-keyboard',
  'S9-Ra, by keyboard, where nothing changes: Tab out of "physical" unanswered draws the "needs an answer" line at once, and Enter on the button does what it does',
  async ({ page }) => {
    await open(page, seven(LOST));
    await input(page, 'physical').focus();
    await page.keyboard.press('Tab');
    await expect(refused(page)).toHaveCount(1);
    await prescribe(page).focus();
    await page.keyboard.press('Enter');
    await expect.poll(async () => (await calls(page, 'openPanel')).length).toBe(1);
  },
);
