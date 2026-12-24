// A form's check as plain words: the same content as the data, nothing more and nothing less.
// The same check always prints the same text. specs/form-checker-how.md has the exact shape.
import type { Certainty, Fault, FaultPlace, FormCheck, Meets } from './check.js';

const MEETS_WORDS: Readonly<Record<Meets, string>> = {
  'does not open': 'Does not open',
  'cannot be saved': 'Cannot be saved, once answered',
  'wrong or lost record': 'A wrong or lost record',
  'shown badly': 'Shown badly',
  'nothing a user sees': 'Nothing a user sees',
};

export interface CheckCounts {
  certain: number;
  againstTheDictionary: number;
  warnings: number;
}

export function countsOf(check: FormCheck): CheckCounts {
  const count = (certainty: Certainty): number =>
    check.faults.filter((fault) => fault.certainty === certainty).length;
  return {
    certain: count('certain'),
    againstTheDictionary: count('against the dictionary'),
    warnings: count('warning'),
  };
}

const plural = (count: number, one: string, many: string): string =>
  `${String(count)} ${count === 1 ? one : many}`;

/** What the faults against the dictionary are checked against, as it is named in the words. */
function source(check: FormCheck): string {
  return check.against.server ?? check.against.dictionary ?? 'the dictionary given';
}

function countsWords(counts: CheckCounts, against: string): string {
  return [
    plural(counts.certain, 'certain fault', 'certain faults'),
    `${plural(counts.againstTheDictionary, 'fault', 'faults')} against ${against}`,
    plural(counts.warnings, 'warning', 'warnings'),
  ].join(', ');
}

function placeWords(place: FaultPlace): string {
  const parts = [
    place.page !== undefined ? `page "${place.page}"` : '',
    place.section !== undefined ? `section "${place.section}"` : '',
    place.id !== undefined ? `id ${place.id}` : '',
    place.label !== undefined && place.id === undefined ? `label "${place.label}"` : '',
    `at ${place.pointer === '' ? 'the whole file' : place.pointer}`,
  ].filter((part) => part !== '');
  return parts.join(', ');
}

function faultLines(fault: Fault, number: number): string[] {
  const label = fault.where[0]?.label;
  const cause = fault.readerCause !== undefined ? ` (the reader's cause ${fault.readerCause})` : '';
  return [
    `${String(number)}. ${MEETS_WORDS[fault.meets]}: ${label !== undefined ? `"${label}"` : 'the form'}`,
    `   Kind:  ${fault.kind}${cause}`,
    ...fault.where.map((place) => `   Where: ${placeWords(place)}`),
    ...(fault.facts?.setting !== undefined ? [`   Key:   ${fault.facts.setting}`] : []),
    `   What:  ${fault.what}`,
    `   Why:   ${fault.why}`,
    `   Mend:  ${fault.mend}`,
  ];
}

/** One form's block. It ends with one empty line. */
export function printCheck(check: FormCheck): string {
  const counts = countsOf(check);
  const against = source(check);
  const checked =
    check.against.dictionary === undefined && check.against.server === undefined
      ? 'no dictionary and no server.'
      : `${against}. ${check.against.ownersOwn ? "Stated to be the form owner's own dictionary." : "Not the form owner's own dictionary."}`;
  const out = [
    `Form check: ${check.form.name === '' ? '(no name)' : check.form.name}${check.form.version !== undefined ? ` (version ${check.form.version})` : ''}`,
    ...(check.form.file !== undefined ? [`File: ${check.form.file}`] : []),
    `Checked against: ${checked}`,
    `Result: ${check.result}: ${countsWords(counts, against)}. Not changed: this tool never edits a form.`,
  ];
  const section = (heading: string, faults: Fault[]): void => {
    if (faults.length === 0) return;
    out.push('', heading);
    faults.forEach((fault, at) => out.push(...faultLines(fault, at + 1)));
  };
  const of = (certainty: Certainty): Fault[] =>
    check.faults.filter((fault) => fault.certainty === certainty);
  section('CERTAIN', of('certain'));
  section(
    `AGAINST ${against.toUpperCase()} (not certain until checked against the form owner's own dictionary)`,
    of('against the dictionary'),
  );
  section(
    'WARNINGS',
    of('warning').filter((fault) => fault.probablyMeant !== true),
  );
  section(
    'Probably meant (shared concepts whose questions are never shown together)',
    of('warning').filter((fault) => fault.probablyMeant === true),
  );
  if (check.notes.length > 0) {
    out.push('', 'NOTES');
    for (const note of check.notes) {
      out.push(`- ${note.what}`);
      for (const place of note.where ?? []) out.push(`  Where: ${placeWords(place)}`);
    }
  }
  return out.join('\n') + '\n\n';
}

/** The table that ends a report of more than one form, and its line of totals. */
export function printSummary(checks: FormCheck[]): string {
  const against = checks[0] ? source(checks[0]) : 'the dictionary given';
  const total: CheckCounts = { certain: 0, againstTheDictionary: 0, warnings: 0 };
  const out = ['ALL FORMS', `Certain | Against ${against} | Warnings | Result | Form`];
  for (const check of checks) {
    const counts = countsOf(check);
    total.certain += counts.certain;
    total.againstTheDictionary += counts.againstTheDictionary;
    total.warnings += counts.warnings;
    out.push(
      [
        String(counts.certain),
        String(counts.againstTheDictionary),
        String(counts.warnings),
        check.result,
        check.form.file ?? check.form.name,
      ].join(' | '),
    );
  }
  out.push(`Total: ${plural(checks.length, 'form', 'forms')}: ${countsWords(total, against)}.`);
  return out.join('\n') + '\n';
}

/** The whole report in words: each form's block, then the table when there is more than one form. */
export function printChecks(checks: FormCheck[]): string {
  return checks.map(printCheck).join('') + (checks.length > 1 ? printSummary(checks) : '');
}
