// A group inside a group (docs/forms/nested-groups-finding.md, at the top of the repository, section
// 5, the checks sitting, items 2, 3 and 5): three made-up forms, one for each shape, and the hold.
// Written from that page and from the names the core exports; the engine's code was not read.
// Everyone and every answer is made up.
//
// The made-up forms' checks wait for slices A and B. The hold's checks wait for the hold, and hold
// after the slices too: a form with the shape does not open and the reason names the inner group, or
// it opens and every answer is saved where the form writes it. They go by a form's shape and not by the
// site's list (forms/forms.json). One check reads that list: `nested-site-list`.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import {
  marks,
  numberQuestion,
  read,
  readFile,
  repoRoot,
  type FormModel,
} from '../support/forms.js';
import type { HeldEncounter, HeldObservation, PlannedObservation } from '../support/save.js';
import { ENC, held6, type Answers, type Held6, type Plan6, type Work } from '../support/s6.js';
import {
  FP_GROUP,
  TB_PROPHY_GROUP,
  differences7,
  edit7,
  fill7,
  groupOf,
  openedAgain,
  plan7,
  planned7,
  seven,
  statesOf,
  type Json,
} from '../support/s7.js';
import { hiddenWhen } from '../support/s8.js';
import { PAEDIATRIC_RETURN, isNamed, lostOf, notHeldFor, pathAt, walk } from '../support/nested.js';

const { forms: notShown } = JSON.parse(
  readFileSync(path.join(import.meta.dirname, '..', 'not-shown.json'), 'utf8'),
) as { forms: Record<string, Record<string, string>> };

const num = numberQuestion;
const inner = (rendering: string, extra: Json = {}): Json => ({
  ...groupOf(
    'inner',
    'Made-up inner group',
    TB_PROPHY_GROUP,
    [num('deep'), num('other')],
    rendering,
  ),
  ...extra,
});
const outer = (rendering: string, questions: Json[]): Json =>
  groupOf('outer', 'Made-up outer group', FP_GROUP, questions, rendering);
const PLAIN_IN_PLAIN = seven([outer('group', [num('direct'), inner('group')])]);
const ROWS_IN_PLAIN = seven([outer('group', [num('direct'), inner('repeating')])]);
const ROWS_IN_ROWS = seven([outer('repeating', [num('direct'), inner('repeating')])]);

/** The model of a form, held or not: a held form's model is given too, and is planned from here. */
function modelOf(form: Json): FormModel {
  const { model } = read(form);
  if (!model) throw new Error('the reader gives no model');
  return model;
}
/** Read, and open: as the engine must open the shape once its saving is built. */
function openedOf(form: Json): FormModel {
  const r = read(form);
  expect(r.report.held, 'the form does not open').toEqual([]);
  return modelOf(form);
}

/** An observation by what it says: a value, or a group's concept and its members in any order. */
type Said = number | string | null | { group: string; members: Said[] };
const inOrder = (list: Said[]): Said[] =>
  [...list].sort((a, b) => (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1));
const saidOf = (o: PlannedObservation): Said =>
  o.kind === 'group'
    ? { group: o.concept, members: inOrder((o.members ?? []).map(saidOf)) }
    : o.value;
const sent = (w: Work): Said[] => inOrder(planned7(w).observations.map(saidOf));
const OUTER = (...members: Said[]): Said => ({ group: FP_GROUP, members: inOrder(members) });
const INNER = (...members: Said[]): Said => ({ group: TB_PROPHY_GROUP, members: inOrder(members) });

/** The answers a state shows and holds, by address. */
const heldIn = (w: Work, id: string): unknown[] => statesOf(w, id).map((x) => [x.shown, x.value]);

/**
 * A group in rows, in rows: two outer rows, 20 and 21, and one row begun in what each holds. The
 * address of a row inside a row is not decided (the page, section 5, slice B), so it is not written
 * here: it is asked of the state, which must give the inner question a place of its own in each outer
 * row, in the outer rows' order. That a row is there is told as it is today, by the group's key
 * (`rows`): if slice B's design tells it otherwise, this is the one place to say so.
 */
const BEGUN = { facts: { rows: { outer: [0, 1], inner: [0], 'inner#0': [0], 'inner#1': [0] } } };
function twoOuterRows(model: FormModel): { begun: Answers; deep: [string, string] } {
  const begun = { ...ENC, 'direct#0': 20, 'direct#1': 21 };
  const state = fill7(model, [begun], BEGUN);
  const places = [...new Set(statesOf(state, 'deep').map((x) => x.address))];
  expect(places, 'an inner row of its own for each outer row').toHaveLength(2);
  return { begun, deep: places as [string, string] };
}

// ---- What each shape must do: shown, answered, and in the plan as a group that is a group's member.

const SAVED: Record<string, { form: Json; truly: (model: FormModel) => void }> = {
  'a plain group in a plain group': {
    form: PLAIN_IN_PLAIN,
    truly: (model) => {
      const w = fill7(model, [ENC, { direct: 20, deep: 30, other: 40 }]);
      expect(heldIn(w, 'deep')).toEqual([[true, 30]]);
      expect(sent(w)).toEqual([OUTER(20, INNER(30, 40))]);
    },
  },
  'a repeating group in a plain group': {
    form: ROWS_IN_PLAIN,
    truly: (model) => {
      const w = fill7(model, [ENC, { direct: 20, 'deep#0': 30, 'other#0': 40, 'deep#1': 31 }]);
      expect(heldIn(w, 'deep')).toEqual([[true, 30], [true, 31]]); // prettier-ignore
      expect(sent(w)).toEqual([OUTER(20, INNER(30, 40), INNER(31))]);
    },
  },
  'a repeating group in a repeating group': {
    form: ROWS_IN_ROWS,
    truly: (model) => {
      const { begun, deep } = twoOuterRows(model);
      const w = fill7(model, [begun, { [deep[0]]: 30, [deep[1]]: 31 }], BEGUN);
      expect(heldIn(w, 'deep')).toEqual([[true, 30], [true, 31]]); // prettier-ignore
      expect(sent(w)).toEqual(inOrder([OUTER(20, INNER(30)), OUTER(21, INNER(31))]));
    },
  },
};
const shape = (what: string): { form: Json; truly: (model: FormModel) => void } => {
  const found = SAVED[what];
  if (!found) throw new Error(`no made-up form for ${what}`);
  return found;
};
const saves = (what: string) => (): void => {
  const { form, truly } = shape(what);
  truly(openedOf(form));
};

/** What the server would hold for a plan, to any depth: `held6` holds a group's members one deep. */
function heldDeep(plan: Plan6): Held6 {
  const observations: HeldObservation[] = [];
  const add = (list: PlannedObservation[], group: string | null): string[] =>
    list.map((o) => {
      const uuid = `7e000000-0000-4000-8000-${String(observations.length).padStart(12, '0')}`;
      const { path: at, concept, value } = o;
      const row: HeldObservation = { uuid, namespace: 'o4-forms', path: at, concept, value, group };
      observations.push(row);
      const members = add(o.members ?? [], uuid);
      if (o.kind === 'group') row.members = members;
      return uuid;
    });
  add(plan.observations, null);
  return { ...(held6(plan) as HeldEncounter), observations };
}
/** Saved with `given`, opened again as saved, then `cleared`: struck out in the record, and no other. */
function clearedInTheRecord(form: Json, given: Answers, cleared: string): void {
  const model = openedOf(form);
  const plan = planned7(fill7(model, [ENC, given]));
  const held = heldDeep(plan);
  expect(differences7(plan, held)).toEqual([]);
  expect(openedAgain(model, held)).toMatchObject(given);
  const { result } = edit7(model, held, [{ [cleared]: null }]);
  if (!('planned' in result) || !result.planned) throw new Error(JSON.stringify(result));
  const struck = JSON.stringify(result.edit.void);
  for (const o of held.observations.filter((x) => x.value !== null))
    expect(struck.includes(o.uuid), o.path ?? '').toBe(o.path === pathAt(cleared));
}

describe('a group inside a group is saved as a group that is a member of a group', () => {
  test(
    'nested-plain-in-plain: a plain group in a plain group: shown, answered, and in the plan',
    marks('nested-plain-in-plain'),
    saves('a plain group in a plain group'),
  );
  test(
    'nested-rows-in-plain: a repeating group in a plain group: shown, answered, and each row in the plan',
    marks('nested-rows-in-plain'),
    saves('a repeating group in a plain group'),
  );
  test(
    'nested-rows-in-rows: a repeating group in a repeating group: two outer rows, each with its own inner row in the state and in the plan',
    marks('nested-rows-in-rows'),
    saves('a repeating group in a repeating group'),
  );
  test(
    'nested-rows-in-rows-rule: an inner group that a rule shows by its own outer row’s answer is shown in that row and not in the other',
    marks('nested-rows-in-rows-rule'),
    () => {
      const ruled = inner('repeating', hiddenWhen('isEmpty(direct) || direct < 30'));
      for (const [first, second] of [
        [20, 40],
        [40, 20],
      ] as const) {
        // prettier-ignore
        const model = openedOf(seven([outer('repeating', [num('direct'), ruled])]));
        const w = fill7(model, [{ ...ENC, 'direct#0': first, 'direct#1': second }], BEGUN);
        const shown = statesOf(w, 'deep').filter((x) => x.shown);
        expect(shown, 'shown in one outer row').toHaveLength(1);
        const answered = fill7(model, [w.answers, { [shown[0]?.address ?? '']: 30 }], BEGUN);
        expect(sent(answered)).toEqual(inOrder([OUTER(20), OUTER(40, INNER(30))]));
      }
    },
  );
  test(
    'nested-plain-in-plain-cleared: an answer in the inner group cleared is gone from the plan and the rest stays; both cleared, the inner group is gone; saved first, it is struck out',
    marks('nested-plain-in-plain-cleared'),
    () => {
      const model = openedOf(PLAIN_IN_PLAIN);
      const given = { direct: 20, deep: 30, other: 40 };
      expect(sent(fill7(model, [ENC, given]))).toEqual([OUTER(20, INNER(30, 40))]);
      expect(sent(fill7(model, [ENC, given, { deep: null }]))).toEqual([OUTER(20, INNER(40))]);
      const none = fill7(model, [ENC, given, { deep: null, other: null }]);
      expect(sent(none)).toEqual([OUTER(20)]);
      clearedInTheRecord(PLAIN_IN_PLAIN, given, 'deep');
    },
  );
  test(
    'nested-one-deep-cleared: the same going through the record, on a group with no group in it: struck out where it is cleared, and nowhere else',
    marks('nested-one-deep-cleared'),
    () => {
      const form = seven([outer('group', [num('direct'), num('deep')])]);
      clearedInTheRecord(form, { direct: 20, deep: 30 }, 'deep');
    },
  );
  test(
    'nested-rows-in-plain-cleared: an inner row’s only answer cleared, the row is gone from the plan and the other stays; saved first, it is struck out',
    marks('nested-rows-in-plain-cleared'),
    () => {
      const model = openedOf(ROWS_IN_PLAIN);
      const given = { direct: 20, 'deep#0': 30, 'deep#1': 31 };
      expect(sent(fill7(model, [ENC, given]))).toEqual([OUTER(20, INNER(30), INNER(31))]);
      expect(sent(fill7(model, [ENC, given, { 'deep#0': null }]))).toEqual([OUTER(20, INNER(31))]);
      clearedInTheRecord(ROWS_IN_PLAIN, given, 'deep#0');
    },
  );
  test(
    'nested-rows-in-rows-cleared: an inner answer cleared in one outer row is gone there, and the other outer row keeps its own',
    marks('nested-rows-in-rows-cleared'),
    () => {
      const model = openedOf(ROWS_IN_ROWS);
      const { begun, deep } = twoOuterRows(model);
      const w = fill7(model, [begun, { [deep[0]]: 30, [deep[1]]: 31 }, { [deep[0]]: null }], BEGUN);
      expect(sent(w)).toEqual(inOrder([OUTER(20), OUTER(21, INNER(31))]));
    },
  );
});

describe('the hold: a form whose answers would not all be saved does not open', () => {
  const heldOrSaved = (what: string) => (): void => {
    const { form, truly } = shape(what);
    const r = read(form);
    if (r.report.held.length === 0) truly(modelOf(form));
    else expect(notHeldFor(r)).toBeNull();
  };
  test(
    'nested-hold-plain-in-plain: a plain group in a plain group: the form is held and the reason names the inner group, or all of it is saved',
    marks('nested-hold-plain-in-plain'),
    heldOrSaved('a plain group in a plain group'),
  );
  test(
    'nested-hold-rows-in-plain: a repeating group in a plain group: the same',
    marks('nested-hold-rows-in-plain'),
    heldOrSaved('a repeating group in a plain group'),
  );
  test(
    'nested-hold-rows-in-rows: a repeating group in a repeating group: the same',
    marks('nested-hold-rows-in-rows'),
    heldOrSaved('a repeating group in a repeating group'),
  );
  test(
    'nested-site-list: paediatric return v2.1 is off the site’s list until it opens and loses nothing',
    marks('nested-site-list'),
    () => {
      // forms/forms.json at the top of the repository: the project owner's answer of 27 Dec 2026.
      const list = JSON.parse(readFileSync(path.join(repoRoot, '../forms/forms.json'), 'utf8')) as {
        forms: Record<string, { file: string }>;
      };
      const files = Object.values(list.forms).map((f) => f.file);
      expect(files.length).toBeGreaterThan(0);
      if (!files.includes(PAEDIATRIC_RETURN)) return;
      const { model, report } = readFile(PAEDIATRIC_RETURN);
      expect(report.held, 'on the site’s list, and it does not open').toEqual([]);
      if (!model) throw new Error('the reader gives no model');
      expect(walk(model, Object.keys(notShown[PAEDIATRIC_RETURN] ?? {})).lost).toEqual([]);
    },
  );
  test(
    'nested-hold-no-other: groups side by side, plain and repeating, are no group inside a group, and the form opens',
    marks('nested-hold-no-other'),
    () => {
      const beside = seven([outer('group', [num('direct')]), inner('repeating'), num('alone')]);
      expect(read(beside).report.held).toEqual([]);
      const w = fill7(modelOf(beside), [ENC, { direct: 20, 'deep#0': 30, alone: 50 }]);
      expect(sent(w)).toEqual(inOrder([OUTER(20), INNER(30), 50]));
    },
  );
  test(
    'nested-plan-never-silent: of each shape, held or not, a plan that is made has every answer shown and given; else a stop names what is left out',
    marks('nested-plan-never-silent'),
    () => {
      for (const [what, { form }] of Object.entries(SAVED)) {
        const model = modelOf(form);
        const rows = what.endsWith('in a repeating group') ? ['#0', '#1'] : [''];
        const direct = Object.fromEntries(rows.map((r, i) => [`direct${r}`, 20 + i]));
        const how = what.startsWith('a repeating') ? BEGUN : {};
        const begun = fill7(model, [ENC, direct], how);
        const deep = Object.fromEntries(statesOf(begun, 'deep').map((x, i) => [x.address, 30 + i]));
        expect(Object.keys(deep).length, what).toBeGreaterThan(0);
        const w = fill7(model, [begun.answers, deep], how);
        const plan = plan7(w);
        for (const [address, value] of Object.entries({ ...direct, ...deep })) {
          const at = w.state.questions.find((x) => x.address === address);
          expect([at?.shown, at?.value], `${what}, ${address}`).toEqual([true, value]);
          if (plan.planned || address in deep)
            expect(lostOf(model, plan, address, value), `${what}, ${address}`).toBeNull();
        }
      }
    },
  );
  test(
    'nested-edit-never-silent: a saved form opened to edit and an answer given in the inner group: it is in the edit, or a stop names it',
    marks('nested-edit-never-silent'),
    () => {
      const saved = planned7(
        fill7(openedOf(seven([outer('group', [num('direct')])])), [ENC, { direct: 20 }]),
      );
      for (const what of ['a plain group in a plain group', 'a repeating group in a plain group']) {
        const model = modelOf(shape(what).form);
        const address = what.startsWith('a plain') ? 'deep' : 'deep#0';
        const { work, result } = edit7(model, held6(saved), [{ [address]: 30 }]);
        expect(work.answers[address], what).toBe(30);
        if ('planned' in result && !result.planned)
          expect(isNamed(model, result.stops, address), JSON.stringify(result.stops)).toBe(true);
        else expect(JSON.stringify(result), what).toContain(pathAt(address));
      }
    },
  );
});

describe('the features file', () => {
  test(
    'nested-features-rows: a group inside a group, a holder and a date with a time each have a row, beside the counted 98, and every check a row names is written in this folder or the screen’s',
    marks('nested-features-rows'),
    () => {
      const { shapes, denominator } = JSON.parse(
        readFileSync(path.join(import.meta.dirname, '..', 'features.json'), 'utf8'),
      ) as {
        denominator: number;
        shapes: { rows: { id: string; capability: string; checks: string[] }[] };
      };
      expect(denominator).toBe(98);
      expect(shapes.rows.map((r) => r.id)).toEqual(['N001', 'N002', 'N003']);
      const written = [import.meta.dirname, path.join(repoRoot, 'e2e/forms-screen/checks')]
        .flatMap((dir) => readdirSync(dir).map((name) => path.join(dir, name)))
        .map((file) => readFileSync(file, 'utf8'))
        .join('\n');
      for (const row of shapes.rows) {
        expect(row.capability).not.toBe('');
        expect(row.checks.length, row.id).toBeGreaterThan(0);
        for (const id of row.checks)
          expect(written.includes(`'${id}'`), `${row.id} names ${id}`).toBe(true);
      }
    },
  );
});
