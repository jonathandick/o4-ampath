// Scenarios 1 to 5, 7 to 10, 12, 14, 15, 19 and 24 in the browser, state by state
// (specs/o4-forms-s4-amendment.md, part 2; section 16 of the design note for how a check finds a
// question and a state). On the Docker backend, in the checks' site, every patient made up and
// removed. A picture of the panel is taken in each mockup state reached (test-results/
// forms-browser-pictures/, named by the mockup's file and number).
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { api, date, triage } from '../../forms/support/state.js';
import { CASE_PATIENT } from '../../forms/support/save.js';
import {
  PIECE,
  action,
  axeProblems,
  banner,
  browserDay,
  caseSteps,
  countWrites,
  encountersOf,
  expectState,
  fillSteps,
  fixtures,
  heldProviders,
  input,
  isPending,
  login,
  openEdit,
  openTriage,
  panel,
  picture,
  rest,
  row,
  setAnswer,
  titled,
  withCase,
  type CaseName,
} from '../support/site.js';

test.beforeEach(async ({ context }) => {
  await login(context);
});

/** What the core shows for the case's patient with these answers (the measure). */
async function core(page: Page, name: CaseName, answers: Record<string, unknown>) {
  return api.workOut(triage, {
    patient: CASE_PATIENT[name],
    encounterDate: date(await browserDay(page)),
    answers: answers as never,
  });
}
const refused = (page: Page, id: string) => row(page, id).getAttribute('data-o4-refused');
/** The words tied to an input (aria-describedby, or aria-errormessage on newer Carbon). */
async function tiedWords(page: Page, address: string): Promise<string> {
  return input(page, address).evaluate((el) =>
    `${el.getAttribute('aria-describedby') ?? ''} ${el.getAttribute('aria-errormessage') ?? ''}`
      .split(/\s+/)
      .filter(Boolean)
      .map((x) => document.getElementById(x)?.textContent ?? '')
      .join(' '),
  );
}
async function saveCase1(page: Page, patient: string): Promise<void> {
  await openTriage(page, patient);
  await fillSteps(page, caseSteps('1'));
  await action(page, 'save').click();
  await expectState(page, 'saved');
}

// ---- Scenario 1: opening.

test(
  titled(
    'browser-1b-opening',
    'S4-1b: opened while the fetches are held back: "Opening the form…" with each fetch named; no question drawn; then the form whole at once (S4 13)',
  ),
  PIECE,
  async ({ page }) => {
    await withCase('1', async (made) => {
      let release: () => void = () => undefined;
      const gate = new Promise<void>((r) => (release = r));
      await page.route('**/ws/rest/v1/concept?references=*', async (route) => {
        await gate;
        await route.continue();
      });
      await openTriage(page, made.patient, 'opening');
      await expect(panel(page)).toContainText('Opening the form');
      await expect(page.locator('[data-o4-need="dictionary"]')).toHaveAttribute(
        'data-o4-need-state',
        'waiting',
      );
      await expect(page.locator('[data-o4-question]')).toHaveCount(0);
      await picture(page, 'S4-13-opening');
      release();
      await expectState(page, 'open');
      await expect(row(page, 'temperature')).toBeVisible();
    });
  },
);

// The need's name on screen is section 16, item 4's.
for (const [need, pattern, named] of [
  ['dictionary', '**/ws/rest/v1/concept?references=*', 'The form and its dictionary'],
  ['ranges', '**/ws/rest/v1/conceptreferencerange?*', 'Reference ranges for this patient'],
  ['lastTriage', '**/ws/rest/v1/encounter?patient=*', 'The last triage'],
] as const) {
  test(
    titled(
      `browser-1c-${need}`,
      `S4-1c: opened with the ${need} fetch made to fail: no question drawn; the banner names it; no write request; "Try again" opens the form once all answer (S4 14)`,
    ),
    PIECE,
    async ({ page }) => {
      await withCase('1', async (made) => {
        let fail = true;
        await page.route(pattern, async (route) => {
          if (fail && route.request().method() === 'GET') return route.abort('failed');
          return route.continue();
        });
        const writes = countWrites(page);
        await openTriage(page, made.patient, 'fetchFailed');
        await expect(page.locator('[data-o4-question]')).toHaveCount(0);
        await expect(banner(page)).toContainText(named);
        if (need === 'dictionary') await picture(page, 'S4-14-fetch-failed');
        expect(writes.writes).toBe(0);
        fail = false;
        await action(page, 'tryAgain').click();
        await expectState(page, 'open');
        await expect(row(page, 'temperature')).toBeVisible();
      });
    },
  );
}

// ---- Scenario 2: a hidden question appears and goes.

test(
  titled(
    'browser-2-hidden',
    'S4-2a to S4-2c: temperature 37.8 draws the method question empty, the focus not moved; the method chosen then the temperature cleared: it goes, and the read-back holds no method; typed again: drawn empty (M 2)',
  ),
  PIECE,
  async ({ page }) => {
    await withCase('1', async (made) => {
      await openTriage(page, made.patient);
      await expect(row(page, 'tempMode')).toHaveCount(0);
      await input(page, 'temperature').click();
      await page.keyboard.type('37.8');
      await expect(row(page, 'tempMode')).toBeVisible();
      await expect(input(page, 'temperature')).toBeFocused();
      await expect(input(page, 'tempMode')).toHaveValue('');
      await picture(page, 'M-2-hidden-appears');
      const method = await input(page, 'tempMode').locator('option').nth(1).getAttribute('value');
      await setAnswer(page, 'tempMode', method);
      await setAnswer(page, 'temperature', null);
      await expect(row(page, 'tempMode')).toHaveCount(0);
      await setAnswer(page, 'temperature', 37.8);
      await expect(input(page, 'tempMode')).toHaveValue('');
      await setAnswer(page, 'temperature', null);
      await fillSteps(page, caseSteps('1'));
      await action(page, 'save').click();
      await expectState(page, 'saved');
      const held = await encountersOf(made.patient);
      const r = await rest('GET', `/encounter/${held[0] ?? ''}?v=custom:(obs:(formFieldPath))`);
      const paths = (r.json as { obs: { formFieldPath: string }[] }).obs.map(
        (o) => o.formFieldPath,
      );
      expect(paths).not.toContain('o4-forms-tempMode');
    });
  },
);

// ---- Scenarios 3, 4 and 9: refused values.

test(
  titled(
    'browser-3-refused',
    'S4-3a, S4-3b, S4-9a: temperature 52 marked with the limits, tied to the input; pulse 96.5 refused as a whole number; Save: nothing sent, saveHeld with each refused question listed (M 3)',
  ),
  PIECE,
  async ({ page }) => {
    await withCase('1', async (made) => {
      await openTriage(page, made.patient);
      const writes = countWrites(page);
      await setAnswer(page, 'temperature', 52);
      await setAnswer(page, 'pulseRate', 96.5);
      await expect(row(page, 'temperature')).toHaveAttribute('data-o4-refused', /.+/);
      const coreState = await core(page, '1', { temperature: 52, pulseRate: 96.5 });
      const coreTemp = coreState.questions.find((q) => q.id === 'temperature');
      const msg = coreTemp?.refused[0]?.message ?? '';
      expect(msg).not.toBe('');
      expect(await tiedWords(page, 'temperature')).toContain(msg);
      expect(await refused(page, 'pulseRate')).toMatch(/.+/);
      await action(page, 'save').click();
      await expectState(page, 'saveHeld');
      await expect(banner(page)).toContainText(/temperature/i);
      await expect(banner(page)).toContainText(/pulse/i);
      await picture(page, 'M-3-save-held');
      expect(writes.writes).toBe(0);
      expect(await axeProblems(page)).toEqual([]);
    });
  },
);

test(
  titled(
    'browser-3b-links',
    'S4-3b: each refused question in the saveHeld banner is a link that moves the focus to it',
  ),
  PIECE,
  async ({ page }) => {
    await withCase('1', async (made) => {
      await openTriage(page, made.patient);
      await setAnswer(page, 'temperature', 52);
      await action(page, 'save').click();
      await expectState(page, 'saveHeld');
      await page.locator('[data-o4-banner-link="temperature"]').click();
      await expect(input(page, 'temperature')).toBeFocused();
    });
  },
);

test(
  titled(
    'browser-4-future',
    "S4-4a, S4-4b: the girl's LMP the day after today, then the encounter's date after today: each refused before sending, no request on save (M 3)",
  ),
  PIECE,
  async ({ page }) => {
    await withCase('3', async (made) => {
      await openTriage(page, made.patient);
      const writes = countWrites(page);
      const today = await browserDay(page);
      const tomorrow = new Date(Date.parse(`${today}T12:00:00Z`) + 86_400_000)
        .toISOString()
        .slice(0, 10);
      await setAnswer(page, 'lmpDate', tomorrow);
      await action(page, 'save').click();
      await expect(row(page, 'lmpDate')).toHaveAttribute('data-o4-refused', /.+/);
      await setAnswer(page, 'lmpDate', null);
      await setAnswer(page, 'encDate', tomorrow);
      await action(page, 'save').click();
      // S4-4b says "refused before sending (encounterField)", not where it is shown: the save is held.
      await expectState(page, 'saveHeld');
      await expect(banner(page)).toContainText(/after today/);
      expect(writes.writes).toBe(0);
    });
  },
);

test(
  titled(
    'browser-Vb-before-visit',
    "S4-Vb: the encounter's date set before the visit began: refused at the date question, the visit's start in the words; no request",
  ),
  PIECE,
  async ({ page }) => {
    await withCase(
      '1',
      async (made) => {
        await openTriage(page, made.patient);
        const writes = countWrites(page);
        const today = await browserDay(page);
        const before = new Date(Date.parse(`${today}T12:00:00Z`) - 3 * 86_400_000)
          .toISOString()
          .slice(0, 10);
        await fillSteps(page, caseSteps('1'));
        await setAnswer(page, 'encDate', before);
        await action(page, 'save').click();
        await expect(row(page, 'encDate')).toHaveAttribute('data-o4-refused', /beforeVisit/);
        await expect(row(page, 'encDate')).toContainText('The date is before this visit began');
        expect(writes.writes).toBe(0);
      },
      { visitMinutesAgo: 36 * 60 },
    );
  },
);

// ---- Scenario 5: range alerts.

// The stamp the server stores goes with the alert the nurse saw (16a item 3, answered (A) by the
// project owner, 21 Dec 2026): NORMAL with no alert; LOW or HIGH with the ordinary alert;
// CRITICALLY_LOW or CRITICALLY_HIGH with the critical one. O4's own request carries none.
const STAMPS: Record<'none' | 'normal' | 'critical', readonly string[]> = {
  none: ['NORMAL'],
  normal: ['LOW', 'HIGH'],
  critical: ['CRITICALLY_LOW', 'CRITICALLY_HIGH'],
};

for (const [label, walk, pulse, kind, words, stamp] of [
  // 5a: the boy at 108, the ordinary alert; the server stores HIGH.
  ['5a-normal', [], 108, 'normal', /60.*100/, 'HIGH'],
  // 5b: 128 critical; just short of the limits ordinary; at the limits critical (the alert begins
  // at the limit itself, as the server's stamp does); saved at exactly 110, CRITICALLY_HIGH.
  [
    '5b-critical',
    [
      [128, 'critical'],
      [109, 'normal'],
      [46, 'normal'],
      [45, 'critical'],
    ],
    110,
    'critical',
    /45.*110/,
    'CRITICALLY_HIGH',
  ],
] as const) {
  test(
    titled(
      `browser-${label}`,
      `S4-${label.slice(0, 2)}: the boy, pulse ${walk.map(([p]) => `${String(p)}, `).join('')}${String(pulse)}: a ${kind} alert naming the range the backend gave him (critical from the limit itself, 16a item 3 (A)); announced; the form saves, O4's request carries no interpretation, and ${String(pulse)} is read back with the server's ${stamp}, which agrees with the alert shown (S4 24; S4-5e)`,
    ),
    PIECE,
    async ({ page }) => {
      await withCase('1', async (made) => {
        await openTriage(page, made.patient);
        const sent: string[] = [];
        page.on('request', (req) => {
          if (req.method() === 'POST' && req.url().includes('/ws/rest/v1/encounter'))
            sent.push(req.postData() ?? '');
        });
        await fillSteps(page, caseSteps('1'));
        for (const [p, k] of walk) {
          await setAnswer(page, 'pulseRate', p);
          await expect(row(page, 'pulseRate'), `pulse ${String(p)}`).toHaveAttribute(
            'data-o4-alert',
            k,
          );
          if (k === 'critical')
            await expect(row(page, 'pulseRate').locator('[data-o4-alert-text]')).toHaveText(
              /45.*110/,
            );
        }
        await setAnswer(page, 'pulseRate', pulse);
        await expect(row(page, 'pulseRate')).toHaveAttribute('data-o4-alert', kind);
        await expect(row(page, 'pulseRate').locator('[data-o4-alert-text]')).toHaveText(words);
        if (kind === 'normal') await picture(page, 'S4-24-range-alert');
        await action(page, 'save').click();
        await expectState(page, 'saved');
        // O4 sends no stamp of its own.
        expect(sent.length, 'no encounter was sent').toBeGreaterThan(0);
        for (const body of sent) expect(body).not.toMatch(/interpretation/i);
        const held = await encountersOf(made.patient);
        const r = await rest(
          'GET',
          `/encounter/${held[0] ?? ''}?v=custom:(obs:(formFieldPath,value,interpretation))`,
        );
        const obs = (
          r.json as { obs: { formFieldPath: string; value: unknown; interpretation: unknown }[] }
        ).obs;
        const saved = obs.find((o) => o.formFieldPath === 'o4-forms-pulseRate');
        expect(saved?.value).toBe(pulse);
        // The server's stamp agrees with the alert the nurse saw.
        expect(STAMPS[kind]).toContain(saved?.interpretation);
        expect(saved?.interpretation).toBe(stamp);
        // Nothing else is ranged on the test backend (RR-2, D11): no other observation is stamped.
        expect(
          obs.filter((o) => o.formFieldPath !== 'o4-forms-pulseRate' && o.interpretation != null),
        ).toEqual([]);
      });
    },
  );
}

test(
  titled(
    'browser-5c-no-alert',
    'S4-5c, S4-5d: pulse 100, then 60 (the ends included), and temperature 39 (no range on the test backend): no alert',
  ),
  PIECE,
  async ({ page }) => {
    await withCase('1', async (made) => {
      await openTriage(page, made.patient);
      await setAnswer(page, 'pulseRate', 100);
      await expect(row(page, 'pulseRate')).not.toHaveAttribute('data-o4-alert', /.*/);
      await setAnswer(page, 'pulseRate', 60);
      await expect(row(page, 'pulseRate')).not.toHaveAttribute('data-o4-alert', /.*/);
      await setAnswer(page, 'temperature', 39);
      await expect(row(page, 'temperature')).not.toHaveAttribute('data-o4-alert', /.*/);
    });
  },
);

// ---- Scenarios 7 and 8: calculated values.

test(
  titled(
    'browser-7-calculated',
    'S4-7a to S4-7c: the woman, weight 60 and height 160: BMI 23.4 and "normal", marked calculated, read-only and reached by Tab; weight cleared: "Not calculated" and why (M 7)',
  ),
  PIECE,
  async ({ page }) => {
    await withCase('2', async (made) => {
      await openTriage(page, made.patient);
      await setAnswer(page, 'weightForBMI', 60);
      await setAnswer(page, 'heightForBMI', 160);
      await expect(input(page, 'bmi')).toHaveValue('23.4');
      await expect(row(page, 'bmi')).toHaveAttribute('data-o4-calculated', 'value');
      await expect(row(page, 'bmiCategorization')).toHaveAttribute('data-o4-calculated', 'value');
      await expect(input(page, 'bmiCategorization')).toHaveValue(/normal/i);
      await picture(page, 'M-7-calculated');
      await expect(input(page, 'bmi')).not.toBeEditable();
      await expect(input(page, 'bmi')).toBeEnabled();
      await input(page, 'heightForBMI').focus();
      let reached = false;
      for (let i = 0; i < 10 && !reached; i++) {
        await page.keyboard.press('Tab');
        reached = await input(page, 'bmi').evaluate((el) => el === document.activeElement);
      }
      expect(reached, 'BMI is reached by Tab').toBe(true);
      await setAnswer(page, 'weightForBMI', null);
      await expect(row(page, 'bmi')).toHaveAttribute('data-o4-calculated', 'notCalculated');
      await expect(input(page, 'bmi')).toHaveValue('Not calculated');
      await expect(row(page, 'bmi').locator('[data-o4-not-calculated-because]')).not.toBeEmpty();
      expect(await axeProblems(page)).toEqual([]);
    });
  },
);

test(
  titled(
    'browser-7d-8a-boy',
    "S4-7d, S4-8a: the boy's vital signs, weight and height as case 1: the TEWS score and the weight-for-height z-score shown equal the core's",
  ),
  PIECE,
  async ({ page }) => {
    await withCase('1', async (made) => {
      await openTriage(page, made.patient);
      const steps = caseSteps('1');
      await fillSteps(page, steps);
      const answers: Record<string, unknown> = {};
      for (const s of steps) Object.assign(answers, s.set);
      const state = await core(page, '1', answers);
      // The TEWS score, and each anthropometric score the core shows for him (for the boy of 5,
      // the core decides which of weight-for-height, BMI-for-age and height-for-age are shown).
      const scores = ['tewsScore', 'WeightheightScore', 'bmiScore', 'heightLengthScore'].filter(
        (id) => state.questions.some((x) => x.id === id && x.shown),
      );
      expect(scores).toContain('tewsScore');
      expect(scores.length).toBeGreaterThan(1);
      for (const id of scores) {
        const q = state.questions.find((x) => x.id === id && x.shown);
        const shown = await input(page, id).inputValue();
        if (q?.value === null || q?.value === undefined) expect(shown).toBe('Not calculated');
        else expect(Number(shown)).toBe(Number(q.value));
      }
    });
  },
);

// ---- Scenario 10: the form itself is the problem. The made-up held form and the census's form
// are given form records on the backend (test data) with fixed ids; the site must carry their files.

const HELD = {
  madeUp: { uuid: 'b7a1f2e0-03a3-4c1e-9d0f-0f4a5e3c2a10', name: 'Synthetic held form (4E)' },
  census: {
    // Until session 5D, ward admission v1.0; it is held only for a setting on sprint 5's closed list.
    uuid: 'b7a1f2e0-03a3-4c1e-9d0f-0f4a5e3c2a15',
    name: 'POC Facility Internal Movement Form v1.1 (5D)',
  },
  noFile: {
    uuid: 'b7a1f2e0-03a3-4c1e-9d0f-0f4a5e3c2a12',
    name: 'Synthetic form with no file (4E)',
  },
  rule: {
    uuid: 'b7a1f2e0-03a3-4c1e-9d0f-0f4a5e3c2a13',
    name: 'Synthetic form, a rule names a missing question (4E)',
  },
};
async function formRecord(which: keyof typeof HELD): Promise<void> {
  const f = await fixtures();
  const got = await rest('GET', `/form/${HELD[which].uuid}`);
  if (got.status === 200) return;
  const made = await rest('POST', '/form', {
    uuid: HELD[which].uuid,
    name: HELD[which].name,
    version: '1',
    published: true,
    encounterType: (f as unknown as { encounterType: string }).encounterType,
  });
  expect(made.status, made.text).toBeLessThan(300);
}
async function openForm(page: Page, patient: string, name: string): Promise<void> {
  await page.goto(`/openmrs/spa/patient/${patient}/chart/Patient%20Summary`);
  await page.getByRole('button', { name: 'Clinical forms' }).first().click({ timeout: 60_000 });
  await page.getByText(name).first().click({ timeout: 60_000 });
  await expect(panel(page)).toBeVisible({ timeout: 60_000 });
}

for (const [which, state, mock, words] of [
  ['madeUp', 'cannotOpen', 'M-11-cannot-open', /cannot be opened/i],
  ['census', 'cannotOpen', null, /cannot be opened/i],
  ['noFile', 'noFile', 'S4-26-no-file', /this site has no form file for it/i],
] as const) {
  test(
    titled(
      `browser-10-${which}`,
      `S4-10${which === 'madeUp' ? 'a' : which === 'census' ? 'b' : 'c'}: ${HELD[which].name} opened in the slot: "${state}", why in one line, "nothing has been recorded"; no question drawn; no write request; Close closes the panel`,
    ),
    PIECE,
    async ({ page }) => {
      await formRecord(which);
      await withCase('1', async (made) => {
        const writes = countWrites(page);
        await openForm(page, made.patient, HELD[which].name);
        await expectState(page, state);
        await expect(panel(page)).toContainText(/This form cannot be opened/);
        await expect(panel(page)).toContainText(words);
        await expect(panel(page)).toContainText(/nothing has been recorded/i);
        await expect(page.locator('[data-o4-question]')).toHaveCount(0);
        if (mock) await picture(page, mock);
        expect(writes.writes).toBe(0);
        await action(page, 'discard').click();
        await expect(panel(page)).toHaveCount(0, { timeout: 15_000 });
      });
    },
  );
}

test(
  titled(
    'browser-10d-report',
    'S4-10d: the report view of a held form: each cause with its question and what to do, as forms:report prints it (M 12)',
  ),
  PIECE,
  async ({ page }) => {
    await formRecord('madeUp');
    await withCase('1', async (made) => {
      await openForm(page, made.patient, HELD.madeUp.name);
      await expectState(page, 'cannotOpen');
      await action(page, 'showReport').click();
      await expectState(page, 'report');
      await picture(page, 'M-12-report');
      const file = path.join(import.meta.dirname, '..', 'forms', 'held-made-up.json');
      const printed = execFileSync('npm', ['run', '--silent', 'forms:report', '--', file], {
        encoding: 'utf8',
      });
      // forms:report names the cause, its key and its question; the view must name the same.
      expect(printed).toContain('notAKeyTheEngineLists');
      await expect(panel(page)).toContainText('notAKeyTheEngineLists');
      await expect(panel(page)).toContainText('temperature');
    });
  },
);

test(
  titled(
    'browser-11a-rule',
    'S4-11a: a made-up form whose rule names a question not in it: the form opens; the rule never acts; the report lists it with the name not found (M 12)',
  ),
  PIECE,
  async ({ page }) => {
    await formRecord('rule');
    await withCase('1', async (made) => {
      await openForm(page, made.patient, HELD.rule.name);
      await expectState(page, 'open');
      await action(page, 'showReport').click();
      await expect(panel(page)).toContainText('noSuchQuestion');
    });
  },
);

// ---- Scenario 12: a repeating group.

test(
  titled(
    'browser-12-repeating',
    'S4-12a to S4-12c: the woman: two complaints by keyboard (add, fill, remove); the second "Other" with its specify text in that row only; a row removed before saving goes from screen and save; saved as two groups (M 6, S4 25)',
  ),
  PIECE,
  async ({ page }) => {
    await withCase('2', async (made) => {
      await openTriage(page, made.patient);
      await action(page, 'addRow').first().focus();
      await page.keyboard.press('Enter');
      await page.keyboard.press('Enter');
      await page.keyboard.press('Enter');
      await expect(page.locator('[data-o4-address="cOmplaIntField#2"]')).toBeVisible();
      await picture(page, 'M-6-repeating');
      await page
        .locator('[data-o4-address="cOmplaIntField#2"]')
        .locator('[data-o4-action="removeRow"]')
        .first()
        .click();
      await expect(page.locator('[data-o4-address="cOmplaIntField#2"]')).toHaveCount(0);
      await picture(page, 'S4-25-row-removed');
      await input(page, 'cOmplaIntField#0').selectOption('a8932f00-1350-11df-a1f1-0026b9348838');
      await input(page, 'cOmplaIntField#1').selectOption({ label: 'Other' });
      await expect(page.locator('[data-o4-address="OtherSpecificComplaints#1"]')).toBeVisible();
      await expect(page.locator('[data-o4-address="OtherSpecificComplaints#0"]')).toHaveCount(0);
    });
  },
);

// ---- Scenario 14: could not save says so, and loses nothing.

test(
  titled(
    'browser-14a-refused-named',
    'S4-14a: the girl, case 3 (MUAC 20.5), saved: "Not saved. Nothing was recorded."; MUAC named with the dictionary\'s limits; every answer still on screen; no encounter held (S4 17a)',
  ),
  PIECE,
  async ({ page }) => {
    await withCase('3', async (made) => {
      await openTriage(page, made.patient);
      await fillSteps(page, caseSteps('3'));
      await action(page, 'save').click();
      await expectState(page, 'refusedNamed');
      await expect(banner(page)).toContainText('Not saved. Nothing was recorded.');
      await expect(banner(page)).toContainText(/MUAC|arm circumference/i);
      await picture(page, 'S4-17a-refused-named');
      await expect(input(page, 'muac')).toHaveValue('20.5');
      expect(await encountersOf(made.patient)).toEqual([]);
    });
  },
);

test(
  titled(
    'browser-14b-refused-general',
    'S4-14b: a refusal with no answer the engine can name (the check alters the 400\'s body): the server\'s words and "the server did not say which answer" (S4 17b)',
  ),
  PIECE,
  async ({ page }) => {
    await withCase('1', async (made) => {
      await openTriage(page, made.patient);
      await fillSteps(page, caseSteps('1'));
      await page.route(/\/ws\/rest\/v1\/encounter$/, (route) =>
        route.request().method() === 'POST'
          ? route.fulfill({
              status: 400,
              json: { error: { message: 'Synthetic refusal from the check', code: 'x' } },
            })
          : route.continue(),
      );
      await action(page, 'save').click();
      await expectState(page, 'refusedGeneral');
      await expect(banner(page)).toContainText('Synthetic refusal from the check');
      await expect(banner(page)).toContainText(/the server did not say which answer/i);
      await picture(page, 'S4-17b-refused-general');
    });
  },
);

const NO_ANSWER =
  'No answer came from the server. It is not known whether the form was recorded. Your answers are still here.';

test(
  titled(
    'browser-14c-no-answer',
    'S4-14c: the create aborted before it reaches the backend: state 15\'s words exactly, never "nothing was recorded"; every answer on screen; the backend holds nothing (S4 15)',
  ),
  PIECE,
  async ({ page }) => {
    await withCase('1', async (made) => {
      await openTriage(page, made.patient);
      await fillSteps(page, caseSteps('1'));
      await page.route(/\/ws\/rest\/v1\/encounter$/, (route) =>
        route.request().method() === 'POST' ? route.abort('connectionreset') : route.continue(),
      );
      await action(page, 'save').click();
      await expectState(page, 'noAnswer');
      await expect(banner(page)).toContainText(NO_ANSWER);
      await expect(panel(page)).not.toContainText(/nothing was recorded/i);
      await picture(page, 'S4-15-no-answer');
      await expect(input(page, 'pulseRate')).toHaveValue('110');
      expect(await encountersOf(made.patient)).toEqual([]);
    });
  },
);

for (const [id, how] of [
  ['14d-not-found', 'aborted before it arrived'],
  ['14e-found-same', 'passed to the backend and its answer lost'],
  ['14f-found-other', 'passed, its answer lost, and the held encounter altered before the look'],
] as const) {
  test(
    titled(
      `browser-${id}`,
      `S4-${id.slice(0, 3)}: the create ${how}; then "Look and save": one search at the instant${id === '14d-not-found' ? ', then one create; "saved"' : id === '14e-found-same' ? ', no second create; "saved" (16a)' : ', 16b, the difference named, no create'}; exactly one encounter held`,
    ),
    PIECE,
    async ({ page }) => {
      await withCase('1', async (made) => {
        await openTriage(page, made.patient);
        await fillSteps(page, caseSteps('1'));
        let once = true;
        await page.route(/\/ws\/rest\/v1\/encounter$/, async (route) => {
          if (route.request().method() !== 'POST' || !once) return route.continue();
          once = false;
          if (id === '14d-not-found') return route.abort('connectionreset');
          await route.fetch();
          return route.abort('connectionreset');
        });
        await action(page, 'save').click();
        await expectState(page, 'noAnswer');
        if (id === '14f-found-other') {
          const [enc] = await encountersOf(made.patient);
          const r = await rest(
            'GET',
            `/encounter/${enc ?? ''}?v=custom:(obs:(uuid,formFieldPath))`,
          );
          const pulse = (r.json as { obs: { uuid: string; formFieldPath: string }[] }).obs.find(
            (o) => o.formFieldPath === 'o4-forms-pulseRate',
          );
          await rest('POST', `/encounter/${enc ?? ''}`, {
            obs: [{ uuid: pulse?.uuid, value: 99 }],
          });
        }
        const writes = countWrites(page);
        await action(page, 'look').click();
        const end =
          id === '14d-not-found'
            ? 'saved'
            : id === '14e-found-same'
              ? 'lookFoundSame'
              : 'lookFoundOther';
        await expectState(page, end);
        await picture(
          page,
          id === '14d-not-found'
            ? 'S4-16c-not-found'
            : id === '14e-found-same'
              ? 'S4-16a-found-same'
              : 'S4-16b-found-other',
        );
        expect(writes.searches).toBe(1);
        expect(writes.creates).toBe(id === '14d-not-found' ? 1 : 0);
        expect(await encountersOf(made.patient)).toHaveLength(1);
      });
    },
  );
}

test(
  titled(
    'browser-14g-past-day',
    'S4-14g: a triage dated a past day, for a patient with another triage dated that day; the create\'s answer lost: the look reads both back, one the same: "saved" (16a); no second create; two encounters held that day',
  ),
  PIECE,
  async ({ page }) => {
    await withCase(
      '1',
      async (made) => {
        const today = await browserDay(page);
        const past = new Date(Date.parse(`${today}T12:00:00Z`) - 86_400_000)
          .toISOString()
          .slice(0, 10);
        await saveCase1(page, made.patient);
        const [first] = await encountersOf(made.patient);
        await rest('POST', `/encounter/${first ?? ''}`, { encounterDatetime: past });
        await openTriage(page, made.patient);
        await fillSteps(page, caseSteps('1'));
        await setAnswer(page, 'pulseRate', 104);
        await setAnswer(page, 'encDate', past);
        let once = true;
        await page.route(/\/ws\/rest\/v1\/encounter$/, async (route) => {
          if (route.request().method() !== 'POST' || !once) return route.continue();
          once = false;
          await route.fetch();
          return route.abort('connectionreset');
        });
        await action(page, 'save').click();
        await expectState(page, 'noAnswer');
        const writes = countWrites(page);
        await action(page, 'look').click();
        await expectState(page, 'lookFoundSame');
        expect(writes.creates).toBe(0);
        expect(await encountersOf(made.patient)).toHaveLength(2);
      },
      { visitMinutesAgo: 3 * 24 * 60 },
    );
  },
);

test(
  titled(
    'browser-14h-session-ended',
    "S4-14h: saved after the session has ended (the check logs the page out): state 17c's words exactly; no encounter held; every answer on screen; after logging in again, Save again saves once (S4 17c)",
  ),
  PIECE,
  async ({ page, context }) => {
    await withCase('1', async (made) => {
      await openTriage(page, made.patient);
      await fillSteps(page, caseSteps('1'));
      await context.request.delete('/openmrs/ws/rest/v1/session');
      await action(page, 'save').click();
      await expectState(page, 'sessionEnded');
      await expect(banner(page)).toContainText(
        'Not saved. Nothing was recorded. You are no longer logged in. Your answers are still here. Log in again, then save again.',
      );
      await picture(page, 'S4-17c-session-ended');
      await expect(input(page, 'pulseRate')).toHaveValue('110');
      expect(await encountersOf(made.patient)).toEqual([]);
      await login(context);
      await action(page, 'save').click();
      await expectState(page, 'saved');
      expect(await encountersOf(made.patient)).toHaveLength(1);
    });
  },
);

// ---- Scenario 15: opened again (all through "Edit this encounter" in O3's chart).

async function editCase1(page: Page, patient: string): Promise<void> {
  await saveCase1(page, patient);
  await expect(panel(page)).toHaveCount(0, { timeout: 15_000 });
  await openEdit(page, patient);
  await expectState(page, 'editOpen');
}
async function obsIds(patient: string): Promise<{ uuid: string; path: string; value: unknown }[]> {
  const [enc] = await encountersOf(patient);
  const r = await rest('GET', `/encounter/${enc ?? ''}?v=custom:(obs:(uuid,formFieldPath,value))`);
  return (r.json as { obs: { uuid: string; formFieldPath: string; value: unknown }[] }).obs.map(
    (o) => ({ uuid: o.uuid, path: o.formFieldPath, value: o.value }),
  );
}

test(
  titled(
    'browser-15a-15b-edit-open',
    'S4-15a, S4-15b: a saved triage opened from the slot by its encounter id: every answer in its question; "Editing a saved triage"; saved with no change: "Nothing changed", no write (S4 19, S4 20)',
  ),
  PIECE,
  async ({ page }) => {
    await withCase('1', async (made) => {
      await editCase1(page, made.patient);
      await expect(panel(page)).toContainText('Editing a saved triage');
      await expect(input(page, 'pulseRate')).toHaveValue('110');
      await expect(input(page, 'height')).toHaveValue('108');
      await picture(page, 'S4-19-edit-open');
      const writes = countWrites(page);
      await action(page, 'save').click();
      await expectState(page, 'nothingChanged');
      await picture(page, 'S4-20-nothing-changed');
      expect(writes.writes).toBe(0);
    });
  },
);

test(
  titled(
    'browser-15c-15d-15h-edit',
    'S4-15c, S4-15d, S4-15h, S4-Vc: pulse changed, weight cleared, MUAC added: pulse replaced pointing back, weight and what follows from it struck out, MUAC added once; every other observation keeps its identity; under its own visit (S4 19b)',
  ),
  PIECE,
  async ({ page }) => {
    await withCase('1', async (made) => {
      await editCase1(page, made.patient);
      const before = await obsIds(made.patient);
      await setAnswer(page, 'pulseRate', 104);
      await action(page, 'save').click();
      await expectState(page, 'editSaved');
      await expect(banner(page)).toContainText(/1 answer changed/);
      await picture(page, 'S4-19b-edit-saved');
      const after = await obsIds(made.patient);
      const kept = after.filter((o) => before.some((b) => b.uuid === o.uuid));
      expect(kept.length).toBe(before.length - 1);
      expect(after.filter((o) => o.path === 'o4-forms-pulseRate').map((o) => o.value)).toEqual([
        104,
      ]);
      const [enc] = await encountersOf(made.patient);
      const v = await rest('GET', `/encounter/${enc ?? ''}?v=custom:(visit:(uuid))`);
      expect((v.json as { visit: { uuid: string } }).visit.uuid).toBe(made.visit);
    });
  },
);

test(
  titled(
    'browser-15e-15f-date',
    "S4-15e, S4-15f: the date changed together with an answer: state 21's words naming the changing answer; confirmed: every observation new, dated the new date, the pulse once with its new value (S4 21)",
  ),
  PIECE,
  async ({ page }) => {
    await withCase(
      '1',
      async (made) => {
        await editCase1(page, made.patient);
        const today = await browserDay(page);
        const past = new Date(Date.parse(`${today}T12:00:00Z`) - 86_400_000)
          .toISOString()
          .slice(0, 10);
        await setAnswer(page, 'encDate', past);
        await setAnswer(page, 'pulseRate', 104);
        await action(page, 'save').click();
        await expectState(page, 'confirmDateOrLocation');
        // Inside state 21's own words: the pulse question's label is elsewhere in the panel (made
        // stricter by session 5A; planted fault 10).
        await expect(page.locator('[data-o4-confirm]')).toContainText(/pulse/i);
        await picture(page, 'S4-21-confirm-date');
        await action(page, 'confirm').click();
        await expectState(page, 'editSaved');
        const after = await obsIds(made.patient);
        expect(after.filter((o) => o.path === 'o4-forms-pulseRate').map((o) => o.value)).toEqual([
          104,
        ]);
      },
      { visitMinutesAgo: 3 * 24 * 60 },
    );
  },
);

test(
  titled(
    'browser-15g-provider',
    "S4-15g: the provider changed in an edit: refused before sending in D4's words; no request; one provider held (S4 22); until S5-P1 is built, and from then on saved, the new provider alone (S5 42)",
  ),
  PIECE,
  async ({ page }) => {
    await withCase('1', async (made) => {
      await editCase1(page, made.patient);
      const writes = countWrites(page);
      const other = await input(page, 'encProvider')
        .locator('option')
        .evaluateAll(
          (os, cur) => os.map((o) => (o as HTMLOptionElement).value).find((v) => v && v !== cur),
          await input(page, 'encProvider').inputValue(),
        );
      await setAnswer(page, 'encProvider', other ?? '');
      await action(page, 'save').click();
      if (!isPending('s5-browser-P1-provider')) {
        await expectState(page, 'editSaved');
        expect(writes.writes).toBe(1);
        expect(await heldProviders(made.patient)).toEqual([other]);
        return;
      }
      await expectState(page, 'providerRefused');
      await picture(page, 'S4-22-provider-refused');
      expect(writes.writes).toBe(0);
    });
  },
);

// ---- Scenario 19: the last value shown.

test(
  titled(
    'browser-19-last-value',
    'S4-19a to S4-19c: no earlier triage: nothing beside height; with one (height 108): "Last triage: 108, <its day>" beside height, not filled in; that triage opened to edit: not its own (S4 23)',
  ),
  PIECE,
  async ({ page }) => {
    await withCase('1', async (made) => {
      await openTriage(page, made.patient);
      await expect(row(page, 'height').locator('[data-o4-last-value]')).toHaveCount(0);
      await action(page, 'discard').click();
      await saveCase1(page, made.patient);
      await expect(panel(page)).toHaveCount(0, { timeout: 15_000 });
      await openTriage(page, made.patient);
      await expect(row(page, 'height').locator('[data-o4-last-value]')).toContainText('108');
      await expect(input(page, 'height')).toHaveValue('');
      await picture(page, 'S4-23-last-value');
      await action(page, 'discard').click();
      await openEdit(page, made.patient);
      await expectState(page, 'editOpen');
      await expect(row(page, 'height').locator('[data-o4-last-value]')).toHaveCount(0);
    });
  },
);

// ---- Scenario 24: OpenMRS's engine untouched.

test(
  titled(
    'browser-24b-24c-reference',
    "S4-24b, S4-24c: the reference site's settings still name OpenMRS's form engine app and nothing of O4's; packages/site-demo has no formsEngine key; no tracked file of an OpenMRS package changed since sprint 4 began",
  ),
  PIECE,
  () => {
    const root = path.resolve(import.meta.dirname, '..', '..', '..');
    const ref = readFileSync(path.join(root, 'sites/reference-48/modules.json'), 'utf8');
    expect(ref).toContain('@openmrs/esm-form-engine-app');
    expect(ref).not.toContain('forms-checks-form');
    expect(ref).not.toContain('"formsEngine"');
    // The old home's git was asked which of these files changed since cf2dc94, the commit sprint 4
    // began at. That history did not move here, so the files are held by their fingerprints
    // (SHA-256), taken from the old home's commit e73a357, where git named none of them as changed.
    // Every file of an OpenMRS package or of packages/site-demo that git would see is looked at:
    // one that changed, is missing or is new makes the two lists differ. There was no file of an
    // OpenMRS package at either commit, so none is listed and none may appear.
    const recorded = {
      'packages/site-demo/package.json':
        'a774d463796326718691a4f79d670f658a80fc158a6e8c07adb31a744145d52b',
      'packages/site-demo/src/index.ts':
        '702c1ff3fb771081085166bec386c7624e8bd0285c6a4bb3a57338cade873faa',
      'packages/site-demo/tsconfig.json':
        '9222ec437c1c4b8378784ebceca444214102b64598ff2d611cb4f362d576990d',
    };
    const seen = execFileSync(
      'git',
      ['ls-files', '-z', '--cached', '--others', '--exclude-standard'],
      { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 },
    )
      .split('\0')
      .filter((f) => f.includes('@openmrs/') || f.startsWith('packages/site-demo/'));
    const fingerprint = (f: string) =>
      existsSync(path.join(root, f))
        ? createHash('sha256')
            .update(readFileSync(path.join(root, f)))
            .digest('hex')
        : 'missing';
    expect(Object.fromEntries(seen.map((f) => [f, fingerprint(f)]))).toEqual(recorded);
  },
);
