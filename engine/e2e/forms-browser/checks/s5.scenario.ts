// Sprint 5 in the browser, on the Docker backend, in the checks' site (specs/o4-forms-s5-
// amendment.md, part 5, the second form's two cases, and S5-6d, 6f, S5-19, S5-23b and c; docs/
// design/the design note.md, sections 18 and 18a). Written by session 5E from those alone;
// the screen's code is not read. The cases' dates are counted from the browser's day, which was
// 21 Dec 2026 when they were written. Every patient is made up and removed.
import { expect, test, type Page } from '@playwright/test';
import {
  PIECE,
  action,
  axeProblems,
  browserDay,
  countWrites,
  encountersOf,
  expectState,
  input,
  login,
  openTriage,
  panel,
  picture,
  read,
  row,
  setAnswer,
  titled,
  withCase,
  type Made,
} from '../support/site.js';
import {
  CORRECTIONS,
  box,
  byQuestion,
  choose,
  dayFrom,
  earlierEncounter,
  greyed,
  haveForm,
  openForm,
  openNewestEncounter,
  press,
  ticked,
  typeDate,
  withGirl,
  written,
} from '../support/s5.js';

test.beforeEach(async ({ context }) => {
  await login(context);
});

const DAYS = 'a4a4f118-b4f6-48cf-ad91-271d375b6230';
const WEEKS = 'fbb01e3b-7e6b-4569-ad36-c0602e818228';
const ABNORMAL = 'a899e890-1350-11df-a1f1-0026b9348838';
const NONE = 'a899e0ac-1350-11df-a1f1-0026b9348838';
const ASYMMETRY = '5d1206ad-c9b0-44fb-acc3-46f06fd589e5';
const INDRAWING = '79ecbbf4-b2e0-4bf9-a125-66b4ea9b7216';
const BREATHING = 'a8a454d8-1350-11df-a1f1-0026b9348838';
const FRACTURES = 'a893465c-1350-11df-a1f1-0026b9348838';
const SMILES = '75f5c540-158d-4d3c-9bd4-550a955f2d8e';
const NO = 'a899b42e-1350-11df-a1f1-0026b9348838';
const NEXT_VISIT = 'Next visit date must be on or after the review date.';

const ONSET = '7d891556-2af6-4a79-bcc8-f653b74089ce';
const GRADUAL = ONSET;
const SUDDEN = 'a8a4751c-1350-11df-a1f1-0026b9348838';
const COMPLAINTS = 'a8a6ddb6-1350-11df-a1f1-0026b9348838';
const PAIN = 'a8932f00-1350-11df-a1f1-0026b9348838';
const AGGRESSION = 'c89b50a6-f63f-4d42-8e9a-7231af702778';
const ANXIETY = 'a89cec02-1350-11df-a1f1-0026b9348838';
const WEIGHT = 'a8a660ca-1350-11df-a1f1-0026b9348838';
const TEMPERATURE = 'a8a65fee-1350-11df-a1f1-0026b9348838';
const MOBILITY = 'e64230be-5bf1-4f1e-800d-d2a510e65530';
const WALKING = '47e7d083-eafd-4fb4-b8c6-7f91fbaa0d3f';

const refusal = (page: Page, id: string) => row(page, id).locator('[data-o4-refusal]');
const hiddenLine = (page: Page) => page.locator('[data-o4-cleared="hidden"]');
const drawn = (page: Page) => page.locator('[data-o4-question]');
const section = (page: Page, label: string) => page.locator(`[data-o4-section="${label}"]`);

/** The one encounter saved, read back: `question = value`, sorted; a date by its day. */
async function readBack(patient: string): Promise<string[]> {
  const held = await encountersOf(patient);
  expect(held).toHaveLength(1);
  const back = await read(held[0] ?? '');
  return byQuestion(
    back.observations.map((o) => ({
      path: o.path ?? '',
      value: o.path === 'o4-forms-nextVisitDate' ? String(o.value).slice(0, 10) : o.value,
    })),
  );
}

// ---- The second form's two cases, filled by hand as a nurse would (part 5).

/** Case A, a girl of 10 days; `rules`: A4's greying and A5's refusal looked for. */
async function caseA(page: Page, made: Made, rules: boolean): Promise<void> {
  const writes = countWrites(page);
  await openForm(page, made.patient, 'review');
  const day = await browserDay(page);
  await expect(drawn(page)).toHaveCount(4); // A0
  await choose(page, 'postpartumTiming', DAYS); // A1
  await expect(drawn(page)).toHaveCount(29);
  if (!rules) {
    expect(await axeProblems(page)).toEqual([]);
    await picture(page, 'S5-31-pages-shown');
  }
  await choose(page, 'ears', ABNORMAL); // A2
  await choose(page, 'eyes', ABNORMAL);
  await expect(drawn(page)).toHaveCount(31);
  await action(page, 'save').click();
  await expectState(page, 'saveHeld');
  for (const id of ['earsAbnormalFindings', 'eyesAbnormalFindings'])
    await expect(row(page, id)).toHaveAttribute('data-o4-refused', /required/);
  expect(writes.writes).toBe(0);
  await setAnswer(page, 'earsAbnormalFindings', 'Left ear tag'); // A3
  await setAnswer(page, 'eyesAbnormalFindings', 'Discharge from right eye');
  await setAnswer(page, 'headCircumference', 35.5);
  await expect(page.locator('[data-o4-refusal]')).toHaveCount(0);
  const chest = 'chestExaminationFindings'; // A4
  await press(page, chest, ASYMMETRY);
  if (rules) expect(await greyed(page, chest)).toEqual([NONE]);
  await press(page, chest, ASYMMETRY);
  expect(await greyed(page, chest)).toEqual([]);
  await press(page, chest, NONE);
  if (rules) {
    expect(await greyed(page, chest)).toEqual([ASYMMETRY, INDRAWING, BREATHING]);
    await picture(page, 'S5-29-none-ticked');
  }
  expect(await ticked(page, chest)).toEqual([NONE]);
  if (rules) {
    await typeDate(page, 'nextVisitDate', dayFrom(day, -1)); // A5
    await expect(refusal(page, 'nextVisitDate')).toContainText(NEXT_VISIT);
    await picture(page, 'S5-33-next-visit');
  }
  await typeDate(page, 'nextVisitDate', dayFrom(day, 14));
  await expect(refusal(page, 'nextVisitDate')).toHaveCount(0);
  await action(page, 'save').click(); // A6
  await expectState(page, 'saved');
  expect(writes.creates).toBe(1);
  expect(await readBack(made.patient)).toEqual(
    [
      `postpartumTiming = ${DAYS}`,
      `ears = ${ABNORMAL}`,
      'earsAbnormalFindings = Left ear tag',
      `eyes = ${ABNORMAL}`,
      'eyesAbnormalFindings = Discharge from right eye',
      `${chest} = ${NONE}`,
      'headCircumference = 35.5',
      `nextVisitDate = ${dayFrom(day, 14)}`,
    ].sort(),
  );
}
for (const [id, rules, words] of [
  [
    's5-browser-case-A',
    true,
    'the chest findings exclude each other (A4; S5-6a to c); next visit the day before refused, two weeks on not (A5; S5-4a, 4b)',
  ],
  [
    's5-browser-case-A-hidden-parts',
    false,
    'all of it but the greying of A4 and the refusal of A5, so that what the slice built is held today; axe clean with the two pages just shown (S5 31)',
  ],
] as const)
  test(
    titled(
      id,
      `Case A, a girl of 10 days: 4 questions, then 29 at "3-14 days"; ears and eyes abnormal: 31, both descriptions required, nothing sent; saved: 8 observations, the two texts of one concept each under its own question: ${words}`,
    ),
    PIECE,
    async ({ page }) => {
      await haveForm('review');
      await withGirl(10, (made) => caseA(page, made, rules));
    },
  );

/** Case B, a girl of 6 weeks; `greys`: B2's "None" greyed looked for. */
async function caseB(page: Page, made: Made, greys: boolean): Promise<void> {
  const writes = countWrites(page);
  await openForm(page, made.patient, 'review');
  const day = await browserDay(page);
  await choose(page, 'postpartumTiming', DAYS); // B1
  await press(page, 'birthInjuries', FRACTURES);
  expect(await ticked(page, 'birthInjuries')).toEqual([FRACTURES]);
  await choose(page, 'postpartumTiming', WEEKS);
  await expect(drawn(page)).toHaveCount(29);
  await expect(section(page, 'Birth injuries')).toHaveCount(0);
  await expect(section(page, 'Developmental milestones')).toHaveCount(1);
  await expect(hiddenLine(page)).toHaveText(
    '1 answer was cleared, in a part of the form that no longer applies: Birth injuries. It will not be saved.',
  );
  if (!greys) {
    expect(await axeProblems(page)).toEqual([]);
    await picture(page, 'S5-32-section-cleared');
  }
  const chest = 'chestExaminationFindings'; // B2
  await press(page, chest, INDRAWING);
  await press(page, chest, BREATHING);
  if (greys) {
    expect(await greyed(page, chest)).toEqual([NONE]);
    await expect(box(page, chest, NONE)).toBeDisabled();
  }
  await press(page, 'developmentalMilestonesWeeks', SMILES); // B3
  await choose(page, 'infantBreastMilkSubstitute', NO); // B4
  await expect(drawn(page)).toHaveCount(30);
  await action(page, 'save').click();
  await expectState(page, 'saveHeld');
  await expect(row(page, 'breastMilkSubstituteReason')).toHaveAttribute(
    'data-o4-refused',
    /required/,
  );
  expect(writes.writes).toBe(0);
  await setAnswer(page, 'breastMilkSubstituteReason', 'Breastfeeding well'); // B5
  await typeDate(page, 'nextVisitDate', dayFrom(day, 28));
  await action(page, 'save').click();
  await expectState(page, 'saved');
  expect(writes.creates).toBe(1);
  expect(await readBack(made.patient)).toEqual(
    [
      `postpartumTiming = ${WEEKS}`,
      `${chest} = ${INDRAWING}`,
      `${chest} = ${BREATHING}`,
      `developmentalMilestonesWeeks = ${SMILES}`,
      `infantBreastMilkSubstitute = ${NO}`,
      'breastMilkSubstituteReason = Breastfeeding well',
      `nextVisitDate = ${dayFrom(day, 28)}`,
    ].sort(),
  );
}
for (const [id, greys, words] of [
  ['s5-browser-case-B', true, 'with two chest findings ticked "None" is greyed (B2)'],
  [
    's5-browser-case-B-hidden-parts',
    false,
    'all of it but the greying of B2, so that what the slice built is held today; axe clean with the line up (S5 32)',
  ],
] as const)
  test(
    titled(
      id,
      `Case B, a girl of 6 weeks: a birth injury ticked at "3-14 days", then "4-6 weeks": 29 questions, the section gone, the screen says 1 answer was cleared; a milestone; no breast milk substitute: 30, the reason required, nothing sent; saved: 7 observations, no birth injury (S5-Hd, planted fault 15): ${words}`,
    ),
    PIECE,
    async ({ page }) => {
      await haveForm('review');
      await withGirl(42, (made) => caseB(page, made, greys));
    },
  );

// ---- The slice's form in the site: greying, the lines, axe on the site's own Carbon.

test(
  titled(
    's5-browser-6d-states',
    'S5-6d, S5-Hd, S5-Fa, S5-Fb in O3\'s chart: two complaints then "Anxiety": both unticked, greyed, and named as cleared, the focus still on it; the onset changed: the section gone and the line up, the focus still on the onset; the page gone with the onset cleared; axe clean in each state (S5 30, S5 32)',
  ),
  PIECE,
  async ({ page }) => {
    await haveForm('exclusive');
    await withCase('2', async (made) => {
      await openForm(page, made.patient, 'exclusive');
      await choose(page, 'onset', SUDDEN);
      for (const each of [PAIN, AGGRESSION, ANXIETY]) await press(page, 'complaints', each);
      await expect(box(page, 'complaints', ANXIETY)).toBeFocused();
      expect(await ticked(page, 'complaints')).toEqual([ANXIETY]);
      expect(await greyed(page, 'complaints')).toEqual([PAIN, AGGRESSION]);
      await expect(row(page, 'complaints').locator('[data-o4-cleared="excluded"]')).toHaveText(
        /Abdominal pain was cleared, because "Anxiety" was chosen\.\s*Aggression was cleared, because "Anxiety" was chosen\./,
      );
      await box(page, 'complaints', PAIN).click({ force: true });
      expect(await ticked(page, 'complaints')).toEqual([ANXIETY]);
      expect(await axeProblems(page)).toEqual([]);
      await picture(page, 'S5-30-cleared');
      await choose(page, 'onset', GRADUAL);
      await expect(section(page, 'Sudden onset only')).toHaveCount(0);
      await expect(hiddenLine(page)).toHaveText(
        '1 answer was cleared, in a part of the form that no longer applies: Sudden onset only. It will not be saved.',
      );
      expect(await axeProblems(page)).toEqual([]);
      await expect(page.locator('[data-o4-page="After the onset is known"]')).toHaveCount(1);
      await choose(page, 'onset', '');
      await expect(page.locator('[data-o4-page="After the onset is known"]')).toHaveCount(0);
      expect(await axeProblems(page)).toEqual([]);
    });
  },
);

// ---- S5-6f: a saved encounter that holds both, made so on the backend.

for (const [id, form, question, concept, held, words] of [
  [
    's5-browser-6f-made-up',
    'exclusive',
    'complaints',
    COMPLAINTS,
    [PAIN, ANXIETY],
    '"Abdominal pain" cannot be ticked with the other answers given',
  ],
  [
    's5-browser-6f-second',
    'review',
    'chestExaminationFindings',
    'a899eeb2-1350-11df-a1f1-0026b9348838',
    [NONE, ASYMMETRY],
    "'None' cannot be selected together with other chest findings.",
  ],
] as const)
  test(
    titled(
      id,
      `S5-6f: a saved encounter that holds both answers, made so on the backend and opened to edit: both ticked, nothing said to be cleared; Save: refused, "${words}", no write; both still ticked and still held (S5 29)`,
    ),
    PIECE,
    async ({ page }) => {
      await haveForm(form);
      const run = async (made: Made): Promise<void> => {
        const first: [string, string, string] =
          form === 'exclusive'
            ? ['onset', ONSET, SUDDEN]
            : ['postpartumTiming', '6db3be5f-ad58-4d87-a66e-e7adaba3654d', DAYS];
        const uuid = await earlierEncounter(made.patient, form, null, [
          first,
          ...held.map((v): [string, string, string] => [question, concept, v]),
        ]);
        const before = await read(uuid);
        const writes = countWrites(page);
        await openNewestEncounter(page, made.patient);
        expect((await ticked(page, question)).sort()).toEqual([...held].sort());
        await expect(row(page, question).locator('[data-o4-cleared="excluded"]')).toHaveText('');
        await action(page, 'save').click();
        await expect(refusal(page, question)).toContainText(words);
        await picture(page, `S5-29-both-held-${form}`);
        expect((await ticked(page, question)).sort()).toEqual([...held].sort());
        expect(writes.writes).toBe(0);
        expect(await read(uuid)).toEqual(before);
      };
      if (form === 'exclusive') await withCase('2', run);
      else await withGirl(10, run);
    },
  );

// ---- S5-5h, released by the project owner's answer of 21 Dec 2026 (P1).

test(
  titled(
    's5-browser-5h-late-visit',
    "S5-5h: triage for the boy, a visit begun three days ago, pulse 108: the alert as today; the date moved to the day before: the alert is still there and says the range is for the patient's age today; back to today: those words go (S5 41)",
  ),
  PIECE,
  async ({ page }) => {
    await withCase(
      '1',
      async (made) => {
        await openTriage(page, made.patient);
        const alert = row(page, 'pulseRate').locator('[data-o4-alert-text]');
        const today = await browserDay(page);
        await setAnswer(page, 'pulseRate', 108);
        await expect(alert).toHaveText(/60.*100/);
        await expect(alert).not.toContainText(/age today/i);
        await typeDate(page, 'encDate', dayFrom(today, -1));
        await expect(alert).toHaveText(/60.*100/);
        await expect(alert).toContainText("Range for the patient's age today");
        await picture(page, 'S5-41-late-visit');
        await typeDate(page, 'encDate', today);
        await expect(alert).not.toContainText(/age today/i);
      },
      { visitMinutesAgo: 3 * 24 * 60 },
    );
  },
);

// ---- Scenario 19: filled from the last visit.

const mark = (page: Page, id: string) => row(page, id).locator('[data-o4-fill-mark]');

test(
  titled(
    's5-browser-19-filled-saved',
    'S5-19a to 19c: a visit 30 days ago with a weight, an onset and a mobility; the form opened: the three filled and marked with that day; the weight changed and the onset cleared: their marks go; saved: the new weight and the mobility are new observations of this encounter, no onset; the old encounter reads back exactly as before (S5 36; planted fault 23)',
  ),
  PIECE,
  async ({ page }) => {
    await haveForm('fill');
    await withCase('2', async (made) => {
      const day = dayFrom(new Date().toISOString().slice(0, 10), -30);
      const old = await earlierEncounter(made.patient, 'fill', day, [
        ['weight', WEIGHT, 62],
        ['onset', ONSET, SUDDEN],
        ['mobility', MOBILITY, WALKING],
      ]);
      const before = await read(old);
      await openForm(page, made.patient, 'fill');
      await expect(input(page, 'weight')).toHaveValue('62');
      await expect(input(page, 'onset')).toHaveValue(SUDDEN);
      await expect(input(page, 'mobility')).toHaveValue(WALKING);
      for (const id of ['weight', 'onset', 'mobility']) {
        await expect(row(page, id)).toHaveAttribute('data-o4-filled', day);
        await expect(mark(page, id)).toHaveText(`From last visit, ${written(day)}`);
      }
      await expect(page.locator('[data-o4-fill-mark]')).toHaveCount(3);
      expect(await axeProblems(page)).toEqual([]);
      await picture(page, 'S5-36-filled');
      await setAnswer(page, 'weight', 80);
      await setAnswer(page, 'onset', null);
      await expect(mark(page, 'weight')).toHaveCount(0);
      await expect(mark(page, 'onset')).toHaveCount(0);
      await expect(input(page, 'onset')).toHaveValue('');
      await expect(mark(page, 'mobility')).toHaveCount(1);
      await action(page, 'save').click();
      await expectState(page, 'saved');
      const fresh = (await encountersOf(made.patient)).filter((e) => e !== old);
      expect(fresh).toHaveLength(1);
      const saved = await read(fresh[0] ?? '');
      expect(
        byQuestion(saved.observations.map((o) => ({ path: o.path ?? '', value: o.value }))),
      ).toEqual([`mobility = ${WALKING}`, 'weight = 80']);
      const oldIds = new Set(before.observations.map((o) => o.uuid));
      expect(saved.observations.filter((o) => oldIds.has(o.uuid))).toEqual([]);
      expect(await read(old)).toEqual(before);
    });
  },
);

test(
  titled(
    's5-browser-19a-list',
    'S5-19a, a tick list: one complaint held by a visit 30 days ago: ticked and marked when the form opens; saved as filled, it is a new observation',
  ),
  PIECE,
  async ({ page }) => {
    await haveForm('fillList');
    await withCase('2', async (made) => {
      const day = dayFrom(new Date().toISOString().slice(0, 10), -30);
      const old = await earlierEncounter(made.patient, 'fillList', day, [
        ['complaints', COMPLAINTS, PAIN],
      ]);
      await openForm(page, made.patient, 'fillList');
      expect(await ticked(page, 'complaints')).toEqual([PAIN]);
      await expect(mark(page, 'complaints')).toHaveText(`From last visit, ${written(day)}`);
      await action(page, 'save').click();
      await expectState(page, 'saved');
      const fresh = (await encountersOf(made.patient)).filter((e) => e !== old);
      const saved = await read(fresh[0] ?? '');
      expect(saved.observations.map((o) => o.value)).toEqual([PAIN]);
    });
  },
);

test(
  titled(
    's5-browser-19d-too-old',
    'S5-19d: a temperature 200 days old against a condition of under 180: empty, no mark, its last value beside it; the weight of the same visit, with no condition, is filled and marked (S5 36; planted fault 24)',
  ),
  PIECE,
  async ({ page }) => {
    await haveForm('fill');
    await withCase('2', async (made) => {
      const day = dayFrom(new Date().toISOString().slice(0, 10), -200);
      await earlierEncounter(made.patient, 'fill', day, [
        ['weight', WEIGHT, 62],
        ['temperature', TEMPERATURE, 36.6],
      ]);
      await openForm(page, made.patient, 'fill');
      await expect(mark(page, 'weight')).toHaveText(`From last visit, ${written(day)}`);
      await expect(input(page, 'temperature')).toHaveValue('');
      await expect(mark(page, 'temperature')).toHaveCount(0);
      await expect(row(page, 'temperature').locator('[data-o4-last-value]')).toContainText('36.6');
      await picture(page, 'S5-36-too-old');
    });
  },
);

test(
  titled(
    's5-browser-19f-edit',
    'S5-19e, S5-19f: with no earlier visit the form opens empty, no mark; a saved encounter whose weight was left empty, with an earlier visit that has one, opened to edit: the weight is empty and nothing is marked (planted fault 25)',
  ),
  PIECE,
  async ({ page }) => {
    await haveForm('fill');
    await withCase('2', async (made) => {
      await openForm(page, made.patient, 'fill');
      await expect(input(page, 'weight')).toHaveValue('');
      await expect(page.locator('[data-o4-fill-mark], [data-o4-filled]')).toHaveCount(0);
      const day = dayFrom(new Date().toISOString().slice(0, 10), -30);
      await earlierEncounter(made.patient, 'fill', day, [['weight', WEIGHT, 62]]);
      await earlierEncounter(made.patient, 'fill', null, [['onset', ONSET, GRADUAL]]);
      await openNewestEncounter(page, made.patient);
      await expect(input(page, 'onset')).toHaveValue(GRADUAL);
      await expect(input(page, 'weight')).toHaveValue('');
      await expect(page.locator('[data-o4-fill-mark], [data-o4-filled]')).toHaveCount(0);
    });
  },
);

// ---- The corrections list, the page's two rows only (section 18a, item 2). The list itself,
// S5-23a to d, is checked by sitting 5H-C.

test(
  titled(
    's5-browser-23b-corrected',
    "S5 40: a form the site's corrections.json corrects opens, and its report names the correction applied: its id, what was there, what stands in its place, and why",
  ),
  PIECE,
  async ({ page }) => {
    const entry = CORRECTIONS.find((c) => c.id === '5E-applied');
    await haveForm('corrected');
    await withCase('2', async (made) => {
      await openForm(page, made.patient, 'corrected');
      await expect(row(page, 'onset')).toHaveCount(1);
      await action(page, 'showReport').click();
      await expectState(page, 'report');
      const said = page.locator('[data-o4-corrected="5E-applied"]');
      await expect(said).toHaveCount(1);
      await expect(said).toContainText('required');
      await expect(said).toContainText('Made-up outcome');
      await expect(said).toContainText(entry?.why ?? '-');
      await expect(page.locator('[data-o4-corrected]')).toHaveCount(1);
      await picture(page, 'S5-40-corrected');
    });
  },
);

test(
  titled(
    's5-browser-23c-held-reason',
    'S5 39: a form changed since its correction was written cannot be opened: the reason names the correction and says the text no longer matches; "nothing was recorded"; no question drawn, no write',
  ),
  PIECE,
  async ({ page }) => {
    await haveForm('correctionFailed');
    await withCase('2', async (made) => {
      const writes = countWrites(page);
      await openForm(page, made.patient, 'correctionFailed', 'cannotOpen');
      await expect(panel(page)).toContainText(/nothing (has been|was) recorded/i);
      await expect(drawn(page)).toHaveCount(0);
      const reason = page.locator('[data-o4-held-reason]');
      await expect(reason).toContainText('5E-failed');
      await expect(reason).toContainText(/no longer/i);
      await picture(page, 'S5-39-correction-failed');
      expect(writes.writes).toBe(0);
    });
  },
);
