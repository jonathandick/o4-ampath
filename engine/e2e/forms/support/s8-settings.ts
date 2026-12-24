// Where the settings that AMPATH's engine never reads stand in its forms (specs/o4-forms-s8-amendment.md,
// S8-Sb to Se), found in the files themselves and not by the engine; and whether a row opens each.
import { formText, type Finding, type FormReport } from './forms.js';
import type { Json } from './s7.js';

const Q = 'pages.sections.questions';
export const SIMPLE = `${Q}.questionOptions.isSimpleValue`;
export const UNITS = `${Q}.questionOptions.units`;
export const REQUIRED = 'pages.sections.required';
/**
 * A section written as a group is reported here and not at its `type`: every line at
 * `pages.sections.type` is counted by `s5-Le-reported`, for a `type` of "section" alone.
 */
export const GROUP = 'pages.sections.questionOptions';

export interface Setting {
  key: string;
  /** The section's label, and the question's id where it stands on a question. */
  section: string;
  question?: string;
  /** Written as a row of the amendment reads it; anywhere else the key holds the form, as before. */
  opens: boolean;
}
/** Every setting of the four kinds in a file, in its order. */
export function settingsOf(file: string): Setting[] {
  const found: Setting[] = [];
  const { pages } = JSON.parse(formText(file)) as { pages: { sections?: Json[] }[] };
  for (const written of pages.flatMap((page) => page.sections ?? [])) {
    const section = String(written['label']);
    const options = written['questionOptions'] as Json | undefined;
    const plainOrGroup =
      options === undefined || (written['type'] === 'obsGroup' && options['rendering'] === 'group');
    if (options) found.push({ key: GROUP, section, opens: plainOrGroup });
    if ('required' in written) found.push({ key: REQUIRED, section, opens: plainOrGroup });
    const walk = (questions: Json[] = []): void => {
      for (const x of questions) {
        const own = (x['questionOptions'] ?? {}) as Json;
        const at = { section, question: String(x['id']) };
        if ('isSimpleValue' in own)
          found.push({ key: SIMPLE, ...at, opens: x['type'] === 'personAttribute' });
        if ('units' in own) found.push({ key: UNITS, ...at, opens: own['rendering'] === 'number' });
        walk(x['questions'] as Json[] | undefined);
      }
    };
    walk(written['questions'] as Json[] | undefined);
  }
  return found;
}
const at = (found: Finding[], s: Setting): Finding[] =>
  found.filter(
    (f) =>
      f.where.key === s.key &&
      f.where.section === s.section &&
      (s.question === undefined || f.where.question === s.question),
  );
/** What is wrong with how a report treats a setting that a row opens; null when nothing is. */
export function wrongWith(report: FormReport, s: Setting): string | null {
  if (at(report.held, s).length > 0) return 'held for it';
  const lines = at(report.reported, s).length;
  return lines === 1 ? null : `${String(lines)} lines in the report`;
}
/** The one line of a report at a key: what it says, and what it asks of the form's author. */
export function lineAt(report: FormReport, key: string): { where: Finding['where']; says: string } {
  const lines = report.reported.filter((f) => f.where.key === key);
  if (lines.length !== 1 || !lines[0])
    throw new Error(`${String(lines.length)} lines at ${key}, not one`);
  return { where: lines[0].where, says: `${lines[0].what} ${lines[0].toDo ?? ''}` };
}
