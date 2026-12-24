#!/usr/bin/env node
// Forms sprint 7, session 7A (specs/o4-forms-s7-amendment.md, part 5): writes the test concepts of
// AMPATH's form "poc adult return encounter form v2.1", and the table that says where each came
// from. Reads the form, ampath-dictionary.json (AMPATH's own definitions, its public 2020 export
// first among them for this form), s7-existing.json (the existing concept behind each stand-in,
// CIEL first) and the concept tables of the 2020 export (README.md, "Rebuilding", says how that
// file is made; only for the answers of the one question whose answers the form leaves to the
// dictionary). Every concept keeps the id the form names, so the form is not edited.
// Usage: node harness/forms-dictionary/s7-concepts.mjs <concept-tables.sql>
// Writes harness/data/concepts/o4-s7-ampath-return-v2.1.json and harness/forms/s7-concepts.md.
// Dictionary definitions only; no person.
import console from 'node:console';
import process from 'node:process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { URL } from 'node:url';
import { readExport } from './export-sql.mjs';
import { section as picker } from './s7-picker.mjs';

const FORM = 'poc adult return encounter form v2.1';
/** Sorts last, and so is loaded last: it names answers that the earlier files load, and a name two
 * files share stays with the earlier file's concept, as it was. */
const OUT = 'o4-s7-ampath-return-v2.1.json';
/** The transfer-to-facility picker's, of four other forms; the amendment's part 5 lists it. */
const PICKER = '2722deae-f4e6-42f4-8259-f7e47d425d61';
const here = (p) => new URL(p, import.meta.url);
const read = (p) => JSON.parse(readFileSync(here(p), 'utf8'));
const dict = new Map(
  Object.entries(read('./ampath-dictionary.json').concepts).map(([k, e]) => [k.toLowerCase(), e]),
);
const existing = read('./s7-existing.json').concepts;
const form = read(`../forms/ampath/${FORM}.json`);

// ---- 1. what the form names: on questions, answers and orders, and inside rules -----------------
const named = new Map(); // id -> { roles, renderings, answers, labels }
function note(raw, role) {
  if (typeof raw !== 'string' || !raw.trim()) return undefined;
  const id = raw.trim();
  if (!named.has(id))
    named.set(id, {
      roles: new Set(),
      renderings: new Set(),
      answers: new Set(),
      labels: new Set(),
    });
  const entry = named.get(id);
  entry.roles.add(role);
  return entry;
}
(function walk(x) {
  if (Array.isArray(x)) return x.forEach(walk);
  if (!x || typeof x !== 'object') return undefined;
  const o = x.questionOptions;
  if (o && typeof o === 'object') {
    const question = note(o.concept, 'question');
    question?.renderings.add(o.rendering);
    if (x.label) question?.labels.add(x.label.trim());
    for (const a of o.answers ?? []) {
      const answer = note(a?.concept, 'answer');
      if (a?.label) answer?.labels.add(a.label.trim());
      if (answer) question?.answers.add(a.concept.trim());
    }
    for (const a of o.selectableOrders ?? []) note(a?.concept, 'order');
  }
  return Object.values(x).forEach(walk);
})(form);
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;
for (const id of new Set(JSON.stringify(form).match(UUID)))
  if (!named.has(id) && dict.has(id.toLowerCase())) note(id, 'rule only');
note(PICKER, 'the facility picker (four other forms)');

// ---- 2. the answers the form leaves to the dictionary: from the 2020 export ---------------------
const t = readExport(process.argv[2]);
const byName = (rows) => new Map(rows.map((r) => [r[0], r[1]]));
const [datatypes, classes] = [byName(t.concept_datatype), byName(t.concept_class)];
const rowOf = new Map(t.concept.map((r) => [r[r.length - 1].toLowerCase(), r]));
const englishName = new Map();
for (const r of t.concept_name)
  if (r[6] === '0' && r[2] === 'en' && (r[11] === 'FULLY_SPECIFIED' || !englishName.has(r[0])))
    englishName.set(r[0], r[1]);
const fromDictionary = [...named].filter(([, e]) => e.renderings.has('select-concept-answers'));
let retired = 0;
for (const [id, entry] of fromDictionary)
  for (const answer of dict.get(id.toLowerCase()).answers) {
    const row = rowOf.get(answer);
    if (!row || row[1] === '1') {
      retired += 1;
      continue;
    }
    if (!dict.has(answer))
      dict.set(answer, {
        source: 'ampath-2020-export',
        datatype: datatypes.get(row[5]),
        class: classes.get(row[6]),
        names: { fullySpecified: englishName.get(row[0]) },
      });
    entry.answers.add(answer);
    note(answer, "answer (the concept's own list)");
  }

// ---- 3. one test concept for each ----------------------------------------------------------------
const NEEDS = {
  select: 'Coded',
  multiCheckbox: 'Coded',
  'select-concept-answers': 'Coded',
  drug: 'Coded',
  problem: 'Coded',
  number: 'Numeric',
  decimal: 'Numeric',
  text: 'Text',
  textarea: 'Text',
};
const CLASS = { GPCK: 'Drug', procedure: 'Procedure' };
const known = new Map([...named.keys()].map((id) => [id.toLowerCase(), id]));
const keep = (list) => (list ?? []).map((id) => known.get(id.toLowerCase())).filter(Boolean);
const concepts = [];
for (const [id, use] of named) {
  const e = dict.get(id.toLowerCase());
  if (!e) throw new Error(`${id} is not in the dictionary`);
  const standIn = e.source === 'stand-in';
  const x = standIn ? existing[id] : undefined;
  if (standIn && !x) throw new Error(`${id} is a stand-in that s7-existing.json does not have`);
  const found = x && x.match !== 'none';
  const wording = (e.names?.fullySpecified ?? id).trim();
  let name = wording;
  if (found) name = x.match === 'same' ? x.name : `${x.name} [${wording}]`;
  else if (standIn) name = `${wording} (stand-in, test data)`;
  const sourceType = found
    ? x.datatype === 'None'
      ? 'N/A'
      : x.datatype
    : e.datatype === 'Number'
      ? 'Numeric'
      : e.datatype;
  const needed = [...use.renderings].map((r) => NEEDS[r]).find(Boolean);
  // Only yes/no concepts, and stand-ins, are bent to the form's use; any other stays as AMPATH has it.
  const datatype = needed && (standIn || sourceType === 'Boolean') ? needed : sourceType;
  const facts = found ? x : { ...(e.limits ?? {}), units: e.units, allowDecimal: e.allowDecimal };
  const limits = {};
  if (datatype === 'Numeric')
    for (const k of [
      'hiAbsolute',
      'hiCritical',
      'hiNormal',
      'lowAbsolute',
      'lowCritical',
      'lowNormal',
      'units',
      'allowDecimal',
    ])
      if (facts[k] !== undefined && facts[k] !== null) limits[k] = facts[k];
  const isQuestion = use.roles.has('question');
  concepts.push({
    uuid: id,
    name: name.slice(0, 230),
    source: found ? `${x.source}:${x.id}` : e.source,
    ...(standIn
      ? {
          standIn: true,
          match: x.match,
          formWording: wording,
          description: `Stand-in, test data for O4's forms engine: ${
            found
              ? `named after ${x.source} ${x.id} (${x.match}), under the id AMPATH's form uses`
              : "no existing concept found; made from the form's wording"
          }.`,
        }
      : {}),
    datatype,
    ...(datatype !== sourceType ? { datatypeInSource: sourceType } : {}),
    conceptClass:
      (found ? (CLASS[x.class] ?? x.class) : e.class) ?? (isQuestion ? 'Question' : 'Misc'),
    answers:
      datatype === 'Coded' ? [...new Set([...use.answers, ...keep(e.answers)])].map(String) : [],
    setMembers: keep(e.setMembers),
    ...limits,
  });
}
// Two of the form's own concepts with one name: the id's first eight characters are added.
const times = new Map();
for (const c of concepts)
  times.set(c.name.toLowerCase(), (times.get(c.name.toLowerCase()) ?? 0) + 1);
for (const c of concepts)
  if (times.get(c.name.toLowerCase()) > 1) c.name = `${c.name} [${c.uuid.slice(0, 8)}]`;

// The backend will not hold two kinds of answer over REST: a concept as its own answer (refused), and
// a Numeric concept (a fault inside: "ConceptNumeric cannot be cast to Drug"). They are left out of
// the question's list and named in the table. Saving such an answer is another matter: the trial
// v21Concepts (harness/forms-trials/s7-trials.mjs) says whether the backend takes it.
const typeOf = new Map(concepts.map((c) => [c.uuid, c.datatype]));
const leftOut = [];
for (const c of concepts) {
  const out = c.answers.filter((a) => a === c.uuid || typeOf.get(a) === 'Numeric');
  if (!out.length) continue;
  c.answers = c.answers.filter((a) => !out.includes(a));
  leftOut.push({ c, out });
}

// ---- 4. what other forms' files already load is not loaded again; only answers they lack are added -
const before = new Map();
const dataDir = here('../data/concepts/');
for (const file of readdirSync(dataDir).filter((f) => f.endsWith('.json') && f !== OUT))
  for (const c of read(`../data/concepts/${file}`).concepts)
    if (!before.has(c.uuid.toLowerCase())) before.set(c.uuid.toLowerCase(), { ...c, file });
const moreAnswers = [];
const fresh = [];
for (const c of concepts) {
  const held = before.get(c.uuid.toLowerCase());
  if (!held) {
    fresh.push(c);
    continue;
  }
  const has = new Set(held.answers.map((a) => a.toLowerCase()));
  const lacking = c.answers.filter((a) => !has.has(a.toLowerCase()));
  if (held.datatype === 'Coded' && lacking.length)
    moreAnswers.push({ uuid: held.uuid, name: held.name, answers: lacking });
}
// What others point to comes first. Where two point to each other, the answer is added afterwards.
const byId = new Map(fresh.map((c) => [c.uuid, c]));
const placed = new Set();
const ordered = [];
(function place(list, path) {
  for (const c of list) {
    if (placed.has(c.uuid)) continue;
    const later = [];
    for (const key of ['answers', 'setMembers'])
      for (const d of [...c[key]]) {
        const dep = byId.get(d);
        if (!dep || placed.has(d)) continue;
        if (d === c.uuid || path.includes(d)) {
          if (key === 'setMembers') throw new Error(`${c.uuid} and ${d} are in each other's sets`);
          later.push(d);
        } else place([dep], [...path, c.uuid]);
      }
    if (later.length) {
      c.answers = c.answers.filter((a) => !later.includes(a));
      moreAnswers.push({ uuid: c.uuid, name: c.name, answers: later });
    }
    placed.add(c.uuid);
    ordered.push(c);
  }
})(fresh, []);
writeFileSync(
  here(`../data/concepts/${OUT}`),
  JSON.stringify(
    {
      about: `Test data: the concepts named by AMPATH's form "${FORM}" that the other files here do not hold, with AMPATH's own identifiers, written by harness/forms-dictionary/s7-concepts.mjs; harness/forms/s7-concepts.md says where each came from. Also the facility picker's concept (2722deae) and the answers of the WHO stage question, which the form leaves to the dictionary. Concepts typed yes/no in AMPATH's dictionary that the form asks with its own Yes and No are loaded as Coded ("datatypeInSource"), as in ampath-newborn-review-v1.0.json. "moreAnswers": answers added to a concept after all are loaded. Loaded by harness/add-concepts.mjs after every reset. Dictionary definitions only; no person.`,
      form: FORM,
      concepts: ordered,
      moreAnswers,
    },
    null,
    2,
  ) + '\n',
);

// ---- 5. the table --------------------------------------------------------------------------------
const cell = (s) =>
  String(s ?? '')
    .replace(/\|/g, '\\|')
    .replace(/\s+/g, ' ');
const row = (...cells) => `| ${cells.map(cell).join(' | ')} |`;
const standIns = concepts.filter((c) => c.standIn);
const own = concepts.filter((c) => !c.standIn);
const count = (f) => standIns.filter((c) => byId.has(c.uuid) && f(c)).length;
const inCiel = (c) => c.source.startsWith('CIEL:');
const nothing = (c) => c.match === 'none';
const ofSource = (s) => own.filter((c) => c.source === s && byId.has(c.uuid)).length;
const typed = concepts.filter((c) => c.datatypeInSource && byId.has(c.uuid));
const lines = [
  "# The test concepts of AMPATH's adult HIV return form v2.1",
  '',
  "Forms sprint 7, session 7A, 22 Dec 2026 (`specs/o4-forms-s7-amendment.md`, part 5). Written by `harness/forms-dictionary/s7-concepts.mjs`; do not edit by hand. The data is `harness/data/concepts/o4-s7-ampath-return-v2.1.json`, loaded by `harness/add-concepts.mjs` after every reset. All of it is test data on the Docker backend; every concept keeps the id AMPATH's form names. **This says what each stand-in means. It is no evidence about AMPATH's real dictionary, and no clinician has checked the matches.**",
  '',
  '## The count',
  '',
  row('What', 'Count'),
  row('---', '---:'),
  row('Concepts in this table', concepts.length),
  row("Already loaded by other forms' files", concepts.length - fresh.length),
  row('**Lacking before, loaded now**', `**${fresh.length}**`),
  row("of which from AMPATH's 2020 export", ofSource('ampath-2020-export')),
  row("of which from AMPATH's content package", ofSource('content-package')),
  row('of which stand-ins named after a CIEL concept', count(inCiel)),
  row(
    'of which stand-ins named after a concept of another dictionary',
    count((c) => !nothing(c) && !inCiel(c)),
  ),
  row("of which stand-ins with nothing found, made from the form's wording", count(nothing)),
  row('Concepts given more answers (`moreAnswers`)', moreAnswers.length),
  '',
  `In the table are the concepts on the form's questions, answers and orders; ${concepts.filter((c) => [...named.get(c.uuid).roles].join() === 'rule only').length} that only a rule names; the facility picker's concept; and the answers of "criteria for new WHO stage" that the form leaves to the dictionary (from the 2020 export, read as \`harness/forms-dictionary/README.md\` says; ${retired} of that list retired there and left out).`,
  '',
  '## The stand-ins: the existing concept behind each',
  '',
  `${standIns.length} in all: the 104 of the engine's report and two that only a rule names. ${standIns.length - count(() => true)} of them were loaded already by another form's file, under the form's wording and as Misc; they are left as they were there, and the row says so.`,
  '',
  "Searched on Open Concept Lab, CIEL first, then every public source there. **same**: means the same thing. **wider**: the existing one lacks a detail the form has, so the form's wording is kept in brackets in the name. **near**: about the same thing, not the same question. **none**: nothing found; the last column has the words searched. Name, class and datatype are the existing concept's, except a datatype marked \"for\", which is what the form's question needs.",
  '',
  row(
    'Id in the form',
    "The form's wording",
    'Match',
    'Existing concept',
    'Class, datatype',
    'Note',
  ),
  row('---', '---', '---', '---', '---', '---'),
  ...standIns.map((c) => {
    const x = existing[c.uuid];
    const words = [
      `CIEL: ${[...new Set(x.searched.ciel)].join('; ')}`,
      `every source: ${[...new Set(x.searched.all)].join('; ')}`,
    ].join('. ');
    const held = before.get(c.uuid.toLowerCase());
    const label = [...named.get(c.uuid).labels][0];
    return row(
      `\`${c.uuid}\``,
      label && label.toLowerCase() !== c.formWording.toLowerCase()
        ? `${c.formWording} (here: "${label}")`
        : c.formWording,
      c.match,
      nothing(c) ? 'none found: made up, test data' : `${x.source} ${x.id}: ${x.name}`,
      held
        ? `${held.conceptClass}, ${held.datatype}`
        : `${c.conceptClass}, ${c.datatype}${c.datatypeInSource ? ` (for ${c.datatypeInSource})` : ''}`,
      [
        nothing(c) ? `Searched ${words}` : x.note,
        held ? `loaded by ${held.file.replace('.json', '')} as "${held.name}"` : undefined,
      ]
        .filter(Boolean)
        .join('; '),
    );
  }),
  '',
  '## Loaded with another datatype than the source gives',
  '',
  row('Id', 'Name', 'Source', 'There', 'Here'),
  row('---', '---', '---', '---', '---'),
  ...typed.map((c) => row(`\`${c.uuid}\``, c.name, c.source, c.datatypeInSource, c.datatype)),
  '',
  "`a89ae254` (on ART) is the amendment's Q2. The backend refuses the form's own Yes on a yes/no concept (trial 18), so these are held as Coded with the form's Yes and No. On AMPATH's server they are yes/no.",
  '',
  "## Answers the backend would not hold in a question's list",
  '',
  'OpenMRS refuses a concept as its own answer, and its REST address fails on an answer that is a Numeric concept. The form has both. They are left out of the list the backend holds for the question; the concepts themselves are loaded.',
  '',
  row('Question', 'Answer left out', 'Why'),
  row('---', '---', '---'),
  ...leftOut.flatMap(({ c, out }) =>
    out.map((a) =>
      row(
        `\`${c.uuid}\` ${c.name}`,
        `\`${a}\` ${concepts.find((x) => x.uuid === a).name}`,
        a === c.uuid ? 'its own answer' : 'Numeric',
      ),
    ),
  ),
  '',
  "## AMPATH's own definitions",
  '',
  "These have an existing concept already: AMPATH's, under the very id the form names. Name, class, datatype and limits are the source's. The CIEL number is the one AMPATH's dictionary itself gives, where it gives one.",
  '',
  row('Id in the form', 'Name', 'Source', 'CIEL', 'Class, datatype', 'Loaded by'),
  row('---', '---', '---', '---', '---', '---'),
  ...own.map((c) => {
    const maps = dict.get(c.uuid.toLowerCase()).mappings ?? [];
    const held = before.get(c.uuid.toLowerCase());
    return row(
      `\`${c.uuid}\``,
      c.name,
      c.source,
      maps.map((m) => /CIEL:(\d+)/.exec(m)?.[1]).find(Boolean),
      `${c.conceptClass}, ${c.datatype}`,
      held ? held.file.replace('.json', '') : 'this file',
    );
  }),
  '',
  ...picker,
];
writeFileSync(here('../forms/s7-concepts.md'), lines.join('\n'));
console.log(lines.slice(6, 21).join('\n'));
console.log(`retired or missing among the dictionary's answers: ${retired}`);
