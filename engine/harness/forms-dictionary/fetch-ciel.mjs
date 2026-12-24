#!/usr/bin/env node
// Fetches CIEL concepts from Open Concept Lab, by CIEL number, into a cache file that
// build.mjs reads. The network supplies the key; none is sent or read here.
// Usage: node harness/forms-dictionary/fetch-ciel.mjs <ids.txt, one CIEL number a line> <cache.json>
import process from 'node:process';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const [idsPath, cachePath] = process.argv.slice(2);
const ids = readFileSync(idsPath, 'utf8')
  .split('\n')
  .map((s) => s.trim())
  .filter(Boolean);
const cache = existsSync(cachePath) ? JSON.parse(readFileSync(cachePath, 'utf8')) : {};
for (const id of ids) {
  if (cache[id]) continue;
  const url = `https://api.openconceptlab.org/orgs/CIEL/sources/CIEL/concepts/${id}/?includeMappings=true&verbose=true`;
  let body;
  try {
    body = execFileSync('curl', ['-s', '-m', '60', '-w', '\n%{http_code}', url], {
      encoding: 'utf8',
    });
  } catch {
    process.stderr.write(`${id}: request failed\n`);
    continue;
  }
  const code = body.slice(body.lastIndexOf('\n') + 1);
  const json = body.slice(0, body.lastIndexOf('\n'));
  cache[id] = code === '200' ? JSON.parse(json) : { notFound: true, status: Number(code) };
  if (code !== '200') process.stderr.write(`${id}: HTTP ${code}\n`);
}
writeFileSync(cachePath, JSON.stringify(cache) + '\n');
process.stderr.write(`cache holds ${Object.keys(cache).length} concepts\n`);
