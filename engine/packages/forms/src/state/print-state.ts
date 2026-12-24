// The state as plain text, for a person and for the command `npm run forms:case`.
import type { FormModel, Question } from '../model/model.js';
import type { Value } from '../rules/evaluate.js';
import type { FormState, QuestionState } from './work-out.js';

/** A concept's label among the question's answers, if the model is given and has it. */
function labels(model?: FormModel): Map<string, Map<string, string>> {
  const byQuestion = new Map<string, Map<string, string>>();
  const add = (question: Question): void => {
    byQuestion.set(
      question.id,
      new Map(question.answers.map((answer) => [answer.concept.toLowerCase(), answer.label])),
    );
    question.questions.forEach(add);
  };
  for (const page of model?.pages ?? [])
    for (const section of page.sections) section.questions.forEach(add);
  return byQuestion;
}

function words(value: Value, names?: Map<string, string>): string {
  if (value === null) return '(empty)';
  if (Array.isArray(value)) return `[${value.map((each) => words(each, names)).join(', ')}]`;
  if (typeof value === 'number') return String(value);
  const label = names?.get(value.toLowerCase());
  return label === undefined ? JSON.stringify(value) : `${label} (${value.slice(0, 8)})`;
}

/**
 * The state as plain text, ending in a newline. With the model, a coded answer is printed with
 * its label; without it, as its concept's id.
 */
export function printState(state: FormState, model?: FormModel): string {
  const names = labels(model);
  const lines: string[] = [];
  const line = (question: QuestionState): string => {
    const held = question.calculation
      ? question.calculation.outcome === 'value'
        ? `${words(question.value, names.get(question.id))} (calculated)`
        : `Not calculated: ${question.calculation.because ?? ''}`
      : words(question.value, names.get(question.id));
    return `  ${question.address} = ${held}${question.enterable ? '' : ' [not enterable]'}`;
  };
  lines.push(`Can be saved: ${state.canSave ? 'yes' : 'no'}`);
  lines.push('Shown:');
  for (const question of state.questions.filter((each) => each.shown)) {
    lines.push(line(question));
    for (const refusal of question.refused)
      lines.push(`      REFUSED (${refusal.kind}): ${refusal.message}`);
  }
  lines.push('Hidden:');
  for (const question of state.questions.filter((each) => !each.shown))
    lines.push(`  ${question.address}    by: ${question.hiddenBy ?? ''}`);
  const unsaid = state.rules.filter((rule) => rule.outcome === 'cannotBeSaid');
  lines.push(
    `Rules that cannot be said (${String(unsaid.length)} of ${String(state.rules.length)}):`,
  );
  for (const rule of unsaid)
    lines.push(
      `  ${rule.site} ${rule.where.question ?? ''}${rule.row === undefined ? '' : `#${String(rule.row)}`}: ${rule.because ?? ''}`,
    );
  lines.push(`Differences from today (${String(state.differences.length)}):`);
  for (const difference of state.differences)
    lines.push(`  ${difference.id} ${difference.where.question ?? ''}: ${difference.what}`);
  lines.push(`Findings (${String(state.findings.length)}):`);
  for (const finding of state.findings) lines.push(`  ${finding.kind}: ${finding.what}`);
  return lines.join('\n') + '\n';
}
