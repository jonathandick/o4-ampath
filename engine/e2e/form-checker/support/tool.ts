// The form checker as its interface states it (specs/form-checker-how.md, parts 2 and 3) and as the
// checks run it. The tool's code was not read: these shapes are the page's words, not its source.
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll } from 'vitest';
import { dictionaryFile, repoRoot } from '../../forms/support/forms.js';

export type Certainty = 'certain' | 'against the dictionary' | 'warning';
export interface FaultPlace {
  page?: string;
  section?: string;
  id?: string;
  label?: string;
  pointer: string;
}
export interface Fault {
  kind: string;
  certainty: Certainty;
  against: 'the file itself' | 'the dictionary given' | 'the server given';
  meets: string;
  where: FaultPlace[];
  what: string;
  why: string;
  mend: string;
  probablyMeant?: boolean;
  facts?: {
    concept?: string;
    formDraws?: string;
    conceptHolds?: string;
    names?: string[];
    setting?: string;
  };
  readerCause?: string;
}
export interface Note {
  kind: string;
  what: string;
  where?: FaultPlace[];
  readerCause?: string;
}
export interface FormCheck {
  form: { file?: string; name: string; version?: string; uuid?: string };
  against: { dictionary?: string; server?: string; ownersOwn: boolean };
  result: string;
  faults: Fault[];
  notes: Note[];
}
export interface CheckGiven {
  fileName?: string;
  dictionaryName?: string;
  serverName?: string;
  ownersOwn?: boolean;
}
export interface CheckerApi {
  checkForm(fileText: string, dictionary: unknown, given?: CheckGiven): FormCheck;
  printCheck(check: FormCheck): string;
  printChecks(checks: FormCheck[]): string;
  printSummary(checks: FormCheck[]): string;
  FAULT_KINDS: readonly string[];
  CERTAINTIES: readonly string[];
  MEETS: readonly string[];
}
const packageName = '@o4/forms/check';
export const checker = (await import(packageName)) as CheckerApi;

/** The 16 kinds of the spec's part 2, in its order. */
export const KINDS = [
  'answer-kind',
  'visit-field-kind',
  'no-id',
  'repeated-id',
  'shared-concept',
  'setting-misplaced',
  'concept-missing',
  'concept-id-malformed',
  'label-is-identifier',
  'rule-names-missing',
  'list-without-source',
  'answer-twice',
  'second-visit-field',
  'visit-field-not-asked',
  'code-as-number',
  'reader',
];
export const GRADES = ['certain', 'against the dictionary', 'warning'];
export const MEETS = [
  'does not open',
  'cannot be saved',
  'wrong or lost record',
  'shown badly',
  'nothing a user sees',
];
export const RESULTS = [
  'not a form',
  'certain faults',
  'faults against the dictionary',
  'warnings only',
  'no faults found',
];
export const EXPORT_NAME = 'the 2020 export';
export const FROM_FILE = 'the file itself';

export const ofKind = (check: FormCheck, kind: string): Fault[] =>
  check.faults.filter((fault) => fault.kind === kind);
export const pointers = (faults: Fault[]): string[] =>
  faults.flatMap((fault) => fault.where.map((place) => place.pointer)).sort();
export const said = (fault: Fault): string => `${fault.what} ${fault.why} ${fault.mend}`;
/** The one fault of a list that must hold one. */
export function only<T>(list: T[], what: string): T {
  if (list.length !== 1)
    throw new Error(
      `${what}: one was expected, there are ${String(list.length)}: ${JSON.stringify(list)}`,
    );
  return list[0] as T;
}

// ---- The command, run as a user would run it.

export const command = path.join(repoRoot, 'packages/forms/bin/check-form.mjs');
const watch = path.join(import.meta.dirname, 'watch.mjs');
export const DICTIONARY = ['--dictionary', dictionaryFile];

export interface Act {
  act: 'network' | 'write' | 'program';
  what: string;
}
export interface Run {
  code: number | null;
  out: string;
  err: string;
  /** What it did outside itself, as support/watch.mjs saw it. */
  acts: Act[];
}
export interface How {
  cwd?: string;
  env?: Record<string, string>;
  /** As on another computer, on another day (support/watch.mjs). */
  otherMachine?: boolean;
  /** The one address, host:port, the network lets through. */
  letThrough?: string;
  /** Another program than the command: for the check of the watch itself. */
  program?: string;
}

const made: string[] = [];
export function newFolder(): string {
  const folder = mkdtempSync(path.join(tmpdir(), 'o4-form-checker-'));
  made.push(folder);
  return folder;
}
afterAll(() => {
  for (const folder of made.splice(0)) rmSync(folder, { recursive: true, force: true });
});

export function run(args: string[], how: How = {}): Promise<Run> {
  const log = path.join(newFolder(), 'acts');
  writeFileSync(log, '');
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['--import', watch, how.program ?? command, ...args], {
      cwd: how.cwd ?? repoRoot,
      env: {
        ...process.env,
        NODE_OPTIONS: '',
        O4_WATCH_LOG: log,
        ...(how.otherMachine ? { O4_WATCH_MACHINE: 'other' } : {}),
        ...(how.letThrough === undefined ? {} : { O4_WATCH_LET: how.letThrough }),
        ...how.env,
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const out: Buffer[] = [];
    const err: Buffer[] = [];
    child.stdout.on('data', (part: Buffer) => out.push(part));
    child.stderr.on('data', (part: Buffer) => err.push(part));
    child.on('error', reject);
    child.on('close', (code) => {
      const acts = readFileSync(log, 'utf8').split('\n').filter(Boolean);
      resolve({
        code,
        out: Buffer.concat(out).toString('utf8'),
        err: Buffer.concat(err).toString('utf8'),
        acts: acts.map((line) => JSON.parse(line) as Act),
      });
    });
  });
}
export const dataOf = (text: string): FormCheck[] => JSON.parse(text) as FormCheck[];

// ---- The words, read back by the how page's part 3.

export interface PrintedFault {
  heading: string;
  number: number;
  first: string;
  fields: Record<string, string[]>;
}
export interface PrintedForm {
  title: string;
  lines: Record<string, string>;
  headings: string[];
  faults: PrintedFault[];
  notes: string[];
}
export const PROBABLY = 'Probably meant (shared concepts whose questions are never shown together)';
export const headingOf = (certainty: Certainty, dictionaryName: string): string =>
  certainty === 'certain'
    ? 'CERTAIN'
    : certainty === 'warning'
      ? 'WARNINGS'
      : `AGAINST ${dictionaryName.toUpperCase()} (not certain until checked against the form owner's own dictionary)`;
const isHeading = (line: string): boolean =>
  line === 'CERTAIN' ||
  line === 'WARNINGS' ||
  line === 'NOTES' ||
  line === PROBABLY ||
  /^AGAINST .+ \(not certain until checked against the form owner's own dictionary\)$/.test(line);
export const MEETS_WORDS: Record<string, string> = {
  'does not open': 'Does not open',
  'cannot be saved': 'Cannot be saved, once answered',
  'wrong or lost record': 'A wrong or lost record',
  'shown badly': 'Shown badly',
  'nothing a user sees': 'Nothing a user sees',
};

/** Every form's block, and the table's lines when there are more forms than one. */
export function readWords(text: string): { forms: PrintedForm[]; table: string[] } {
  const [blocks = '', table] = text.split(/^ALL FORMS$/m);
  const forms: PrintedForm[] = [];
  let form: PrintedForm | undefined;
  let fault: PrintedFault | undefined;
  let field: string[] | undefined;
  for (const line of blocks.split('\n')) {
    const title = /^Form check: (.*)$/.exec(line);
    if (title) {
      form = { title: title[1] ?? '', lines: {}, headings: [], faults: [], notes: [] };
      forms.push(form);
      fault = undefined;
      continue;
    }
    if (form === undefined) continue;
    const heading = form.headings.at(-1);
    const about = /^(File|Checked against|Result): (.*)$/.exec(line);
    const numbered = /^(\d+)\. (.*)$/.exec(line);
    const named = /^ {3}(Kind|Where|Key|What|Why|Mend): +(.*)$/.exec(line);
    if (isHeading(line)) {
      form.headings.push(line);
      fault = undefined;
    } else if (heading === undefined) {
      if (about) form.lines[about[1] ?? ''] = about[2] ?? '';
    } else if (heading === 'NOTES') {
      if (line.startsWith('- ')) form.notes.push(line.slice(2));
    } else if (numbered && !(field && fault && fault.fields['Mend'] === undefined)) {
      fault = { heading, number: Number(numbered[1]), first: numbered[2] ?? '', fields: {} };
      form.faults.push(fault);
      field = undefined;
    } else if (named && fault) {
      field = fault.fields[named[1] ?? ''] ??= [];
      field.push(named[2] ?? '');
    } else if (field && line !== '') {
      // A rule written over several lines goes on.
      field[field.length - 1] += `\n${line}`;
    }
  }
  return { forms, table: table === undefined ? [] : table.split('\n').filter(Boolean) };
}
