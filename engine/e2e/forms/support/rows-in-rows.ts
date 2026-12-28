// What the checks of a group inside a repeating group need (docs/forms/nested-groups-finding.md, at
// the top of the repository, section 13). Written from that section and from the names the core
// exports; the code of the state, the plan and the edit was not read. Every answer is made up.
//
// `applied` is the checks' own server: it does to a held encounter exactly what an edit names, and
// nothing else. What it then holds is compared with a plan of the same answers made afresh, so an
// answer that an edit leaves out, strikes out or puts in another row, without a word, is found.
import { expect } from 'vitest';
import type { FormModel } from './forms.js';
import type { HeldEncounter, HeldObservation, PlannedObservation } from './save.js';
import type { Value } from './state.js';
import { ENC, held6, type Answers, type Edit6, type Held6, type Plan6, type Work } from './s6.js';
import {
  FP_GROUP,
  TB_PROPHY_GROUP,
  differences7,
  edit7,
  fill7,
  groupOf,
  openedAgain,
  planned7,
  type Json,
} from './s7.js';
import { parted } from './nested.js';

// ---- The made-up groups, and which rows there are.

export const outer = (questions: Json[], rendering = 'repeating'): Json =>
  groupOf('outer', 'Made-up outer group', FP_GROUP, questions, rendering);
export const inner = (questions: Json[], extra: Json = {}, rendering = 'repeating'): Json => ({
  ...groupOf('inner', 'Made-up inner group', TB_PROPHY_GROUP, questions, rendering),
  ...extra,
});
export type Rows = Record<string, number[]>;
export const told = (rows?: Rows): { facts?: Record<string, unknown> } =>
  rows ? { facts: { rows } } : {};
/** The rows the answers' addresses name, told as section 13 has the screen tell them. */
export function rowsOf(answers: Answers): Rows {
  const rows: Record<string, Set<number>> = { outer: new Set() };
  const add = (key: string, row: number): unknown => (rows[key] ??= new Set()).add(row);
  for (const address of Object.keys(answers)) {
    const [, [o, i]] = parted(address);
    if (o === undefined) continue;
    add('outer', o);
    if (i !== undefined) add(`inner#${String(o)}`, i);
  }
  for (const o of rows['outer'] ?? []) rows[`inner#${String(o)}`] ??= new Set();
  const inOrder = (set: Set<number>): number[] => [...set].sort((a, b) => a - b);
  return Object.fromEntries(Object.entries(rows).map(([key, set]) => [key, inOrder(set)]));
}

// ---- A plan, and what is held, each by path.

/** An observation by its path: its value, or for a group what it holds. The order is not asked. */
export type Tree = [path: string, holds: Value | Tree[]];
const sorted = <T>(list: T[]): T[] =>
  [...list].sort((a, b) => (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1));
const treeOf = (o: PlannedObservation): Tree => [
  o.path.replace(/^o4-forms-/, ''),
  o.kind === 'group' ? sorted((o.members ?? []).map(treeOf)) : o.value,
];
export const treesOf = (list: PlannedObservation[]): Tree[] => sorted(list.map(treeOf));
export const T = (...trees: Tree[]): Tree[] => sorted(trees);

/** The name a held observation is given here: its path, and which it is where several share one. */
export const at = (path: string, n = 1): string => `held ${path}${n > 1 ? ` (${String(n)})` : ''}`;
/** What the server would hold for a plan, to any depth, each observation named by its path. */
export function heldDeep(plan: Plan6): Held6 {
  const observations: HeldObservation[] = [];
  const met = new Map<string, number>();
  const add = (list: PlannedObservation[], group: string | null): string[] =>
    list.map((o) => {
      const n = (met.get(o.path) ?? 0) + 1;
      met.set(o.path, n);
      const uuid = at(o.path.replace(/^o4-forms-/, ''), n);
      const { path, concept, value } = o;
      const { date } = o as { date?: string };
      const own = date === undefined ? {} : { date };
      const row: HeldObservation = { uuid, namespace: 'o4-forms', path, concept, value, group, ...own }; // prettier-ignore
      observations.push(row);
      const members = add(o.members ?? [], uuid);
      if (o.kind === 'group') row.members = members;
      return uuid;
    });
  add(plan.observations, null);
  return { ...(held6(plan) as HeldEncounter), observations };
}

// ---- An edit, done as it is written.

interface InGroups {
  group?: string | null;
  inGroup?: string;
  above?: string[];
}
type Added = PlannedObservation & InGroups;
export interface Named extends InGroups {
  uuid: string;
  path: string | null;
  value?: Value;
}
/** The groups an observation is in, the innermost first. */
function groupsOf(held: HeldObservation[], group: string | null | undefined): string[] {
  const found = held.find((o) => o.uuid === group);
  return found ? [found.uuid, ...groupsOf(held, found.group)] : [];
}
export function applied(held: Held6, edit: Edit6): Held6 {
  const before = held.observations;
  const byId = new Map(before.map((o) => [o.uuid, o]));
  const voided = edit.void as Named[];
  const replaced = edit.replace as Named[];
  const named = [...voided, ...replaced].map((x) => x.uuid);
  expect(new Set(named).size, 'an observation is named twice').toBe(named.length);
  expect(sorted([...named, ...(edit.keep as string[])]), 'every held one is named once').toEqual(
    sorted([...byId.keys()]),
  );
  for (const x of [...voided, ...replaced]) {
    const o = byId.get(x.uuid);
    expect([x.path, x.group ?? null], x.uuid).toEqual([o?.path, o?.group ?? null]);
  }
  for (const x of replaced)
    expect([x.group, ...(x.above ?? [])].filter(Boolean), `the groups above ${x.uuid}`).toEqual(
      groupsOf(before, x.group),
    );
  const after = before
    .filter((o) => !voided.some((x) => x.uuid === o.uuid))
    .map((o) => {
      const now = replaced.find((x) => x.uuid === o.uuid) as (Named & HeldObservation) | undefined;
      const { date } = (now ?? {}) as { date?: string };
      return now ? { ...o, value: now.value, ...(date === undefined ? {} : { date }) } : { ...o };
    }) as HeldObservation[];
  for (const [n, x] of (edit.add as Added[]).entries()) {
    if (x.inGroup !== undefined) {
      expect(
        after.map((o) => o.uuid),
        `${x.path} is put in a group that is held`,
      ).toContain(x.inGroup);
      expect([x.inGroup, ...(x.above ?? [])], `the groups above ${x.path}`).toEqual(
        groupsOf(after, x.inGroup),
      );
    }
    const put = (o: PlannedObservation, group: string | null): void => {
      const uuid = `added ${String(n)}: ${o.path}, ${String(o.value)}`;
      const { path, concept, value } = o;
      const { date } = o as { date?: string };
      const own = date === undefined ? {} : { date };
      after.push({ uuid, namespace: 'o4-forms', path, concept, value, group, ...own } as HeldObservation); // prettier-ignore
      for (const m of o.members ?? []) put(m, uuid);
    };
    put(x, x.inGroup ?? null);
  }
  for (const o of after)
    if (o.group !== null)
      expect(
        after.some((g) => g.uuid === o.group),
        `${o.uuid} is left, and its group is struck out`,
      ).toBe(true);
  for (const o of after)
    if (o.value === null) o.members = after.filter((m) => m.group === o.uuid).map((m) => m.uuid);
  return { ...held, observations: after };
}

export interface Edited {
  void: string[];
  replace: [path: string, value: Value | undefined][];
  add: { tree: Tree; in: string | null }[];
}
/** An edit in short: what is struck out and changed, by identity, and what is added, and where. */
export const inShort = (edit: Edit6): Edited => ({
  void: sorted((edit.void as Named[]).map((x) => x.uuid)),
  replace: sorted((edit.replace as Named[]).map((x) => [x.uuid, x.value])),
  add: sorted((edit.add as Added[]).map((x) => ({ tree: treeOf(x), in: x.inGroup ?? null }))),
});
export const nothing: Edited = { void: [], replace: [], add: [] };
export const expected = (some: Partial<Edited>): Edited => ({
  void: sorted(some.void ?? []),
  replace: sorted(some.replace ?? []),
  add: sorted(some.add ?? []),
});

/** What is held after an edit is the whole of what the answers say, each in its own place. */
export function holdsAll(model: FormModel, work: Work, held: Held6, edit: Edit6): Held6 {
  const after = applied(held, edit);
  const { answers } = work;
  expect(differences7(planned7(work), after), 'held after the edit').toEqual([]);
  expect(openedAgain(model, after), 'opened again after the edit').toEqual(answers);
  return after;
}
/** Saved with `given`, opened again, `change` made, and planned as an edit that must be planned. */
export function editOfSaved(
  model: FormModel,
  given: Answers,
  change: Answers,
  rows?: Rows,
  wrong: (held: Held6) => void = () => undefined,
): { held: Held6; work: Work; edit: Edit6 } {
  const held = heldDeep(planned7(fill7(model, [ENC, given])));
  wrong(held);
  const { work, result } = edit7(model, held, [change], told(rows));
  if (!('planned' in result) || !result.planned)
    throw new Error(`no edit was planned: ${JSON.stringify(result).slice(0, 600)}`);
  return { held, work, edit: result.edit };
}
