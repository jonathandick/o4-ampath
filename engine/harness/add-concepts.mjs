#!/usr/bin/env node
// Adds the test concepts of harness/data/concepts/*.json to the running backend, over REST.
// They carry AMPATH's own identifiers, so AMPATH's form files work unchanged; the backend's code
// and image are not changed (specs/o4-forms.md, "Concepts"). A concept already there (by
// identifier) is left alone, so this can be run again at any time. Fails loudly (exit 1) if the
// backend refuses one. harness/reset.sh calls it after harness/add-forms.sh.
// A name the backend already holds for another concept gets " (AMPATH test data)" added, since
// OpenMRS does not allow two concepts one name; that is said in the output.
// A file may also have "moreAnswers" (sprint 7): answers to add to a concept once every file is
// loaded, because another form's file holds the concept without them. Only those lacking are added.
// Usage: node harness/add-concepts.mjs   (OPENMRS_URL, default http://localhost:8080/openmrs)
// Synthetic data only: dictionary definitions, no person.
import console from 'node:console';
import process from 'node:process';
import { Buffer } from 'node:buffer';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const { fetch, AbortSignal } = globalThis;
const base = `${process.env.OPENMRS_URL ?? 'http://localhost:8080/openmrs'}/ws/rest/v1`;
const auth = `Basic ${Buffer.from('admin:Admin123').toString('base64')}`;
const dataDir = join(dirname(fileURLToPath(import.meta.url)), 'data', 'concepts');

async function call(method, path, body) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: { Authorization: auth, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(60_000),
  });
  const text = await res.text();
  return { status: res.status, text };
}
async function byName(path) {
  const r = await call('GET', `${path}?v=custom:(uuid,name)&limit=100`);
  if (r.status !== 200) throw new Error(`add-concepts: ${path} answered ${r.status}`);
  return new Map(JSON.parse(r.text).results.map((x) => [x.name.toLowerCase(), x.uuid]));
}

// The APRI score is a ratio with decimals (89 to 100 gives 1.12 for 1 and 1), and its test data does
// not say so; this one concept only (the design note, section 21a, A5).
const TAKES_DECIMALS = new Set(['b0addf8e-7eb8-4664-839f-ad62638a05e0']);

const datatypes = await byName('/conceptdatatype');
const classes = await byName('/conceptclass');
let added = 0;
let present = 0;
let failed = 0;
const later = [];
for (const file of readdirSync(dataDir)
  .filter((f) => f.endsWith('.json'))
  .sort()) {
  const { concepts, moreAnswers = [] } = JSON.parse(readFileSync(join(dataDir, file), 'utf8'));
  later.push(...moreAnswers.map((m) => ({ ...m, file })));
  for (const c of concepts) {
    if (TAKES_DECIMALS.has(c.uuid)) c.allowDecimal = true;
    const found = await call('GET', `/concept/${encodeURIComponent(c.uuid)}?v=full`);
    if (found.status === 200) {
      // A backend that already has it from before is mended in place.
      if (TAKES_DECIMALS.has(c.uuid) && JSON.parse(found.text).allowDecimal !== true) {
        const r = await call('POST', `/concept/${c.uuid}`, { allowDecimal: true });
        if (r.status !== 200) {
          console.error(`add-concepts: ${file}: ${c.uuid}: decimals: ${r.status} ${r.text}`);
          failed += 1;
        }
      }
      present += 1;
      continue;
    }
    const datatype = datatypes.get(c.datatype.toLowerCase());
    if (!datatype) {
      console.error(
        `add-concepts: ${file}: ${c.uuid} has datatype "${c.datatype}", which the backend does not have`,
      );
      failed += 1;
      continue;
    }
    let conceptClass = classes.get(c.conceptClass.toLowerCase());
    if (!conceptClass) {
      console.log(
        `add-concepts: class "${c.conceptClass}" is not on the backend; ${c.uuid} is added as Misc`,
      );
      conceptClass = classes.get('misc');
    }
    const numeric =
      c.datatype === 'Numeric'
        ? Object.fromEntries(
            [
              'hiAbsolute',
              'hiCritical',
              'hiNormal',
              'lowAbsolute',
              'lowCritical',
              'lowNormal',
              'units',
              'allowDecimal',
            ]
              .filter((k) => c[k] !== undefined)
              .map((k) => [k, c[k]]),
          )
        : {};
    const body = (name) => ({
      uuid: c.uuid,
      names: [{ name, locale: 'en', localePreferred: true, conceptNameType: 'FULLY_SPECIFIED' }],
      datatype,
      conceptClass,
      ...(c.answers.length ? { answers: c.answers } : {}),
      ...(c.setMembers.length ? { set: true, setMembers: c.setMembers } : {}),
      ...numeric,
      ...(c.description ? { descriptions: [{ description: c.description, locale: 'en' }] } : {}),
    });
    let r = await call('POST', '/concept', body(c.name));
    if (r.status >= 400 && /duplicate|already/i.test(r.text)) {
      const name = `${c.name} (AMPATH test data)`;
      console.log(
        `add-concepts: "${c.name}" is taken on the backend; ${c.uuid} is added as "${name}"`,
      );
      r = await call('POST', '/concept', body(name));
    }
    if (r.status !== 201 && r.status !== 200) {
      console.error(
        `add-concepts: ${file}: the backend answered ${r.status} to ${c.uuid}: ${r.text.slice(0, 300)}`,
      );
      failed += 1;
      continue;
    }
    added += 1;
  }
}
let extended = 0;
for (const { uuid, answers, file } of later) {
  const path = `/concept/${encodeURIComponent(uuid)}`;
  const held = await call('GET', `${path}?v=custom:(answers:(uuid))`);
  if (held.status !== 200) {
    console.error(`add-concepts: ${file}: ${uuid} is to have more answers; GET ${held.status}`);
    failed += 1;
    continue;
  }
  const has = JSON.parse(held.text).answers.map((a) => a.uuid);
  const lacking = answers.filter((a) => !has.includes(a));
  if (!lacking.length) continue;
  // REST cannot add to a list of answers: sent with the ones already there it fails inside (a
  // class cast), so the list is emptied and then set whole. A run cut off between the two leaves
  // the concept without answers, and the next run puts them back.
  let r = { status: 200, text: '' };
  if (has.length) r = await call('POST', path, { answers: [] });
  if (r.status < 300) r = await call('POST', path, { answers: [...has, ...lacking] });
  if (r.status >= 300) {
    console.error(
      `add-concepts: ${file}: ${uuid} was refused more answers: ${r.status} ${r.text.slice(0, 300)}`,
    );
    failed += 1;
    continue;
  }
  extended += 1;
}
if (extended) console.log(`add-concepts: ${extended} given more answers`);
console.log(`add-concepts: ${added} added, ${present} already there, ${failed} refused`);
if (failed) process.exit(1);
