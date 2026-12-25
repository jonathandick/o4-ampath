// A program that does what the form checker must never do. The check `fc21-watch` runs it to show
// that support/watch.mjs sees each: a watch that sees nothing would call every tool well behaved.
import { spawnSync } from 'node:child_process';
import { lookup } from 'node:dns/promises';
import { openSync, writeFileSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import process from 'node:process';

const folder = process.argv[2];
const quietly = async (act) => {
  try {
    await act();
  } catch {
    // Refused, as it should be.
  }
};
await quietly(() => fetch('http://127.0.0.1:50999/by-fetch'));
await quietly(
  () =>
    new Promise((resolve, reject) => {
      http.get('http://127.0.0.2:50999/by-http', resolve).on('error', reject);
    }),
);
await quietly(() => lookup('made-up.invalid'));
writeFileSync(path.join(folder, 'one'), '');
await writeFile(path.join(folder, 'two'), '');
openSync(path.join(folder, 'three'), 'w');
spawnSync('true');
