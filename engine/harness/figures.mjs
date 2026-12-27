#!/usr/bin/env node
/* global process, URL */
// The figures that no check judges: how many of AMPATH's forms open or are held, for what, by name;
// what the form checker lists; what the O3 dialect's experiment counts. From engine/:
//   npm run figures                       prints them, and how they differ from the kept ones; then
//                                         keeps them, in figures.json and in ../docs/figures.md
//   npm run figures -- --diff             prints only how they differ from the kept ones; writes nothing
//   npm run figures -- --diff --against <file>   the same, from another figures.json
//   npm run figures -- --out <folder>     keeps them in that folder, and not here
// A changed figure is told, never judged: it ends 0. It ends 1 only when it could not do its work.
// Why these are figures and not checks: ../docs/checks-retired-as-figures.md.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { forms } from '../packages/forms/bin/_load.mjs';
import * as d from '../e2e/form-dialects/support/dialects.mjs';
import * as m from '../e2e/form-dialects/support/measure.ts';

const at = (name) => fileURLToPath(new URL(name, import.meta.url));
const { checkForm } = await import('../packages/forms/src/check/index.ts');
const KEPT = at('../figures.json');
const PAGE = at('../../docs/figures.md');
const DICTIONARY_NAME = 'the 2020 export';

const args = process.argv.slice(2);
const valueOf = (option) => {
  const i = args.indexOf(option);
  if (i < 0) return undefined;
  if (args[i + 1] === undefined) couldNot(`${option} needs a value after it.`);
  return args[i + 1];
};
function couldNot(why) {
  process.stderr.write(`figures: could not run: ${why}\n`);
  process.exit(1);
}

// ---- Taking the figures.

const numeric = (a, b) => a.localeCompare(b, 'en', { numeric: true });
const sum = (list, of) => list.reduce((n, one) => n + of(one), 0);
/** How many of a list there are of each name, the names in order. */
function tally(list, nameOf, weight = () => 1) {
  const counts = {};
  for (const one of list) counts[nameOf(one)] = (counts[nameOf(one)] ?? 0) + weight(one);
  return Object.fromEntries(Object.entries(counts).sort(([a], [b]) => numeric(a, b)));
}
const STATE = {
  'would open whole, nothing reported': 'opens',
  'would open whole, with things reported': 'opens, with things reported',
};
const causes = (found) => tally(found, (f) => f.cause);
/** What is kept of one form. `findings` is a digest: it moves when a finding's words or place do. */
const formOf = (report, more = {}) => ({
  ...more,
  state: STATE[report.state] ?? report.state,
  heldFor: causes(report.held),
  reported: causes(report.reported),
  findings: createHash('sha256')
    .update(JSON.stringify([report.held, report.reported]))
    .digest('hex')
    .slice(0, 10),
});
const opens = (form) => form.state !== 'held';

function take() {
  const files = d.filesIn(d.ampathDir);
  const texts = files.map((file) => fs.readFileSync(path.join(d.ampathDir, file), 'utf8'));
  const dictionary = d.ampathDictionary;
  const entries = files.map((file, i) => ({ file, ...forms.readForm(texts[i], dictionary) }));
  // The forms likely in use, by the survey's own table.
  const used = fs
    .readFileSync(at('../docs/proposals/survey-ampath-forms-in-use-22-dec.md'), 'utf8')
    .split('\n')
    .map((line) => line.split('|').map((cell) => cell.trim()))
    .filter((cells) => /^\d+$/.test(cells[1] ?? '') && cells[7] === 'Likely in use')
    .map((cells) => `${cells[2] ?? ''}.json`);
  const byForm = Object.fromEntries(
    entries.map(({ file, report }) => [file, formOf(report, { inUse: used.includes(file) })]),
  );
  const list = Object.values(byForm);
  const inUse = list.filter((form) => form.inUse);
  // The screen reads a form with what a server gives for the concepts the core says it names.
  const onScreen = entries.filter(({ file, report }, i) => {
    if (!used.includes(file) || report.held.length > 0) return false;
    const given = forms
      .conceptsNamed(texts[i])
      .flatMap((id) => (dictionary.concepts[id] ? [[id, dictionary.concepts[id]]] : []));
    const concepts = Object.fromEntries(given);
    return forms.readForm(texts[i], { concepts }).report.held.length === 0;
  });
  const census = forms.censusFigures(entries);
  const reported = [
    ...new Set(entries.flatMap(({ report }) => report.reported.map((f) => f.cause))),
  ];

  // The site's own corrections: the forms it names, read with them.
  const corrections = d.readJson('../../../harness/forms/site-corrections.json');
  const named = new Set(corrections.map((each) => each.form));
  const corrected = Object.fromEntries(
    files.flatMap((file, i) =>
      named.has(JSON.parse(texts[i]).name)
        ? [[file, formOf(forms.readCorrected(texts[i], dictionary, corrections).report)]]
        : [],
    ),
  );

  const checks = files.map((file, i) =>
    checkForm(texts[i], dictionary, {
      fileName: file,
      dictionaryName: DICTIONARY_NAME,
      ownersOwn: false,
    }),
  );
  const demo = Object.fromEntries(d.readDemo(forms, 'o3').map((one) => [one.file, formOf(one)]));
  const unmarked = d.readDemo(forms);
  const heldOf = (readings) => sum(readings, (one) => one.held.length);

  return {
    about:
      'The figures that no check judges, as last kept by `npm run figures` (harness/figures.mjs). Not to be edited by hand. The same for reading: docs/figures.md, at the top of the repository.',
    figures: {
      "AMPATH's forms": {
        forms: list.length,
        'forms that open': list.filter(opens).length,
        'forms that open with nothing reported': census.whole,
        'forms that open with things reported': census.wholeReported,
        'forms held': census.held,
        'forms in use': inUse.length,
        'forms in use that open': inUse.filter(opens).length,
        'forms in use that the screen would open, with every concept on the server':
          onScreen.length,
        'distinct rules': census.distinctRules,
        'distinct rules held for type': census.distinctRulesHeldForType,
      },
      'Held, by cause': Object.fromEntries(
        [...census.heldByCause]
          .sort((a, b) => numeric(a.cause, b.cause))
          .flatMap((row) => [
            [`forms held for ${row.cause}`, row.forms],
            [`entries held for ${row.cause}`, row.entries],
            [`forms held for ${row.cause} alone`, row.released],
          ]),
      ),
      'Reported, by cause': Object.fromEntries(
        reported.sort(numeric).flatMap((cause) => [
          [`forms with ${cause} reported`, list.filter((form) => form.reported[cause]).length],
          [`entries of ${cause} reported`, sum(list, (form) => form.reported[cause] ?? 0)],
        ]),
      ),
      ...checkerFigures(checks),
      "The O3 dialect's five demo forms": {
        'demo forms that open, with the mark': Object.values(demo).filter(opens).length,
        'entries held in the demo forms, with the mark': heldOf(d.readDemo(forms, 'o3')),
        'demo forms that open, with no mark': unmarked.filter(m.isOpen).length,
        'entries held in the demo forms, with no mark': heldOf(unmarked),
        ...Object.fromEntries(
          Object.entries(m.heldByCause(unmarked)).map(([cause, n]) => [
            `entries held in the demo forms for ${cause}, with no mark`,
            n,
          ]),
        ),
      },
    },
    forms: byForm,
    corrected,
    demo,
  };
}

/** The form checker over AMPATH's files, against the 2020 export. */
function checkerFigures(checks) {
  const faults = checks.flatMap((check) => check.faults);
  const places = (some) => sum(some, (fault) => fault.where.length);
  const GRADES = {
    certain: 'certain faults',
    'against the dictionary': 'faults against the 2020 export',
    warning: 'warnings',
  };
  const graded = Object.entries(GRADES).map(([grade, words]) => [
    words,
    faults.filter((fault) => fault.certainty === grade),
  ]);
  const reader = faults.filter((f) => f.certainty === 'warning' && f.kind === 'reader');
  const SHELVES = {
    'cannot be saved': 'A',
    'wrong or lost record': 'A',
    'shown badly': 'B',
    'nothing a user sees': 'C',
  };
  const shelf = (fault) =>
    fault.enginesReading === true ? 'D' : (SHELVES[fault.meets] ?? `none: ${fault.meets}`);
  /** A sentence of the reader's with its names, figures and rule set aside. */
  const sentence = (fault) =>
    `${fault.readerCause}: ${fault.what
      .split(' The rule:')[0]
      .replaceAll(/"[^"]*"/g, '"…"')
      .replaceAll(/`[^`]*`/g, '`…`')
      .replaceAll(/[0-9a-f]{8}-[0-9a-f-]{27}/g, '…')
      .replaceAll(/\d+/g, '#')
      .replace(/^(.{110}).+$/, '$1…')}`;
  return {
    'The form checker': {
      ...Object.fromEntries(
        graded.flatMap(([words, some]) => [
          [words, some.length],
          [`places of the ${words}`, places(some)],
        ]),
      ),
      "warnings that are the reader's, folded": reader.length,
      "places of the reader's warnings": places(reader),
      notes: sum(checks, (check) => check.notes.length),
      ...Object.fromEntries(
        Object.entries(tally(checks, (check) => check.result)).map(([result, n]) => [
          `forms with the result "${result}"`,
          n,
        ]),
      ),
    },
    'The form checker, by kind of fault': Object.fromEntries(
      graded.flatMap(([words, some]) =>
        Object.entries(tally(some, (fault) => fault.kind)).map(([kind, n]) => [
          `${words} of the kind ${kind}`,
          n,
        ]),
      ),
    ),
    "The form checker, the reader's warnings": {
      ...Object.fromEntries(
        Object.entries(tally(reader, shelf, (fault) => fault.where.length)).map(([name, n]) => [
          `places on shelf ${name}`,
          n,
        ]),
      ),
      ...tally(reader, sentence, (fault) => fault.where.length),
    },
  };
}

// ---- Telling how two takings differ, in plain lines.

const short = (file) => file.replace(/^poc |\.json$/gi, '');
const heldWords = (counts) =>
  Object.entries(counts)
    .map(([cause, n]) => `${cause} ${String(n)}`)
    .join(', ') || 'nothing';
/** "H12 2 to none, H8 1 to 2": the causes whose number differs. */
const moved = (before, now) =>
  [...new Set([...Object.keys(before), ...Object.keys(now)])]
    .sort(numeric)
    .filter((cause) => before[cause] !== now[cause])
    .map(
      (cause) => `${cause} ${String(before[cause] ?? 'none')} to ${String(now[cause] ?? 'none')}`,
    )
    .join(', ');

function formLines(before, now, as) {
  const told = { state: [], other: [] };
  for (const file of [...new Set([...Object.keys(before), ...Object.keys(now)])].sort()) {
    const [was, is] = [before[file], now[file]];
    const name = `${short(file)}${as}`;
    if (!was || !is) {
      told.state.push(`${name} ${is ? `is new (${is.state})` : 'is gone'}`);
      continue;
    }
    if (opens(was) !== opens(is))
      told.state.push(
        opens(is) ? `${name} now opens` : `${name} no longer opens (${heldWords(is.heldFor)})`,
      );
    else if (moved(was.heldFor, is.heldFor))
      told.other.push(`${name}, still held: ${moved(was.heldFor, is.heldFor)}`);
    if (was.inUse !== is.inUse)
      told.other.push(`${name}: ${is.inUse ? 'now' : 'no longer'} counted in use`);
    if (moved(was.reported, is.reported))
      told.other.push(`${name}: reported ${moved(was.reported, is.reported)}`);
    else if (was.findings !== is.findings && !moved(was.heldFor, is.heldFor))
      told.other.push(`${name}: as many findings of each cause, but one or more reads differently`);
  }
  return told;
}
const THE_CAUSE = 'forms that open';
function difference(before, now) {
  const lines = [];
  const forms125 = formLines(before.forms, now.forms, '');
  for (const section of new Set([...Object.keys(before.figures), ...Object.keys(now.figures)])) {
    const [was, is] = [before.figures[section] ?? {}, now.figures[section] ?? {}];
    for (const label of new Set([...Object.keys(is), ...Object.keys(was)]))
      if (was[label] !== is[label]) {
        const names = label === THE_CAUSE ? forms125.state.splice(0) : [];
        lines.push(
          [
            `${label}: ${String(was[label] ?? 'none')} to ${String(is[label] ?? 'none')}`,
            ...names,
          ].join('; '),
        );
      }
  }
  lines.push(...forms125.state, ...forms125.other);
  for (const [part, as] of [
    ['corrected', ", with the site's corrections"],
    ['demo', ', in the O3 dialect'],
  ]) {
    const { state, other } = formLines(before[part], now[part], as);
    lines.push(...state, ...other);
  }
  return lines;
}

// ---- Printing them.

const cell = (text) => String(text).replaceAll('|', '\\|');
function table(heads, rows) {
  const all = [heads, ...rows].map((row) => row.map(cell));
  const width = heads.map((_, i) => Math.max(3, ...all.map((row) => row[i].length)));
  const line = (row) => `| ${row.map((text, i) => text.padEnd(width[i])).join(' | ')} |`;
  return [line(all[0]), line(width.map((n) => '-'.repeat(n))), ...all.slice(1).map(line)];
}
const formTable = (part, inUse) =>
  table(
    ['Form', ...(inUse ? ['In use'] : []), 'State', 'Held for', 'Reported'],
    Object.entries(part).map(([file, form]) => [
      short(file),
      ...(inUse ? [form.inUse ? 'yes' : 'no'] : []),
      opens(form) ? 'opens' : 'held',
      opens(form) ? '' : heldWords(form.heldFor),
      heldWords(form.reported) === 'nothing' ? '' : heldWords(form.reported),
    ]),
  );
const page = (now) =>
  [
    '# The figures',
    '',
    '`npm run figures`, in `engine/`, writes this page and `engine/figures.json`. Not to be edited by hand.',
    'No figure here passes or fails anything: a changed one is told and explained in a line',
    '(`docs/checks-retired-as-figures.md`). `npm run figures -- --diff` tells what has changed since',
    'they were kept.',
    '',
    'What each cause is (H1 to H12, P1 to P11) is in the census: `npm run forms:census`.',
    ...Object.entries(now.figures).flatMap(([section, figures]) => [
      '',
      `## ${section}`,
      '',
      ...table(['What', 'Figure'], Object.entries(figures)),
    ]),
    '',
    "## Each of AMPATH's forms",
    '',
    ...formTable(now.forms, true),
    '',
    '## The forms the site corrects, read with its corrections',
    '',
    ...formTable(now.corrected, false),
    '',
    "## The O3 dialect's five demo forms, read with the mark",
    '',
    ...formTable(now.demo, false),
    '',
  ].join('\n');
/** The totals alone, for the terminal: the page has each form and each sentence. */
const totals = (now) => [
  ...Object.entries(now.figures).flatMap(([section, figures]) => [
    section,
    ...Object.entries(figures).map(([label, n]) => `  ${String(n).padStart(6)}  ${label}`),
    '',
  ]),
  'Held forms',
  ...Object.entries(now.forms)
    .filter(([, form]) => !opens(form))
    .map(
      ([file, form]) =>
        `  ${short(file)}: ${heldWords(form.heldFor)}${form.inUse ? ' (in use)' : ''}`,
    ),
  '',
];

const against = valueOf('--against') ?? KEPT;
const out = valueOf('--out');
const known = ['--diff', '--against', '--out', valueOf('--against'), out];
const odd = args.find((arg) => !known.includes(arg));
if (odd !== undefined) couldNot(`${odd} is not an option of this command.`);
const diffOnly = args.includes('--diff');
let before;
try {
  before = JSON.parse(fs.readFileSync(against, 'utf8'));
} catch (problem) {
  if (problem.code !== 'ENOENT' || valueOf('--against') !== undefined)
    couldNot(`the kept figures, ${against}, could not be read: ${problem.message}`);
}
const now = take();
const said = diffOnly ? [] : totals(now);
if (before === undefined) said.push('No figures were kept before these.');
else {
  const lines = difference(before, now);
  said.push(
    lines.length === 0
      ? 'No figure differs from the kept ones.'
      : 'What differs from the kept figures:',
    ...lines.map((line) => `  ${line}`),
  );
}
if (!diffOnly) {
  const [json, md] = out
    ? [path.join(out, 'figures.json'), path.join(out, 'figures.md')]
    : [KEPT, PAGE];
  fs.writeFileSync(json, `${JSON.stringify(now, null, 2)}\n`);
  fs.writeFileSync(md, page(now));
  said.push('', `Kept in ${json} and ${md}.`);
}
process.stdout.write(`${said.join('\n')}\n`);
