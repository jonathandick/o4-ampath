// Sprint 9 on the screen: what a nurse is told when she has pressed Save (specs/o4-forms-s9-amendment.md,
// rows S9-Aa to Ae and Ba to Bc; the mockups S9 97 and 98). Written from those and section 22e of
// the design note alone; the screen's code is not read. The notice on the chart is
// O3's own: here only what is handed to it is held, and the browser's suite holds what is drawn. Every
// person is made up.
import { expect, test, type Page } from '@playwright/test';
import {
  C,
  NO,
  YES,
  coded,
  formOf,
  heldEncounter,
  number,
  onePage,
  saidIn,
  section,
} from '../support/made-up.js';
import {
  LIST,
  MALARIA,
  NAMES,
  SLICE,
  TODAY,
  pick,
  results,
  search,
  status,
} from '../support/s6.js';
import {
  A,
  CASE_6,
  PLAINLY,
  giveWhatIsAsked,
  lifted,
  refusal,
  save,
  state,
  v21,
} from '../support/s7.js';
import {
  nine,
  next,
  notices,
  outcome,
  outcomeInView,
  spoken,
  typeOver,
  whollyInView,
} from '../support/s9.js';
import {
  PIECE,
  axeProblems,
  calls,
  input,
  open,
  row,
  titled,
  typeInto,
  type Setup,
} from '../support/screen.js';

/** One check, by its id, declared here so that the runner names this file. */
function check(id: string, words: string, body: (args: { page: Page }) => Promise<void>): void {
  test(titled(id, words), PIECE, body);
}

const AT = '22 Dec 2026, 09:30';
const HEIGHT = 'a8a6619c-1350-11df-a1f1-0026b9348838';
const BMI = 'a89c60c0-1350-11df-a1f1-0026b9348838';
const weight = number('weight', 'Weight (Kg)');
const pulse = number('pulse', 'Pulse', {}, { concept: C.pulse });
const temperature = number('temperature', 'Temperature', {}, { concept: C.temperature });
/** Enough questions under the first that the buttons are out of the window's sight at the top. */
const LONG = Array.from({ length: 24 }, (_, i) =>
  number(`filler${String(i)}`, `Another number ${String(i + 1)}`, {}, { concept: C.pulse }),
);

/** v2.1 for a man of 41, answered as plainly as it allows, and a weight and height for its BMI. */
async function fillReturn(page: Page): Promise<void> {
  await giveWhatIsAsked(page, {
    ...PLAINLY,
    onArt: NO,
    arvPlan: CASE_6['arvPlan'] ?? '',
    rtc: '2027-01-20',
  });
  await typeInto(page, 'weight', '64');
  await typeInto(page, 'height', '171');
}

check(
  's9-screen-Aa',
  'S9-Aa: v2.1 filled and Save pressed at the bottom: that it was saved, with the day, the time and the count, wholly in view just above the buttons with no scrolling, in one place, read out once; axe clean (S9 97; planted fault 1)',
  async ({ page }) => {
    await open(page, v21(A.sex, A.born));
    await fillReturn(page);
    await expect(outcome(page, 'saved')).toHaveCount(0);
    await save(page);
    await state(page, 'saved');
    await outcomeInView(page, 'saved');
    // The row's words, whichever word the line begins with (section 22g, item 3).
    await expect(outcome(page)).toContainText(
      new RegExp(
        `\\bsaved ${AT}\\. \\d+ answers recorded, \\d+ of them worked out by the form\\.`,
        'i',
      ),
    );
    expect(await saidIn(page, 'answers recorded')).toBe(1);
    expect(await axeProblems(page)).toEqual([]);
  },
);

check(
  's9-screen-Ab',
  'S9-Ab: a good save hands the chart one notice, after the read-back and not before: which form, the day and the time, how many answers; a second later there is still the one (S9 97; planted fault 2)',
  async ({ page }) => {
    await open(page, { ...v21(A.sex, A.born), hold: ['readEncounter'] });
    await fillReturn(page);
    expect(await notices(page)).toEqual([]);
    await save(page);
    await expect.poll(async () => (await calls(page, 'readEncounter')).length).toBe(1);
    expect(await notices(page), 'nothing is said before it is confirmed').toEqual([]);
    await page.evaluate(() => {
      window.__o4Release('readEncounter');
    });
    await state(page, 'saved');
    await expect.poll(async () => (await notices(page)).length).toBe(1);
    await page.waitForTimeout(1000);
    const [notice, ...others] = await notices(page);
    expect(others).toEqual([]);
    const all = `${notice?.title ?? ''} ${notice?.words ?? ''}`;
    expect(notice?.title).toMatch(/Adult Return Visit/);
    expect(notice?.title).toMatch(/saved/i);
    expect(all).toContain(AT);
    const told = /(\d+) answers recorded/.exec((await outcome(page).textContent()) ?? '')?.[1];
    expect(told).toBeDefined();
    expect(all).toContain(`${told ?? '?'} answers recorded`);
  },
);

// ---- The count, in words that fit it.

for (const [id, words, questions, typed, count] of [
  ['one', 'one answer saved', [pulse], { pulse: '80' }, '1 answer recorded.'],
  [
    'several',
    'three saved, none worked out',
    [pulse, temperature, weight],
    { pulse: '80', temperature: '36.8', weight: '64' },
    '3 answers recorded.',
  ],
  [
    'worked-out',
    'a weight and a height typed, and the BMI worked out from them',
    [
      weight,
      number('height', 'Height (cm)', {}, { concept: HEIGHT }),
      number(
        'bmi',
        'BMI',
        {},
        { concept: BMI, calculate: { calculateExpression: 'calcBMI(height, weight)' } },
      ),
    ],
    { weight: '64', height: '171' },
    '3 answers recorded, 1 of them worked out by the form.',
  ],
] as const)
  check(
    `s9-screen-Ac-${id}`,
    `S9-Ac: ${words}: "${count}", and in the chart’s notice the same number in the same words (S9 97; planted fault 3)`,
    async ({ page }) => {
      await open(page, nine(onePage(`the count, ${id}`, [...questions])));
      for (const [question, value] of Object.entries(typed)) await typeInto(page, question, value);
      await save(page);
      await state(page, 'saved');
      await expect(outcome(page, 'saved')).toHaveText(new RegExp(`${spoken(count).source}$`));
      await expect.poll(async () => (await notices(page)).length).toBe(1);
      const [notice] = await notices(page);
      expect(notice?.words).toContain(count.split(/[,.]/)[0]);
      expect(`${await outcome(page).innerText()} ${notice?.words ?? ''}`).not.toMatch(
        /\b1 answers|\b0 of them|\b[2-9] answer recorded/,
      );
    },
  );

check(
  's9-screen-Ad',
  'S9-Ad: a saved weight changed from 64 to 63.5 at the bottom of a long form: "1 answer changed: Weight (Kg), 64 to 63.5." just above the buttons, in view and read out once, and in the chart’s notice, once (S9 97; planted fault 1)',
  async ({ page }) => {
    const held = (value: number) =>
      heldEncounter('2026-12-22T08:00:00.000+0000', [['weight', C.weight, value]]);
    const saved = held(64);
    await open(
      page,
      nine(onePage('a weight, edited', [weight, ...LONG]), {
        saved,
        encounterUuid: saved.uuid,
        savedAfterEdit: held(63.5),
      }),
      'editOpen',
    );
    await typeInto(page, 'weight', '63.5');
    await save(page);
    await state(page, 'editSaved');
    await outcomeInView(page, 'saved');
    const words = '1 answer changed: Weight (Kg), 64 to 63.5.';
    await expect(outcome(page)).toContainText(words);
    expect(await saidIn(page, words)).toBe(1);
    await expect.poll(async () => (await notices(page)).length).toBe(1);
    const [notice] = await notices(page);
    expect(notice?.words).toContain(words);
  },
);

// ---- Anything that is not a good save.

for (const [id, words, more, ends] of [
  ['refused', 'the server refuses it', { refuseCreate: true }, 'refusedGeneral'],
  [
    'not-confirmed',
    'the read-back holds something else',
    { spoilDiagnosis: 'missing' },
    'notTheSame',
  ],
  ['no-answer', 'no answer comes', { loseCreate: 'before' }, 'noAnswer'],
] as const)
  check(
    `s9-screen-Ae-${id}`,
    `S9-Ae: a long form saved, and ${words}: no green line and no notice on the chart; the message is just above the buttons, in view; the form stays open with its answers (S9 98; planted fault 2)`,
    async ({ page }) => {
      const form = JSON.parse(SLICE) as { pages: { sections: { questions: unknown[] }[] }[] };
      form.pages
        .at(-1)
        ?.sections.at(-1)
        ?.questions.push(...LONG);
      const setup: Setup = {
        ...TODAY,
        formText: JSON.stringify(form),
        diagnoses: LIST,
        names: NAMES,
        ...more,
      };
      await open(page, setup);
      await typeInto(page, 'pulse', '80');
      await pick(page, 'primaryDiagnosis', MALARIA);
      await save(page);
      await state(page, ends);
      await outcomeInView(page, 'notSaved');
      await expect(outcome(page)).not.toContainText(/^Saved|answers? recorded/);
      await page.waitForTimeout(500);
      expect(await notices(page)).toEqual([]);
      for (const name of ['closeWorkspace', 'closeWorkspaceWithSavedChanges'])
        expect(await calls(page, name), name).toEqual([]);
      await expect(input(page, 'pulse')).toHaveValue('80');
      expect(await axeProblems(page)).toEqual([]);
    },
  );

check(
  's9-screen-Ae-held',
  'S9-Ae: Save pressed with an answer missing: what is above the buttons is that an answer is needed, not the green line; no notice on the chart, nothing sent (S9 98; planted fault 2)',
  async ({ page }) => {
    await open(page, nine(onePage('held', [{ ...weight, required: 'true' }, ...LONG])));
    await save(page);
    await outcomeInView(page, 'needs');
    await expect(outcome(page, 'saved')).toHaveCount(0);
    await page.waitForTimeout(300);
    expect(await notices(page)).toEqual([]);
    expect(await calls(page, 'createEncounter')).toEqual([]);
    await state(page, 'saveHeld');
  },
);

// ---- Save pressed with answers missing (S9 98).

/** How many questions of the form are drawn as refused, wherever they are. */
const needing = (page: Page): Promise<number> =>
  page.locator('[data-o4-question][data-o4-refused]:not([data-o4-refused=""])').count();

check(
  's9-screen-Ba',
  'S9-Ba: v2.1 with nothing filled, Save pressed at the bottom: the focus goes to the first question that needs an answer, and the count of all of them and "Next" are still in view just above the buttons, with no scrolling by the check; axe clean (S9 98; planted fault 4)',
  async ({ page }) => {
    await open(page, v21(A.sex, A.born));
    await save(page);
    await expect(input(page, 'nhif')).toBeFocused();
    await expect.poll(() => whollyInView(input(page, 'nhif'))).toBe(true);
    await outcomeInView(page, 'needs');
    const n = await needing(page);
    expect(n).toBeGreaterThan(20);
    await expect(outcome(page)).toContainText(
      `Not saved yet: ${String(n)} answers need attention.`,
    );
    await expect(next(page)).toHaveText('Next');
    expect(await whollyInView(next(page))).toBe(true);
    expect(await axeProblems(page)).toEqual([]);
    expect(await calls(page, 'createEncounter')).toEqual([]);
  },
);

const yesNo = (id: string, label: string, required = true) =>
  coded(
    id,
    label,
    C.injury,
    [
      { concept: YES, label: 'Yes' },
      { concept: NO, label: 'No' },
    ],
    required ? { required: 'true' } : {},
  );
/** Four that must be answered, on two pages, with questions that need not be among them. */
const FOUR = formOf('four that must be answered', [
  {
    label: 'One',
    sections: [
      section('First', [
        { ...weight, required: 'true' },
        pulse,
        yesNo('injury', 'Any injury'),
        ...LONG.slice(0, 12),
      ]),
    ],
  },
  {
    label: 'Two',
    sections: [
      section('Second', [
        { ...temperature, required: 'true' },
        ...LONG.slice(12),
        yesNo('covered', 'Covered'),
      ]),
    ],
  },
]);

for (const how of ['mouse', 'keyboard'] as const)
  check(
    `s9-screen-Bb-${how}`,
    `S9-Bb, by ${how}: "Next" goes to each question that needs an answer in the form’s order, past those that need none, and after the last to the first; one answered on the way is passed over from then on, and the count is one less; the count and "Next" stay in view at every step (S9 98; planted fault 4)`,
    async ({ page }) => {
      await open(page, nine(FOUR));
      await save(page);
      await expect(input(page, 'weight')).toBeFocused();
      await expect(outcome(page, 'needs')).toContainText('4 answers need attention');
      const go = async (id: string): Promise<void> => {
        if (how === 'mouse') await next(page).click();
        else {
          await next(page).focus();
          await page.keyboard.press('Enter');
        }
        await expect(input(page, id), `"Next" goes to ${id}`).toBeFocused();
        await expect.poll(() => whollyInView(input(page, id))).toBe(true);
        await expect.poll(() => whollyInView(outcome(page))).toBe(true);
      };
      for (const id of ['injury', 'temperature', 'covered', 'weight', 'injury']) await go(id);
      await input(page, 'injury').selectOption(YES);
      await expect(outcome(page, 'needs')).toContainText('3 answers need attention');
      for (const id of ['temperature', 'covered', 'weight', 'temperature']) await go(id);
      await typeOver(page, input(page, 'temperature'), '36.8');
      await expect(outcome(page, 'needs')).toContainText('2 answers need attention');
      expect(await calls(page, 'createEncounter')).toEqual([]);
    },
  );

check(
  's9-screen-Bc-labels',
  'S9-Bc: three required questions whose labels end in ":" and "?" and say "(required)" themselves: each is refused with its label as the form writes it in quotation marks and other words round it, never ": is required" or "? is required"; "(required)" stands once beside each label; axe clean (S9 98; planted fault 5)',
  async ({ page }) => {
    const LABELS = {
      covered: 'Patient covered by SHIF/SHA:',
      pregnant: 'Is the patient pregnant?',
      found: 'Finding (required)',
    };
    await open(
      page,
      nine(
        onePage(
          'labels',
          Object.entries(LABELS).map(([id, label]) => yesNo(id, label)),
        ),
      ),
    );
    await save(page);
    for (const [id, label] of Object.entries(LABELS)) {
      await expect(refusal(page, id)).toContainText(
        new RegExp(`“${spoken(label).source}” (is required|needs an answer)\\.`),
      );
      const text = await row(page, id).innerText();
      expect(text.replace(await refusal(page, id).innerText(), '').match(/\(required\)/g)).toEqual([
        '(required)',
      ]);
    }
    const all = await page.locator('[data-o4-form]').innerText();
    expect(all).not.toMatch(/[:?] is required|\(required\)\s*\(required\)/);
    expect(await axeProblems(page)).toEqual([]);
  },
);

check(
  's9-screen-Bc-more',
  'S9-Bc: eight diagnoses found and all of them listed, and eight problems: "8 … found" and nothing of typing more; the same eight diagnoses where the server says that the list was cut short: "Type more to shorten the list" (S9 98; planted fault 5)',
  async ({ page }) => {
    const parts = ['ankle', 'wrist', 'knee', 'elbow', 'thumb', 'toe', 'hip', 'neck'];
    const eight = parts.map((part, i) => ({
      uuid: `7e000000-0000-4000-8000-00000000090${String(i)}`,
      display: `Sprain of the ${part}`,
    }));
    const typeMore = async (at: Page, id: string, times: 0 | 1): Promise<void> => {
      await search(at, id, 'sprain');
      await expect(results(at, id)).toHaveCount(8);
      await expect(status(at, id)).toContainText(/^8 \w+ found/);
      await expect(row(at, id).getByText(/Type more/)).toHaveCount(times);
    };
    const diagnoses: Setup = { ...TODAY, formText: SLICE, diagnoses: eight };
    await open(page, diagnoses);
    await typeMore(page, 'primaryDiagnosis', 0);
    const cut = await page.context().newPage();
    await open(cut, { ...diagnoses, diagnosesMore: ['sprain'] });
    await typeMore(cut, 'primaryDiagnosis', 1);
    const problems = await page.context().newPage();
    await open(
      problems,
      nine(onePage('a problem', [lifted('hospReason', 'hide', 'validators')]), {
        concepts: eight.map((c) => ({ ...c, class: 'Diagnosis' })),
      }),
    );
    await typeMore(problems, 'hospReason', 0);
  },
);
