#!/usr/bin/env node
// Forms sprint 7, the data sitting after build 1: the concepts of general consultation v1.2's
// question "Referred to?" and of its two answers, which the picker's five backend checks save
// (e2e/forms-backend/checks/s7-forms.check.ts, s7-Fc-saved to s7-Fi-saved). The same method as
// s7-concepts.mjs: AMPATH's own definition where ampath-dictionary.json has one, else the existing
// concept in s7-existing.json. Needs no export. s7-concepts.mjs takes this part's section into the
// page it writes.
// Usage: node harness/forms-dictionary/s7-picker.mjs   (writes the data file, prints the section)
// Dictionary definitions only; no person.
import console from 'node:console';
import process from 'node:process';
import { readFileSync, writeFileSync } from 'node:fs';
import { URL, fileURLToPath } from 'node:url';

const OUT = 'o4-s7-picker-referred-to.json';
const FORM = 'poc clinical encounter form v1.2';
const QUESTION = '6434322f-d050-4764-8c00-741e20c4c9e1';
const ANSWERS = ['ab396b67-273c-4c97-9f90-f858d79b13b1', '1d54b745-0afc-4568-a9ba-17ba3fc1dda0'];

const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const dict = read('./ampath-dictionary.json').concepts;
const existing = read('./s7-existing.json').concepts;

// The answers first: the question names them.
export const concepts = [...ANSWERS, QUESTION].map((uuid) => {
  const e = dict[uuid];
  const wording = e.names.fullySpecified;
  const standIn = e.source === 'stand-in';
  const x = standIn ? existing[uuid] : undefined;
  return {
    uuid,
    name: x ? `${x.name} [${wording}]` : wording,
    source: x ? `${x.source}:${x.id}` : e.source,
    ...(x
      ? {
          standIn: true,
          match: x.match,
          formWording: wording,
          description: `Stand-in, test data for O4's forms engine: named after ${x.source} ${x.id} (${x.match}), under the id AMPATH's form uses.`,
        }
      : {}),
    datatype: x ? x.datatype : e.datatype,
    conceptClass: x ? x.class : e.class,
    // The form's two answers only; AMPATH's own list has four others, which no check asks for.
    answers: uuid === QUESTION ? ANSWERS : [],
    setMembers: [],
  };
});

const chu = existing[ANSWERS[1]];
export const section = [
  '## The facility picker\'s question, "Referred to?"',
  '',
  `Added 23 Dec 2026, after build 1 found the picker's backend checks refused (400, "Obs.getConcept() is null"). Written by \`harness/forms-dictionary/s7-picker.mjs\`; the data is \`harness/data/concepts/${OUT}\`. These three are from \`${FORM}\`, not v2.1, and are not in the counts above.`,
  '',
  '| Id in the form | Name | Source | Class, datatype |',
  '| --- | --- | --- | --- |',
  ...concepts.map(
    (c) => `| \`${c.uuid}\` | ${c.name} | ${c.source} | ${c.conceptClass}, ${c.datatype} |`,
  ),
  '',
  `The first and the question are AMPATH's own, under their own ids, from its public 2020 export as held in \`ampath-dictionary.json\` (which gives the question as CIEL 163145). The question is loaded with the form's two answers only; the export lists four others and neither of these two.`,
  '',
  `The second, "Community health unit (CHU)", is a **stand-in**: it is in neither AMPATH's content package, its 2020 export nor CIEL under this id. Named after ${chu.source} ${chu.id} "${chu.name}" (${chu.match}): ${chu.note} Searched on Open Concept Lab. CIEL: ${chu.searched.ciel.join('; ')}. Every source: ${chu.searched.all.join('; ')}. Judged from names, not by a clinician.`,
  '',
];

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(
    new URL(`../data/concepts/${OUT}`, import.meta.url),
    JSON.stringify(
      {
        about: `Test data: the concepts of the question "Referred to?" of AMPATH's form "${FORM}" and of its two answers, with AMPATH's own identifiers, written by harness/forms-dictionary/s7-picker.mjs; harness/forms/s7-concepts.md says where each came from. Loaded by harness/add-concepts.mjs after every reset. Dictionary definitions only; no person.`,
        form: FORM,
        concepts,
      },
      null,
      2,
    ) + '\n',
  );
  console.log(section.join('\n'));
}
