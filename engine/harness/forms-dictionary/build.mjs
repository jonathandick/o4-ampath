#!/usr/bin/env node
// Builds the dictionary file for AMPATH's 125 public form files (sprint 0, session A of
// the design note section 7). For every concept the forms name, one
// entry, taken from the first public source that defines it, in the order of the spec's
// section "Concepts" (specs/o4-forms.md):
//   1. AMPATH's content package (openmrs-content-amrs: concepts/*.csv, conceptsets,
//      conceptreferencerange);
//   2. the concept tables of AMPATH's 2020 export (ampath-openmrs-data-importer,
//      metadata/latest-concepts.sql; read through export-sql.mjs, which never opens any
//      other table);
//   3. CIEL on Open Concept Lab (a cache written by fetch-ciel.mjs);
// otherwise a stand-in, made from the forms' own wording, with the datatype taken from how its
// question is drawn. A stand-in is test data, not a new concept offered to anyone.
//
// Usage:
//   node harness/forms-dictionary/build.mjs <content checkout> <latest-concepts.sql> <ciel cache.json> <out.json>
//   node harness/forms-dictionary/build.mjs <content checkout> --list-ciel   (prints CIEL ids to fetch)
// Synthetic data only: these are dictionary definitions and form metadata, no person.
import process from 'node:process';
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { join, basename } from 'node:path';
import { readExport } from './export-sql.mjs';

const [contentRoot, exportPath, cielPath, outPath, subsetFlag, subsetForm, subsetOut] =
  process.argv.slice(2);
const cfg = join(contentRoot, 'configuration', 'backend_configuration');

const CIEL_FORM = /^(\d+)A+$/;
const CIEL_MAPPING = /^CIEL:(\d+)$/i;
/** How a question is drawn, to the datatype a stand-in is given. */
const DATATYPE_FROM_RENDERING = {
  select: 'Coded',
  radio: 'Coded',
  multiCheckbox: 'Coded',
  checkbox: 'Coded',
  'select-concept-answers': 'Coded',
  'ui-select-extended': 'Coded',
  toggle: 'Coded',
  'content-switcher': 'Coded',
  number: 'Numeric',
  decimal: 'Numeric',
  date: 'Date',
  datetime: 'Datetime',
  time: 'Time',
  text: 'Text',
  textarea: 'Text',
  group: 'N/A',
  repeating: 'N/A',
};

// ---- 1. Every concept the forms name -------------------------------------------------------
const formsDir = join(cfg, 'ampathforms');
const formFiles = readdirSync(formsDir)
  .filter((f) => f.endsWith('.json'))
  .sort();
/** key (as written, trimmed) -> record of how the forms name it */
const named = new Map();
const oddlyWritten = new Map(); // trimmed key -> set of exact spellings that differ
function note(raw, role, form, extra = {}) {
  if (typeof raw !== 'string' || raw.trim() === '') return;
  const key = raw.trim();
  if (raw !== key) {
    if (!oddlyWritten.has(key)) oddlyWritten.set(key, new Set());
    oddlyWritten.get(key).add(raw);
  }
  let r = named.get(key);
  if (!r) {
    r = {
      roles: new Set(),
      forms: new Set(),
      labels: new Set(),
      renderings: new Set(),
      formAnswers: new Set(),
    };
    named.set(key, r);
  }
  r.roles.add(role);
  r.forms.add(form);
  if (typeof extra.label === 'string' && extra.label.trim()) r.labels.add(extra.label.trim());
  if (typeof extra.rendering === 'string') r.renderings.add(extra.rendering);
  for (const a of extra.answers ?? []) r.formAnswers.add(a);
}
// A last-visit lookup: getValue('concept'), getValue('group.member') (a member inside a group),
// and getValue('concept', 'concept') all occur; every concept in the arguments is named.
const GET_VALUE = /getValue\(([^)]*)\)/g;
const QUOTED = /['"]([^'"]+)['"]/g;
let otherConceptKeys = 0;
for (const f of formFiles) {
  const form = JSON.parse(readFileSync(join(formsDir, f), 'utf8'));
  const walk = (x, parentKey) => {
    if (Array.isArray(x)) {
      for (const v of x) walk(v, parentKey);
      return;
    }
    if (typeof x === 'string') {
      for (const m of x.matchAll(GET_VALUE)) {
        for (const q of m[1].matchAll(QUOTED))
          for (const part of q[1].split('.')) note(part, 'last-visit', f);
      }
      return;
    }
    if (!x || typeof x !== 'object') return;
    const qo = x.questionOptions;
    if (qo && typeof qo === 'object' && !Array.isArray(qo)) {
      const answers = [];
      for (const a of Array.isArray(qo.answers) ? qo.answers : []) {
        if (a && typeof a.concept === 'string' && a.concept.trim()) {
          note(a.concept, 'answer', f, { label: a.label });
          answers.push(a.concept.trim());
        }
      }
      if (typeof qo.concept === 'string' && qo.concept.trim()) {
        const role =
          qo.rendering === 'select-concept-answers' ? 'select-concept-answers' : 'question';
        note(qo.concept, 'question', f, { label: x.label, rendering: qo.rendering, answers });
        if (role !== 'question') note(qo.concept, role, f);
      }
      for (const o of Array.isArray(qo.selectableOrders) ? qo.selectableOrders : []) {
        if (o && typeof o.concept === 'string') note(o.concept, 'orderable', f, { label: o.label });
      }
    }
    for (const [k, v] of Object.entries(x)) {
      if (
        k === 'concept' &&
        parentKey !== 'questionOptions' &&
        parentKey !== 'answers' &&
        parentKey !== 'selectableOrders'
      )
        otherConceptKeys += 1;
      walk(v, k);
    }
  };
  walk(form, null);
}

if (exportPath === '--list-ciel') {
  const ids = new Set();
  for (const key of named.keys()) {
    const m = CIEL_FORM.exec(key) ?? CIEL_MAPPING.exec(key);
    if (m) ids.add(m[1]);
  }
  process.stdout.write([...ids].sort((a, b) => Number(a) - Number(b)).join('\n') + '\n');
  process.exit(0);
}

// ---- 2. Source 1: the content package -------------------------------------------------------
function parseCsv(text) {
  text = text.replace(/^\uFEFF/, '');
  const firstLine = text.slice(0, text.indexOf('\n'));
  const sep = firstLine.includes('\t') && !firstLine.includes(',') ? '\t' : ',';
  const rows = [];
  let row = [];
  let cur = '';
  let q = false;
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (q) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          cur += '"';
          i += 1;
        } else q = false;
      } else cur += c;
    } else if (c === '"') q = true;
    else if (c === sep) {
      row.push(cur);
      cur = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i += 1;
      row.push(cur);
      rows.push(row);
      row = [];
      cur = '';
    } else cur += c;
  }
  if (cur !== '' || row.length) {
    row.push(cur);
    rows.push(row);
  }
  const header = rows.shift().map((h) => h.trim());
  return rows
    .filter((r) => r.some((v) => v.trim() !== ''))
    .map((r) => Object.fromEntries(header.map((h, i) => [h, (r[i] ?? '').trim()])));
}
const splitList = (s) =>
  (s ?? '')
    .split(/[;,]/)
    .map((v) => v.trim())
    .filter(Boolean);
const num = (s) => (s === undefined || s === null || s === '' ? undefined : Number(s));

const pkg = new Map(); // lower-case uuid -> entry
const pkgFiles = new Map();
for (const f of readdirSync(join(cfg, 'concepts'))
  .filter((f) => f.endsWith('.csv'))
  .sort()) {
  for (const r of parseCsv(readFileSync(join(cfg, 'concepts', f), 'utf8'))) {
    const uuid = (r.Uuid ?? '').toLowerCase();
    if (!uuid) continue;
    const e = {
      datatype: r['Data type'] || undefined,
      class: r['Data class'] || undefined,
      names: {
        fullySpecified: r['Fully specified name:en'] || undefined,
        short: r['Short name:en'] || undefined,
      },
      answers: splitList(r.Answers),
      setMembers: splitList(r.Members),
      mappings: splitList(r['Same as mappings']),
      units: r.Units || undefined,
      allowDecimal: r['Allow decimals'] ? r['Allow decimals'].toLowerCase() === 'true' : undefined,
      retired: (r['Void/Retire'] ?? '').toLowerCase() === 'true' || undefined,
    };
    pkg.set(uuid, e); // a later file overrides an earlier one, as Initializer loads them
    pkgFiles.set(uuid, `concepts/${f}`);
  }
}
for (const f of readdirSync(join(cfg, 'conceptsets'))
  .filter((f) => f.endsWith('.csv'))
  .sort()) {
  for (const r of parseCsv(readFileSync(join(cfg, 'conceptsets', f), 'utf8'))) {
    const set = pkg.get((r.Concept ?? '').toLowerCase());
    if (set && r.Member && !set.setMembers.includes(r.Member)) set.setMembers.push(r.Member);
  }
}
const rrPath = join(cfg, 'conceptreferencerange', 'conceptreferencerange.csv');
if (existsSync(rrPath)) {
  for (const r0 of parseCsv(readFileSync(rrPath, 'utf8'))) {
    const r = Object.fromEntries(Object.entries(r0).map(([k, v]) => [k.trim(), v]));
    const e = pkg.get((r['Concept Numeric uuid'] ?? '').toLowerCase());
    if (!e) continue;
    (e.ranges ??= []).push({
      hiAbsolute: num(r['Absolute high']),
      lowAbsolute: num(r['Absolute low']),
      hiCritical: num(r['Critical high']),
      lowCritical: num(r['Critical low']),
      hiNormal: num(r['Normal high']),
      lowNormal: num(r['Normal low']),
      criteria: r.Criteria || undefined,
    });
  }
}

// ---- 3. Source 2: the 2020 export's concept tables ------------------------------------------
const t = readExport(exportPath);
const dtName = new Map(t.concept_datatype.map((r) => [r[0], r[1]]));
const clName = new Map(t.concept_class.map((r) => [r[0], r[1]]));
const idToUuid = new Map(t.concept.map((r) => [r[0], r[r.length - 1].toLowerCase()]));
const exp = new Map(); // lower-case uuid -> concept row
for (const r of t.concept) exp.set(r[r.length - 1].toLowerCase(), r);
const namesOf = new Map();
for (const r of t.concept_name) {
  if (r[6] !== '0' || r[2] !== 'en') continue; // live English names only
  if (!namesOf.has(r[0])) namesOf.set(r[0], {});
  const n = namesOf.get(r[0]);
  if (r[11] === 'FULLY_SPECIFIED') n.fullySpecified = r[1];
  else if (r[11] === 'SHORT') n.short = r[1];
  else if (!n.fullySpecified && r[12] === '1') n.preferred = r[1];
}
const answersOf = new Map();
for (const r of [...t.concept_answer].sort((a, b) => Number(a[7] ?? 0) - Number(b[7] ?? 0))) {
  if (!answersOf.has(r[1])) answersOf.set(r[1], []);
  const u = idToUuid.get(r[2]);
  if (u) answersOf.get(r[1]).push(u);
}
const membersOf = new Map();
for (const r of [...t.concept_set].sort((a, b) => Number(a[3] ?? 0) - Number(b[3] ?? 0))) {
  if (!membersOf.has(r[2])) membersOf.set(r[2], []);
  const u = idToUuid.get(r[1]);
  if (u) membersOf.get(r[2]).push(u);
}
const numericOf = new Map(t.concept_numeric.map((r) => [r[0], r]));
const sourceName = new Map(t.concept_reference_source.map((r) => [r[0], r[1]]));
const term = new Map(
  t.concept_reference_term.map((r) => [r[0], `${sourceName.get(r[1]) ?? r[1]}:${r[3]}`]),
);
const mapsOf = new Map();
for (const r of t.concept_reference_map) {
  const tm = term.get(r[5]);
  if (!tm) continue;
  if (!mapsOf.has(r[3])) mapsOf.set(r[3], []);
  mapsOf.get(r[3]).push(tm);
}
function fromExport(r) {
  const id = r[0];
  const n = numericOf.get(id);
  const names = namesOf.get(id) ?? {};
  return {
    datatype: dtName.get(r[5]),
    class: clName.get(r[6]),
    names: { fullySpecified: names.fullySpecified ?? names.preferred, short: names.short },
    answers: answersOf.get(id) ?? [],
    setMembers: membersOf.get(id) ?? [],
    mappings: [...new Set(mapsOf.get(id) ?? [])].sort(),
    ...(n
      ? {
          limits: {
            hiAbsolute: num(n[1]),
            hiCritical: num(n[2]),
            hiNormal: num(n[3]),
            lowAbsolute: num(n[4]),
            lowCritical: num(n[5]),
            lowNormal: num(n[6]),
          },
          units: n[7] || undefined,
          allowDecimal: n[8] === null ? undefined : n[8] === '1',
        }
      : {}),
    retired: r[1] === '1' || undefined,
    exportConceptId: Number(id),
  };
}

// ---- 4. Source 3: CIEL on Open Concept Lab --------------------------------------------------
const ciel = existsSync(cielPath) ? JSON.parse(readFileSync(cielPath, 'utf8')) : {};
function fromCiel(c) {
  const fs = (c.names ?? []).find((n) => n.locale === 'en' && n.name_type === 'FULLY_SPECIFIED');
  const sh = (c.names ?? []).find((n) => n.locale === 'en' && n.name_type === 'SHORT');
  const x = c.extras ?? {};
  const maps = c.mappings ?? [];
  const toUuid = (m) =>
    m.to_concept_code
      ? `${m.to_concept_code}${'A'.repeat(36 - m.to_concept_code.length)}`
      : undefined;
  const limits = {
    hiAbsolute: x.hi_absolute ?? undefined,
    hiCritical: x.hi_critical ?? undefined,
    hiNormal: x.hi_normal ?? undefined,
    lowAbsolute: x.low_absolute ?? undefined,
    lowCritical: x.low_critical ?? undefined,
    lowNormal: x.low_normal ?? undefined,
  };
  return {
    datatype: c.datatype,
    class: c.concept_class,
    names: { fullySpecified: fs?.name ?? c.display_name, short: sh?.name },
    answers: maps
      .filter((m) => m.map_type === 'Q-AND-A' && m.to_source_name === 'CIEL')
      .map(toUuid)
      .filter(Boolean),
    setMembers: maps
      .filter((m) => m.map_type === 'CONCEPT-SET' && m.to_source_name === 'CIEL')
      .map(toUuid)
      .filter(Boolean),
    mappings: maps
      .filter((m) => m.map_type === 'SAME-AS' && m.to_source_name !== 'CIEL')
      .map((m) => `${m.to_source_name}:${m.to_concept_code}`)
      .sort(),
    ...(c.datatype === 'Numeric'
      ? { limits, units: x.units ?? undefined, allowDecimal: x.allow_decimal ?? undefined }
      : {}),
    retired: c.retired || undefined,
    cielId: Number(c.id),
  };
}

// ---- 5. One entry per named concept ---------------------------------------------------------
const ROLE_ORDER = ['question', 'answer', 'last-visit', 'orderable', 'select-concept-answers'];
const entries = {};
const counts = {};
const bump = (source, roles) => {
  counts[source] ??= { questions: 0, answersOnly: 0, lastVisitOnly: 0, orderablesOnly: 0, all: 0 };
  const c = counts[source];
  c.all += 1;
  if (roles.has('question')) c.questions += 1;
  else if (roles.has('answer')) c.answersOnly += 1;
  else if (roles.has('last-visit')) c.lastVisitOnly += 1;
  else c.orderablesOnly += 1;
};
for (const key of [...named.keys()].sort()) {
  const r = named.get(key);
  const lower = key.toLowerCase();
  let source;
  let def;
  const cielMatch = CIEL_FORM.exec(key) ?? CIEL_MAPPING.exec(key);
  if (pkg.has(lower)) {
    source = 'content-package';
    def = { ...pkg.get(lower), sourceFile: pkgFiles.get(lower) };
  } else if (exp.has(lower)) {
    source = 'ampath-2020-export';
    def = fromExport(exp.get(lower));
  } else if (cielMatch && ciel[cielMatch[1]]?.id) {
    source = 'ciel';
    def = fromCiel(ciel[cielMatch[1]]);
  } else {
    source = 'stand-in';
    const renderings = [...r.renderings];
    const guessed = [...new Set(renderings.map((x) => DATATYPE_FROM_RENDERING[x]).filter(Boolean))];
    let datatype;
    let datatypeFrom;
    if (guessed.length === 1) {
      datatype = guessed[0];
      datatypeFrom = `rendering ${renderings.map((x) => `"${x}"`).join(', ')}`;
    } else if (guessed.length > 1) {
      datatype = guessed[0];
      datatypeFrom = `renderings disagree (${renderings.join(', ')}); the first was taken`;
    } else if (r.roles.has('question')) {
      datatype = 'N/A';
      datatypeFrom = `rendering ${renderings.map((x) => `"${x}"`).join(', ') || 'none'} has no datatype`;
    } else if (r.roles.has('last-visit')) {
      datatype = 'Unknown';
      datatypeFrom = 'named only in a last-visit lookup, with no question to take a datatype from';
    } else {
      datatype = 'N/A';
      datatypeFrom = 'named only as an answer or an orderable, so it holds no value of its own';
    }
    const labels = [...r.labels].sort();
    def = {
      datatype,
      datatypeFrom,
      names: { fullySpecified: labels[0] },
      otherLabels: labels.length > 1 ? labels.slice(1) : undefined,
      answers: [...r.formAnswers],
      answersFrom: r.formAnswers.size ? 'the forms' : undefined,
      whyStandIn: cielMatch
        ? 'a CIEL identifier that Open Concept Lab did not return'
        : 'in none of the content package, the 2020 export, CIEL',
    };
  }
  const roles = ROLE_ORDER.filter((x) => r.roles.has(x));
  bump(source, r.roles);
  entries[key] = {
    source,
    namedAs: roles,
    formCount: r.forms.size,
    ...(oddlyWritten.has(key) ? { writtenInFormsAs: [...oddlyWritten.get(key)].sort() } : {}),
    ...def,
  };
}
// Drop empty fields so the file stays readable.
const clean = (o) =>
  JSON.parse(
    JSON.stringify(o, (k, v) => {
      if (v === undefined || v === null) return undefined;
      if (Array.isArray(v) && v.length === 0) return undefined;
      if (v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === 0)
        return undefined;
      return v;
    }),
  );
for (const k of Object.keys(entries)) {
  entries[k] = clean(entries[k]);
  if (entries[k].limits && Object.keys(entries[k].limits).length === 0) delete entries[k].limits;
}

const total = Object.values(counts).reduce((a, c) => a + c.all, 0);
const out = {
  about:
    'One entry for every concept named by the 125 form files of AMPATH/openmrs-content-amrs at the pinned commit. Built by harness/forms-dictionary/build.mjs; see the README beside it. Dictionary definitions and form metadata only; no person.',
  forms: { repository: 'AMPATH/openmrs-content-amrs', files: formFiles.length },
  sourcesInOrder: ['content-package', 'ampath-2020-export', 'ciel', 'stand-in'],
  counts: { total, bySource: counts },
  concepts: entries,
};
writeFileSync(outPath, JSON.stringify(out, null, 2) + '\n');
// With --subset <form file> <out.json>: the entries of the concepts one form names.
if (subsetFlag === '--subset') {
  const keys = [...named.keys()].filter((k) => named.get(k).forms.has(subsetForm)).sort();
  writeFileSync(
    subsetOut,
    JSON.stringify(Object.fromEntries(keys.map((k) => [k, entries[k]])), null, 2) + '\n',
  );
  process.stderr.write(`subset of ${subsetForm}: ${keys.length} concepts\n`);
}
process.stderr.write(
  `forms ${formFiles.length}; concepts ${total}; ${JSON.stringify(counts)}; oddly written ${oddlyWritten.size}; other "concept" keys ${otherConceptKeys}\n`,
);
process.stderr.write(`forms: ${formFiles.map((f) => basename(f)).length}\n`);
