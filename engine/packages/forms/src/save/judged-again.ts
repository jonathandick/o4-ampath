// Which numbers will be marked otherwise when the form's date or place is changed
// (docs/forms/nested-groups-finding.md, at the top of the repository, section 20, part (1), way c;
// docs/forms/date-rejudges-trial.md). The server then makes every group again and judges each number
// in it by the range for the patient today. Pure: today's ranges are the caller's.
import { rangeMark, type RangeMark } from '@o4/clinical';
import { heldAsWritten, type ConceptIds } from '../model/ids.js';
import type { FormModel } from '../model/model.js';
import { rangeLookup, type RangesGiven } from '../state/work-out.js';
import type { HeldEncounter } from './compare.js';
import { pathReader, type EditPlan } from './edit.js';
import { FORM_FIELD_NAMESPACE } from './plan.js';

export interface JudgedAgain {
  /** The question's label, as the form writes it. */
  label: string;
  /** The number as it will be once the edit is taken. */
  value: number;
  /** Its mark by the range held with it. */
  now: RangeMark;
  /** Its mark by today's range. */
  then: RangeMark;
}

/**
 * The numbers inside groups, held with a range of their own, whose mark by today's range is another,
 * in the form's order. A number the edit changes keeps its range until the date is sent, so both of
 * its marks are of the new value. One the edit strikes out is gone; one it adds is judged by today's
 * range already; one with no range of today's cannot be foretold.
 */
export function judgedAgain(
  model: FormModel,
  edit: EditPlan,
  held: HeldEncounter,
  today: RangesGiven,
  conceptIds?: ConceptIds,
): JudgedAgain[] {
  if (edit.encounter.date === undefined && edit.encounter.location === undefined) return [];
  const read = pathReader(model);
  const rangeFor = rangeLookup(today);
  const struck = new Set(edit.void.map((each) => each.uuid));
  const replaced = new Map(edit.replace.map((each) => [each.uuid, each.value]));
  const found: (JudgedAgain & { order: number; rows: number[] })[] = [];
  for (const each of heldAsWritten(held, conceptIds).observations) {
    if (each.group === null || each.range === undefined || struck.has(each.uuid)) continue;
    if (each.namespace !== FORM_FIELD_NAMESPACE || each.path === null) continue;
    const value = replaced.has(each.uuid) ? replaced.get(each.uuid) : each.value;
    const range = rangeFor(each.concept);
    const at = read(each.path);
    if (typeof value !== 'number' || range === undefined || at === null) continue;
    const { lowNormal, hiNormal, lowCritical, hiCritical } = range;
    if ([lowNormal, hiNormal, lowCritical, hiCritical].every((side) => typeof side !== 'number'))
      continue;
    const now = rangeMark(value, each.range);
    const then = rangeMark(value, range);
    if (now !== then)
      found.push({
        label: at.question.label.trim(),
        value,
        now,
        then,
        order: at.order,
        rows: at.rows,
      });
  }
  return found
    .sort(
      (a, b) =>
        a.order - b.order || String(a.rows).localeCompare(String(b.rows), 'en', { numeric: true }),
    ) // prettier-ignore
    .map(({ label, value, now, then }) => ({ label, value, now, then }));
}
