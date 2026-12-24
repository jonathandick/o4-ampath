// Sprint 10 on the screen: the server's own words, folded; what differs, by its label; and an answer
// the server does not take, named (specs/o4-forms-s10-amendment.md, rows S10-Ja to Jc, Ga and Gb; the
// mockups S10 117 and 120). Written from those and section 22i, item 4, of
// the design note alone; the screen's code is not read. Every person is made up.
import { expect, test, type Page } from '@playwright/test';
import { C, number, onePage } from '../support/made-up.js';
import { heldNow, refusal, save, state } from '../support/s7.js';
import { ampath, nine, notices, outcome, outcomeInView, questionOf } from '../support/s9.js';
import { REFUSED_HERE, fold, foldedInside, seen, shownAlways } from '../support/s10.js';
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
  type Setup,
} from '../support/screen.js';

/** One check, by its id, declared here so that the runner names this file. */
function check(id: string, words: string, body: (args: { page: Page }) => Promise<void>): void {
  test(titled(id, words), PIECE, body);
}

const PULSE = number('pulse', 'Pulse', {}, { concept: C.pulse });
const SMALL = onePage('a pulse', [PULSE]);
/** As the backend answers (the amendment's trial 11): none of it names a question. */
const JAVA =
  "[obs on class org.openmrs.Encounter => value on class org.openmrs.Obs => Don't know how to convert from class java.lang.Integer to class org.openmrs.Concept]";

// ---- The server's words.

check(
  's10-screen-Ja',
  'S10-Ja: the server refuses a form and O4 can name no answer: her sentence, and "Tell your administrator.", just above the buttons; the server’s own words are inside the same message, closed, under "For the form’s author", opened and closed by a real press and by keyboard, and nowhere else; the answers are kept; axe clean, closed and open (S10 120; planted fault 11)',
  async ({ page }) => {
    await open(page, nine(SMALL, { refuseCreate: true, refusalWords: JAVA }));
    await typeInto(page, 'pulse', '80');
    await save(page);
    await outcomeInView(page, 'notSaved');
    expect(await seen(outcome(page))).toMatch(
      /^Not saved\. Nothing was recorded\. The server refused the form, and the server did not say which answer\. Your answers are still here\. Tell your administrator\. For the form['’]s author$/,
    );
    await foldedInside(page, 'org.openmrs.Encounter => value on class');
    expect(await axeProblems(page)).toEqual([]);
    await fold(page).click();
    await expect(outcome(page)).toContainText(JAVA);
    expect(await axeProblems(page)).toEqual([]);
    await expect(input(page, 'pulse')).toHaveValue('80');
    expect(await notices(page)).toEqual([]);
    expect(await calls(page, 'createEncounter')).toHaveLength(1);
  },
);

check(
  's10-screen-Jb',
  'S10-Jb: the form was sent, and reading it back fails: today’s sentence and "Tell your administrator."; the server’s words inside the same message, closed, under "For the form’s author"; the chart is told nothing; axe clean (S10 120; planted fault 11)',
  async ({ page }) => {
    await open(page, nine(SMALL, { readBackFails: 'Synthetic failure in class org.openmrs.Obs' }));
    await typeInto(page, 'pulse', '80');
    await save(page);
    await expect(outcome(page)).toContainText('could not be read back');
    expect(await seen(outcome(page))).toMatch(
      /^Sent, but what the server holds could not be read back, so it is not confirmed as saved\. Do not save again\. Tell your administrator\. For the form['’]s author$/,
    );
    await foldedInside(page, 'Synthetic failure in class org.openmrs.Obs');
    expect(await notices(page)).toEqual([]);
    expect(await axeProblems(page)).toEqual([]);
  },
);

check(
  's10-screen-Jc',
  'S10-Jc: what the server holds is not what was entered: "Not confirmed as saved.", and which answers, by their labels, with what was entered and what is held; the answer that is the same is not named; no id is seen, and O4’s own line with ids is inside the message, closed; axe clean (S10 120; planted fault 12)',
  async ({ page }) => {
    const form = onePage('two numbers', [number('weight', 'Weight (Kg)'), PULSE]);
    await open(page, nine(form, { holds: { [C.weight]: 46 } }));
    await typeInto(page, 'weight', '64');
    await typeInto(page, 'pulse', '80');
    await save(page);
    await expect(outcome(page)).toContainText('Not confirmed as saved.');
    const words = await seen(outcome(page));
    expect(words).toContain(
      'Not confirmed as saved. What the server holds is not what was entered. Do not save again.',
    );
    expect(words).toContain('“Weight (Kg)”: you entered 64, the server holds 46.');
    expect(words).not.toMatch(/Pulse|o4-forms|[0-9a-f]{8}-[0-9a-f]{4}/);
    await foldedInside(page, 'o4-forms-weight');
    expect(await notices(page)).toEqual([]);
    expect(await axeProblems(page)).toEqual([]);
  },
);

// ---- An answer the server does not take.

for (const [id, file, question, label, what, give] of [
  [
    'text',
    'poc anc initial visit form v1.0.json',
    'urineMiscroscopy',
    'Urine microscopy',
    'a text, where the server holds a list',
    (page: Page) => typeInto(page, 'urineMiscroscopy', 'no growth'),
  ],
  [
    'date',
    'poc pre operation checklist clinical form v1.0.json',
    'timeDone',
    'Time Done',
    'a date, where the server holds a time of day',
    async (page: Page) => {
      await input(page, 'timeDone').fill('2026-12-22');
      await input(page, 'timeDone').blur();
    },
  ],
  [
    'number',
    'poc newborn admission form v1.0.json',
    'durationOfFever',
    'Duration of fever?',
    'a number, where the server holds a list',
    (page: Page) => typeInto(page, 'durationOfFever', '3'),
  ],
] as const)
  check(
    `s10-screen-Ga-${id}`,
    `S10-Ga: “${label}” answered with ${what}, and the server refuses the form: the question is named by its label, and at it what she can do; no other question is; the answers are kept${id === 'number' ? '' : '; cleared, the rest is saved'}; axe clean (S10 117; planted fault 6)`,
    async ({ page }) => {
      await open(
        page,
        nine(onePage(`refused, ${label}`, [shownAlways(ampath(file), question), PULSE]), {
          refuseCreate: true,
          refusalWords: JAVA,
        }),
      );
      await give(page);
      const given = await input(page, question).inputValue();
      expect(given).not.toBe('');
      await typeInto(page, 'pulse', '80');
      await expect(row(page, question), 'nothing is said before Save').not.toContainText(
        'The server does not take',
      );
      await save(page);
      await outcomeInView(page, 'notSaved');
      expect((await seen(outcome(page))).replace(/:”/g, '”')).toContain(
        `Not saved. Nothing was recorded. The server refused “${label}”. Your answers are still here.`,
      );
      expect(await seen(panel(page))).not.toMatch(/which answer|org\.openmrs/);
      await expect(row(page, question)).toContainText(REFUSED_HERE);
      await expect(refusal(page, 'pulse')).toHaveCount(0);
      await expect(row(page, 'pulse')).not.toContainText('The server does not take');
      await expect(input(page, question)).toHaveValue(given);
      expect(await axeProblems(page)).toEqual([]);
      // The newborn form requires the length of the fever: what then becomes of it is not ruled.
      if (id === 'number') return;
      await page.evaluate(() => {
        window.__o4.setup.refuseCreate = false;
      });
      await input(page, question).fill('');
      await input(page, question).blur();
      await save(page);
      await state(page, 'saved');
      const held = (await heldNow(page))['observations'] as { value: unknown }[];
      expect(held.map((o) => o.value)).toEqual([80]);
    },
  );

const ANC = ampath('poc anc initial visit form v1.0.json');
const PREP = ampath('poc pre exposure prophylaxis initial encounter form v1.4.json');
/** What the server says of each listed answer: its label, and whether it is a medicine. */
const listed = (text: string, id: string, medicine: boolean): Setup => {
  const { concept = '', answers = [] } = questionOf(text, id).questionOptions;
  return {
    conceptAnswers: { [concept]: answers },
    medicines: Object.fromEntries(answers.map((a) => [a.concept, medicine])),
  };
};
for (const [id, text, question, medicine, words] of [
  ['answer', PREP, 'kidney', false, 'write the answer in the notes'],
  ['medicine', ANC, 'hpvProphy', true, 'write the medicine in the notes'],
] as const)
  check(
    `s10-screen-Gb-${id}`,
    `S10-Gb: the server refuses “${question === 'kidney' ? 'Kidney disease' : 'Hepatitis B prophylaxis'}”, whose concept takes no answer, and says that ${medicine ? 'every listed answer is a medicine' : 'none of the listed answers is a medicine'}: at the question, "${words}"; axe clean (S10 117; planted fault 7)`,
    async ({ page }) => {
      const q = shownAlways(text, question);
      const [first] = questionOf(text, question).questionOptions.answers ?? [];
      await open(
        page,
        nine(onePage(`refused, ${id}`, [q, PULSE]), {
          refuseCreate: true,
          ...listed(text, question, medicine),
        }),
      );
      await input(page, question).selectOption(first?.concept ?? '');
      await typeInto(page, 'pulse', '80');
      await save(page);
      await outcomeInView(page, 'notSaved');
      await expect(row(page, question)).toContainText(
        `The server does not take an answer here. Clear this answer to save the rest, ${words}, and tell your administrator.`,
      );
      expect(await axeProblems(page)).toEqual([]);
    },
  );
