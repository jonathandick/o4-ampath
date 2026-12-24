// What the checks take from the amendment's own text (specs/o4-forms-s1-amendment.md), so that a
// list in the code is compared with the list as the amendment writes it, not with a copy.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { amendmentFile, repoRoot } from './forms.js';

const text = readFileSync(amendmentFile, 'utf8');

function section(heading: string): string {
  const start = text.indexOf(`## ${heading}`);
  if (start < 0) throw new Error(`the amendment has no section "${heading}"`);
  const end = text.indexOf('\n## ', start + 3);
  return text.slice(start, end < 0 ? undefined : end);
}
function firstCells(body: string, pattern: RegExp): string[] {
  return body
    .split('\n')
    .filter((line) => line.startsWith('| '))
    .map((line) => (line.split('|')[1] ?? '').trim())
    .filter((cell) => pattern.test(cell));
}

export interface AmendmentKeyRow {
  key: string;
  uses: number;
  forms: number;
  class: 'actedOn' | 'notActedOn' | 'unknown';
  reported: boolean;
}

export const keyTable: AmendmentKeyRow[] = section('The key table')
  .split('\n')
  .filter((line) => line.startsWith('| `'))
  .map((line) => {
    const cells = line.split('|').map((cell) => cell.trim());
    const key = /`([^`]+)`/.exec(cells[1] ?? '')?.[1] ?? '';
    const klass = cells[4] ?? '';
    return {
      key,
      uses: Number((cells[2] ?? '').replaceAll(',', '')),
      forms: Number((cells[3] ?? '').replaceAll(',', '')),
      class: klass.startsWith('Acted on')
        ? 'actedOn'
        : klass.startsWith('Understood')
          ? 'notActedOn'
          : 'unknown',
      reported: (cells[5] ?? '').startsWith('**Reported'),
    };
  });

/** The rule kinds' count, from the table's numbered rows. */
export const ruleKindCount = firstCells(section('Rule kinds'), /^\d+$/).length;
export const ruleSites = firstCells(section('Rule sites'), /^R\d+$/);
export const heldCauses = firstCells(section('Every cause of "held"'), /^H\d+$/);
export const reportedCauses = firstCells(section('Every cause of "reported"'), /^P\d+$/);

/** `questionOptions.rendering`'s closed list: the names after "On the list:". */
export const questionKinds: string[] = (() => {
  const line = section('Kinds of question')
    .split('\n')
    .find((one) => one.includes('**On the list:**'));
  return [...new Set([...(line ?? '').matchAll(/`([^`]+)`/g)].map((match) => match[1] ?? ''))];
})();

// ---- The second source (sprint 5's amendment, part 2; session 5D): the closed list of misplaced
// and misspelt settings. Sprint 1's table above is not edited. The keys below are the places the
// list names; a key under one of them (`questionOptions.validators.type`) goes with it.
const s5 = readFileSync(path.join(repoRoot, 'specs/o4-forms-s5-amendment.md'), 'utf8');
const Q = 'pages.sections.questions';
/** L1 to L15. Not L16 (`readonly` on the question), which waits for the project owner (P3). */
export const LIST_KEYS = [
  `${Q}.questionOptions.validators`,
  `${Q}.questionOptions.required`,
  `${Q}.questionOptions.type`,
  `${Q}.questionOptions.hide`,
  `${Q}.questionOptions.readOnly`,
  `${Q}.questionOptions.readonly`,
  `${Q}.questionOptions.allowFutureDates`,
  `${Q}.shownDateOptions`,
  `${Q}.rows`,
  `${Q}.hide.hideExpressionWhen`,
  `${Q}.questionOptions.shownDateOptions.hde`,
  `${Q}.validator`,
  `${Q}.validators.allowFutureDate`,
  'pages.sections.type',
  'pages.sections.id',
  `${Q}.questionOptions.id`,
];
/**
 * The four keys the project owner's answers of 21 Dec 2026 have read, and no more (part 0a,
 * "Answered by the project owner"): L16, and section 18a's item 4. Their class is held by
 * `s5-answered-key-table`.
 */
export const ANSWERED_KEYS = [
  `${Q}.readonly`,
  `${Q}.questionOptions.useMostRecentValue`,
  `${Q}.questionOptions.autoPopulateWithMostRecentValue`,
  `${Q}.questionOptions.enablePreviousValue`,
];
/**
 * The keys of sprint 8's settings (specs/o4-forms-s8-amendment.md, S8-Sb to Se), read with the project
 * owner's yes of 23 Dec 2026 (the decisions record). They are read only where a row says so; `settingsOf`
 * in support/s8-settings.ts says where each stands in a file, and whether a row opens it. A section's
 * `type` is on sprint 5's list already (L13). Their class is held by `s8-S-key-table`.
 */
export const SETTINGS_KEYS = [
  `${Q}.questionOptions.isSimpleValue`,
  `${Q}.questionOptions.units`,
  'pages.sections.required',
  'pages.sections.questionOptions',
  'pages.sections.questionOptions.concept',
  'pages.sections.questionOptions.rendering',
];
export const onClosedList = (key: string): boolean =>
  LIST_KEYS.some((one) => key === one || key.startsWith(`${one}.`));

/** Part 2's table: each line's number, its entries and, where it says, its forms. */
export const misplacedList: { id: string; entries: number; forms: number | undefined }[] = s5
  .split('\n')
  .filter((line) => /^\| L\d+ +\|/.test(line))
  .map((line) => {
    const cells = line.split('|').map((cell) => cell.trim());
    const [entries, inForms] = [...(cells[3] ?? '').matchAll(/\d+/g)].map((m) => Number(m[0]));
    return { id: cells[1] ?? '', entries: entries ?? NaN, forms: inForms };
  });
