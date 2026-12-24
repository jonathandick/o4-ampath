#!/usr/bin/env node
// Checks the dictionary file against the form files, read again here independently of
// build.mjs: the file parses; every concept the forms name (any "concept" key, any last-visit
// lookup getValue('...')) has exactly one entry; there is no entry the forms do not name; every
// entry has a source from the list, and a stand-in says where its datatype came from.
// Usage: node harness/forms-dictionary/check.mjs <openmrs-content-amrs checkout> [dictionary.json]
import console from 'node:console';
import process from 'node:process';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const [
  contentRoot,
  dictPath = join(dirname(fileURLToPath(import.meta.url)), 'ampath-dictionary.json'),
] = process.argv.slice(2);
const formsDir = join(contentRoot, 'configuration', 'backend_configuration', 'ampathforms');
const problems = [];
const dict = JSON.parse(readFileSync(dictPath, 'utf8'));
const SOURCES = new Set(['content-package', 'ampath-2020-export', 'ciel', 'stand-in']);

const namedIds = new Set();
const files = readdirSync(formsDir).filter((f) => f.endsWith('.json'));
for (const f of files) {
  const text = readFileSync(join(formsDir, f), 'utf8');
  const visit = (x, key) => {
    if (Array.isArray(x)) x.forEach((v) => visit(v, key));
    else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) visit(v, k);
    else if (typeof x === 'string') {
      if (key === 'concept' && x.trim()) namedIds.add(x.trim());
      for (const m of x.matchAll(/getValue\(([^)]*)\)/g))
        for (const q of m[1].matchAll(/['"]([^'"]+)['"]/g))
          for (const p of q[1].split('.')) if (p.trim()) namedIds.add(p.trim());
    }
  };
  visit(JSON.parse(text), null);
}
const keys = Object.keys(dict.concepts);
const keySet = new Set(keys);
if (keySet.size !== keys.length) problems.push('duplicate keys');
for (const id of namedIds)
  if (!keySet.has(id)) problems.push(`named by the forms, no entry: ${id}`);
for (const k of keys) if (!namedIds.has(k)) problems.push(`entry the forms do not name: ${k}`);
const counts = {};
for (const [k, e] of Object.entries(dict.concepts)) {
  if (!SOURCES.has(e.source)) problems.push(`${k}: source "${e.source}" is not one of the list`);
  if (e.source === 'stand-in' && !e.datatypeFrom)
    problems.push(`${k}: stand-in without datatypeFrom`);
  if (!e.datatype && e.source === 'stand-in') problems.push(`${k}: stand-in without a datatype`);
  counts[e.source] = (counts[e.source] ?? 0) + 1;
}
const total = Object.values(counts).reduce((a, b) => a + b, 0);
if (dict.counts.total !== total)
  problems.push(`counts.total ${dict.counts.total} but ${total} entries`);
for (const [s, n] of Object.entries(counts))
  if (dict.counts.bySource[s]?.all !== n)
    problems.push(`counts.bySource.${s}.all disagrees with the entries (${n})`);
console.log(
  `forms ${files.length}; concepts named ${namedIds.size}; entries ${keys.length}; by source ${JSON.stringify(counts)}`,
);
if (problems.length) {
  console.log(`FAIL: ${problems.length} problem(s)`);
  for (const p of problems.slice(0, 50)) console.log(`  ${p}`);
  process.exit(1);
}
console.log('PASS');
