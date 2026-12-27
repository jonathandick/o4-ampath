// The two holds of docs/forms/nested-groups-finding.md, at the top of the repository, sections 8 to
// 10, as the checks that were green before them speak of them. The page's words, "held for this
// alone": every held finding of the form is of the hold's own cause, and there is one at least.
// The names below are a closed list. A form is added to it by the project owner's answer and by
// nothing else: a ninth form that stops opening must turn a check red.
import { expect } from 'vitest';
import { readFile, type FormModel, type FormReport } from './forms.js';
import type { ReadResult } from './nested.js';

/** A group inside a group: its answers would not be saved. */
export const GROUP_HOLD = 'H12';
/** A date with a time: the time would not be saved. */
export const TIME_HOLD = 'H13';
type Hold = typeof GROUP_HOLD | typeof TIME_HOLD;

/** The eight forms that opened until the holds, and the one hold that shuts each. */
export const CLOSED_LIST: Readonly<Record<string, Hold>> = {
  'poc anc encounter form v1.1.json': GROUP_HOLD,
  'poc anc initial visit form v1.0.json': GROUP_HOLD,
  'poc anc return visit form v1.0.json': GROUP_HOLD,
  'poc pediatric return encounter form v2.1.json': GROUP_HOLD,
  'poc pnc initial visit form v1.0.json': GROUP_HOLD,
  'poc pnc return visit form v1.1.json': GROUP_HOLD,
  'poc maternity admission form v1.2.json': TIME_HOLD,
  'poc pre operation checklist clinical form v1.0.json': TIME_HOLD,
};

/** Held, and for the causes given alone. */
export const isHeldForAlone = (report: FormReport, ...holds: Hold[]): boolean =>
  report.held.length > 0 && report.held.every((f) => (holds as string[]).includes(f.cause));

/**
 * Of forms that opened before, those that are held and may not be: not on the closed list, or held
 * for anything but their one hold. A listed form that opens is not wrong here: the holds' own checks
 * say that it is shut (nested-groups.check.ts, date-with-time.check.ts and the sweeps).
 */
export const wronglyHeld = (files: string[]): [file: string, held: string[]][] =>
  files.flatMap((file): [string, string[]][] => {
    const { report } = readFile(file);
    const hold = CLOSED_LIST[file];
    if (report.held.length === 0 || (hold && isHeldForAlone(report, hold))) return [];
    return [[file, report.held.map((f) => JSON.stringify(f))]];
  });

/** What a read held for one hold alone gives: the model is handed over all the same. */
export function heldFor(
  hold: Hold,
  r: ReadResult,
  what: string,
): ReadResult & { model: FormModel } {
  expect([...new Set(r.report.held.map((f) => f.cause))], `${what} is held for`).toEqual([hold]);
  if (!r.model) throw new Error(`${what} has no model`);
  return { model: r.model, report: r.report };
}
/** The same of an AMPATH file, which must be on the closed list under that hold. */
export function heldFile(file: string, hold: Hold): ReadResult & { model: FormModel } {
  expect(CLOSED_LIST[file], `${file} on the closed list`).toBe(hold);
  return heldFor(hold, readFile(file), file);
}
