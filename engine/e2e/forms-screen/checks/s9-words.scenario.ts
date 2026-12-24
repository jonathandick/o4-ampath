// Sprint 9 on the screen: the nurse's words. Why an answer is not worked out, a form that cannot be
// opened, and a value from an earlier visit whose kind has no name (specs/o4-forms-s9-amendment.md,
// rows S9-Ca to Cc, Da to Dc, Eb and Pe; the mockups S9 99 to 101). Written from those, section 22e of
// the design note and AMPATH's own form files alone; the screen's code is not
// read. S9-Ea is the browser's suite's, where a real server names the kinds. Every person is made up.
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { C, FILL, heldEncounter, number, onePage } from '../support/made-up.js';
import { report, state } from '../support/s7.js';
import {
  EVERY_FORM,
  MDT,
  SGBV,
  ampath,
  authorsButton,
  because,
  nine,
  questionsIn,
  spoken,
} from '../support/s9.js';
import {
  PIECE,
  WOMAN,
  axeProblems,
  calls,
  input,
  open,
  panel,
  row,
  tabTo,
  titled,
  typeInto,
} from '../support/screen.js';

/** One check, by its id, declared here so that the runner names this file. */
function check(id: string, words: string, body: (args: { page: Page }) => Promise<void>): void {
  test(titled(id, words), PIECE, body);
}

const TRIAGE = ampath('poc triage encounter form v1.2.json');
const labelIn = (id: string): string =>
  (questionsIn(JSON.parse(TRIAGE)).find((q) => q.id === id)?.label ?? '').trim();
/** "Needs", and the question's label in the marks; with or without the colon the form ends it with. */
const needs = (label: string): RegExp =>
  new RegExp(`Needs “${spoken(label.replace(/:$/, '')).source}:?”\\.`);

// ---- Why an answer is not worked out (S9 99).

/** The core's own reason for a question of triage as the page stands, for the author's report. */
async function builderSays(
  page: Page,
  answers: Record<string, unknown>,
  id: string,
): Promise<string> {
  return page.evaluate(
    ({ answers, id }) => {
      const { forms, triageText, dictionary } = window.__o4;
      const f = forms as {
        readForm(text: string, d: unknown): { model: unknown };
        workOut(model: unknown, input: unknown): { questions: Record<string, unknown>[] };
      };
      const state = f.workOut(f.readForm(triageText, dictionary).model, {
        patient: { sex: 'F', birthDate: { year: 1999, month: 6, day: 15 } },
        encounterDate: { year: 2026, month: 12, day: 22 },
        answers,
      });
      const q = state.questions.find((x) => x['id'] === id);
      return (q?.['calculation'] as { because?: string } | undefined)?.because ?? '';
    },
    { answers, id },
  );
}

check(
  's9-screen-Ca',
  'S9-Ca: triage v1.2 for the woman of 27, weight 60 and the height empty: BMI is not calculated and "Needs" the height by its label on the form; the TEWS score needs the question the core names, by its label, and the category needs the score; no builder’s name anywhere on them; axe clean (S9 99; planted fault 6)',
  async ({ page }) => {
    await open(page, nine(TRIAGE));
    await typeInto(page, 'weightForBMI', '60');
    for (const id of ['bmi', 'tewsScore', 'tewsCategory'])
      await expect(input(page, id)).toHaveValue('Not calculated');
    await expect(because(page, 'bmi')).toContainText(needs(labelIn('heightForBMI')));
    const [missing] = (await builderSays(page, { weightForBMI: 60 }, 'tewsScore')).split(' ');
    expect(labelIn(missing ?? ''), 'the core names a question of the form').not.toBe('');
    await expect(because(page, 'tewsScore')).toContainText(needs(labelIn(missing ?? '')));
    await expect(because(page, 'tewsCategory')).toContainText(needs(labelIn('tewsScore')));
    for (const id of ['bmi', 'tewsScore', 'tewsCategory'])
      await expect(because(page, id)).not.toContainText(/is empty|heightForBMI|tewsScore|respRate/);
    await expect(because(page, 'bmi')).not.toContainText(missing ?? '-');
    expect(await axeProblems(page)).toEqual([]);
    await typeInto(page, 'heightForBMI', '160');
    await expect(because(page, 'bmi')).toHaveCount(0);
    await expect(input(page, 'bmi')).toHaveValue('23.4');
  },
);

const HEIGHT = 'a8a6619c-1350-11df-a1f1-0026b9348838';
const BMI = 'a89c60c0-1350-11df-a1f1-0026b9348838';
const worked = (id: string, label: string, calculateExpression: string) =>
  number(id, label, {}, { concept: BMI, calculate: { calculateExpression } });

check(
  's9-screen-Cb',
  'S9-Cb: the question it needs has no label: "Needs an answer this form has not been given.", and not that question’s name (S9 99; planted fault 6)',
  async ({ page }) => {
    const nameless: Record<string, unknown> = number('theWeightAsked', '', {});
    delete nameless['label'];
    await open(
      page,
      nine(
        onePage('a question with no label', [
          nameless,
          number('height', 'Height (cm)', {}, { concept: HEIGHT }),
          worked('bmi', 'BMI', 'calcBMI(height, theWeightAsked)'),
        ]),
      ),
    );
    await typeInto(page, 'height', '160');
    await expect(because(page, 'bmi')).toContainText(
      'Needs an answer this form has not been given.',
    );
    await expect(because(page, 'bmi')).not.toContainText(/theWeightAsked|is empty|“”/);
  },
);

/**
 * What no reason may hold: a builder's name (a small letter and then a capital, or an underscore,
 * inside one word), a function, a sign of the rules; and the words of the machine, in any case.
 */
const CODE = /[a-z][A-Z]|\w_\w|\w\(|[=<>!&|]{2}/;
const MACHINE = /\b(is empty|null|undefined|nan|infinity)\b/i;
check(
  's9-screen-Cc-other',
  'S9-Cc: a division by nothing, and a child whose height and weight are outside WHO’s table: each reason is a plain sentence, with no question’s name, function or sign in it (S9 99; planted fault 6)',
  async ({ page }) => {
    await open(
      page,
      nine(
        onePage('divided by nothing', [
          number('weight', 'Weight (Kg)'),
          number('pulse', 'Pulse', {}, { concept: C.pulse }),
          worked('perPulse', 'Weight for each beat', 'weight / pulse'),
        ]),
      ),
    );
    await typeInto(page, 'weight', '60');
    await typeInto(page, 'pulse', '0');
    await expect(input(page, 'perPulse')).toHaveValue('Not calculated');
    const boy = await page.context().newPage();
    await open(boy, nine(TRIAGE, { patient: { gender: 'male', birthDate: '2023-10-21' } }));
    await typeInto(boy, 'weight', '14');
    await typeInto(boy, 'height', '190');
    await expect(input(boy, 'WeightheightScore')).toHaveValue('Not calculated');
    for (const at of [because(page, 'perPulse'), because(boy, 'WeightheightScore')]) {
      const text = (await at.innerText()).trim();
      expect(text).toMatch(/^[A-Z].*\.$/s);
      expect(text).not.toMatch(CODE);
      expect(text).not.toMatch(MACHINE);
      // Neither is for want of an answer, and none is asked for.
      expect(text).not.toMatch(/^Needs/);
    }
  },
);

// ---- Over every one of AMPATH's forms.

/** Where a form's author writes for a machine and not for a nurse. */
const NOT_WORDS = /(^id$|^concept$|^uuid$|^type$|^rendering$|Expression$|^key$|^name$|^weeksList$)/;
function authorsWords(value: unknown, key = ''): string[] {
  if (typeof value === 'string') return NOT_WORDS.test(key) ? [] : [value];
  if (Array.isArray(value)) return value.flatMap((v) => authorsWords(v, key));
  if (value === null || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([k, v]) => authorsWords(v, k));
}
/** The names only a builder would know: not one that is also a word, or that the author wrote out. */
function buildersNames(text: string): string[] {
  const form = JSON.parse(text) as unknown;
  const words = authorsWords(form).join('\n');
  return [...new Set(questionsIn(form).map((q) => (q.id ?? '').trim()))].filter(
    (id) => id !== '' && !/^[A-Za-z]?[a-z]+$/.test(id) && !words.includes(id),
  );
}
const PARTS = 5;
for (let part = 0; part < PARTS; part++)
  check(
    `s9-screen-Cc-forms-${String(part + 1)}`,
    `S9-Cc, over all 125 forms, part ${String(part + 1)} of ${String(PARTS)}: each opened for a woman of 27 and Save pressed with nothing filled: in all the text the screen shows her there is no question’s id, unless the form’s author wrote it there, and no "is empty" beside an answer not worked out (S9 99; planted fault 6)`,
    async ({ page }) => {
      test.setTimeout(150_000);
      expect(EVERY_FORM).toHaveLength(125);
      await open(page, nine(TRIAGE));
      const wrong: string[] = [];
      for (const file of EVERY_FORM.filter((_, i) => i % PARTS === part)) {
        const text = ampath(file);
        const shown = await page.evaluate(async (t) => {
          const pause = () => new Promise((go) => setTimeout(go, 20));
          const state = () =>
            document.querySelector('[data-o4-form]')?.getAttribute('data-o4-form-state') ?? '';
          const old = document.querySelector('[data-o4-form]');
          window.__o4Draw(t);
          for (let i = 0; i < 1000; i++) {
            await pause();
            const now = document.querySelector('[data-o4-form]');
            if (now && now !== old && !/^(opening|)$/.test(state())) break;
          }
          const first = state();
          if (first === 'open') {
            document.querySelector<HTMLElement>('[data-o4-action="save"]')?.click();
            for (let i = 0; i < 100 && state() === 'open'; i++) await pause();
          }
          const form = document.querySelector<HTMLElement>('[data-o4-form]');
          return {
            state: first,
            text: form?.innerText ?? '',
            reasons: [...document.querySelectorAll('[data-o4-not-calculated-because]')].map(
              (e) => e.textContent,
            ),
          };
        }, text);
        if (!/^(open|cannotOpen)$/.test(shown.state)) wrong.push(`${file}: state ${shown.state}`);
        for (const id of buildersNames(text))
          if (new RegExp(`(^|[^\\w])${spoken(id).source}($|[^\\w])`).test(shown.text))
            wrong.push(`${file}: ${id}`);
        for (const reason of shown.reasons)
          if (/ is empty/.test(reason)) wrong.push(`${file}: "${reason}"`);
      }
      expect(wrong).toEqual([]);
    },
  );

// ---- A form that cannot be opened (S9 100).

const FAULT =
  'This form cannot be opened. Something in the form itself has to be put right first. Nothing has been recorded. Please use another form or paper, and tell your administrator.';
const NOT_SET_UP =
  'This form cannot be opened. This server is not set up for it yet. Nothing has been recorded. Please use another form or paper, and tell your administrator.';
const plain = (text: string): string => text.replace(/[`"“”'‘’]/g, '').replace(/\s+/g, ' ');
/** The findings `forms:report` prints of a form: each one's words, question and section. */
function printed(file: string): { words: string; question?: string; section?: string }[] {
  const root = path.join(import.meta.dirname, '../../..');
  const text = execFileSync(
    'npm',
    ['run', '--silent', 'forms:report', '--', path.join('harness/forms/ampath', file)],
    { cwd: root, encoding: 'utf8' },
  );
  return text
    .split(/\n(?= {2}- \[)/)
    .slice(1)
    .map((one) => {
      const question = /question "([^"]*)"/.exec(one)?.[1];
      const section = /section "([^"]*)"/.exec(one)?.[1];
      return {
        words: /^ {2}- \[\w+\] (.*)/.exec(one)?.[1] ?? '',
        ...(question === undefined ? {} : { question }),
        ...(section === undefined ? {} : { section }),
      };
    });
}

check(
  's9-screen-Da',
  'S9-Da: the MDT form v1.3, which has faults of its own: she is told in one plain sentence that it cannot be opened, that nothing was recorded and what to do; the button for the form’s author is there, closed; none of the causes is shown; axe clean (S9 100; planted fault 8)',
  async ({ page }) => {
    await open(page, nine(MDT), 'cannotOpen');
    await expect(panel(page)).toContainText(FAULT);
    const button = authorsButton(page);
    await expect(button).toHaveCount(1);
    await expect(button).toHaveText(spoken("For the form's author"));
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    const seen = await panel(page).innerText();
    expect(seen).not.toMatch(/scorePh|referencedForms|sub-?forms|\btype\b|\bH\d+\b/);
    expect(await axeProblems(page)).toEqual([]);
  },
);

for (const how of ['mouse', 'keyboard'] as const)
  check(
    `s9-screen-Db-${how}`,
    `S9-Db, by ${how}: "For the form’s author" opened on the MDT form: every cause forms:report prints, with its question and section, and everything else it reports; axe clean (S9 100; planted fault 8)`,
    async ({ page }) => {
      await open(page, nine(MDT), 'cannotOpen');
      const button = authorsButton(page);
      await expect(button).toHaveAccessibleName(spoken("For the form's author"));
      if (how === 'mouse') await button.click();
      else {
        await tabTo(page, button, 10);
        await page.keyboard.press('Enter');
      }
      await expect(report(page)).toBeVisible();
      await expect(report(page)).toHaveAttribute('data-o4-report', 'held');
      const text = plain(await panel(page).innerText());
      const findings = printed('poc mdt form v1.3.json');
      expect(findings.length).toBeGreaterThanOrEqual(5);
      for (const f of findings) {
        expect(text).toContain(plain(f.words));
        if (f.question) expect(text).toContain(plain(f.question));
        if (f.section) expect(text).toContain(plain(f.section));
      }
      expect(await axeProblems(page)).toEqual([]);
    },
  );

check(
  's9-screen-Dc',
  'S9-Dc: triage, one of whose concepts the server lacks: she is told that this server is not set up for it yet, not that the form is at fault, and no id is shown her; for the form’s author, the id; axe clean (S9 100; planted fault 8)',
  async ({ page }) => {
    await open(page, nine(TRIAGE, { lacks: [C.pulse] }), 'cannotOpen');
    await expect(panel(page)).toContainText(NOT_SET_UP);
    await expect(panel(page)).not.toContainText('Something in the form itself');
    expect(await panel(page).innerText()).not.toContain(C.pulse);
    await expect(authorsButton(page)).toHaveAttribute('aria-expanded', 'false');
    expect(await axeProblems(page)).toEqual([]);
    await authorsButton(page).click();
    await expect(report(page)).toBeVisible();
    expect(await panel(page).innerText()).toContain(C.pulse);
  },
);

check(
  's9-screen-Pe',
  'S9-Pe, S9-Dc: SGBV v1.0, 84 of whose ids say "concept needed": the dictionary is asked for that id as it is written, the server lacks it, and the form is refused in the words of a server not set up; for the form’s author, 84 and the id; nothing is sent (S9 100; planted fault 24)',
  async ({ page }) => {
    const NEEDED = 'concept needed';
    expect(SGBV.split(`"${NEEDED}"`).length - 1).toBe(84);
    await open(page, nine(SGBV, { lacks: [NEEDED] }), null);
    await state(page, 'cannotOpen');
    const asked = (await calls(page, 'dictionaryAsked')).flatMap((c) => c.args[0] as string[]);
    expect(asked).toContain(NEEDED);
    await expect(panel(page)).toContainText(NOT_SET_UP);
    await authorsButton(page).click();
    await expect(report(page)).toBeVisible();
    const opened = await panel(page).innerText();
    expect(opened).toContain(NEEDED);
    expect(opened).toMatch(/\b84\b/);
  },
);

// ---- A value from an earlier visit (S9 101).

check(
  's9-screen-Eb',
  'S9-Eb: an earlier weight whose kind of visit has no name: "Last value: 62, 21 Nov 2026", with no "from" and never "triage" (S9 101; planted fault 9)',
  async ({ page }) => {
    await open(page, {
      patient: WOMAN,
      formText: FILL,
      lastTriage: heldEncounter(
        '2026-11-21T09:00:00.000+0000',
        [['weight', C.weight, 62]],
        'the-last-visit',
      ),
    });
    const line = row(page, 'weight').locator('[data-o4-last-value]');
    await expect(line).toContainText(/Last value: 62( \S+)?, 21 Nov 2026/);
    await expect(line).not.toContainText(/triage|from /i);
  },
);
