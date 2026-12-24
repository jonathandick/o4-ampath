#!/usr/bin/env node
// Turns the entries of one form's concepts (build.mjs --subset) into harness test data that
// harness/add-concepts.mjs loads into the Docker backend: AMPATH's own identifiers, so the form
// file is unchanged; nothing in the backend itself is changed. Order: concepts that others
// point to (answers, set members) come before the ones that point to them.
// Usage: node harness/forms-dictionary/to-harness.mjs <subset.json> <form name> <out.json>
import process from 'node:process';
import { readFileSync, writeFileSync } from 'node:fs';

const [subsetPath, formName, outPath] = process.argv.slice(2);
const subset = JSON.parse(readFileSync(subsetPath, 'utf8'));
const keys = Object.keys(subset);
const inSubset = new Set(keys.map((k) => k.toLowerCase()));
const keep = (list) => (list ?? []).filter((u) => inSubset.has(u.toLowerCase()));

// Names must be unique among the concepts loaded; a clash inside the form's own set gets the
// identifier's first eight characters added, and the source's name is kept beside it.
const seen = new Map();
for (const k of keys) {
  const n = (subset[k].names?.fullySpecified ?? k).trim();
  seen.set(n.toLowerCase(), (seen.get(n.toLowerCase()) ?? 0) + 1);
}
const concepts = keys.map((k) => {
  const e = subset[k];
  const sourceName = (e.names?.fullySpecified ?? k).trim();
  const name =
    seen.get(sourceName.toLowerCase()) > 1 ? `${sourceName} [${k.slice(0, 8)}]` : sourceName;
  const isQuestion = e.namedAs.includes('question');
  return {
    uuid: k,
    name,
    ...(name !== sourceName ? { nameInSource: sourceName } : {}),
    source: e.source,
    datatype: e.datatype,
    conceptClass: e.class ?? (isQuestion ? 'Question' : 'Misc'),
    answers: keep(e.answers),
    setMembers: keep(e.setMembers),
    ...(e.limits ?? {}),
    ...(e.units ? { units: e.units } : {}),
    ...(e.allowDecimal !== undefined ? { allowDecimal: e.allowDecimal } : {}),
  };
});
// Dependencies first.
const byUuid = new Map(concepts.map((c) => [c.uuid.toLowerCase(), c]));
const ordered = [];
const placed = new Set();
const place = (c, path = new Set()) => {
  const id = c.uuid.toLowerCase();
  if (placed.has(id) || path.has(id)) return;
  path.add(id);
  for (const d of [...c.answers, ...c.setMembers]) {
    const dep = byUuid.get(d.toLowerCase());
    if (dep) place(dep, path);
  }
  placed.add(id);
  ordered.push(c);
};
for (const c of concepts) place(c);
writeFileSync(
  outPath,
  JSON.stringify(
    {
      about: `Test data: the concepts named by AMPATH's form "${formName}", with AMPATH's own identifiers, from harness/forms-dictionary (see its README). Loaded by harness/add-concepts.mjs after every reset. Dictionary definitions only; no person.`,
      form: formName,
      concepts: ordered,
    },
    null,
    2,
  ) + '\n',
);
process.stderr.write(`${ordered.length} concepts written\n`);
