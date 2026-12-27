// A form's check as plain words: the same content as the data, nothing more and nothing less.
// The same check always prints the same text. specs/form-checker-how.md has the exact shape.
import {
  OTHER_WORDING,
  type Certainty,
  type Fault,
  type FaultPlace,
  type FormCheck,
  type Meets,
} from './check.js';

const MEETS_WORDS: Readonly<Record<Meets, string>> = {
  'does not open': 'Does not open',
  'cannot be saved': 'Cannot be saved, once answered',
  'wrong or lost record': 'A wrong or lost record',
  'shown badly': 'Shown badly',
  'nothing a user sees': 'Nothing a user sees',
};

export interface PrintOptions {
  /** Every place of every fault, and every warning in full. */
  all?: boolean;
}

/** The shelves of the warnings, gravest first (rulings, B2, rule 2). */
const SHELVES = [
  { shelf: 'A', heading: 'May mislead a user or lose what was entered' },
  { shelf: 'B', heading: 'Shown badly' },
  { shelf: 'C', heading: 'Nothing a user sees' },
  { shelf: 'D', heading: 'How O4 reads this form (nothing to mend; for the record)' },
] as const;
type Shelf = (typeof SHELVES)[number]['shelf'];
const PROBABLY = 'Probably meant (shared concepts whose questions are never shown together)';

function shelfOf(fault: Fault): Shelf {
  if (fault.enginesReading === true) return 'D';
  if (fault.meets === 'shown badly') return 'B';
  return fault.meets === 'nothing a user sees' ? 'C' : 'A';
}

/** The warnings that may mislead: those of the first shelf, a shared concept probably meant aside. */
const misleading = (check: FormCheck): number =>
  check.faults.filter(
    (fault) =>
      fault.certainty === 'warning' && fault.probablyMeant !== true && shelfOf(fault) === 'A',
  ).length;

/** How many places of a warning the shelves A and B show without --all. */
const SHOWN = 3;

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
    // A place for an answer is its question's line, then which answer (rulings, F5).
    place.answer !== undefined
      ? `answer${place.answer.label !== undefined ? ` "${place.answer.label}"` : ''} at ${place.answer.pointer}`
      : '',
  ].filter((part) => part !== '');
  return parts.join(', ');
}

const oneLine = (text: string): string => text.replace(/\s+/g, ' ').trim();

/** A warning in one line: what it is, and how many places it has. */
function headline(fault: Fault): string {
  const label = fault.where.length === 1 ? fault.where[0]?.label : undefined;
  const [first = '', ...others] =
    fault.kind === 'reader' ? fault.what.split(OTHER_WORDING) : [fault.what];
  const more = others.length > 0 ? ' (and in other words)' : '';
  const places = plural(fault.where.length, 'place', 'places');
  const said = oneLine(first);
  // Some of the reader's sentences open with the label themselves.
  const named = label === undefined ? '' : `"${oneLine(label)}": `;
  return `${said.startsWith(named) ? '' : named}${said}${more} (${places})`;
}

/** A warning on shelf A or B without --all: its line and its first places. */
function shortLines(fault: Fault, number: number): string[] {
  const cut = fault.where.length - SHOWN;
  return [
    `${String(number)}. ${headline(fault)}`,
    ...fault.where.slice(0, SHOWN).map((place) => `   Where: ${placeWords(place)}`),
    ...(cut > 0 ? [`   and ${plural(cut, 'more place', 'more places')}`] : []),
  ];
}

function faultLines(fault: Fault, number: number): string[] {
  const label = fault.where[0]?.label;
  const cause = fault.readerCause !== undefined ? ` (the reader's cause ${fault.readerCause})` : '';
  return [
    `${String(number)}. ${MEETS_WORDS[fault.meets]}: ${label !== undefined ? `"${label}"` : 'the form'}`,
    `   Kind:  ${fault.kind}${cause}`,
    ...fault.where.flatMap((place) => [
      `   Where: ${placeWords(place)}`,
      // A folded warning's `what` no longer holds each place's rule.
      ...(place.rule !== undefined && !fault.what.includes(place.rule)
        ? [`          rule: ${oneLine(place.rule)}`]
        : []),
    ]),
    ...(fault.facts?.setting !== undefined ? [`   Key:   ${fault.facts.setting}`] : []),
    `   What:  ${fault.what}`,
    `   Why:   ${fault.why}`,
    `   Mend:  ${fault.mend}`,
  ];
}

/** What the result line says of the warnings after their number. */
function warningPlaces(check: FormCheck): string {
  const warnings = check.faults.filter((fault) => fault.certainty === 'warning');
  if (warnings.length === 0) return '';
  const places = warnings.reduce((sum, fault) => sum + fault.where.length, 0);
  return ` (${plural(places, 'place', 'places')}), ${String(misleading(check))} of them may mislead a user or lose what was entered`;
}

/** One form's block. It ends with one empty line. */
export function printCheck(check: FormCheck, options: PrintOptions = {}): string {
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
    `Result: ${check.result}: ${countsWords(counts, against)}${warningPlaces(check)}. Not changed: this tool never edits a form.`,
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
  const warnings = of('warning');
  if (warnings.length > 0) out.push('', 'WARNINGS');
  const shelved = (shelf: Shelf): void => {
    const { heading } = SHELVES.find((each) => each.shelf === shelf) as (typeof SHELVES)[number];
    const faults = warnings.filter(
      (fault) => fault.probablyMeant !== true && shelfOf(fault) === shelf,
    );
    if (faults.length === 0) return;
    out.push('', heading);
    faults.forEach((fault, at) => {
      // A shared concept is never cut, on any shelf.
      if (options.all === true || fault.kind === 'shared-concept')
        out.push(...faultLines(fault, at + 1));
      else if (shelf === 'A' || shelf === 'B') out.push(...shortLines(fault, at + 1));
      else out.push(`${String(at + 1)}. ${headline(fault)}`);
    });
  };
  shelved('A');
  shelved('B');
  shelved('C');
  section(
    PROBABLY,
    warnings.filter((fault) => fault.probablyMeant === true),
  );
  shelved('D');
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
  const out = [
    'ALL FORMS',
    `Certain | Against ${against} | Warnings | Warnings that may mislead | Result | Form`,
  ];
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
        String(misleading(check)),
        check.result,
        check.form.file ?? check.form.name,
      ].join(' | '),
    );
  }
  out.push(`Total: ${plural(checks.length, 'form', 'forms')}: ${countsWords(total, against)}.`);
  return out.join('\n') + '\n';
}

/** The whole report in words: each form's block, then the table when there is more than one form. */
export function printChecks(checks: FormCheck[], options: PrintOptions = {}): string {
  return (
    checks.map((check) => printCheck(check, options)).join('') +
    (checks.length > 1 ? printSummary(checks) : '')
  );
}
