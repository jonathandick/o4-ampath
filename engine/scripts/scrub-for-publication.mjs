#!/usr/bin/env node
// The scrub this folder went through before it was published, kept so that it can be run again
// on anything copied in later.
//
//   node engine/scripts/scrub-for-publication.mjs            say what is found, by kind and place
//   node engine/scripts/scrub-for-publication.mjs --write    first make the rewrites listed below
//
// Exit code 0: nothing of a kind marked "must" is left. 1: something is.
//
// What it looks for (the words are written in pieces so that this file does not find itself):
//   must    a personal name on its list; an email address; a link to a working session or its
//           id; the name of an AI model or its maker; a co-author line or a made-by-a-tool line; the
//           name of a private working document; either secret-looking setting of AMPATH's
//           public configuration
//   listed  (counted, for a reader to judge; not refused) a role named beside a date; words in
//           quotation marks beside such a role; a working tier; a sum of money; an email
//           address in a lockfile (the public packages' maintainers'); the build tool's own
//           header, which names o4-assemble (the two things the public guard lets through by name)
// What it rewrites, with --write: the names of private working documents become a plain phrase;
// a few quoted answers and personal attributions are taken out, the rule they record is kept;
// a generator's header says "written by"; two constants whose name looked
// like a session's id are renamed.
// What it leaves alone, as other people's text: AMPATH's form files (links into forms/files),
// the dictionary copy, the concept data, lockfiles, pictures.
import { readFileSync, writeFileSync, lstatSync, readdirSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const j = (...p) => p.join('');
const must = [
  ['a personal name', new RegExp(j('\\b(jona', 'than|', 'di', 'ck)\\b|jona', 'than[ ._-]+d'), 'i')],
  ['an email address', /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}\b/],
  ['a session link or id', new RegExp(j('cla', 'ude\\.ai|\\bsession', '_[0-9A-Za-z]{8,}'), 'i')],
  ['an AI model or its maker', new RegExp(j('\\b(cla', 'ude|anth', 'ropic|fa', 'ble|op', 'us|son', 'net|hai', 'ku|open', 'ai|chat', 'gpt|gpt-?[0-9]|gem', 'ini|cop', 'ilot)\\b'), 'i')],
  ['a co-author or generated-by line', new RegExp(j('co-auth', 'ored-by|generated (with|by)'), 'i')],
  ['a private working document', new RegExp(j('agent', '-log|docs/deci', 'sions|o4-forms-archi', 'tecture|docs/hist', 'ory/'), 'i')],
  ['a secret-looking setting', new RegExp(j('claims', 'Key|otp', 'Key'))],
];
const listed = [
  ['a role beside a date', /\b(owner|architect)\b[^\n]{0,40}\b\d{1,2} (Nov|Dec) 2026\b/i],
  ['quoted words beside a role', /\bowner('s)?\b[^\n]{0,60}\("[^"\n]{2,80}"\)|\("[^"\n]{2,80}"\)[^\n]{0,20}\bowner\b/i],
  ['a working tier', /\b(top|second|middle|small)[ -]tier\b/i],
  ['a sum of money', /\$\d+(\.\d\d)?\b(?! *[,)}\]`'"/\\|])/],
  ['an email address in a lockfile', /(?!)/],
  ["the build tool's own header", /(?!)/],
];
const lockfile = /(^|\/)(package-lock\.json|npm-shrinkwrap\.json|yarn\.lock|pnpm-lock\.yaml)$/;
const email = must[1][1];
const toolHeader = new RegExp(j('Gener', 'ated by o4-assemble\\b'), 'g');
const design = j('o4-forms-archi', 'tecture');
const rewrites = [
  [new RegExp(j('`?docs/design/', design, '\\.md`?'), 'g'), 'the design note'],
  [new RegExp(design, 'g'), 'the design note'],
  [new RegExp(j('`?docs/deci', 'sions\\.md`?'), 'g'), 'the decisions record'],
  [new RegExp(j('`?docs/agent', '-log\\.md`?'), 'g'), 'the work record'],
  [new RegExp(j('`?docs/hist', 'ory/[A-Za-z0-9._-]*`?'), 'g'), 'the earlier status pages'],
  [/ \("Yes\. Agree with all four"; the words above are kept as they were asked\)/g, ' (the words above are kept as they were asked)'],
  [/ \("I'll go with your recommendation"\)/g, ''],
  [/as the owner answered on 22 Dec 2026 \("Cursor to Add box"\)/g, 'as answered on 22 Dec 2026 (the cursor goes to the box that adds one)'],
  [/, "Agree with(\s*\n\s*\/\/\s*|\s+)recs"/g, ''],
  [new RegExp(j(' \\(for Jona', 'than\\)'), 'g'), ''],
  [new RegExp(j('Second tier \\(Op', 'us\\), one session'), 'g'), 'One session'],
  [/A survey, second tier, one session\./g, 'A survey, one session.'],
  [/\b(A|a) small-tier helper\b/g, '$1 helper'],
  [new RegExp(j('\\bGener', 'ated by (scripts/make-who-tables|packages/forms/scripts/make-key-table)'), 'g'), 'Written by $1'],
  [new RegExp(j('\\bGener', 'ated by command, never by hand\\b'), 'g'), 'Made by command, never by hand'],
  [/\bSESSION_(PROVIDER|LOCATION)\b/g, 'SIGNED_IN_$1'],
];

const othersText = (f) =>
  f.startsWith('harness/forms/ampath/') && !f.endsWith('README.md') ||
  f === 'harness/forms-dictionary/ampath-dictionary.json' ||
  f.startsWith('harness/data/concepts/') ||
  lockfile.test(f);
const skip = /(^|\/)(node_modules|\.results|dist|test-results)(\/|$)/;
const binary = /\.(png|ico|jpg|jpeg|gif|woff2?)$/i;
function* walk(dir) {
  for (const name of readdirSync(path.join(root, dir)).sort()) {
    const rel = dir ? `${dir}/${name}` : name;
    if (skip.test(rel)) continue;
    const s = lstatSync(path.join(root, rel));
    if (s.isDirectory()) yield* walk(rel);
    else if (s.isFile() && !binary.test(rel)) yield rel;
  }
}

const write = process.argv.includes('--write');
const found = new Map();
const note = (kind, place) => found.set(kind, [...(found.get(kind) ?? []), place]);
let rewritten = 0;
for (const file of walk('')) {
  let text = readFileSync(path.join(root, file), 'utf8');
  if (write && !othersText(file) && file !== 'scripts/scrub-for-publication.mjs') {
    let next = text;
    for (const [from, to] of rewrites) next = next.replace(from, to);
    if (next !== text) {
      writeFileSync(path.join(root, file), next);
      rewritten += 1;
      text = next;
    }
  }
  const rules = othersText(file) ? must.slice(-1) : [...must, ...listed];
  text.split('\n').forEach((whole, i) => {
    if (lockfile.test(file) && email.test(whole)) note('an email address in a lockfile', `${file}:${String(i + 1)}`);
    if (!othersText(file) && whole.search(toolHeader) !== -1) note("the build tool's own header", `${file}:${String(i + 1)}`);
    const line = othersText(file) ? whole : whole.replaceAll(toolHeader, '');
    for (const [kind, pattern] of rules) {
      const hit = pattern.exec(line);
      if (!hit) continue;
      if (kind === 'an email address' && /@users\.noreply\.github\.com$/.test(hit[0])) continue;
      note(kind, `${file}:${String(i + 1)}`);
    }
  });
}
if (write) process.stdout.write(`scrub: ${String(rewritten)} file(s) rewritten\n`);
let refused = 0;
for (const [kind] of [...must, ...listed]) {
  const places = found.get(kind) ?? [];
  const isMust = must.some(([k]) => k === kind);
  if (isMust) refused += places.length;
  process.stdout.write(`${isMust ? 'must  ' : 'listed'}  ${kind}: ${String(places.length)}\n`);
  if (isMust || process.argv.includes('--places')) for (const p of places) process.stdout.write(`          ${p}\n`);
}
process.stdout.write(refused === 0 ? 'scrub: nothing that must go is left\n' : `scrub: ${String(refused)} place(s) must still be dealt with\n`);
process.exit(refused === 0 ? 0 : 1);
