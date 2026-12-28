// The printed form of a saved case: entered, planned and read back, side by side
// (the design note, section 14, point 7). Pure.
import type { FormModel, Question } from '../model/model.js';
import type { Value } from '../rules/evaluate.js';
import type { FormState } from '../state/work-out.js';
import type { Comparison, HeldEncounter, HeldObservation, SaveDifference } from './compare.js';
import { FORM_FIELD_NAMESPACE, pathOf, type PlannedObservation, type SavePlan } from './plan.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-/i;
/** A concept's or record's id is shortened to its first eight characters, as the amendment's tables do. */
function show(value: Value | undefined): string {
  if (value === null || value === undefined) return 'nothing';
  if (Array.isArray(value)) return `[${value.map((each) => show(each)).join(', ')}]`;
  if (typeof value === 'number') return String(value);
  return UUID.test(value) ? value.slice(0, 8) : JSON.stringify(value);
}

function table(rows: string[][]): string {
  const widths = rows[0]?.map((_, column) =>
    Math.max(...rows.map((row) => (row[column] ?? '').length)),
  );
  return rows
    .map((row) =>
      row
        .map((cell, column) => cell.padEnd(widths?.[column] ?? 0))
        .join('  ')
        .trimEnd(),
    )
    .join('\n');
}

function describeDiagnosis(difference: Extract<SaveDifference, { kind: 'diagnosis' }>): string {
  const where = `${difference.path ?? 'no path'} (diagnosis ${difference.concept?.slice(0, 8) ?? 'of nothing'})`;
  switch (difference.what) {
    case 'plannedNotHeld':
      return `a diagnosis planned and not held: ${where}`;
    case 'heldNotPlanned':
      return `a diagnosis held and not planned: ${where}`;
    case 'noConcept':
      return `a diagnosis of nothing is held: ${where}`;
    case 'otherRank':
      return `a diagnosis held with another rank: ${where}, planned ${difference.planned ?? ''}, held ${difference.held ?? 'none'}`;
    case 'otherCertainty':
      return `a diagnosis held with another certainty: ${where}, planned ${difference.planned ?? ''}, held ${difference.held ?? 'none'}`;
  }
}

export function describeDifference(difference: SaveDifference): string {
  const at = (path: string | null, concept: string): string =>
    `${path ?? 'no path'} (concept ${concept.slice(0, 8)})`;
  switch (difference.kind) {
    case 'plannedNotHeld':
      return `planned and not held: ${at(difference.path, difference.concept)}, ${show(difference.planned)}`;
    case 'heldNotPlanned':
      return `held and not planned: ${at(difference.path, difference.concept)}, ${show(difference.held)}`;
    case 'otherValue':
      return `held with another value: ${at(difference.path, difference.concept)}, planned ${show(difference.planned)}, held ${show(difference.held)}`;
    case 'otherGroup':
      return `in another group: ${at(difference.path, difference.concept)}, planned in ${difference.plannedGroup ?? 'no group'}, held in ${difference.heldGroup ?? 'no group'}`;
    case 'diagnosis':
      return describeDiagnosis(difference);
    case 'order': {
      const test = `the test ${difference.concept.slice(0, 8)}`;
      const words = {
        plannedNotHeld: 'planned and not held',
        heldNotPlanned: 'held and not planned',
        otherOrderer: 'held in another orderer’s name',
        otherCareSetting: 'held with another care setting',
      }[difference.what];
      return `an order ${words}: ${test}`;
    }
    case 'encounterField':
      return `the encounter's ${difference.field} differs: planned ${difference.planned}, held ${difference.held ?? 'nothing'}`;
  }
}

/**
 * Three columns, the encounter's fields first, then one row for each question at each address in
 * the form's order, then one line: "the same", or "not the same" and each difference.
 * `held` and `comparison` are null when nothing was read back.
 */
export function printSaved(
  model: FormModel,
  state: FormState,
  answers: Readonly<Record<string, Value>>,
  plan: SavePlan,
  held: HeldEncounter | null,
  comparison: Comparison | null,
): string {
  const rows: string[][] = [['', 'Entered', 'Planned', 'Read back']];
  const none = held === null ? 'not read' : 'nothing';
  const top = model.pages.flatMap((page) => page.sections.flatMap((section) => section.questions));
  const entered = (save: Question['save']): string => {
    const question = top.find((each) => each.save === save);
    return question ? show(answers[question.id]) : 'not asked';
  };
  rows.push(
    ['patient', show(plan.patient), show(plan.patient), held ? '(not in the read-back)' : none],
    [
      'encounter type',
      "the form's",
      show(plan.encounterType),
      held ? show(held.encounterType) : none,
    ],
    ['form record', 'given', show(plan.form), held ? show(held.form) : none],
    [
      'date',
      entered('encounterDatetime'),
      `${plan.date.sent} (${plan.date.kind === 'instant' ? 'the instant of saving' : 'the day alone'})`,
      held?.instant ?? none,
    ],
    [
      'location',
      entered('encounterLocation'),
      show(plan.location),
      held ? show(held.location) : none,
    ],
    [
      'provider and role',
      entered('encounterProvider'),
      `${show(plan.provider)} as ${show(plan.providerRole)}`,
      held
        ? held.providers.map((each) => `${show(each.provider)} as ${show(each.role)}`).join('; ') ||
          'nothing'
        : none,
    ],
  );

  const planned = new Map<string, PlannedObservation[]>();
  const all = (one: PlannedObservation): PlannedObservation[] => [
    one,
    ...(one.members ?? []).flatMap(all),
  ];
  for (const each of plan.observations.flatMap(all))
    planned.set(each.path, [...(planned.get(each.path) ?? []), each]);
  const heldAt = new Map<string, HeldObservation[]>();
  const elsewhere: HeldObservation[] = [];
  for (const each of held?.observations ?? []) {
    if (each.namespace !== FORM_FIELD_NAMESPACE || each.path === null) elsewhere.push(each);
    else heldAt.set(each.path, [...(heldAt.get(each.path) ?? []), each]);
  }
  const several = (values: (number | string | null)[], group: boolean): string => {
    if (values.length === 0) return 'nothing';
    if (group) return values.length === 1 ? 'a group' : `${String(values.length)} groups`;
    return values.map((each) => show(each)).join(', ');
  };
  const seen = new Set<string>();
  for (const each of state.questions) {
    const question = each.id;
    const rowsAt = [...(each.outerRows ?? []), ...(each.row === undefined ? [] : [each.row])];
    const first = top.find((one) => one.id === question);
    if (first && first.save !== 'obs' && first.save !== 'obsGroup') continue;
    const isGroup = first?.save === 'obsGroup';
    // A repeating group has one address in the state and a row in the plan for each of its rows.
    const paths = isGroup
      ? [...new Set([...planned.keys(), ...heldAt.keys()])].filter(
          (path) => path === pathOf(question) || path.startsWith(`${pathOf(question)}-`),
        )
      : [pathOf(question, rowsAt)];
    if (isGroup && paths.length === 0) paths.push(pathOf(question));
    for (const path of paths) {
      // A group inside a row has an address in the state for each outer row, and one line a row.
      if (isGroup && seen.has(path)) continue;
      seen.add(path);
      const label = path.slice(FORM_FIELD_NAMESPACE.length + 1);
      const enteredCell = isGroup
        ? ''
        : !each.shown
          ? 'hidden'
          : each.calculation
            ? each.value === null
              ? 'not calculated'
              : `calculated ${show(each.value)}`
            : each.value === null
              ? 'empty'
              : show(each.value);
      rows.push([
        label,
        enteredCell,
        several(
          (planned.get(path) ?? []).map((one) => one.value),
          isGroup,
        ),
        held === null
          ? none
          : several(
              (heldAt.get(path) ?? []).map((one) => one.value),
              isGroup,
            ),
      ]);
    }
  }
  // What the backend holds at a path no question of this state has, or outside O4's namespace.
  for (const [path, list] of heldAt)
    if (!seen.has(path))
      rows.push([
        path,
        'no such question',
        'nothing',
        several(
          list.map((one) => one.value),
          false,
        ),
      ]);
  for (const each of elsewhere)
    rows.push([
      `${each.namespace ?? 'no namespace'}^${each.path ?? 'no path'}`,
      "not this form's",
      'nothing',
      `${show(each.value)} (concept ${each.concept.slice(0, 8)})`,
    ]);

  const count = (list: PlannedObservation[]): number => list.flatMap(all).length;
  const lines = [
    table(rows),
    '',
    `Planned: ${String(count(plan.observations))} observations. Read back: ${held ? String(held.observations.length) : 'not read'}.`,
  ];
  if (comparison !== null) {
    if (comparison.same) lines.push('the same');
    else
      lines.push(
        'not the same',
        ...comparison.differences.map((each) => `  ${describeDifference(each)}`),
      );
  }
  return lines.join('\n') + '\n';
}
