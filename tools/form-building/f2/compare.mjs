#!/usr/bin/env node
// Step F2 of docs/design/form-building.md, the comparison half: AMPATH's enhanced adherence form
// beside the form rebuilt from its owner's document, one line for each row of that document.
//
//   node tools/form-building/f2/compare.mjs          the tables of docs/form-building/f2/comparison.md
//   node tools/form-building/f2/compare.mjs --json   the same facts, for another tool
//
// It reads and prints; it changes nothing. It needs `node` and no package. It says what is
// written the same and what is not. What a difference does to a record or a report is judged on
// the page, by a reader, except where the judgement is a plain rule written below.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const read = (file) => readFileSync(path.join(root, file), 'utf8');
const PUBLISHED = 'poc enhanced adherence encounter form v1.1.json';
const published = JSON.parse(read(`forms/files/${PUBLISHED}`));
const rebuilt = JSON.parse(read('docs/form-building/f2/rebuilt/enhanced-adherence-rebuilt.json'));
const { concepts } = JSON.parse(read('engine/harness/forms-dictionary/ampath-dictionary.json'));
const document = csv(
  read('docs/form-building/f1/enhanced-adherence-owner-document/sheet-2-the-questions.csv'),
).slice(1);

/** A sheet as rows of cells; a cell in quotation marks may hold commas and doubled marks. */
function csv(text) {
  const rows = [[]];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') cell += text[(i += 1)];
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ',' || c === '\n') {
      rows.at(-1).push(cell);
      cell = '';
      if (c === '\n') rows.push([]);
    } else if (c !== '\r') cell += c;
  }
  if (cell) rows.at(-1).push(cell);
  return rows.filter((row) => row.length > 1);
}

const questions = (form) =>
  form.pages.flatMap((page) =>
    page.sections.flatMap((section) =>
      section.questions.map((question) => {
        // A nested question would be compared with nothing, in silence.
        if (question.questions) throw new Error(`a question inside a question: ${question.id}`);
        return { question, place: `${page.label} > ${section.label}` };
      }),
    ),
  );

const name = (id) => (id ? (concepts[id]?.names.fullySpecified ?? id) : 'none');
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const plain = (text) => (text ?? '').replace(/\s+/g, '');

// Two names for one kind: this repository's engine reads both as a list of ticks.
const KINDS = { checkbox: 'list of ticks', multiCheckbox: 'list of ticks' };
const kind = ({ type, questionOptions: { rendering } }) =>
  `${type}: ${KINDS[rendering] ?? rendering}`;

/** What stands in the place of a rule's conditions, one by one, with the question's own concept unnamed. */
const conditions = (question) =>
  (question.historicalPrepopulateCondition ?? '')
    .split('&&')
    .map((part) => part.trim().replaceAll(question.questionOptions.concept, '<own>'))
    .filter(Boolean);

function prefill(question) {
  if (conditions(question).length || question.historicalPrepopulate === 'true') return 'fills';
  return question.historicalExpression ? 'offers beside' : 'none';
}

const a = questions(published);
const b = questions(rebuilt);
if (a.length !== document.length || b.length !== document.length)
  throw new Error(`rows: document ${document.length}, published ${a.length}, rebuilt ${b.length}`);

const rows = document.map(([row, , label], i) => {
  const [one, two] = [a[i].question, b[i].question];
  for (const each of [one, two])
    if (each.label !== label) throw new Error(`row ${row} is "${label}" and not "${each.label}"`);
  const [conceptA, conceptB] = [one.questionOptions.concept, two.questionOptions.concept];
  const isObs = one.type === 'obs';
  const choicesA = one.questionOptions.answers ?? [];
  const choicesB = two.questionOptions.answers ?? [];
  const checks = (question) =>
    (question.validators ?? []).map((v) => v.failsWhenExpression ?? v.type);
  return {
    row: Number(row),
    label,
    concept: {
      needed: isObs,
      same: isObs ? Boolean(conceptA) && conceptA === conceptB : !conceptB,
    },
    names: [isObs ? name(conceptA) : 'needs none', isObs ? name(conceptB) : 'needs none'],
    kind: { same: kind(one) === kind(two), is: kind(one) },
    choices: choicesA.map((choice, at) => ({
      label: choice.label,
      sameLabel: choice.label === choicesB[at]?.label,
      same: choice.concept === choicesB[at]?.concept,
      names: [name(choice.concept), name(choicesB[at]?.concept)],
    })),
    extraChoices: choicesB.length - choicesA.length,
    required: {
      same: (one.required ?? 'false') === (two.required ?? 'false'),
      is: one.required ?? 'false',
    },
    shown: { same: same(one.hide, two.hide), is: one.hide ? 'by a rule' : 'always' },
    prefill: {
      is: [prefill(one), prefill(two)],
      sameValue: same(one.historicalExpression, two.historicalExpression),
      missing: conditions(one).filter((each) => !conditions(two).includes(each)),
      added: conditions(two).filter((each) => !conditions(one).includes(each)),
    },
    checks: [checks(one), checks(two)],
    looks: [
      a[i].place === b[i].place || 'place',
      one.id === two.id || 'its name inside the file',
      one.questionOptions.rendering === two.questionOptions.rendering ||
        `${one.questionOptions.rendering} / ${two.questionOptions.rendering}`,
      plain(one.questionInfo) === plain(two.questionInfo) || 'help',
      plain(one.questionOptions.placeholder) === plain(two.questionOptions.placeholder) ||
        'grey text',
      String(one.questionOptions.rows) === String(two.questionOptions.rows) || 'lines',
    ].filter((each) => each !== true),
  };
});

/** The same starting value: the same way of filling, from the same rule, under the same conditions. */
const samePrefill = ({ prefill: p }) =>
  p.is[0] === p.is[1] && p.sameValue && !p.missing.length && !p.added.length;
const count = (test) => rows.filter(test).length;
const choices = rows.flatMap((row) => row.choices);
const totals = {
  rows: rows.length,
  sameConcept: count((r) => r.concept.same),
  needNoConcept: count((r) => !r.concept.needed),
  sameConceptWhereNeeded: count((r) => r.concept.needed && r.concept.same),
  sameKind: count((r) => r.kind.same),
  choices: choices.length,
  sameChoices: choices.filter((c) => c.same).length,
  extraChoices: rows.reduce((sum, r) => sum + r.extraChoices, 0),
  sameRequired: count((r) => r.required.same),
  sameShown: count((r) => r.shown.same),
  samePrefill: count(samePrefill),
  prefillLacksACondition: count((r) => r.prefill.is[1] === 'fills' && r.prefill.missing.length > 0),
  prefillNotBuilt: count((r) => r.prefill.is[0] === 'fills' && r.prefill.is[1] === 'none'),
  sameInAllThatIsRecorded: count(
    (r) =>
      r.concept.same &&
      r.kind.same &&
      r.choices.every((c) => c.same) &&
      r.required.same &&
      r.shown.same &&
      samePrefill(r),
  ),
};

// How much the dictionary given to the builder gave away: of its entries whose name has these
// words, how many are this form's own.
const mine = new Set(
  a.flatMap(({ question: { questionOptions: o } }) => [
    o.concept,
    ...(o.answers ?? []).map((x) => x.concept),
  ]),
);
const families = [
  'ENHANCED ADHERENCE',
  'BARRIERS ASSESSMENT',
  'REFERRAL',
  'SESSION (ONE|TWO|THREE|FOUR) DATE',
].map((words) => {
  const found = Object.keys(concepts).filter((id) => new RegExp(words, 'i').test(name(id)));
  return { words, entries: found.length, ofThisForm: found.filter((id) => mine.has(id)).length };
});

// How the other forms record the words of a choice on which the two files differ.
const others = choices
  .filter((choice) => !choice.same)
  .map(({ label }) => {
    const lists = [];
    const walk = (node, form) => {
      if (Array.isArray(node)) node.forEach((each) => walk(each, form));
      else if (node && typeof node === 'object') {
        for (const answer of node.questionOptions?.answers ?? [])
          if ((answer.label ?? '').toLowerCase().includes(label.toLowerCase()))
            lists.push({ form, concept: name(answer.concept) });
        Object.values(node).forEach((each) => walk(each, form));
      }
    };
    for (const form of readdirSync(path.join(root, 'forms/files')))
      if (form !== PUBLISHED && form.endsWith('.json'))
        walk(JSON.parse(read(`forms/files/${form}`)), form);
    const recordedAs = {};
    for (const { concept } of lists) recordedAs[concept] = (recordedAs[concept] ?? 0) + 1;
    return {
      label,
      lists: lists.length,
      forms: new Set(lists.map((l) => l.form)).size,
      recordedAs,
    };
  });

if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ totals, rows, families, others }, null, 2));
} else {
  const yes = (test) => (test ? 'same' : '**differs**');
  const fill = (r) => {
    if (samePrefill(r)) return `same (${r.prefill.is[0]})`;
    if (r.prefill.is[1] === 'none') return '**not built**';
    return r.prefill.missing.length === 1 && r.prefill.missing[0].includes('valueDate')
      ? '**no 180 days**'
      : '**differs**';
  };
  console.log(
    '| Row | Question | Concept | Kind | Choices | Required | Shown | Starts filled in | Only looks |',
  );
  console.log('| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
  for (const r of rows) {
    const agreed = r.choices.filter((c) => c.same).length;
    const cells = [
      r.row,
      r.label,
      r.concept.needed ? yes(r.concept.same) : 'needs none',
      yes(r.kind.same),
      r.choices.length
        ? `${agreed === r.choices.length ? agreed : `**${agreed}**`} of ${r.choices.length}`
        : '',
      yes(r.required.same),
      yes(r.shown.same),
      fill(r),
      r.looks.filter((l) => l !== 'its name inside the file').join('; '),
    ];
    console.log(`| ${cells.join(' | ')} |`);
  }
  console.log('\n| Row | Question or choice | Published | Rebuilt |\n| --- | --- | --- | --- |');
  for (const r of rows) {
    if (!r.concept.needed) continue;
    console.log(
      `| ${r.row} | ${r.label} | ${r.names[0]} | ${r.concept.same ? 'same' : `**${r.names[1]}**`} |`,
    );
    for (const c of r.choices)
      console.log(
        `| ${r.row} | choice: ${c.label} | ${c.names[0]} | ${c.same ? 'same' : `**${c.names[1]}**`} |`,
      );
  }
  console.log('\nChecks on an answer that are written differently:');
  for (const r of rows.filter((each) => !same(each.checks[0], each.checks[1])))
    console.log(`- row ${r.row}: ${r.checks[0].join(' + ')}  /  ${r.checks[1].join(' + ')}`);
  console.log(`\n${JSON.stringify({ totals, families, others }, null, 2)}`);
}
