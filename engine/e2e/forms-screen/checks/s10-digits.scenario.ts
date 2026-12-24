// Sprint 10 on the screen: digits (specs/o4-forms-s10-amendment.md, rows S10-Gc, Ia and Ib; the mockup
// S10 119). Written from those and section 22i, item 4, of the design note, and
// AMPATH's own form files alone; the engine's and the screen's code are not read. The page's made-up
// server keeps a value by its concept's kind, as the real one does (the amendment's trials 9 and 10).
// Every person is made up.
import { expect, test, type Page } from '@playwright/test';
import { C, number, onePage } from '../support/made-up.js';
import { heldNow, openSaved, refusal, save, sentObs, state, writesOfEdit } from '../support/s7.js';
import { ampath, nine, notices, outcome, questionOf } from '../support/s9.js';
import { saidWithBox, seen, shownAlways } from '../support/s10.js';
import {
  PIECE,
  axeProblems,
  calls,
  input,
  open,
  row,
  titled,
  typeInto,
} from '../support/screen.js';

/** One check, by its id, declared here so that the runner names this file. */
function check(id: string, words: string, body: (args: { page: Page }) => Promise<void>): void {
  test(titled(id, words), PIECE, body);
}

const PULSE = number('pulse', 'Pulse', {}, { concept: C.pulse });
const ANAESTHESIA = ampath('poc pre anaesthesia checklist v1.0.json');
const OPERATION = ampath('poc pre operation checklist clinical form v1.0.json');
const IMMUNIZATION = ampath('poc immunization encounter form v1.0.json');
const REFILL = ampath('poc medication refill encounter form v1.6.json');
const PREP = ampath('poc pre exposure prophylaxis initial encounter form v1.4.json');
const DIGITS = 'This answer is kept as a number. Enter digits only, for example 30.';

// ---- Words, where the server keeps a number.

for (const [id, form, question, label] of [
  ['weeks', ANAESTHESIA, 'gestAge', 'Specify gestation age (weeks)'],
  ['pcv', OPERATION, 'pcv', 'PCV'],
] as const)
  check(
    `s10-screen-Gc-${id}`,
    `S10-Gc: "${label}", a box of text whose concept holds a number: "38%", "about 30 weeks" and "30 weeks" are each refused at the question before Save, in plain words read out with the box, and Save sends nothing; "30" is taken and is what is sent; axe clean (S10 119; planted fault 8)`,
    async ({ page }) => {
      await open(
        page,
        nine(onePage(`digits only, ${id}`, [shownAlways(form, question), PULSE]), {
          keepsByKind: true,
        }),
      );
      await typeInto(page, 'pulse', '80');
      for (const typed of ['38%', 'about 30 weeks', '30 weeks']) {
        await typeInto(page, question, typed);
        await expect(refusal(page, question), typed).toContainText(DIGITS);
        await expect(row(page, question)).toHaveAttribute('data-o4-refused', /digits/);
        await saidWithBox(page, question, DIGITS);
        await expect(input(page, question)).toHaveValue(typed);
        await save(page);
        await expect(outcome(page, 'needs')).toHaveCount(1);
        expect(await calls(page, 'createEncounter'), typed).toEqual([]);
      }
      expect(await axeProblems(page)).toEqual([]);
      await typeInto(page, question, '30');
      await expect(refusal(page, question)).toHaveCount(0);
      await save(page);
      await state(page, 'saved');
      const { concept } = questionOf(form, question).questionOptions;
      const sent = (await sentObs(page)).filter((o) => o.concept === concept);
      expect(sent.map((o) => String(o.value))).toEqual(['30']);
    },
  );

check(
  's10-screen-Gc-text',
  'S10-Gc: a box of text whose concept holds a text ("Facility contact person") takes words with digits as before: "38%" and "about 30 weeks" are not refused, and what was typed is saved',
  async ({ page }) => {
    await open(
      page,
      nine(onePage('a text', [shownAlways(REFILL, 'facContactPerson')]), { keepsByKind: true }),
    );
    for (const typed of ['38%', 'about 30 weeks']) {
      await typeInto(page, 'facContactPerson', typed);
      await expect(refusal(page, 'facContactPerson')).toHaveCount(0);
    }
    await save(page);
    await state(page, 'saved');
    expect((await sentObs(page)).map((o) => o.value)).toEqual(['about 30 weeks']);
  },
);

// ---- Digits kept as text.

for (const [id, form, question, typed, row_] of [
  ['Ia', IMMUNIZATION, 'lotNumber', '712345', '"Batch no.", 712345 on immunization v1.0'],
  [
    'Ib-telephone',
    REFILL,
    'facContactNumber',
    '0712345678',
    '"Facility contact number", 0712345678 on medication refill v1.6',
  ],
  [
    'Ib-partner',
    PREP,
    'partnerCcc',
    '0045',
    '"HIV positive partner CCC number?", 0045 on PrEP initial v1.4',
  ],
] as const)
  check(
    `s10-screen-${id}`,
    `S10-${id.slice(0, 2)}: ${row_}, a number box whose concept holds a text: it is told as saved, the server holds just what was typed, and the box shows it after Save and when the form is opened to edit; nothing changed, nothing is sent; axe clean (S10 119; planted faults 9 and 10)`,
    async ({ page }) => {
      const setup = nine(onePage(`digits kept as text, ${id}`, [shownAlways(form, question)]), {
        keepsByKind: true,
      });
      await open(page, setup);
      await typeInto(page, question, typed);
      await expect(input(page, question)).toHaveValue(typed);
      await expect(refusal(page, question)).toHaveCount(0);
      await save(page);
      await expect(outcome(page)).toHaveCount(1);
      expect(await seen(outcome(page))).not.toMatch(/not confirmed/i);
      await state(page, 'saved');
      await expect.poll(async () => (await notices(page)).length).toBe(1);
      const held = await heldNow(page);
      expect((held['observations'] as { value: unknown }[]).map((o) => o.value)).toEqual([typed]);
      await expect(input(page, question)).toHaveValue(typed);
      const edit = await openSaved(page, setup, held);
      await expect(input(edit, question)).toHaveValue(typed);
      expect(await axeProblems(edit)).toEqual([]);
      await save(edit);
      await state(edit, 'nothingChanged');
      expect(await calls(edit, 'editEncounter')).toEqual([]);
    },
  );

check(
  's10-screen-Ib-edit',
  'S10-Ib: a saved telephone 0712345678 changed to 0712345679: the new digits are sent, first 0 and all, and told as saved; the line says what changed with both first 0s (planted fault 10)',
  async ({ page }) => {
    const { concept = '' } = questionOf(REFILL, 'facContactNumber').questionOptions;
    const setup = nine(onePage('a telephone, edited', [shownAlways(REFILL, 'facContactNumber')]), {
      keepsByKind: true,
    });
    await open(page, setup);
    await typeInto(page, 'facContactNumber', '0712345678');
    await save(page);
    await state(page, 'saved');
    const held = await heldNow(page);
    const after = structuredClone(held);
    const [o] = after['observations'] as { uuid: string; value: unknown }[];
    if (!o) throw new Error('nothing is held');
    o.uuid += '-new';
    o.value = '0712345679';
    const edit = await openSaved(page, setup, held, { savedAfterEdit: after });
    await typeInto(edit, 'facContactNumber', '0712345679');
    await save(edit);
    await state(edit, 'editSaved');
    const written = JSON.stringify(await writesOfEdit(edit));
    expect(written).toContain(concept);
    expect(written).toContain('"0712345679"');
    expect(await seen(outcome(edit))).toContain('0712345678 to 0712345679');
  },
);

check(
  's10-screen-Ib-number',
  'S10-Ib: a number box whose concept holds a text still refuses letters, and its limit and its rule still read what is typed as a number: 0600 is over a limit of 500 and 0007 fails a rule that asks for 10 or more; 0400 is taken and sent as typed (planted fault 10)',
  async ({ page }) => {
    const { concept } = questionOf(REFILL, 'facContactNumber').questionOptions;
    const q = number(
      'code',
      'Code',
      {
        validators: [
          {
            type: 'js_expression',
            failsWhenExpression: 'myValue < 10',
            message: 'The code is 10 or more',
          },
        ],
      },
      { concept, max: '500' },
    );
    await open(page, nine(onePage('a code with a limit', [q]), { keepsByKind: true }));
    await typeInto(page, 'code', '3x');
    await expect(refusal(page, 'code')).toContainText('Enter a number.');
    await typeInto(page, 'code', '0600');
    await expect(refusal(page, 'code')).toHaveCount(1);
    await expect(refusal(page, 'code')).toContainText('500');
    await typeInto(page, 'code', '0007');
    await expect(refusal(page, 'code')).toContainText('The code is 10 or more');
    expect(await calls(page, 'createEncounter')).toEqual([]);
    await typeInto(page, 'code', '0400');
    await expect(refusal(page, 'code')).toHaveCount(0);
    await save(page);
    await state(page, 'saved');
    expect((await sentObs(page)).map((o) => o.value)).toEqual(['0400']);
  },
);
