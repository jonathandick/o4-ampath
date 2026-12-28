// A group inside a repeating group (docs/forms/nested-groups-finding.md, at the top of the
// repository, section 13, "For a checks sitting to write first", items 2 to 10). Item 1 is a line of
// nested-groups.check.ts; item 11 is the screen's (e2e/forms-screen) and item 12 the backend's
// (e2e/forms-backend). Written from that section, and not from the code of the state, the plan or the
// edit. Everyone and every answer is made up; the forms are made up but for item 10's four.
import { describe, expect, test } from 'vitest';
import {
  ANSWER_A,
  ANSWER_B,
  codedQuestion,
  forms,
  marks,
  numberQuestion as num,
  read,
  readFile,
  type FormModel,
  type Question,
} from '../support/forms.js';
import { byKey, questionAt } from '../../forms-count/support/answer.js';
import { ENC, NOW, engine, fourJson, rawIn, type Answers, type Held6 } from '../support/s6.js';
import {
  FP_GROUP,
  TB_PROPHY_GROUP,
  YES,
  differences7,
  edit7,
  fill7,
  groupOf,
  opened,
  openedAgain,
  plan7,
  planned7,
  seven,
  statesOf,
  without,
  type Json,
} from '../support/s7.js';
import { hiddenWhen, refusedWhen } from '../support/s8.js';
import { innerGroups, isNamed, lostOf, notHeldFor, placesOf, pathAt } from '../support/nested.js';
import {
  T,
  at,
  editOfSaved,
  expected,
  heldDeep,
  holdsAll,
  inShort,
  inner,
  outer,
  rowsOf,
  told,
  treesOf,
  type Edited,
  type Rows,
} from '../support/rows-in-rows.js';

const modelOf = (...questions: Json[]): FormModel => opened(seven(questions)).model;
const calculated = (id: string, rule: string): Json => {
  const q = num(id);
  const options = q['questionOptions'] as Json;
  return { ...q, questionOptions: { ...options, calculate: { calculateExpression: rule } } };
};
/** A question with a date of its own, less the rules that name questions these forms have not. */
const DATED = without(structuredClone(rawIn(fourJson, 'genexpertResult')), 'hide', 'validators');
const DETECTED = ((DATED['questionOptions'] as Json)['answers'] as { concept: string }[])[0]
  ?.concept as string;

/** Rows in rows: every number has the one concept, so that nothing but its place tells it apart. */
let rowsForm: FormModel | undefined;
const inRows = (): FormModel =>
  (rowsForm ??= modelOf(outer([num('direct'), inner([num('deep'), num('other')])])));
/** Two outer rows, the first with two inner rows, the second with one; `deep` is 30 in both. */
const SAVED: Answers = {
  'direct#0': 20,
  'deep#0#0': 30,
  'other#0#0': 40,
  'deep#0#1': 31,
  'direct#1': 21,
  'deep#1#0': 30,
  'other#1#0': 41,
};
const addressesOf = (model: FormModel, id: string, answers: Answers, rows?: Rows): string[] =>
  statesOf(fill7(model, [ENC, answers], told(rows)), id).map((x) => x.address);

// ---- Items 2 and 3: the address, the path, and where each is planned.

describe('rows in rows: the state and the plan', () => {
  test(
    'rows-in-rows-apart: the same question in two inner rows of two outer rows is four, each at the address of its own rows with its own answer; an answer changed in one is changed there alone',
    marks('rows-in-rows-apart'),
    () => {
      const given = { ...SAVED, 'deep#1#1': 32 };
      for (const rows of [undefined, rowsOf(given)]) {
        const w = fill7(inRows(), [ENC, given], told(rows));
        const said = (state = w): unknown[] => statesOf(state, 'deep').map((x) => [x.address, x.value]); // prettier-ignore
        expect(said()).toEqual([['deep#0#0', 30], ['deep#0#1', 31], ['deep#1#0', 30], ['deep#1#1', 32]]); // prettier-ignore
        expect(statesOf(w, 'deep')[3]).toMatchObject({ row: 1, outerRows: [1] });
        expect(statesOf(w, 'deep')[1]).toMatchObject({ row: 1, outerRows: [0] });
        expect(statesOf(w, 'inner').map((x) => x.address)).toEqual(['inner#0', 'inner#1']);
        const changed = fill7(inRows(), [w.answers, { 'deep#1#0': 39 }], told(rows));
        expect(said(changed)).toEqual([['deep#0#0', 30], ['deep#0#1', 31], ['deep#1#0', 39], ['deep#1#1', 32]]); // prettier-ignore
      }
    },
  );
  test(
    'rows-in-rows-told: an inner group’s rows are told for each outer row, `inner#0` and `inner#1`; one outer row’s are not another’s, and a bare `inner` says nothing',
    marks('rows-in-rows-told'),
    () => {
      const rows = { outer: [0, 1], 'inner#0': [0], 'inner#1': [0, 1, 2] };
      const four = ['deep#0#0', 'deep#1#0', 'deep#1#1', 'deep#1#2'];
      expect(addressesOf(inRows(), 'deep', {}, rows)).toEqual(four);
      expect(addressesOf(inRows(), 'deep', {}, { ...rows, inner: [0, 1, 2, 3] })).toEqual(four);
      expect(addressesOf(inRows(), 'deep', {}, { outer: [0, 1], inner: [5] })).toEqual(
        addressesOf(inRows(), 'deep', {}, { outer: [0, 1] }),
      );
    },
  );
  test(
    'rows-in-rows-plan: each inner row is a group that is a member of its own outer row’s group, at a path with both rows, the outer first; a row with nothing in it is not sent, and an outer row with nothing but an inner row is',
    marks('rows-in-rows-plan'),
    () => {
      const plan = planned7(fill7(inRows(), [ENC, SAVED, { 'direct#1': null }]));
      expect(treesOf(plan.observations)).toEqual(
        T(
          ['outer-0', T(['direct-0', 20], ['inner-0-0', T(['deep-0-0', 30], ['other-0-0', 40])], ['inner-0-1', T(['deep-0-1', 31])])], // prettier-ignore
          ['outer-1', T(['inner-1-0', T(['deep-1-0', 30], ['other-1-0', 41])])],
        ),
      );
      const [found] = placesOf(plan.observations, 'o4-forms-deep-0-1');
      expect(found?.observation).toMatchObject({ row: 1, outerRows: [0], value: 31 });
      expect(found?.inside).toMatchObject([
        { path: 'o4-forms-outer-0', row: 0, concept: FP_GROUP, kind: 'group' },
        { path: 'o4-forms-inner-0-1', row: 1, outerRows: [0], concept: TB_PROPHY_GROUP, kind: 'group' }, // prettier-ignore
      ]);
      const empties = { outer: [0, 1, 2], 'inner#0': [0, 1, 2], 'inner#1': [0], 'inner#2': [0] };
      const drawn = planned7(fill7(inRows(), [ENC, SAVED, { 'direct#1': null }], told(empties)));
      expect(treesOf(drawn.observations)).toEqual(treesOf(plan.observations));
    },
  );
  test(
    'rows-in-rows-dated: an answer’s own date in an inner row stands at the answer’s address, goes with it, and is read back there',
    marks('rows-in-rows-dated'),
    () => {
      const model = modelOf(outer([num('direct'), inner([structuredClone(DATED), num('other')])]));
      const given = {
        'genexpertResult#0#0': DETECTED,
        'date_genexpertResult#0#0': '2026-12-20',
        'genexpertResult#1#0': DETECTED,
        'date_genexpertResult#1#0': '2026-12-19',
      };
      const w = fill7(model, [ENC, given]);
      const dates = statesOf(w, 'date_genexpertResult');
      expect(dates.map((x) => [x.address, x.value])).toEqual([['date_genexpertResult#0#0', '2026-12-20'], ['date_genexpertResult#1#0', '2026-12-19']]); // prettier-ignore
      const plan = planned7(w);
      for (const [o, date] of [
        [0, '2026-12-20'],
        [1, '2026-12-19'],
      ] as const)
        // prettier-ignore
        expect(
          placesOf(plan.observations, `o4-forms-genexpertResult-${String(o)}-0`)[0]?.observation,
        ).toMatchObject({ value: DETECTED, date });
      expect(openedAgain(model, heldDeep(plan))).toEqual({ ...ENC, ...given });
    },
  );
  test(
    'rows-in-rows-one-level: a form one level deep keeps its addresses and its paths to the letter, and says nothing of outer rows',
    marks('rows-in-rows-one-level'),
    () => {
      const model = modelOf(
        num('alone'),
        outer([num('direct'), structuredClone(DATED)]),
        inner([num('deep')], {}, 'group'),
      );
      const given = {
        alone: 50,
        'direct#0': 20,
        'direct#1': 21,
        'genexpertResult#1': DETECTED,
        'date_genexpertResult#1': '2026-12-20',
        deep: 30,
      };
      const w = fill7(model, [ENC, given], told({ outer: [0, 1] }));
      expect(w.state.questions.slice(3).map((x) => x.address)).toEqual([
        'alone',
        'outer',
        'direct#0',
        'genexpertResult#0',
        'date_genexpertResult#0',
        'direct#1',
        'genexpertResult#1',
        'date_genexpertResult#1',
        'inner',
        'deep',
      ]);
      const plan = planned7(w);
      expect(treesOf(plan.observations)).toEqual(
        T(
          ['alone', 50],
          ['outer-0', T(['direct-0', 20])],
          ['outer-1', T(['direct-1', 21], ['genexpertResult-1', DETECTED])],
          ['inner', T(['deep', 30])],
        ),
      );
      expect(JSON.stringify([w.state, plan])).not.toContain('outerRows');
      const held = heldDeep(plan);
      expect(openedAgain(model, held)).toEqual({ ...ENC, ...given });
      expect(edit7(model, held, [{}]).result).toEqual({ nothingChanged: true });
    },
  );
  test(
    'rows-in-rows-plain: a plain group in a repeating group: the form opens, and the group is one member of each row; saved, read back, and cleared in one row alone',
    marks('rows-in-rows-plain'),
    () => {
      const model = modelOf(outer([num('direct'), inner([num('deep'), num('other')], {}, 'group')])); // prettier-ignore
      const given = { 'direct#0': 20, 'deep#0': 30, 'other#0': 40, 'direct#1': 21, 'deep#1': 30 };
      const w = fill7(model, [ENC, given], told({ outer: [0, 1] }));
      expect(statesOf(w, 'deep').map((x) => x.address)).toEqual(['deep#0', 'deep#1']);
      expect(treesOf(planned7(w).observations)).toEqual(
        T(
          ['outer-0', T(['direct-0', 20], ['inner-0', T(['deep-0', 30], ['other-0', 40])])],
          ['outer-1', T(['direct-1', 21], ['inner-1', T(['deep-1', 30])])],
        ),
      );
      const { held, work, edit } = editOfSaved(model, given, { 'deep#1': null, 'deep#0': 33 });
      expect(inShort(edit)).toEqual(
        expected({ void: [at('deep-1'), at('inner-1')], replace: [[at('deep-0'), 33]] }),
      );
      holdsAll(model, work, held, edit);
    },
  );
});

// ---- Item 4: three deep.

describe('three deep stays held', () => {
  const KINDS = ['group', 'repeating'];
  const SHAPES = KINDS.flatMap((a) => KINDS.flatMap((b) => KINDS.map((c) => [a, b, c] as const)));
  const threeDeep = ([a, b, c]: readonly [string, string, string]): Json =>
    seven([
      num('alone'),
      outer(
        [
          num('direct'),
          inner(
            [
              num('deep'),
              groupOf('innermost', 'Made-up innermost group', FP_GROUP, [num('deepest')], c),
            ],
            {},
            b,
          ),
        ],
        a,
      ),
    ]);
  test(
    'rows-in-rows-three-deep: a group with two groups above it, plain or repeating at each level: the form is held, and the reason names the innermost group and no other',
    marks('rows-in-rows-three-deep'),
    () => {
      for (const kinds of SHAPES) {
        const { report } = read(threeDeep(kinds));
        const what = kinds.join(' > ');
        expect(report.held.map((f) => [f.cause, f.where.question]), what).toEqual([['H12', 'innermost']]); // prettier-ignore
        expect(report.held[0]?.what, what).toContain('Made-up innermost group');
      }
    },
  );
  test(
    'rows-in-rows-three-deep-silent: an answer given three deep all the same: a stop of the kind `notBuilt` names it, and nothing is planned without it',
    marks('rows-in-rows-three-deep-silent'),
    () => {
      for (const kinds of SHAPES) {
        const what = kinds.join(' > ');
        const { model } = read(threeDeep(kinds));
        if (!model) throw new Error(`${what}: the reader gives no model`);
        const repeats = kinds.filter((k) => k === 'repeating').length;
        const address = `deepest${'#0'.repeat(repeats)}`;
        const w = fill7(model, [ENC, { alone: 50, [address]: 30 }]);
        expect(w.answers[address], `${what}: the answer is dropped`).toBe(30);
        const r = plan7(w);
        if (r.planned) throw new Error(`${what}: planned, ${JSON.stringify(r.plan.observations)}`);
        expect(r.stops.map((s) => s.kind), what).toContain('notBuilt'); // prettier-ignore
        expect(isNamed(model, r.stops, address), JSON.stringify(r.stops)).toBe(true);
      }
    },
  );
});

// ---- Items 5 and 6: reading back, and the edit.

/**
 * One change to what is saved: what the edit holds, by identity, and that nothing else is touched;
 * then the edit is done as it is written, and what is held must be all that the answers say. Asked
 * without the rows, with the rows that are left, and with an emptied row still drawn.
 */
function edits(change: Answers, some: Partial<Edited>, model = inRows(), given = SAVED): void {
  const all = { ...given, ...change };
  const left = Object.fromEntries(Object.entries(all).filter(([, v]) => v !== null));
  for (const rows of [undefined, rowsOf(left), rowsOf(all)]) {
    const { held, work, edit } = editOfSaved(model, given, change, rows);
    expect(inShort(edit), JSON.stringify(rows)).toEqual(expected(some));
    holdsAll(model, work, held, edit);
  }
}
describe('rows in rows: read back, and edited', () => {
  test(
    'rows-in-rows-read-back: each answer is read back at the address of its own rows, the order of what is held aside; opened and not touched, nothing is sent',
    marks('rows-in-rows-read-back'),
    () => {
      const plan = planned7(fill7(inRows(), [ENC, SAVED]));
      const held = heldDeep(plan);
      expect(differences7(plan, held)).toEqual([]);
      for (const list of [held.observations, [...held.observations].reverse()]) {
        const some = { ...held, observations: list };
        expect(openedAgain(inRows(), some)).toEqual({ ...ENC, ...SAVED });
        for (const rows of [undefined, rowsOf(SAVED)])
          expect(edit7(inRows(), some, [{}], told(rows)).result).toEqual({ nothingChanged: true });
      }
    },
  );
  test(
    'rows-in-rows-changed: an answer changed in an inner row: changed by identity, in its inner row’s group and its outer row’s, and the same answer in the other outer row kept',
    marks('rows-in-rows-changed'),
    () => {
      edits({ 'deep#1#0': 35 }, { replace: [[at('deep-1-0'), 35]] });
      edits({ 'deep#0#1': 35 }, { replace: [[at('deep-0-1'), 35]] });
    },
  );
  test(
    'rows-in-rows-added: an answer added to a held inner row: put in that row’s held group, with its outer row’s above it',
    marks('rows-in-rows-added'),
    () => {
      edits({ 'other#0#1': 42 }, { add: [{ tree: ['other-0-1', 42], in: at('inner-0-1') }] });
    },
  );
  test(
    'rows-in-rows-inner-row-added: an inner row added to a held outer row: the group with its answers, put in that outer row’s held group',
    marks('rows-in-rows-inner-row-added'),
    () => {
      edits(
        { 'deep#1#1': 36, 'other#1#1': 46 },
        { add: [{ tree: ['inner-1-1', T(['deep-1-1', 36], ['other-1-1', 46])], in: at('outer-1') }] }, // prettier-ignore
      );
    },
  );
  test(
    'rows-in-rows-outer-row-added: an outer row added with two inner rows: one group with groups in it, whole; with an inner row alone, the same',
    marks('rows-in-rows-outer-row-added'),
    () => {
      edits(
        { 'direct#2': 22, 'deep#2#0': 37, 'deep#2#1': 38 },
        { add: [{ tree: ['outer-2', T(['direct-2', 22], ['inner-2-0', T(['deep-2-0', 37])], ['inner-2-1', T(['deep-2-1', 38])])], in: null }] }, // prettier-ignore
      );
      edits(
        { 'deep#2#0': 37 },
        { add: [{ tree: ['outer-2', T(['inner-2-0', T(['deep-2-0', 37])])], in: null }] },
      );
    },
  );
  test(
    'rows-in-rows-answer-cleared: an answer cleared in an inner row that holds another: struck out, and no other',
    marks('rows-in-rows-answer-cleared'),
    () => {
      edits({ 'deep#0#0': null }, { void: [at('deep-0-0')] });
      edits({ 'deep#1#0': null }, { void: [at('deep-1-0')] });
    },
  );
  test(
    'rows-in-rows-inner-row-removed: an inner row removed, or its last answer cleared: its group struck out with its answers, and the outer row and its other rows kept; the last thing in an outer row, the outer row goes too',
    marks('rows-in-rows-inner-row-removed'),
    () => {
      edits({ 'deep#0#1': null }, { void: [at('inner-0-1'), at('deep-0-1')] });
      edits(
        { 'deep#0#0': null, 'other#0#0': null },
        { void: [at('inner-0-0'), at('deep-0-0'), at('other-0-0')] },
      );
      edits(
        { 'deep#1#0': null },
        { void: [at('outer-1'), at('inner-1-0'), at('deep-1-0')] },
        inRows(),
        { 'direct#0': 20, 'deep#0#0': 30, 'deep#1#0': 30 },
      );
    },
  );
  test(
    'rows-in-rows-outer-row-removed: an outer row removed: its group struck out with every member, its inner rows and their answers named; the other outer row is kept, and not numbered again',
    marks('rows-in-rows-outer-row-removed'),
    () => {
      edits(
        { 'direct#0': null, 'deep#0#0': null, 'other#0#0': null, 'deep#0#1': null },
        { void: ['outer-0', 'direct-0', 'inner-0-0', 'deep-0-0', 'other-0-0', 'inner-0-1', 'deep-0-1'].map((p) => at(p)) }, // prettier-ignore
      );
    },
  );
  test(
    'rows-in-rows-hidden: the inner group hidden by its own outer row’s answer: each of that row’s inner rows struck out, and the other outer row’s kept',
    marks('rows-in-rows-hidden'),
    () => {
      const hides = hiddenWhen('isEmpty(direct) || direct < 15');
      const model = modelOf(outer([num('direct'), inner([num('deep'), num('other')], hides)]));
      edits(
        { 'direct#0': 12 },
        {
          replace: [[at('direct-0'), 12]],
          void: ['inner-0-0', 'deep-0-0', 'other-0-0', 'inner-0-1', 'deep-0-1'].map((p) => at(p)),
        },
        model,
      );
    },
  );
  test(
    'rows-in-rows-together: every kind of change in one edit: each is there, once, and nothing else is touched',
    marks('rows-in-rows-together'),
    () => {
      edits(
        { 'deep#0#0': 35, 'other#0#0': null, 'deep#0#1': null, 'other#0#2': 47, 'direct#1': null, 'other#1#0': 48, 'deep#3#0': 39 }, // prettier-ignore
        {
          replace: [[at('deep-0-0'), 35], [at('other-1-0'), 48]], // prettier-ignore
          void: ['other-0-0', 'inner-0-1', 'deep-0-1', 'direct-1'].map((p) => at(p)),
          add: [
            { tree: ['inner-0-2', T(['other-0-2', 47])], in: at('outer-0') },
            { tree: ['outer-3', T(['inner-3-0', T(['deep-3-0', 39])])], in: null },
          ],
        },
      );
    },
  );
  test(
    'rows-in-rows-same-answer: one answer given in two rows is two: cleared in the second outer row, or in the second inner row, that one is struck out and the other kept; so is one tick of two',
    marks('rows-in-rows-same-answer'),
    () => {
      const model = modelOf(
        outer([
          num('direct'),
          inner([num('deep'), num('other'), codedQuestion('ticks', 'multiCheckbox')]),
        ]),
      );
      const both = [ANSWER_A, ANSWER_B];
      const same = { 'deep#0#0': 30, 'ticks#0#0': both, 'deep#0#1': 30, 'ticks#0#1': both, 'deep#1#0': 30, 'ticks#1#0': both }; // prettier-ignore
      edits({ 'deep#1#0': null }, { void: [at('deep-1-0')] }, model, same);
      edits({ 'deep#0#1': null }, { void: [at('deep-0-1')] }, model, same);
      const tick = (value: string): string => {
        const held = heldDeep(planned7(fill7(model, [ENC, same])));
        const found = held.observations.find((o) => o.path === 'o4-forms-ticks-1-0' && o.value === value); // prettier-ignore
        return found?.uuid ?? 'not held';
      };
      edits({ 'ticks#1#0': [ANSWER_A] }, { void: [tick(ANSWER_B)] }, model, same);
      edits({ 'ticks#1#0': [ANSWER_B] }, { void: [tick(ANSWER_A)] }, model, same);
    },
  );
});

// ---- Items 7 and 8: rows that do not run on, and an observation in the wrong group.

/** Holds an observation in another group, or in none, as the server's record would say it. */
const moved =
  (...moves: [path: string, to: string | null][]) =>
  (held: Held6): void => {
    for (const [path, to] of moves) {
      const o = held.observations.find((x) => x.uuid === at(path));
      if (!o) throw new Error(`nothing is held at ${path}`);
      o.group = to === null ? null : at(to);
    }
    for (const g of held.observations)
      if (g.members) g.members = held.observations.filter((o) => o.group === g.uuid).map((o) => o.uuid); // prettier-ignore
  };
describe('rows in rows: the numbers of the rows, and a wrong group', () => {
  const GAPS: Answers = {
    'direct#0': 20,
    'deep#0#1': 31,
    'other#0#3': 43,
    'direct#2': 22,
    'deep#2#1': 31,
    'deep#2#3': 33,
  };
  const HELD_GAPS = T(
    ['outer-0', T(['direct-0', 20], ['inner-0-1', T(['deep-0-1', 31])], ['inner-0-3', T(['other-0-3', 43])])], // prettier-ignore
    ['outer-2', T(['direct-2', 22], ['inner-2-1', T(['deep-2-1', 31])], ['inner-2-3', T(['deep-2-3', 33])])], // prettier-ignore
  );
  test(
    'rows-in-rows-gaps: outer rows 0 and 2, inner rows 1 and 3: the state has those rows and no others; saved, read back and opened again at the same addresses, and nothing is sent; a row added takes no other’s place',
    marks('rows-in-rows-gaps'),
    () => {
      const rows = { outer: [0, 2], 'inner#0': [1, 3], 'inner#2': [1, 3] };
      expect(rowsOf(GAPS)).toEqual(rows);
      const four = ['deep#0#1', 'deep#0#3', 'deep#2#1', 'deep#2#3'];
      const drawn = fill7(inRows(), [ENC, GAPS], told(rows));
      expect(statesOf(drawn, 'deep').map((x) => x.address)).toEqual(four);
      expect(statesOf(drawn, 'direct').map((x) => x.address)).toEqual(['direct#0', 'direct#2']);
      for (const w of [drawn, fill7(inRows(), [ENC, GAPS])]) {
        const plan = planned7(w);
        expect(treesOf(plan.observations)).toEqual(HELD_GAPS);
        const held = heldDeep(plan);
        const again = openedAgain(inRows(), held);
        expect(again).toEqual({ ...ENC, ...GAPS });
        expect(edit7(inRows(), held, [{}], told(rowsOf(again))).result).toEqual({ nothingChanged: true }); // prettier-ignore
        expect(edit7(inRows(), held, [{}]).result).toEqual({ nothingChanged: true });
      }
      const more = { tree: ['inner-2-4', T(['deep-2-4', 34])] as [string, [string, number][]] };
      edits({ 'deep#2#4': 34 }, { add: [{ ...more, in: at('outer-2') }] }, inRows(), GAPS);
      edits({ 'deep#2#1': null }, { void: [at('inner-2-1'), at('deep-2-1')] }, inRows(), GAPS);
    },
  );
  test(
    'rows-in-rows-wrong-group: an answer held in another row’s group, in its outer row’s, or in none: it is not taken for the one wanted; it is struck out, and the answer is added in its own inner row',
    marks('rows-in-rows-wrong-group'),
    () => {
      const add = [{ tree: ['deep-1-0', 30] as [string, number], in: at('inner-1-0') }];
      for (const to of ['inner-0-0', 'inner-0-1', 'outer-1', 'outer-0', null])
        for (const rows of [undefined, rowsOf(SAVED)]) {
          const { held, work, edit } = editOfSaved(
            inRows(),
            SAVED,
            {},
            rows,
            moved(['deep-1-0', to]),
          );
          expect(differences7(planned7(work), held), String(to)).not.toEqual([]);
          expect(inShort(edit), String(to)).toEqual(expected({ void: [at('deep-1-0')], add }));
          holdsAll(inRows(), work, held, edit);
        }
      const swap = moved(['deep-0-0', 'inner-1-0'], ['deep-1-0', 'inner-0-0']);
      const swapped = editOfSaved(inRows(), SAVED, {}, undefined, swap);
      expect(inShort(swapped.edit)).toEqual(
        expected({ void: [at('deep-0-0'), at('deep-1-0')], add: [...add, { tree: ['deep-0-0', 30], in: at('inner-0-0') }] }), // prettier-ignore
      );
      holdsAll(inRows(), swapped.work, swapped.held, swapped.edit);
    },
  );
  test(
    'rows-in-rows-wrong-outer: a whole inner row held in the other outer row’s group, or in none: struck out with its answers, and added whole in its own; no answer in it is lost',
    marks('rows-in-rows-wrong-outer'),
    () => {
      for (const to of ['outer-0', null]) {
        const { held, work, edit } = editOfSaved(inRows(), SAVED, {}, undefined, moved(['inner-1-0', to])); // prettier-ignore
        holdsAll(inRows(), work, held, edit);
        expect(inShort(edit), String(to)).toEqual(
          expected({
            void: [at('inner-1-0'), at('deep-1-0'), at('other-1-0')],
            add: [{ tree: ['inner-1-0', T(['deep-1-0', 30], ['other-1-0', 41])], in: at('outer-1') }], // prettier-ignore
          }),
        );
      }
    },
  );
});

// ---- Item 9: what is required, and what a rule sees.

describe('rows in rows: what is asked, and what a rule sees', () => {
  test(
    'rows-in-rows-required: a required question in an inner row is refused in the row that lacks it, by its whole address, and not in the other outer row; answered there, the form is saved',
    marks('rows-in-rows-required'),
    () => {
      const model = modelOf(
        outer([num('direct'), inner([num('deep', { required: true }), num('other')])]),
      );
      const given = { 'direct#0': 20, 'deep#0#0': 30, 'direct#1': 21, 'other#1#0': 41 };
      const rows = rowsOf(given);
      const w = fill7(model, [ENC, given], told(rows));
      const refused = w.state.questions.filter((x) => x.refused.length > 0);
      expect(refused.map((x) => [x.address, x.refused.map((r) => r.kind)])).toEqual([['deep#1#0', ['required']]]); // prettier-ignore
      expect(w.state.canSave).toBe(false);
      const r = plan7(w);
      expect(r.planned ? 'planned' : r.stops.map((s) => s.address)).toEqual(['deep#1#0']);
      const answered = fill7(model, [w.answers, { 'deep#1#0': 31 }], told(rows));
      expect(answered.state.canSave).toBe(true);
      expect(treesOf(planned7(answered).observations)).toHaveLength(2);
    },
  );
  test(
    'rows-in-rows-required-group: a required inner group is met by one row with an answer, in each outer row: refused at the outer row that has none, and not at the other; not asked where it is hidden',
    marks('rows-in-rows-required-group'),
    () => {
      const hides = hiddenWhen('isEmpty(direct) || direct < 15');
      const asks = inner([num('deep'), num('other')], { required: true, ...hides });
      const model = modelOf(outer([num('direct'), asks]));
      const given = { 'direct#0': 20, 'deep#0#0': 30, 'direct#1': 21, 'direct#2': 12 };
      const rows = { outer: [0, 1, 2], 'inner#0': [0], 'inner#1': [0], 'inner#2': [0] };
      const w = fill7(model, [ENC, given], told(rows));
      const refused = w.state.questions.filter((x) => x.refused.length > 0);
      expect(refused.map((x) => x.address)).toEqual(['inner#1']);
      const answered = fill7(model, [w.answers, { 'other#1#0': 41 }], told(rows));
      expect(answered.state.questions.filter((x) => x.refused.length > 0)).toEqual([]);
      expect(answered.state.canSave).toBe(true);
    },
  );
  test(
    'rows-in-rows-rule-inside: a rule in an inner row reads the question beside it from its own row, and its outer row’s question as one answer: shown, refused and worked out so in each',
    marks('rows-in-rows-rule-inside'),
    () => {
      const model = modelOf(
        outer([
          num('direct'),
          inner([
            num('deep', refusedWhen('myValue < direct', 'Made-up: less than its outer row’s')),
            num('byBoth', hiddenWhen('isEmpty(direct) || direct < 25 || isEmpty(deep)')),
            calculated('sum', 'direct + deep'),
          ]),
        ]),
      );
      const given = { 'direct#0': 20, 'direct#1': 40, 'deep#0#0': 30, 'deep#1#1': 50, 'deep#1#2': 30 }; // prettier-ignore
      const rows = { outer: [0, 1], 'inner#0': [0], 'inner#1': [0, 1, 2] };
      const w = fill7(model, [ENC, given], told(rows));
      const by = (id: string, what: 'shown' | 'value'): unknown => Object.fromEntries(statesOf(w, id).map((x) => [x.address.slice(id.length), x[what]])); // prettier-ignore
      expect(by('sum', 'value')).toEqual({ '#0#0': 50, '#1#0': null, '#1#1': 90, '#1#2': 70 });
      expect(by('byBoth', 'shown')).toEqual({ '#0#0': false, '#1#0': false, '#1#1': true, '#1#2': true }); // prettier-ignore
      const refused = w.state.questions.filter((x) => x.refused.length > 0);
      expect(refused.map((x) => x.address)).toEqual(['deep#1#2']);
      const other = fill7(model, [w.answers, { 'direct#0': 26 }], told(rows));
      expect(statesOf(other, 'sum').map((x) => x.value)).toEqual([56, null, 90, 70]);
      expect(statesOf(other, 'byBoth').map((x) => x.shown)).toEqual([true, false, true, true]);
    },
  );
  test(
    'rows-in-rows-rule-outside: a rule in an outer row reads an inner question over that row’s own inner rows; one outside both groups, over every row',
    marks('rows-in-rows-rule-outside'),
    () => {
      const HAS_B = `arrayContains(pick, '${ANSWER_B}') ? 70 : 30`;
      const model = modelOf(
        outer([
          num('direct'),
          calculated('many', 'pick.length + 10'),
          calculated('hasB', HAS_B),
          inner([codedQuestion('pick'), num('other')]),
        ]),
        calculated('allMany', 'pick.length + 10'),
        calculated('allB', HAS_B),
      );
      const picks = { 'pick#0#0': ANSWER_A, 'pick#0#1': ANSWER_A, 'pick#1#0': ANSWER_B };
      const w = fill7(model, [ENC, { 'direct#0': 20, 'direct#1': 21, ...picks }]);
      const values = (id: string): unknown[] => statesOf(w, id).map((x) => x.value);
      expect({ many: values('many'), hasB: values('hasB') }).toEqual({ many: [12, 11], hasB: [30, 70] }); // prettier-ignore
      expect([...values('allMany'), ...values('allB')]).toEqual([13, 70]);
    },
  );
});

// ---- Item 10: AMPATH's four forms in use, with two illnesses in two rows.

describe('the four forms in use with rows in rows', () => {
  const FOUR = [
    'poc anc initial visit form v1.0.json',
    'poc anc return visit form v1.0.json',
    'poc pnc initial visit form v1.0.json',
    'poc pnc return visit form v1.1.json',
  ];
  const HYPERTENSION = 'a8986880-1350-11df-a1f1-0026b9348838';
  const DIABETES = 'a893436e-1350-11df-a1f1-0026b9348838';
  const SHOWS = { [HYPERTENSION]: 'hyperdetailed', [DIABETES]: 'diabetesdetailed' };
  const PAIRS = [[HYPERTENSION, DIABETES], [DIABETES, HYPERTENSION], [HYPERTENSION, HYPERTENSION]] as const; // prettier-ignore

  /** The encounter's date, provider and place, each at the first question of the form that asks it. */
  const encounterOf = (keys: Map<string, Question>): Answers =>
    Object.fromEntries(
      [
        ['encounterDatetime', ENC['encDate']],
        ['encounterProvider', ENC['encProvider']],
        ['encounterLocation', ENC['encLocation']],
      ].flatMap(([save, value]) => {
        const first = [...keys].find(([, q]) => q.save === save)?.[0];
        return first === undefined ? [] : [[first, value ?? null]];
      }),
    ) as Answers;
  test(
    'rows-in-rows-four-forms: two illnesses in two rows, each with two rows of drugs: each illness shows its own drugs, and every answer is planned in its own rows, read back there, and changed there alone; or the form is held and names the group',
    marks('rows-in-rows-four-forms'),
    () => {
      for (const file of FOUR) {
        const r = readFile(file);
        if (r.report.held.length > 0 || !r.model) {
          expect(notHeldFor(r), file).toBeNull();
          continue;
        }
        const { model } = r;
        const keys = byKey(model, forms as unknown as Parameters<typeof byKey>[1]);
        const groups = innerGroups(model);
        for (const pair of PAIRS) {
          const what = `${file}, ${pair.map((i) => SHOWS[i]).join(' and ')}`;
          const start: Answers = {
            ...encounterOf(keys),
            otherIllnesses: YES,
            'chronicIll#0': pair[0],
            'chronicIll#1': pair[1],
          };
          const rows: Rows = { illnessGroup: [0, 1] };
          for (const g of groups) for (const o of [0, 1]) rows[`${g.id}#${String(o)}`] = [0, 1];
          const begun = fill7(model, [start], told(rows));
          const shownOf = (id: string, o: number): boolean | undefined =>
            begun.state.questions.find((x) => x.address === `${id}#${String(o)}`)?.shown;
          const given: Answers = {};
          for (const [o, illness] of pair.entries()) {
            for (const g of groups)
              expect(shownOf(g.id, o), `${what}: ${g.id} in row ${String(o)}`).toBe(g.id === SHOWS[illness]); // prettier-ignore
            const group = groups.find((g) => g.id === SHOWS[illness]);
            for (const [n, q] of (group?.questions ?? []).entries())
              for (const i of [0, 1]) {
                const key = [...keys].find(([, x]) => x === q)?.[0] ?? '';
                const pick = q.answers[(2 * o + i + n) % q.answers.length]?.concept ?? '';
                given[`${key}#${String(o)}#${String(i)}`] = q.answers.length === 0 ? 10 + 2 * o + i : q.valueType === 'codedList' ? [pick] : pick; // prettier-ignore
              }
          }
          expect(Object.keys(given), what).toHaveLength(12);
          const work = fill7(model, [begun.answers, given], told(rows));
          expect(work.answers, what).toMatchObject(given);
          // What the form's other questions still ask for is not asked here.
          const alone = (w: typeof work): typeof work => ({
            ...w,
            state: {
              ...w.state,
              canSave: true,
              questions: w.state.questions.map((x) => (x.address in given ? x : { ...x, refused: [] })), // prettier-ignore
            },
          });
          const planned = plan7(alone(work));
          if (!planned.planned) throw new Error(`${what}: ${JSON.stringify(planned.stops)}`);
          for (const [address, value] of Object.entries(given)) {
            expect(lostOf(model, planned, address, value), `${what}: ${address}`).toBeNull();
            const [key, o, i] = address.split('#') as [string, string, string];
            const q = questionAt(keys, address);
            const group = groups.find((g) => q !== undefined && g.questions.includes(q));
            const [place] = placesOf(planned.plan.observations, pathAt(`${key}#${o}#${i}`));
            expect(place?.inside.map((g) => g.path), `${what}: ${address}`).toEqual([`o4-forms-illnessGroup-${o}`, `o4-forms-${group?.id ?? ''}-${o}-${i}`]); // prettier-ignore
          }
          const held = heldDeep(planned.plan);
          const enc = encounterOf(keys);
          expect(openedAgain(model, held, enc), `${what}: read back`).toMatchObject(given);
          // One answer of the second illness's second row changed, and nothing else touched.
          const [address = ''] =
            Object.entries(given).find(([a, v]) => a.endsWith('#1#1') && typeof v === 'number') ??
            [];
          const again = alone(
            fill7(model, [openedAgain(model, held, enc), { [address]: 19 }], told(rows)),
          );
          const result = engine.planEdit(model, again.state, again.answers, held, NOW);
          if (!('planned' in result) || !result.planned)
            throw new Error(`${what}: ${JSON.stringify(result)}`);
          expect(inShort(result.edit), `${what}: ${address}`).toEqual(
            expected({ replace: [[at(pathAt(address).replace('o4-forms-', '')), 19]] }),
          );
        }
      }
    },
  );
});
