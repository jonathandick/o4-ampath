// The logic sheet: one form's questions and rules as a page a physician can read (mockup A of
// specs/o4-forms-s1-mockups.html). One row for each question, in the form's order, each row on
// ONE line of the output; each rule in words with the file's own text under it; under the table
// everything reported or held. Pure: it is handed the model, the report and the dictionary.
import type {
  Dictionary,
  FormModel,
  FormReport,
  Question,
  Rule,
  RuleNode,
} from '../model/model.js';

export function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
const h = escapeHtml;

interface Names {
  /** A question's id to its label. */
  labels: Map<string, string>;
  /** An answer's concept to its label, from every answer in the form. */
  answers: Map<string, string>;
  dictionary: Dictionary;
}

const PATIENT: Record<string, string> = {
  age: "the patient's age",
  sex: "the patient's sex",
  birthdate: "the patient's birth date",
  encDate: "this encounter's date",
  visitTypeUuid: "the visit's type (its id)",
  visitType: "the visit's type",
  identifiers: "the patient's identifiers",
};
const OPS: Record<string, string> = {
  '===': 'is',
  '==': 'is',
  '!==': 'is not',
  '!=': 'is not',
  '<': 'is under',
  '<=': 'is at most',
  '>': 'is over',
  '>=': 'is at least',
};

function questionName(id: string, names: Names): string {
  const label = names.labels.get(id);
  return label === undefined || label === '' ? id : label;
}

/** A rule's tree in words. A tree is read whole; any kind not named is shown by its kind. */
export function words(node: RuleNode, names: Names): string {
  const w = (n: RuleNode): string => words(n, names);
  switch (node.kind) {
    case 'value':
      if (node.value === null) return 'empty';
      if (typeof node.value === 'boolean') return node.value ? 'yes' : 'no';
      if (typeof node.value === 'number') return String(node.value);
      if (node.value === '') return 'empty';
      return `'${names.answers.get(node.value) ?? node.value}'`;
    case 'list':
      return `[${node.items.map(w).join(', ')}]`;
    case 'questionValue':
      if (node.part === 'myValue') return 'its own answer';
      if (node.part === 'date') return `the date of ${questionName(node.name, names)}`;
      return questionName(node.name, names);
    case 'patientFact':
      return PATIENT[node.name] ?? node.name;
    case 'comparison':
      return `${w(node.left)} ${OPS[node.op] ?? node.op} ${w(node.right)}`;
    case 'tickBoxHolds':
      return `${w(node.list)} ${node.negated ? 'does not hold' : 'holds'} ${w(node.answer)}`;
    case 'logic':
      if (node.op === 'not') return `not (${node.parts.map(w).join(', ')})`;
      return `(${node.parts.map(w).join(node.op === 'and' ? ' and ' : ' or ')})${node.forValue === true ? ' (used for its value)' : ''}`;
    case 'ifThenElse':
      return `if ${w(node.test)} then ${w(node.then)}, otherwise ${w(node.else)}`;
    case 'arithmetic':
      if (node.op === 'negate') return `minus ${node.parts.map(w).join('')}`;
      return `(${node.parts.map(w).join(` ${node.op} `)})`;
    case 'helper':
      return `${node.name}(${node.args.map(w).join(', ')})`;
    case 'lastVisit':
      return `the last visit's value of concept ${node.concept}`;
    case 'dateOperation':
      return `${node.library}(${node.start === null ? '' : w(node.start)})${node.calls
        .map((call) => `.${call.method}(${call.args.map(w).join(', ')})`)
        .join('')}`;
    case 'lastVisitPart':
      return node.of === undefined
        ? `the last visit's value (${node.part})`
        : `${node.part} of ${w(node.of)}`;
    case 'listTest':
      return `${node.test} of ${w(node.of)}${node.arg === undefined ? '' : ` with ${w(node.arg)}`}`;
    case 'patternTest':
      return `${w(node.of)} matches /${node.pattern}/${node.flags}`;
  }
}

/** The ids of the questions a tree reads, in the order met, once each. */
function reads(node: RuleNode, found: Set<string>): void {
  const visit = (n: RuleNode | null | undefined): void => {
    if (n !== null && n !== undefined) reads(n, found);
  };
  switch (node.kind) {
    case 'questionValue':
      if (node.part !== 'myValue') found.add(node.name);
      break;
    case 'list':
      node.items.forEach(visit);
      break;
    case 'comparison':
      visit(node.left);
      visit(node.right);
      break;
    case 'tickBoxHolds':
      visit(node.list);
      visit(node.answer);
      break;
    case 'logic':
    case 'arithmetic':
      node.parts.forEach(visit);
      break;
    case 'ifThenElse':
      visit(node.test);
      visit(node.then);
      visit(node.else);
      break;
    case 'helper':
      node.args.forEach(visit);
      break;
    case 'dateOperation':
      visit(node.start);
      for (const call of node.calls) call.args.forEach(visit);
      break;
    case 'lastVisitPart':
    case 'listTest':
    case 'patternTest':
      visit(node.of);
      if ('arg' in node) visit(node.arg);
      break;
    default:
      break;
  }
}

/** One rule: its words, and the file's own text under it. */
function ruleCell(rule: Rule, names: Names, prefix = ''): string {
  const read =
    rule.tree === null
      ? '<span class="held">not read: see Held below</span>'
      : h(words(rule.tree, names));
  const notActed = rule.acts
    ? ''
    : ' <span class="note">(read by no engine; it does nothing, as today)</span>';
  const message =
    rule.message === undefined ? '' : ` <span class="note">(“${h(rule.message)}”)</span>`;
  return `<div class="rule">${prefix === '' ? '' : `<span class="note">${h(prefix)}</span> `}${read}${message}${notActed}<code>${h(rule.text)}</code></div>`;
}

function cell(rules: Rule[], names: Names, none: string, extra: string[] = []): string {
  const parts = [...rules.map((rule) => ruleCell(rule, names)), ...extra];
  return parts.length === 0 ? none : parts.join('');
}

/** A note lookup is no rule any more, and the sheet still says what is offered (S9-Gf). */
function offeredNote(question: Question): string[] {
  const lookup = question.settings.noteLookup;
  return lookup === undefined
    ? []
    : [
        `<div class="rule">Offered beside it, never filled in: a note of this same visit (encounter type ${h(lookup.encounterType)}, concept ${h(lookup.concept)}).</div>`,
      ];
}

function row(question: Question, depth: number, names: Names, dictionary: Dictionary): string {
  const at = (site: string): Rule[] => question.rules.filter((rule) => rule.site === site);
  const answerRules = (site: string, prefix: string): string[] =>
    question.answers.flatMap((answer) =>
      answer.rules
        .filter((rule) => rule.site === site)
        .map((rule) =>
          ruleCell(
            rule,
            names,
            `${prefix} ${names.answers.get(answer.concept) ?? answer.concept}:`,
          ),
        ),
    );
  const datePart = (site: string, prefix: string): string[] =>
    at(site).map((rule) => ruleCell(rule, names, prefix));
  const calculated = at('R6');
  const depends = new Set<string>();
  for (const rule of calculated) if (rule.tree !== null) reads(rule.tree, depends);
  const concept = question.concept === undefined ? '' : ` ${question.concept}`;
  const stand =
    question.concept !== undefined &&
    dictionary.concepts[question.concept.toLowerCase()]?.source === 'stand-in'
      ? ' <span class="note">stand-in</span>'
      : '';
  const required =
    at('R3').length > 0
      ? cell(at('R3'), names, '')
      : question.settings.required === true
        ? 'Always'
        : 'Never';
  const refuse =
    at('R4').length > 0 ||
    question.settings.min !== undefined ||
    question.settings.max !== undefined
      ? cell(at('R4'), names, '', [
          question.settings.min !== undefined || question.settings.max !== undefined
            ? `<div class="rule">Outside ${String(question.settings.min ?? '…')} to ${String(question.settings.max ?? '…')}</div>`
            : '',
        ])
      : 'Never';
  const cells = [
    `<td class="q" style="padding-left:${String(8 + depth * 18)}px"><strong>${h(question.label)}</strong> <code class="id">${h(question.id)}</code></td>`,
    `<td>${h(question.kind)}${question.answers.length > 0 ? `, ${String(question.answers.length)} answers` : ''}</td>`,
    `<td>${cell(at('R1'), names, 'Never hidden', [...answerRules('R10', 'Hides answer'), ...datePart('R7', 'Its date part, hidden when')])}</td>`,
    `<td>${cell(at('R2'), names, question.settings.readOnly === true ? 'Never: cannot be typed into' : 'Always', answerRules('R9', 'Disables answer'))}</td>`,
    `<td>${required}</td>`,
    `<td>${refuse}${datePart('R8', 'Its date part, refused when').join('')}</td>`,
    `<td>${cell(at('R5'), names, 'Never')}</td>`,
    `<td>${cell(calculated, names, '')}</td>`,
    `<td>${depends.size === 0 ? '' : `Depends on: ${h([...depends].map((id) => questionName(id, names)).join(', '))}`}</td>`,
    `<td>${cell(at('R13'), names, '', offeredNote(question))}</td>`,
    `<td>${h(question.save)}${h(concept)}${stand}</td>`,
  ];
  return `<tr>${cells.join('')}</tr>`;
}

function walk(
  question: Question,
  depth: number,
  names: Names,
  dictionary: Dictionary,
  out: string[],
): void {
  out.push(row(question, depth, names, dictionary));
  for (const inner of question.questions) walk(inner, depth + 1, names, dictionary, out);
}

function collect(question: Question, names: Names): void {
  names.labels.set(question.id, question.label);
  for (const answer of question.answers) names.answers.set(answer.concept, answer.label);
  for (const inner of question.questions) collect(inner, names);
}

const COLUMNS = [
  'Question',
  'Kind',
  'Hidden when',
  'Enabled when',
  'Required when',
  'Refused when',
  'Alert when',
  'Calculated as',
  'Not worked out when',
  'From last visit',
  'Saved as',
];

export function logicSheet(model: FormModel, report: FormReport, dictionary: Dictionary): string {
  const names: Names = { labels: new Map(), answers: new Map(), dictionary };
  for (const page of model.pages)
    for (const section of page.sections) for (const q of section.questions) collect(q, names);
  const lines: string[] = [];
  lines.push(
    '<!doctype html>',
    '<html lang="en"><head><meta charset="utf-8">',
    `<title>Logic sheet: ${h(model.name)}</title>`,
    '<style>body{font:14px system-ui,sans-serif;margin:16px}table{border-collapse:collapse}td,th{border:1px solid #bbb;padding:4px 8px;vertical-align:top;text-align:left}code{display:block;color:#555;font-size:12px;white-space:pre-wrap;word-break:break-all}code.id{display:inline;font-size:12px}.rule{margin-bottom:6px}.note{color:#666;font-size:12px}.held{color:#a00}tr.page th{background:#dde}tr.section th{background:#eef}</style>',
    '</head><body>',
    `<h1>${h(model.name)}</h1>`,
    `<p>${String(report.counts.questions)} questions · ${String(report.counts.rules)} rules, ${String(report.counts.rulesTyped)} read · held: ${String(report.held.length)} · reported: ${String(report.reported.length)}</p>`,
    '<table>',
    `<thead><tr>${COLUMNS.map((c) => `<th>${c}</th>`).join('')}</tr></thead>`,
    '<tbody>',
  );
  const span = String(COLUMNS.length);
  for (const page of model.pages) {
    const hide = page.rules.map((rule) => ruleCell(rule, names, 'Page hidden when')).join('');
    lines.push(`<tr class="page"><th colspan="${span}">Page: ${h(page.label)}${hide}</th></tr>`);
    for (const section of page.sections) {
      const sectionHide = section.rules
        .map((rule) => ruleCell(rule, names, 'Section hidden when'))
        .join('');
      lines.push(
        `<tr class="section"><th colspan="${span}">Section: ${h(section.label)}${sectionHide}</th></tr>`,
      );
      for (const question of section.questions) walk(question, 0, names, dictionary, lines);
    }
  }
  lines.push('</tbody>', '</table>');
  lines.push(`<h2>Held (${String(report.held.length)}): the form would not open</h2>`, '<ul>');
  for (const f of report.held) lines.push(findingLine(f.cause, f.where.question, f.what, f.toDo));
  lines.push(
    '</ul>',
    `<h2>Reported (${String(report.reported.length)}): the form opens</h2>`,
    '<ul>',
  );
  for (const f of report.reported) lines.push(findingLine(f.cause, f.where.question, f.what));
  lines.push('</ul>', '</body></html>');
  return lines.join('\n') + '\n';
}

function findingLine(
  cause: string,
  question: string | undefined,
  what: string,
  toDo?: string,
): string {
  return `<li><strong>${cause}</strong> ${question === undefined ? '' : `<code class="id">${h(question)}</code> `}${h(what)}${toDo === undefined ? '' : ` To do: ${h(toDo)}`}</li>`;
}
