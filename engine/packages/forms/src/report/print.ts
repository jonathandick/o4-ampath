// The form's report as plain text. The same report always prints the same text.
import type { Finding, FormReport, NotBuilt, Place } from '../model/model.js';

function place(where: Place): string {
  const parts = [
    where.page !== undefined ? `page "${where.page}"` : '',
    where.section !== undefined ? `section "${where.section}"` : '',
    where.question !== undefined ? `question "${where.question}"` : '',
    where.answer !== undefined ? `answer ${where.answer}` : '',
    where.key !== undefined ? `key ${where.key}` : '',
  ].filter((part) => part !== '');
  return parts.length > 0 ? parts.join(', ') : 'the form';
}

function line(finding: Finding | NotBuilt): string[] {
  const cause = 'cause' in finding ? `[${finding.cause}] ` : '';
  const lines = [`  - ${cause}${finding.what}`, `      Where: ${place(finding.where)}`];
  if (finding.ruleText !== undefined) lines.push(`      Rule: ${finding.ruleText}`);
  if ('toDo' in finding) lines.push(`      To do: ${finding.toDo}`);
  return lines;
}

export function printReport(report: FormReport): string {
  const { counts } = report;
  const sites = Object.entries(counts.rulesBySite)
    .map(([site, count]) => `${site} ${String(count)}`)
    .join(', ');
  const out = [
    `Form report: ${report.form.name}${report.form.version !== undefined ? ` (version ${report.form.version})` : ''}`,
    `State: ${report.state}`,
    '',
    `Pages ${String(counts.pages)}, sections ${String(counts.sections)}, questions ${String(counts.questions)}.`,
    `Rules ${String(counts.rules)} (${sites}): ${String(counts.rulesTyped)} parsed, lowered and typed against the dictionary; ${String(counts.rulesWavedThrough)} waved through.`,
    `A tick-box list compared with one answer (kind 6): ${String(counts.tickBoxComparisons)}.`,
    `Concepts named ${String(counts.conceptsNamed)}, of which stand-ins ${String(counts.standInConcepts)}.`,
    `Distinct keys met ${String(Object.keys(counts.keysMet).length)}.`,
    '',
    `Held (${String(report.held.length)}):`,
    ...report.held.flatMap(line),
    `Reported (${String(report.reported.length)}):`,
    ...report.reported.flatMap(line),
    `Not built yet (${String(report.notBuilt.length)}):`,
    ...report.notBuilt.flatMap(line),
  ];
  return out.join('\n') + '\n';
}
