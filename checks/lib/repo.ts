// Where things are in this repository, and the facts the checks take from it: the module list, the
// form files, the commit, and what the forms engine says of each form. Nothing here reads the
// site's or the modules' code.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

export const root = path.resolve(import.meta.dirname, '../..');
export const RUN_FOLDER = path.join(root, 'checks/.run');
export const text = (file: string): string => readFileSync(path.join(root, file), 'utf8');
export const json = (file: string): unknown => JSON.parse(text(file));
export const git = (...args: string[]): string =>
  execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();

/** The folders a change to which does not change the site that runs. */
const BESIDE_THE_SITE = [
  ':!checks',
  ':!check',
  ':!docs',
  ':!README.md',
  ':!LICENSE',
  ':!.gitignore',
];
/** What differs between a commit and this copy, apart from the checks and the documents. */
export function changedSince(commit: string): string[] {
  const names = git('diff', '--name-only', commit, '--', '.', ...BESIDE_THE_SITE);
  const added = git('ls-files', '--others', '--exclude-standard', '--', '.', ...BESIDE_THE_SITE);
  return `${names}\n${added}`.split('\n').filter(Boolean);
}

// ---- The modules (scenario 12).

/** AMPATH's own list, unchanged: the names of its modules. */
export function ampathModules(): string[] {
  const list = json('site/ampath-spa-assemble-config.json') as {
    frontendModules: Record<string, string>;
  };
  return Object.keys(list.frontendModules).sort();
}

// ---- The forms (scenarios 6, 10 and 12).

export interface Question {
  id: string;
  type?: string;
  label?: string;
  required?: unknown;
  hide?: { hideWhenExpression?: string };
  validators?: { failsWhenExpression?: string; message?: string }[];
  questionOptions?: {
    rendering?: string;
    concept?: string;
    answers?: { concept: string; label: string }[];
    selectableOrders?: { concept: string; label: string }[];
  };
  questions?: Question[];
}
interface FormFile {
  name: string;
  pages: { label: string; sections: { label: string; questions?: Question[] }[] }[];
}
export const formFile = (file: string): FormFile => json(`forms/files/${file}`) as FormFile;
export function questionsOf(form: FormFile): Question[] {
  const all = (q: Question): Question[] => [q, ...(q.questions ?? []).flatMap(all)];
  return form.pages.flatMap((p) => p.sections.flatMap((s) => (s.questions ?? []).flatMap(all)));
}
/** The map from a form record on the test backend to its file and the name it is offered under. */
export function offeredForms(): { record: string; file: string; name: string }[] {
  const map = json('forms/forms.json') as { forms: Record<string, { file: string; name: string }> };
  return Object.entries(map.forms).map(([record, f]) => ({ record, ...f }));
}

/** What the forms engine at the pinned commit says of one form file. */
export interface Census {
  /** The file's name in forms/files/, without `.json`. */
  file: string;
  name: string;
  /** Refused: the engine does not open it. */
  refused: boolean;
}
/** The foundation's own packages, needed to ask the engine; installed once. */
export function haveEngine(): void {
  if (!existsSync(path.join(root, 'foundation/package.json')))
    throw new Error('foundation/ is empty: run ./start, or git submodule update --init foundation');
  if (!existsSync(path.join(root, 'foundation/node_modules/@o4')))
    execFileSync('npm', ['ci', '--ignore-scripts', '--no-audit', '--no-fund'], {
      cwd: path.join(root, 'foundation'),
      stdio: 'ignore',
    });
}
let asked: Census[] | undefined;
/** The engine's census (the foundation's `npm run forms:census`) over this repository's files. */
export function census(): Census[] {
  if (asked) return asked;
  haveEngine();
  const printed = execFileSync(
    process.execPath,
    ['packages/forms/bin/census.mjs', path.join(root, 'forms/files')],
    { cwd: path.join(root, 'foundation'), encoding: 'utf8', maxBuffer: 1 << 26 },
  );
  const files = new Set(
    readdirSync(path.join(root, 'forms/files')).map((f) => f.replace(/\.json$/, '')),
  );
  const lines = printed.split('\n');
  asked = lines.flatMap((line, i) => {
    const state = /^ {4}(.+) · (held|would open whole.*)$/.exec(lines[i + 1] ?? '');
    return files.has(line) && state
      ? [{ file: line, name: state[1] as string, refused: state[2] === 'held' }]
      : [];
  });
  if (asked.length !== files.size)
    throw new Error(
      `the census named ${String(asked.length)} of ${String(files.size)} form files: its print has changed, and this check must be mended`,
    );
  return asked;
}
