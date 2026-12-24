#!/usr/bin/env node
// The guard of this public repository. It refuses what must never be published here.
//
//   node checks/guard.mjs               every file kept in git, and every commit (message,
//                                       author and committer) reachable from HEAD
//   node checks/guard.mjs --text <file> one text, such as a pull request's description or a
//                                       merge message, before it is sent
//
// Exit code 0: nothing refused. 1: something refused, each named with its place.
//
// What it refuses:
//   1. a personal name on its list, an email address, a link to a coding session, the name of
//      an AI model or its maker, a co-author or generated-by line;
//   2. the names of the workshop's private documents;
//   3. either of the two secret-looking settings of AMPATH's public configuration, by name;
//   4. a form file in forms/files/ that differs from forms/files.sha256.json (the hashes of
//      AMPATH's files at the commit forms/SOURCE.md names), or a file added or missing there;
//   5. anything in engine/ that reads from site/, modules/ or test-backend/;
//   6. a workflow file for GitHub Actions;
//   7. a commit whose author or committer, by name or by email, is not The O4 contributors.
//      A merge made on GitHub's own pages puts the account's name there: merge by a push.
// What it cannot see: whether data is made up, and whether a sentence quotes somebody. Those
// stay with the writer.
//
// AMPATH's form files and the lockfile are other people's text, kept unchanged: they are read
// for rule 3 and hashed for rule 4, and not for rule 1.
//
// Two exceptions to rule 1, allowed by the project's owner on 24 Dec 2026, and no others:
//   a. in a lockfile (a file named package-lock.json, npm-shrinkwrap.json, yarn.lock or
//      pnpm-lock.yaml) an email address is not refused: the public packages' maintainers'
//      addresses are part of its text. Everything else is still refused there;
//   b. the build tool's header (the two words of a generator's header and then the tool's own
//      name, o4-assemble) is not refused in two places: the files of the tool's own folder,
//      engine/packages/assemble/, and the files it writes, which all lie in the folder
//      node_modules/.cache/o4-assemble/ of the site it builds. In any other file it is refused,
//      and so it is in a commit's message or a text given with --text. The same two words
//      before anything else are refused everywhere.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// The words are written in pieces so that this file does not refuse itself.
const j = (...parts) => parts.join('');
const account = j('jona', 'than', 'di', 'ck'); // the GitHub account in addresses is allowed
const rules = [
  ['a personal name', new RegExp(j('\\b(jona', 'than|', 'di', 'ck)\\b'), 'i')],
  ['a personal name', new RegExp(j('jona', 'than[ ._-]+d'), 'i')],
  ['an email address', /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}\b/],
  ['a link to a coding session', new RegExp(j('cla', 'ude\\.ai|\\bsession', '_[0-9A-Za-z]{8,}'), 'i')],
  [
    'the name of an AI model or its maker',
    new RegExp(j('\\b(cla', 'ude|anth', 'ropic|fa', 'ble|op', 'us|son', 'net|hai', 'ku|open', 'ai|chat', 'gpt|gpt-?[0-9]|gem', 'ini|cop', 'ilot)\\b'), 'i'),
  ],
  ['a co-author or generated-by line', new RegExp(j('co-auth', 'ored-by|generated (with|by)'), 'i')],
  [
    "the name of one of the workshop's private documents",
    new RegExp(j('agent', '-log|docs/deci', 'sions|o4-forms-archi', 'tecture|docs/hist', 'ory/'), 'i'),
  ],
  ['a secret-looking setting of AMPATH', new RegExp(j('claims', 'Key|otp', 'Key'))],
];
const secretOnly = rules.slice(-1);
const who = ['The O4 contributors', 'o4-contributors@users.noreply.github.com'];
const allowedEmails = /@users\.noreply\.github\.com$/;
const lockfile = /(^|\/)(package-lock\.json|npm-shrinkwrap\.json|yarn\.lock|pnpm-lock\.yaml)$/;
const notEmails = rules.filter(([what]) => what !== 'an email address');
const toolHeader = new RegExp(j('Gener', 'ated by o4-assemble\\b'), 'g');
const toolsFiles = /^engine\/packages\/assemble\/|(^|\/)node_modules\/\.cache\/o4-assemble\//;

function refusalsIn(text, which = rules, toolHeaderAllowed = false) {
  const found = [];
  const lines = text.split('\n');
  lines.forEach((line, i) => {
    let read = line.replaceAll(new RegExp(`${account}/`, 'g'), '');
    if (toolHeaderAllowed) read = read.replaceAll(toolHeader, '');
    for (const [what, pattern] of which) {
      const hit = pattern.exec(read);
      if (!hit) continue;
      if (what === 'an email address' && allowedEmails.test(hit[0])) continue;
      found.push(`line ${String(i + 1)}: ${what}`);
    }
  });
  return found;
}

const problems = [];
const args = process.argv.slice(2);
if (args[0] === '--text') {
  for (const p of refusalsIn(readFileSync(args[1], 'utf8'))) problems.push(`${args[1]}, ${p}`);
} else {
  const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 });
  const files = git('ls-files', '-z').split('\0').filter(Boolean);
  const binary = /\.(png|ico|jpg|jpeg|gif|woff2?)$/i;
  for (const file of files) {
    if (file === 'foundation') continue; // the pin: a commit number, not a file
    if (/^\.github\/workflows\//.test(file)) problems.push(`${file}: a workflow file for GitHub Actions`);
    if (binary.test(file)) continue;
    const text = readFileSync(path.join(root, file), 'utf8');
    const othersText = file.startsWith('forms/files/') || file === 'site/package-lock.json';
    const which = othersText ? secretOnly : lockfile.test(file) ? notEmails : rules;
    for (const p of refusalsIn(text, which, toolsFiles.test(file))) problems.push(`${file}, ${p}`);
    if (file.startsWith('engine/') && /(\.\.\/)+(site|modules|test-backend)\//.test(text))
      problems.push(`${file}: the engine reads from the distribution's own folders`);
  }
  // Rule 4: the form files against their recorded hashes.
  const recorded = JSON.parse(readFileSync(path.join(root, 'forms/files.sha256.json'), 'utf8'));
  const dir = path.join(root, 'forms/files');
  const there = existsSync(dir) ? readdirSync(dir).sort() : [];
  for (const name of there) {
    const hash = createHash('sha256').update(readFileSync(path.join(dir, name))).digest('hex');
    if (!(name in recorded)) problems.push(`forms/files/${name}: not in forms/files.sha256.json`);
    else if (recorded[name] !== hash) problems.push(`forms/files/${name}: differs from its source`);
  }
  for (const name of Object.keys(recorded))
    if (!there.includes(name)) problems.push(`forms/files/${name}: recorded but missing`);
  // Every commit reachable from HEAD: who made it (rule 7), then its message. The name or
  // address that is refused is not printed: this output may be copied into public places.
  const log = git('log', '--format=%H%x01%an%x01%ae%x01%cn%x01%ce%x01%B%x02');
  for (const entry of log.split('\x02')) {
    const [hash, authorName, authorEmail, committerName, committerEmail, message] = entry
      .trim()
      .split('\x01');
    if (!hash) continue;
    const commit = `commit ${hash.slice(0, 10)}`;
    for (const [role, name, email] of [
      ['author', authorName, authorEmail],
      ['committer', committerName, committerEmail],
    ])
      if (name !== who[0] || email !== who[1])
        problems.push(`${commit}: the ${role} is not The O4 contributors`);
    for (const p of refusalsIn(message ?? '')) problems.push(`${commit} message, ${p}`);
  }
  if (problems.length === 0)
    process.stdout.write(`guard: nothing refused (${String(files.length)} files, ${String(there.length)} form files, ${String(log.split('\x02').length - 1)} commits)\n`);
}
if (problems.length > 0) {
  process.stderr.write(`guard: REFUSED, ${String(problems.length)} place(s):\n`);
  for (const p of problems) process.stderr.write(`  - ${p}\n`);
  process.exit(1);
}
