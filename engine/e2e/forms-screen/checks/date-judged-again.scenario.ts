// A changed date or place has the server judge every number in a group again by the patient's age today
// (docs/forms/nested-groups-finding.md, at the top of the repository, section 20, part (1), way c;
// docs/forms/date-rejudges-trial.md; the project owner's decision of 28 December
// 2026): the confirmation names each number whose mark will be another, and the date can still
// be corrected. Written from those pages before it was built; the screen's code decides nothing here. The
// sentence is in ../support/refused-words.ts. Each check names the fault it is there to catch.
//
// Everything is made up. The child was 5 when the form was saved and is 6 now; the ranges are the test
// backend's own for a pulse at 5, held with the numbers, and at 6, fetched today.
import { expect, test, type Page } from '@playwright/test';
import { HELD_DAY, NEW_DAY, WARD, at, carries, confirmationSaid, group, heldNow, obs, openEdit, saved, sentEdits, setDate, stateIs, within } from '../support/refused.js'; // prettier-ignore
import { FRAGMENT, WORDS } from '../support/refused-words.js';
import { C, number, onePage, type Json } from '../support/made-up.js';
import { action } from '../support/s6.js';
import { PIECE, input, titled, typeInto } from '../support/screen.js';

const AT_FIVE = { lowCritical: 65, lowNormal: 81, hiNormal: 117, hiCritical: 131 };
const AT_SIX = { lowCritical: 59, lowNormal: 74, hiNormal: 111, hiCritical: 123 };
const RANGES = [
  { concept: C.pulse, ...AT_SIX },
  { concept: C.temperature, lowCritical: 35, lowNormal: 36, hiNormal: 37.5, hiCritical: 40 },
];
const LABEL = {
  alone: 'Pulse alone',
  sitting: 'Sitting pulse',
  low: 'Resting pulse',
  steady: 'Steady pulse',
  fast: 'Running pulse',
  fresh: 'Standing pulse',
  warm: 'Warmth',
  deep: 'Night pulse',
  again: 'Repeated pulse',
};
const pulse = (id: keyof typeof LABEL): Json => number(id, LABEL[id], {}, { concept: C.pulse });
const FORM = onePage('numbers judged again', [
  pulse('alone'),
  group('group', 'vitals', 'Vital signs', C.onset, [
    pulse('sitting'),
    pulse('low'),
    pulse('steady'),
    pulse('fast'),
    pulse('fresh'),
    number('warm', LABEL.warm, {}, { concept: C.temperature }),
    group('group', 'inner', 'At night', C.injury, [pulse('deep')]),
  ]),
  group('repeating', 'rows', 'Reading', C.mobility, [pulse('again')]),
]);

/** Those that will be marked otherwise: high at 6, normal at 6 and low at 5, and past the critical limit. */
const CROSSING = { sitting: 113, low: 78, fast: 125, deep: 114, again: 115 };
/** The same places, with values that have one mark at both ages. */
const STEADY = { sitting: 100, low: 90, fast: 101, deep: 102, again: 103 };
const NAMED = [
  WORDS.judgedAgain(LABEL.sitting, 113, 'normal', 'high'),
  WORDS.judgedAgain(LABEL.low, 78, 'low', 'normal'),
  WORDS.judgedAgain(LABEL.fast, 125, 'high', 'critically high'),
  WORDS.judgedAgain(LABEL.deep, 114, 'normal', 'high'),
  WORDS.judgedAgain(LABEL.again, 115, 'normal', 'high'),
];
/** What the form holds: every number but `fresh`, each with the range for a child of five but `warm`. */
function heldOf(values: typeof STEADY): Json[] {
  const held = (path: string, value: number): Json => obs(path, C.pulse, value, { range: AT_FIVE });
  const [inner = {}, ...atNight] = within('inner', C.injury, [held('deep', values.deep)]);
  return [
    held('alone', 113),
    ...within('vitals', C.onset, [
      held('sitting', values.sitting),
      held('low', values.low),
      held('steady', 100),
      held('fast', values.fast),
      // Held with no range of its own: today's range is what it is judged by already.
      obs('warm', C.temperature, 38),
      inner,
    ]),
    ...atNight,
    ...within('rows-0', C.mobility, [held('again-0', 100)]),
    ...within('rows-1', C.mobility, [held('again-1', values.again)]),
  ];
}
const childs = (values: typeof STEADY): Json & { uuid: string } => ({
  ...saved(),
  observations: heldOf(values),
});
async function openChild(page: Page, encounter: Json & { uuid: string }): Promise<void> {
  // Five on the form's day, 18 December 2026, and six on the day the page has, the 22nd.
  const child = { gender: 'male', birthDate: '2020-12-20' };
  await openEdit(page, encounter, { judgesAgain: true }, { patient: child, formText: FORM, ranges: RANGES }); // prettier-ignore
}
/** "Save changes", and what the confirmation, which must come, says. */
async function confirmation(page: Page): Promise<string> {
  await action(page, 'save').click();
  await stateIs(page, 'confirmDateOrLocation');
  return confirmationSaid(page);
}
/** These sentences are there, and no other of their kind. */
function namesOnly(words: string, sentences: string[]): void {
  for (const each of sentences) expect(words).toContain(each);
  expect(words.split(FRAGMENT.judgedAgain)).toHaveLength(sentences.length + 1);
}
const alertOf = (page: Page, question: string): Promise<string | null> =>
  page.evaluate((id) => {
    const box = document.getElementById(`o4q-${id}`);
    return box?.closest('[data-o4-alert]')?.getAttribute('data-o4-alert') ?? null;
  }, question);

const FIELDS = [
  ['date', 'the date', (page: Page): Promise<unknown> => setDate(page), { instant: at(NEW_DAY) }],
  ['location', 'the place', (page: Page): Promise<unknown> => input(page, 'encLocation').selectOption(WARD), { instant: at(HELD_DAY), location: WARD }], // prettier-ignore
] as const;
for (const [field, what, change, holds] of FIELDS)
  test(
    titled(
      field === 'date' ? 'judged-again-date' : 'judged-again-place',
      `section 20, part (1), points 1 to 4: ${what} changed and nothing else, on a form whose numbers were judged at 5, the child now 6: before it is confirmed each number in a group whose mark will be another is named with its value, the mark it has and the mark it will get: in a group, in a group inside it and in a row; not the one whose mark stays though its range changes, not the one held with no range of its own, and not the one outside any group; ${what} can still be corrected, and when the form is next opened the alerts are by the range now held. The faults: ${what} is changed and nothing is said; every number in a group is named, or one that the server leaves as it was; or the change is stopped`,
    ),
    PIECE,
    async ({ page }) => {
      await openChild(page, childs(CROSSING));
      expect(await alertOf(page, 'sitting')).toBeNull();
      await change(page);
      namesOnly(await confirmation(page), NAMED);
      expect(await sentEdits(page)).toEqual([]);
      await action(page, 'confirm').click();
      await stateIs(page, 'editSaved');
      expect((await sentEdits(page)).map(carries)).toEqual([[field]]);
      expect(await heldNow(page)).toMatchObject(holds);
      // The panel closes itself after a save: the form as it is next opened.
      const next = await page.context().newPage();
      await openChild(next, { ...(await heldNow(page)), uuid: saved().uuid });
      expect(await alertOf(next, 'sitting')).toBe('normal');
      expect(await alertOf(next, 'low')).toBeNull();
      expect(await alertOf(next, 'alone')).toBeNull();
    },
  );
test(
  titled(
    'judged-again-changed',
    'section 20, part (1), point 1: the date changed with a number in a group changed, another taken away and a new one given: the first is judged by its new value; the one taken away and the new one are not named, for the one is gone and the other is judged by today’s range already. The faults: the value held before is judged; or a number is named that the server does not judge again',
  ),
  PIECE,
  async ({ page }) => {
    await openChild(page, childs({ ...STEADY, low: 78 }));
    await typeInto(page, 'sitting', '114');
    await typeInto(page, 'low', '');
    await typeInto(page, 'fresh', '113');
    await setDate(page);
    namesOnly(await confirmation(page), [WORDS.judgedAgain(LABEL.sitting, 114, 'normal', 'high')]);
    await action(page, 'confirm').click();
    await stateIs(page, 'editSaved');
  },
);
test(
  titled(
    'judged-again-none',
    'section 20, part (1), points 2 and 4: the date changed where no number in a group will have another mark, though every range changes: nothing is said of it, and the date is corrected. The fault: every date change on a form with numbers in groups is warned of. Green before the warning is built, when nothing is ever said, and after',
  ),
  PIECE,
  async ({ page }) => {
    await openChild(page, childs(STEADY));
    await setDate(page);
    namesOnly(await confirmation(page), []);
    await action(page, 'confirm').click();
    await stateIs(page, 'editSaved');
    expect((await heldNow(page))['instant']).toBe(at(NEW_DAY));
  },
);

// Two details the project owner settled: how the five marks are written, and that a number changed in
// the same save is judged by its new value. The sentences with a critical mark are written out whole,
// so that the words of the marks are held here and not only passed through.
const CRITICAL = [
  [
    'judged-again-critically-low',
    'critically low',
    { ...STEADY, low: 62 },
    "Resting pulse 62, critically low, will be marked low: the server judges it again by the patient's age today",
  ],
  [
    'judged-again-critically-high',
    'critically high',
    { ...STEADY, fast: 125 },
    "Running pulse 125, high, will be marked critically high: the server judges it again by the patient's age today",
  ],
] as const;
for (const [id, mark, values, sentence] of CRITICAL)
  test(
    titled(
      id,
      `section 20, part (1): a number whose mark at one of the two ages is ${mark}: the mark is written “${mark}”. The fault: it is written in other words`,
    ),
    PIECE,
    async ({ page }) => {
      await openChild(page, childs(values));
      await setDate(page);
      namesOnly(await confirmation(page), [sentence]);
    },
  );
test(
  titled(
    'judged-again-unchanged',
    'section 20, part (1): the date changed and a number left as it was, normal at 5 and high at 6: it is named. The fault: only numbers changed in the same save are named',
  ),
  PIECE,
  async ({ page }) => {
    await openChild(page, childs({ ...STEADY, sitting: 113 }));
    await setDate(page);
    namesOnly(await confirmation(page), [WORDS.judgedAgain(LABEL.sitting, 113, 'normal', 'high')]);
  },
);
test(
  titled(
    'judged-again-changed-same-mark',
    'section 20, part (1): the date changed and, in the same save, a pulse changed from 113 to 118, high at 5 and at 6: nothing is said of it, though the value held before would have had another mark. The faults: the value held before is judged; or a mark that changes with the value is said to change with the date',
  ),
  PIECE,
  async ({ page }) => {
    await openChild(page, childs({ ...STEADY, sitting: 113 }));
    await typeInto(page, 'sitting', '118');
    await setDate(page);
    const words = await confirmation(page);
    expect(words).toContain(`${LABEL.sitting}, 113 to 118`);
    namesOnly(words, []);
  },
);
test(
  titled(
    'judged-again-changed-other-mark',
    'section 20, part (1): the date changed and, in the same save, a pulse changed from 100, normal at both ages, to 113, normal at 5 and high at 6: it is named, with the new value. The faults: a changed number is never named; or it is named with the value held before',
  ),
  PIECE,
  async ({ page }) => {
    await openChild(page, childs(STEADY));
    await typeInto(page, 'sitting', '113');
    await setDate(page);
    namesOnly(await confirmation(page), [WORDS.judgedAgain(LABEL.sitting, 113, 'normal', 'high')]);
  },
);
