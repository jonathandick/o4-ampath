// The sorting of the warnings as the architect's ruling B2 states it (specs/form-checker-rulings.md,
// second sitting): the fold, the four shelves, the table by cause, and the default words read back.
// The tool's code was not read. What was read into the ruling is listed at the head of
// docs/form-checker/sorting-checks.md.
import { dictionary, forms, type Finding } from '../../forms/support/forms.js';
import { PROBABLY, type Fault, type FaultPlace, type FormCheck } from './tool.js';

/** A fault after the sorting: rule 1 adds the count and each place's rule, rule 2 the mark. A place
 *  for an answer is its question's place, and `answer` says which (sixth sitting, F1). */
export type SortedPlace = FaultPlace & {
  rule?: string;
  answer?: { pointer: string; label?: string };
};
export type SortedFault = Omit<Fault, 'facts' | 'where'> & {
  where: SortedPlace[];
  facts?: Fault['facts'] & { count?: number };
  enginesReading?: boolean;
};
export const sorted = (check: FormCheck): SortedFault[] => check.faults as SortedFault[];
export const warnings = (check: FormCheck): SortedFault[] =>
  sorted(check).filter((fault) => fault.certainty === 'warning');
export const ofReader = (check: FormCheck): SortedFault[] =>
  warnings(check).filter((fault) => fault.kind === 'reader');
export const placesOf = (faults: { where: unknown[] }[]): number =>
  faults.reduce((sum, fault) => sum + fault.where.length, 0);

// ---- Rule 2: the shelves.

export type Shelf = 'A' | 'B' | 'C' | 'D';
export const SHELVES: Record<Shelf, string> = {
  A: 'May mislead a user or lose what was entered',
  B: 'Shown badly',
  C: 'Nothing a user sees',
  D: 'How O4 reads this form (nothing to mend; for the record)',
};
/** The shelf a warning of the data is on, or why it is on none. */
export function shelfOf(fault: SortedFault): string {
  if (fault.enginesReading === true)
    return fault.meets === 'nothing a user sees' ? 'D' : `D, and meets "${fault.meets}"`;
  if (fault.meets === 'cannot be saved' || fault.meets === 'wrong or lost record') return 'A';
  if (fault.meets === 'shown badly') return 'B';
  return fault.meets === 'nothing a user sees' ? 'C' : `none, and meets "${fault.meets}"`;
}

// ---- Rule 3: the table by cause, by the opening of the reader's sentence.

export interface Row {
  row: string;
  cause: string;
  says: RegExp;
  shelf: Shelf;
  /** Over AMPATH's 125 files, by the ruling's own table. */
  count: number;
}
export const TABLE: Row[] = [
  {
    row: 'a tick-box list compared with one answer',
    cause: 'P10',
    says: /^The rule compares a tick-box list with one answer by /,
    shelf: 'D',
    count: 1017,
  },
  {
    row: 'return dates as weeks; "looks wrong"',
    cause: 'P10',
    says: /^The return-date numbers are taken as weeks|as AMPATH wrote it; looks wrong/,
    shelf: 'A',
    count: 15,
  },
  {
    row: 'one answer’s id on a drop-down, not acted on',
    cause: 'P5',
    says: /^The rule compares `myValue` with one answer's id on a drop-down/,
    shelf: 'A',
    count: 168,
  },
  {
    row: 'never shown',
    cause: 'P7',
    says: /so it is never shown|so the thing is never shown/,
    shelf: 'A',
    count: 95,
  },
  {
    row: 'a lookup of the last visit that offers nothing',
    cause: 'P7',
    says: /^The rule (asks for the last visit's value|asks the server for a note of this same visit|gives .+ from the last visit)/,
    shelf: 'B',
    count: 36,
  },
  { row: 'a rule never yes', cause: 'P7', says: /it is never yes\.$/, shelf: 'C', count: 22 },
  {
    row: 'the last visit may give what the question cannot hold',
    cause: 'P8',
    says: /^The rule may give /,
    shelf: 'B',
    count: 38,
  },
  {
    row: 'an id with a space at an end',
    cause: 'P9',
    says: /^The id ".*" has a space at its end or start/,
    shelf: 'A',
    count: 37,
  },
  {
    row: 'required answers joined; a test that can never match',
    cause: 'P4',
    says: /joined by commas as one text|can never match/,
    shelf: 'A',
    count: 31,
  },
  {
    row: 'a number compared with a text',
    cause: 'P4',
    says: /^The rule compares a number with the text /,
    shelf: 'D',
    count: 3,
  },
  {
    row: 'a test listed twice',
    cause: 'P4',
    says: /is listed twice; it is offered once/,
    shelf: 'B',
    count: 1,
  },
  {
    row: 'a list not kept on this server',
    cause: 'P3',
    says: /its list is not kept on this server/,
    shelf: 'A',
    count: 12,
  },
  { row: 'every other P3 sentence', cause: 'P3', says: /./, shelf: 'D', count: 123 },
  {
    row: 'a rule with no text',
    cause: 'P2',
    says: /^The rule's text is empty/,
    shelf: 'C',
    count: 20,
  },
];
/** Not in the ruling's table: shelf A. Today, a concept written as a mapping (`CIEL:5089`). */
export const UNKNOWN = 'a sentence that is not in the table';
export function rowOf(finding: { cause: string; what: string }): { row: string; shelf: Shelf } {
  return (
    TABLE.find((row) => row.cause === finding.cause && row.says.test(finding.what)) ?? {
      row: UNKNOWN,
      shelf: 'A',
    }
  );
}

// ---- Rule 1: what the reader says of a form, folded by the checks' own few lines.

/** Reported findings that are no warning of the kind `reader`: notes, and kinds of their own. */
const elsewhere = ({ cause, what }: Finding): boolean =>
  cause === 'P1' ||
  cause === 'P11' ||
  (cause === 'P9' && / is on .*questions/.test(what)) ||
  (cause === 'P4' && /asks the length of a number/.test(what)) ||
  (cause === 'P4' && /not an id of 36 characters/.test(what) && !/`[^`]+:[^`]*`/.test(what)) ||
  (cause === 'P3' && /No engine reads the key|is written in the wrong place/.test(what));
/** The sentence that makes two findings one: names in either kind of quote mark, and figures, are
 *  set aside. So read, the ruling's own counts come out: 41 sentences, 489 lines, 15 at most. */
export const sentence = (what: string): string =>
  what
    .split(' The rule:')[0]!
    .replaceAll(/"[^"]*"/g, '""')
    .replaceAll(/`[^`]*`/g, '``')
    .replaceAll(/\d+/g, '#');
export interface Folded {
  cause: string;
  shelf: Shelf;
  row: string;
  findings: Finding[];
}
export function foldedOf(text: string, given: unknown = dictionary): Folded[] {
  const groups = new Map<string, Folded>();
  for (const finding of forms.readForm(text, given).report.reported) {
    if (elsewhere(finding)) continue;
    const key = `${finding.cause} ${sentence(finding.what)}`;
    const group = groups.get(key) ?? { cause: finding.cause, ...rowOf(finding), findings: [] };
    group.findings.push(finding);
    groups.set(key, group);
  }
  return [...groups.values()];
}

/** The order of two places in the file; a place that holds another comes with it. */
export function inOrder(a: string, b: string): boolean {
  const numbers = (pointer: string): number[] =>
    pointer
      .split('/')
      .filter((part) => /^\d+$/.test(part))
      .map(Number);
  const [x, y] = [numbers(a), numbers(b)];
  for (let i = 0; i < Math.min(x.length, y.length); i++) if (x[i] !== y[i]) return x[i]! < y[i]!;
  return true;
}

// ---- Rule 4: the words, read back. Only what the ruling states is looked for: the headings, the
// pointers, the counts, and `and <n> more places`.

export type Heading = 'CERTAIN' | 'AGAINST' | 'WARNINGS' | Shelf | 'PROBABLY' | 'NOTES';
const escaped = (text: string): string => text.replaceAll(/[()]/g, '\\$&');
const HEADINGS: [Heading, RegExp][] = [
  ['CERTAIN', /^CERTAIN$/],
  ['AGAINST', /^AGAINST .+ \(not certain until checked against/],
  ...(Object.entries(SHELVES) as [Shelf, string][]).map(([shelf, words]): [Heading, RegExp] => [
    shelf,
    new RegExp(`^(?:WARNINGS\\W+)?${escaped(words)}(?: \\([^)]*\\))?:?$`, 'i'),
  ]),
  ['WARNINGS', /^WARNINGS\b/],
  ['PROBABLY', new RegExp(`^${escaped(PROBABLY)}`)],
  ['NOTES', /^NOTES$/],
];
export interface Block {
  result: string;
  headings: Heading[];
  /** The lines under each heading that are not empty. */
  under: Record<Heading, string[]>;
}
/** Every form's block of a report. */
export function blocksOf(words: string): Block[] {
  return words
    .split(/^ALL FORMS$/m)[0]!
    .split(/^(?=Form check: )/m)
    .filter((text) => text.startsWith('Form check: '))
    .map((text) => {
      const under = Object.fromEntries(HEADINGS.map(([name]) => [name, [] as string[]]));
      const block = { result: '', headings: [], under } as unknown as Block;
      for (const line of text.split('\n')) {
        if (line.startsWith('Result: ')) block.result = line;
        const heading = HEADINGS.find(([, test]) => test.test(line.trim()))?.[0];
        if (heading) block.headings.push(heading);
        else if (line.trim() !== '' && block.headings.length > 0)
          block.under[block.headings.at(-1)!].push(line);
      }
      return block;
    });
}
/** The places printed: every pointer, in the order printed. The whole file has no pointer. */
export const pointersIn = (lines: string[]): string[] =>
  [...lines.join('\n').matchAll(/\/pages\/\d+(?:\/[A-Za-z]+(?:\/\d+)?)*/g)].map((m) => m[0]);
export const moreIn = (lines: string[]): number[] =>
  [...lines.join('\n').matchAll(/\band (\d+) more places?\b/g)].map((m) => Number(m[1]));
/** Every pointer the words must have for these faults: a place's own, then its answer's (F5). */
export const pointersOf = (faults: { where: SortedPlace[] }[]): string[] =>
  faults
    .flatMap((fault) =>
      fault.where.flatMap(({ pointer, answer }) => [pointer, answer?.pointer ?? '']),
    )
    .filter((p) => p !== '');
/** A number written as a number of its own in a line. */
export const holdsNumber = (line: string, n: number): boolean =>
  new RegExp(`(?<![\\w-])${String(n)}(?![\\w-])`).test(line);
/** The warnings under each heading, in the data's order. */
export function shelved(check: FormCheck): Record<Shelf | 'PROBABLY', SortedFault[]> {
  const on = (shelf: Shelf): SortedFault[] =>
    warnings(check).filter((fault) => fault.probablyMeant !== true && shelfOf(fault) === shelf);
  return {
    A: on('A'),
    B: on('B'),
    C: on('C'),
    D: on('D'),
    PROBABLY: warnings(check).filter((fault) => fault.probablyMeant === true),
  };
}
/** The places the default words show of a fault on shelf A or B: three, and all of a shared concept. */
export const shown = (fault: SortedFault): SortedPlace[] =>
  fault.kind === 'shared-concept' ? fault.where : fault.where.slice(0, 3);

/** The result line's words on the warnings, or undefined where they are not as ruled. */
export function warningsSaid(
  result: string,
): { faults: number; places: number; mislead: number } | undefined {
  const said =
    /(\d+) warnings? \((\d+) places?\)(?:, (\d+) of them may mislead a user or lose what was entered)?/.exec(
      result,
    );
  return said
    ? { faults: Number(said[1]), places: Number(said[2]), mislead: Number(said[3] ?? 0) }
    : undefined;
}
