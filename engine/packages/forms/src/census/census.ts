// The census over many forms: every form in one state, held forms counted by cause, reported
// causes, the share of distinct rules held for type. Pure: it is handed the forms' models and
// reports and gives text. No file, clock or network; the same input gives the same text.
import { KEY_TABLE } from '../reader/key-table.js';
import {
  HELD_CAUSES,
  REPORTED_CAUSES,
  type Finding,
  type FormModel,
  type FormReport,
  type Question,
  type Rule,
} from '../model/model.js';

export interface CensusEntry {
  /** The file's name, without `.json`. */
  file: string;
  model: FormModel | null;
  report: FormReport;
}

const STATE_WHOLE_QUIET = 'would open whole, nothing reported';
const STATE_WHOLE_REPORTED = 'would open whole, with things reported';

const HELD_NAMES: Record<string, string> = {
  H1: 'A key that is unknown, misspelt or in the wrong place, or a value its row does not accept',
  H2: 'A kind of question not on the closed list, or no type where the kind holds an answer',
  H3: 'A rule that does not parse',
  H4: 'A rule that reaches outside what a rule may do',
  H5: 'Held for type',
  H6: 'A loop that can really happen',
  H7: 'A question hidden by its own answer',
  H8: 'One id on two questions',
  H9: 'A list with no source, or a data source not on the closed list',
  H10: 'A concept the dictionary file does not have',
  H11: 'A sub-form named, or a file that is not a form',
  H12: 'A group inside a group',
};
const REPORTED_NAMES: Record<string, string> = {
  P1: 'A rule names a question that is not in the form',
  P2: 'An empty rule text: "no rule"',
  P3: 'A key no engine reads',
  P4: 'A setting that can never match',
  P5: "An answer's rule on a drop-down: not acted on",
  P6: 'A last-visit rule that names its own value, always empty there',
  P7: 'A rule that gives the same outcome whatever is entered',
  P8: "A calculation that may give a concept that is not one of its question's answers",
  P9: 'An id that is odd as written',
  P10: 'Differs from today',
  P11: 'A stand-in concept',
};

/** The four kinds of H1 entry (architecture, Review 1 item 2): what is wrong with the key or its value. */
export const H1_CLASSES = [
  ['misplaced', 'H1 a known key in the wrong place'],
  ['misspelt', 'H1 a key that is a misspelling of a known one'],
  ['value', 'H1 a key whose value its row does not accept'],
  ['notYetRead', 'H1 a key not yet read from the old engine'],
] as const;
export type H1Class = (typeof H1_CLASSES)[number][0];

const UNKNOWN_ROWS = new Map(
  KEY_TABLE.filter((row) => row.class === 'unknown').map((row) => [row.key, row]),
);

/**
 * What an H1 finding is. A key on an `unknown` row is "not yet read" when its note says so, "misspelt"
 * when the note says it is a misspelling, and "misplaced" otherwise; a finding on a key the table
 * knows (a value its row does not accept) is "value"; a key on no row at all is counted as misplaced.
 */
export function h1Class(finding: Finding): H1Class {
  const row = finding.where.key === undefined ? undefined : UNKNOWN_ROWS.get(finding.where.key);
  if (!row)
    return finding.where.key !== undefined && KEY_TABLE.some((r) => r.key === finding.where.key)
      ? 'value'
      : 'misplaced';
  if (/not yet read from the old engine/i.test(row.note)) return 'notYetRead';
  if (/^A misspelling/i.test(row.note)) return 'misspelt';
  return 'misplaced';
}

function allModelRules(model: FormModel): Rule[] {
  const out: Rule[] = [];
  const ofQuestion = (question: Question): void => {
    out.push(...question.rules);
    for (const answer of question.answers) out.push(...answer.rules);
    for (const inner of question.questions) ofQuestion(inner);
  };
  for (const page of model.pages) {
    out.push(...page.rules);
    for (const section of page.sections) {
      out.push(...section.rules);
      for (const question of section.questions) ofQuestion(question);
    }
  }
  return out;
}

function allQuestions(model: FormModel): Question[] {
  const out: Question[] = [];
  const walk = (question: Question): void => {
    out.push(question);
    question.questions.forEach(walk);
  };
  for (const page of model.pages)
    for (const section of page.sections) section.questions.forEach(walk);
  return out;
}

const SPRINT_5_SITES = new Set(['R3', 'R5', 'R7', 'R8', 'R9', 'R10', 'R11', 'R12', 'R13']);
const SPRINT_6_SAVES = new Set(['diagnosis', 'testOrder', 'personAttribute']);
const SPRINT_6_KINDS = new Set(['problem', 'drug', 'file']);
const SPRINT_7_KINDS = new Set([
  'time',
  'decimal',
  'ui-select-extended',
  'remote-select',
  'workspace-launcher',
  'encounter-location',
  'problem',
  'drug',
]);

/**
 * What a form still waits on, by sprint (architecture, section 3). Sprints 2 to 4 are for every
 * form: the interpreter, the mapping and the screen. The rest is read from what the form has.
 * A choice of the builder's, written in the report; the architect may change it.
 */
export function waitsOn(model: FormModel | null): number[] {
  const sprints = new Set([2, 3, 4]);
  if (model !== null) {
    for (const rule of allModelRules(model)) if (SPRINT_5_SITES.has(rule.site)) sprints.add(5);
    for (const question of allQuestions(model)) {
      if (SPRINT_6_SAVES.has(question.save) || SPRINT_6_KINDS.has(question.kind)) sprints.add(6);
      if (SPRINT_7_KINDS.has(question.kind)) sprints.add(7);
    }
  }
  return [...sprints].sort((a, b) => a - b);
}

function sprintsText(sprints: number[]): string {
  const parts: string[] = [];
  for (let i = 0; i < sprints.length;) {
    let j = i;
    while (j + 1 < sprints.length && sprints[j + 1] === (sprints[j] ?? 0) + 1) j += 1;
    parts.push(
      j - i >= 2
        ? `${String(sprints[i])} to ${String(sprints[j])}`
        : sprints.slice(i, j + 1).join(', '),
    );
    i = j + 1;
  }
  return `Sprint${sprints.length > 1 ? 's' : ''} ${parts.join(', ')}`;
}

const num = (n: number): string => n.toLocaleString('en-US');
const percent = (part: number, whole: number): string =>
  whole === 0 ? '0.0%' : `${((part / whole) * 100).toFixed(1)}%`;
const pad = (text: string, width: number): string => text.padEnd(width);
const padLeft = (text: string, width: number): string => text.padStart(width);

export interface CensusFigures {
  total: number;
  whole: number;
  wholeReported: number;
  held: number;
  notJudged: number;
  distinctRules: number;
  distinctRulesHeldForType: number;
  /** For each held cause: forms holding it, entries, forms released if it alone were corrected. */
  heldByCause: { cause: string; forms: number; entries: number; released: number }[];
}

export function censusFigures(entries: CensusEntry[]): CensusFigures {
  const texts = new Set<string>();
  const heldForType = new Set<string>();
  for (const entry of entries) {
    if (entry.model !== null)
      for (const rule of allModelRules(entry.model)) if (rule.text !== '') texts.add(rule.text);
    for (const finding of entry.report.held)
      if (finding.cause === 'H5' && finding.ruleText !== undefined)
        heldForType.add(finding.ruleText);
  }
  const heldByCause = HELD_CAUSES.map((cause) => {
    const mine = entries.filter((entry) => entry.report.held.some((f) => f.cause === cause));
    return {
      cause,
      forms: mine.length,
      entries: mine.reduce((n, e) => n + e.report.held.filter((f) => f.cause === cause).length, 0),
      released: mine.filter(
        (entry) =>
          entry.report.notBuilt.length === 0 && entry.report.held.every((f) => f.cause === cause),
      ).length,
    };
  }).filter((row) => row.forms > 0);
  heldByCause.sort(
    (a, b) => b.forms - a.forms || a.cause.localeCompare(b.cause, 'en', { numeric: true }),
  );
  const count = (state: string): number => entries.filter((e) => e.report.state === state).length;
  return {
    total: entries.length,
    whole: count(STATE_WHOLE_QUIET),
    wholeReported: count(STATE_WHOLE_REPORTED),
    held: count('held'),
    notJudged: count('not judged'),
    distinctRules: texts.size,
    distinctRulesHeldForType: heldForType.size,
    heldByCause,
  };
}

/** The census as plain text. `source` names where the forms are from, for the heading. */
export function printCensus(
  entries: CensusEntry[],
  source: string,
  /** The forms likely in use, and those of them the screen would open, by file name. */
  used?: { inUse: readonly string[]; onScreen: readonly string[] },
): string {
  const figures = censusFigures(entries);
  const sorted = [...entries].sort((a, b) => a.file.localeCompare(b.file, 'en'));
  const out: string[] = [];
  out.push(`Census of ${source} · ${String(figures.total)} files`, '');
  out.push(`${padLeft(String(figures.whole), 5)}  ${STATE_WHOLE_QUIET}`);
  out.push(`${padLeft(String(figures.wholeReported), 5)}  ${STATE_WHOLE_REPORTED}`);
  out.push(`${padLeft(String(figures.held), 5)}  held`);
  if (figures.notJudged > 0)
    out.push(`${padLeft(String(figures.notJudged), 5)}  not judged (something is not built yet)`);
  if (used) {
    const open = entries.filter(
      (entry) => used.inUse.includes(entry.file) && entry.report.held.length === 0,
    ).length;
    out.push(
      '',
      `Forms in use that open: ${String(open)} of ${String(used.inUse.length)}`,
      `Forms in use that the screen would open, with every concept on the server: ${String(used.onScreen.length)} of ${String(used.inUse.length)}`,
    );
  }
  out.push(
    '',
    '"Would open whole" counts what the engine can read and type, not what is built: the last',
    'column of the list at the end says what each form still waits on. Nothing opens today.',
    '',
    `Rules held for type (H5): ${percent(figures.distinctRulesHeldForType, figures.distinctRules)} of ${num(figures.distinctRules)} distinct rules (${num(figures.distinctRulesHeldForType)} held; the stop is 5%).`,
    'A rule is one text; the same text in two places is one rule.',
    '',
    'Held, by cause (most forms first; a form with two causes is in both lines)',
    `  ${pad('Cause', 6)}${padLeft('Forms', 7)}${padLeft('Entries', 9)}${padLeft('Released if this cause alone were corrected', 46)}`,
  );
  for (const row of figures.heldByCause) {
    out.push(
      `  ${pad(row.cause, 6)}${padLeft(String(row.forms), 7)}${padLeft(String(row.entries), 9)}${padLeft(String(row.released), 46)}  ${HELD_NAMES[row.cause] ?? ''}`,
    );
    if (row.cause === 'H1') {
      for (const [kind, label] of H1_CLASSES) {
        const mine = entries.filter((e) =>
          e.report.held.some((f) => f.cause === 'H1' && h1Class(f) === kind),
        );
        const count = mine.reduce(
          (n, e) => n + e.report.held.filter((f) => f.cause === 'H1' && h1Class(f) === kind).length,
          0,
        );
        // Released: the forms held for nothing but this kind of entry, and nothing not built.
        const released = mine.filter(
          (e) =>
            e.report.notBuilt.length === 0 &&
            e.report.held.every((f) => f.cause === 'H1' && h1Class(f) === kind),
        ).length;
        out.push(
          `    ${pad(label, 52)}${padLeft(String(mine.length), 4)} forms${padLeft(num(count), 7)} entries${padLeft(String(released), 6)} released`,
        );
      }
    }
  }
  out.push('', 'Reported, by cause (the form is not held for these)');
  out.push(`  ${pad('Cause', 6)}${padLeft('Forms', 7)}${padLeft('Entries', 9)}`);
  for (const cause of REPORTED_CAUSES) {
    const mine = entries.filter((e) => e.report.reported.some((f) => f.cause === cause));
    if (mine.length === 0) continue;
    const entriesCount = mine.reduce(
      (n, e) => n + e.report.reported.filter((f) => f.cause === cause).length,
      0,
    );
    out.push(
      `  ${pad(cause, 6)}${padLeft(String(mine.length), 7)}${padLeft(num(entriesCount), 9)}  ${REPORTED_NAMES[cause] ?? ''}`,
    );
  }
  out.push(
    '',
    'Each form (name, state, rules read / held for type, held for, reported, stand-in concepts, what it waits on)',
  );
  for (const entry of sorted) {
    const { report } = entry;
    const tally = (findings: Finding[]): string => {
      const by = new Map<string, number>();
      for (const f of findings) by.set(f.cause, (by.get(f.cause) ?? 0) + 1);
      return [...by.entries()]
        .sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true }))
        .map(([cause, n]) => `${cause} ${String(n)}`)
        .join(', ');
    };
    const forType = report.held.filter((f) => f.cause === 'H5').length;
    out.push(
      entry.file,
      `    ${report.form.name} · ${report.state}`,
      `    rules ${num(report.counts.rules)} / held for type ${String(forType)} · held for: ${tally(report.held) || 'nothing'} · reported: ${tally(report.reported) || 'nothing'} · stand-ins ${String(report.counts.standInConcepts)} of ${num(report.counts.conceptsNamed)} · waits on: ${sprintsText(waitsOn(entry.model))}`,
    );
  }
  out.push(
    '',
    'Each number is printed by the command from the files; run twice on the same files, the page is the same.',
    '"Waits on" is read from what a form has: sprints 2 to 4 for every form; 5 for rules on answers, sections, pages, the date part, alerts, "required when" or the last visit; 6 for diagnoses, test orders, person attributes, drugs, problems and files; 7 for time, decimal, searches and side panels.',
    '"Needs a correction" is not said: the census reads each file as it is and applies no corrections list.',
  );
  return out.join('\n') + '\n';
}
