#!/usr/bin/env node
// What the new count needs on the Docker backend and does not find there (npm run
// check:forms-count; the design note, section 22i, item 3): the concepts that
// the forms in use that open name, the kinds of visit record they are saved as, a form record for
// each, and a provider record for the test administrator's login. For the count alone:
// harness/add-concepts.mjs is not touched, and harness/reset.sh does not call this.
//
// **It never stops on a concept.** One the backend refuses, or one with no kind of answer in our
// dictionary file and none that the forms show, is left out, printed by name, and written to e2e/forms-count/.results/left-out.json,
// where the count reads it. A question that lists an answer left out is loaded without that answer.
// What is already there is skipped, so a second run loads nothing. One thing there is changed: a
// yes/no concept held as true/false, where a form gives it answers, is made a list (as below).
// - A yes/no concept that a form gives answers to is loaded as a list, as sprint 5 ruled for the
//   concepts of harness/data/concepts ("datatypeInSource" there).
// - Our dictionary file calls one kind "Number"; the backend's name for it is "Numeric".
// - Where our file gives no kind and the forms ask for the concept in text boxes only, it is Text.
// - The backend refuses a list that holds a concept of numbers among its answers (a fault of its
//   REST service). Such a list is loaded without them, and that is printed; the forms tick them all
//   the same, and the server takes the tick.
//
// Against the Docker backend in harness/ only (OPENMRS_URL, default http://localhost:8080/openmrs);
// never the public dev3 server. Dictionary definitions with AMPATH's own ids; no person.
//   node harness/forms-count-concepts.mjs
import console from 'node:console';
import process from 'node:process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { URL, fileURLToPath } from 'node:url';
import { BACKEND, fixtures, sprint6Fixtures } from './forms-fixtures.mjs';

const { fetch, AbortSignal } = globalThis;
const fromRoot = (file) => new URL(`../${file}`, import.meta.url);
const SURVEY = 'docs/proposals/survey-ampath-forms-in-use-22-dec.md';
const FORMS = 'harness/forms/ampath';
const DICTIONARY = 'harness/forms-dictionary/ampath-dictionary.json';
const RESULTS = 'e2e/forms-count/.results';

/** The id of the form record the count saves a form under, always the same for one file's name. */
export function formRecordOf(file) {
  const h = createHash('sha1').update(`o4 forms count: ${file}`).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

/**
 * The forms the census counts as "forms in use that open", by the same table of the survey and the
 * same core, and how many are in use: by their files' names, without ".json".
 */
export function formsInUseThatOpen(forms) {
  const dictionary = JSON.parse(readFileSync(fromRoot(DICTIONARY), 'utf8'));
  const inUse = readFileSync(fromRoot(SURVEY), 'utf8')
    .split('\n')
    .map((line) => line.split('|').map((cell) => cell.trim()))
    .filter((cells) => /^\d+$/.test(cells[1] ?? '') && cells[7] === 'Likely in use')
    .map((cells) => cells[2]);
  const open = [];
  for (const file of inUse) {
    const text = readFileSync(fromRoot(`${FORMS}/${file}.json`), 'utf8');
    if (forms.readForm(text, dictionary).report.held.length > 0) continue;
    const concepts = Object.fromEntries(
      forms
        .conceptsNamed(text)
        .flatMap((id) => (dictionary.concepts[id] ? [[id, dictionary.concepts[id]]] : [])),
    );
    const read = forms.readForm(text, { concepts });
    if (read.report.held.length === 0 && read.model) open.push({ file, text, model: read.model });
  }
  return { inUse: inUse.length, open, dictionary: dictionary.concepts };
}

async function call(method, path, body) {
  const res = await fetch(`${BACKEND.base}/ws/rest/v1${path}`, {
    method,
    headers: { Authorization: BACKEND.authorization, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(120_000),
  });
  const text = await res.text();
  let json;
  try {
    json = text ? JSON.parse(text) : undefined;
  } catch {
    json = undefined;
  }
  return { status: res.status, json, text };
}
const ok = async (method, path, body) => {
  const r = await call(method, path, body);
  if (r.status >= 300) throw new Error(`${method} ${path}: ${r.status} ${r.text.slice(0, 300)}`);
  return r.json;
};
const byName = async (path) =>
  new Map(
    (await ok('GET', `${path}?v=custom:(uuid,name)&limit=100`)).results.map((x) => [
      x.name.toLowerCase(),
      x.uuid,
    ]),
  );
const everyQuestion = (list) => list.flatMap((q) => [q, ...everyQuestion(q.questions)]);

async function loadConcepts(open, dictionary) {
  const wanted = new Set();
  const answeredWith = new Map();
  const namedBy = new Map();
  const askedAs = new Map();
  for (const { file, text, model } of open) {
    for (const id of forms.conceptsNamed(text)) {
      if (dictionary[id]) wanted.add(id);
      namedBy.set(id, [...(namedBy.get(id) ?? []), file]);
    }
    for (const q of everyQuestion(
      model.pages.flatMap((p) => p.sections).flatMap((s) => s.questions),
    )) {
      if (!q.concept) continue;
      askedAs.set(q.concept, (askedAs.get(q.concept) ?? new Set()).add(q.kind));
      if (q.answers.length > 0) {
        const given = answeredWith.get(q.concept) ?? new Set();
        for (const a of q.answers) given.add(a.concept);
        answeredWith.set(q.concept, given);
      }
    }
  }
  const textOnly = (id) => {
    const kinds = [...(askedAs.get(id) ?? [])];
    return kinds.length > 0 && kinds.every((k) => k === 'text' || k === 'textarea');
  };
  const datatypes = await byName('/conceptdatatype');
  const classes = await byName('/conceptclass');
  // What is there already, asked a hundred at a time.
  const there = new Set();
  const ids = [...wanted];
  for (let i = 0; i < ids.length; i += 100) {
    const page = ids.slice(i, i + 100);
    const { results } = await ok(
      'GET',
      `/concept?references=${page.map(encodeURIComponent).join(',')}&limit=100&v=custom:(uuid)`,
    );
    for (const { uuid } of results) there.add(uuid.toLowerCase());
  }
  // An id that is not a uuid is looked for by itself: the page gives the server's own id for it.
  for (const id of ids)
    if (
      id.length !== 36 &&
      (await call('GET', `/concept/${encodeURIComponent(id)}`)).status === 200
    )
      there.add(id.toLowerCase());
  const before = ids.filter((id) => there.has(id.toLowerCase())).length;
  const leftOut = [];
  const begun = new Set();
  const shortened = [];
  let added = 0;
  const add = async (id) => {
    const key = id.toLowerCase();
    if (there.has(key) || begun.has(key)) return;
    begun.add(key);
    const entry = dictionary[id];
    const listed = [...new Set([...(entry.answers ?? []), ...(answeredWith.get(id) ?? [])])];
    const answers = listed.filter((a) => wanted.has(a));
    const members = (entry.setMembers ?? []).filter((m) => wanted.has(m));
    // What a concept points to is loaded before it.
    for (const each of [...answers, ...members]) await add(each);
    const name = (entry.names?.fullySpecified ?? id).trim();
    const leave = (why) =>
      leftOut.push({ uuid: id, name, why, forms: [...new Set(namedBy.get(id) ?? [])] });
    const stated = entry.datatype ?? (textOnly(id) ? 'Text' : undefined);
    const kind = stated === 'Number' ? 'Numeric' : stated;
    if (!kind) return leave('our dictionary file gives no kind of answer for it');
    const asList = kind === 'Boolean' && answeredWith.has(id);
    const datatype = datatypes.get((asList ? 'Coded' : kind).toLowerCase());
    if (!datatype) return leave(`the backend has no kind of answer called "${kind}"`);
    const body = (called) => ({
      uuid: id,
      names: [
        { name: called, locale: 'en', localePreferred: true, conceptNameType: 'FULLY_SPECIFIED' },
      ],
      datatype,
      conceptClass: classes.get((entry.class ?? 'Misc').toLowerCase()) ?? classes.get('misc'),
      ...(kind === 'Coded' || asList
        ? { answers: answers.filter((a) => there.has(a.toLowerCase())) }
        : {}),
      ...(members.length
        ? { set: true, setMembers: members.filter((m) => there.has(m.toLowerCase())) }
        : {}),
      ...(kind === 'Numeric'
        ? {
            ...(entry.limits ?? {}),
            ...(entry.units ? { units: entry.units } : {}),
            ...(entry.allowDecimal === undefined ? {} : { allowDecimal: entry.allowDecimal }),
          }
        : {}),
    });
    const create = async (of) => {
      const first = await call('POST', '/concept', of(name));
      return first.status >= 400 && /duplicate|already/i.test(first.text)
        ? call('POST', '/concept', of(`${name} [${id.slice(0, 8)}] (AMPATH test data)`))
        : first;
    };
    let r = await create(body);
    if (r.status >= 400 && /ConceptNumeric cannot be cast/.test(r.text)) {
      const numbers = answers.filter((a) => /^Num(ber|eric)$/.test(dictionary[a]?.datatype));
      r = await create((called) => ({
        ...body(called),
        answers: body(called).answers.filter((a) => !numbers.includes(a)),
      }));
      if (r.status < 300) shortened.push({ name, without: numbers });
    }
    if (r.status >= 300)
      return leave(
        `the backend refused it (${r.status}): ${(r.json?.error?.message ?? r.text).replace(/\s+/g, ' ').slice(0, 200)}`,
      );
    there.add(key);
    added += 1;
  };
  for (const id of ids) await add(id);
  const madeLists = [];
  for (const [id, given] of answeredWith) {
    if (!there.has(id.toLowerCase())) continue;
    const path = `/concept/${encodeURIComponent(id)}`;
    const held = await call('GET', `${path}?v=custom:(display,datatype:(name))`);
    if (held.json?.datatype?.name !== 'Boolean') continue;
    const r = await call('POST', path, {
      datatype: datatypes.get('coded'),
      answers: [...given].filter((a) => there.has(a.toLowerCase())),
    });
    // Refused where something is already recorded under it: said, and the count meets it as it is.
    madeLists.push({ name: held.json.display, refused: r.status >= 300 ? r.status : null });
  }
  const notInFile = [...namedBy.entries()].filter(([id]) => !dictionary[id]);
  return { asked: ids.length, before, added, leftOut, notInFile, shortened, madeLists };
}

async function loadRecords(open) {
  let types = 0;
  let records = 0;
  for (const { file, model } of open) {
    const type = model.encounterType;
    const short = file.replace(/^poc /i, '');
    const mark = createHash('sha1').update(file).digest('hex').slice(0, 6);
    if (type && (await call('GET', `/encountertype/${type}`)).status !== 200) {
      await ok('POST', '/encountertype', {
        uuid: type,
        name: `${short.slice(0, 24).trim()} ${mark} (test data)`,
        description: `Synthetic test data: the encounter type identifier of AMPATH's ${short}`,
      });
      types += 1;
    }
    const record = formRecordOf(file);
    if ((await call('GET', `/form/${record}`)).status === 200) continue;
    await ok('POST', '/form', {
      uuid: record,
      name: `${short} (forms count)`,
      version: model.version ?? '1.0',
      encounterType: type,
      published: true,
    });
    records += 1;
  }
  return { types, records };
}

/** The test administrator's own provider record, made as test data where there is none. */
async function loginProvider() {
  const { currentProvider, user } = await ok('GET', '/session');
  if (currentProvider) return `${currentProvider.display}, already there`;
  const made = await ok('POST', '/provider', {
    person: user.person.uuid,
    identifier: 'o4-forms-count',
  });
  return `${made.display ?? made.uuid}, added as test data`;
}

let forms;
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const began = Date.now();
  ({ forms } = await import('../packages/forms/bin/_load.mjs'));
  await fixtures();
  await sprint6Fixtures();
  const { open, dictionary } = formsInUseThatOpen(forms);
  const concepts = await loadConcepts(open, dictionary);
  const { types, records } = await loadRecords(open);
  const provider = await loginProvider();
  mkdirSync(fromRoot(RESULTS), { recursive: true });
  writeFileSync(
    fromRoot(`${RESULTS}/left-out.json`),
    `${JSON.stringify({ leftOut: concepts.leftOut }, null, 2)}\n`,
  );
  console.log(
    `forms-count-concepts: ${concepts.asked} concepts of ${open.length} forms: ${concepts.before} already there, ${concepts.added} added, ${concepts.leftOut.length} left out`,
  );
  for (const c of concepts.leftOut)
    console.log(`  left out: "${c.name}" (${c.uuid}): ${c.why}; ${c.forms.join('; ')}`);
  for (const c of concepts.shortened)
    console.log(
      `  loaded without its answers that are numbers: "${c.name}": ${c.without.join(', ')}`,
    );
  for (const c of concepts.madeLists)
    console.log(
      `  held as true/false, ${c.refused ? `and could not be made a list (${c.refused})` : 'made a list of the forms’ answers'}: "${c.name}"`,
    );
  for (const [id, by] of concepts.notInFile)
    console.log(
      `  not in our dictionary file, so not loaded: ${id}, named by ${[...new Set(by)].join('; ')}`,
    );
  console.log(
    `forms-count-concepts: ${types} kinds of visit record and ${records} form records added; login's provider: ${provider}; ${Math.round((Date.now() - began) / 1000)} s`,
  );
}
