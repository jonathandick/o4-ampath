#!/usr/bin/env node
/* global process, URL */
// npm run --silent forms:case -- <case file> [--json]
// A case file: { form, dictionary?, patient: { sex, birthDate }, encounterDate,
//   steps: [{ name, set: { address: value } }] }, dates as "2026-12-21". Each step's `set` is laid
// over the answers so far (null clears one); the state after each step is printed.
import fs from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';

registerHooks({
  resolve(specifier, context, next) {
    if (
      specifier.startsWith('.') &&
      specifier.endsWith('.js') &&
      /\/packages\/(forms|clinical)\/src\//.test(context.parentURL ?? '')
    ) {
      return next(specifier.slice(0, -3) + '.ts', context);
    }
    return next(specifier, context);
  },
});

const args = process.argv.slice(2).filter((arg) => arg !== '--json');
if (!args[0]) {
  process.stderr.write('usage: npm run --silent forms:case -- <case file> [--json]\n');
  process.exit(1);
}
const { readForm, workOut, printState } = await import(
  fileURLToPath(new URL('../src/index.ts', import.meta.url))
);
const file = JSON.parse(fs.readFileSync(args[0], 'utf8'));
const date = (text) => {
  if (text === null || text === undefined) return null;
  const [year, month, day] = String(text).slice(0, 10).split('-').map(Number);
  return { year, month, day };
};
const { model, report } = readForm(
  fs.readFileSync(file.form, 'utf8'),
  JSON.parse(
    fs.readFileSync(file.dictionary ?? 'harness/forms-dictionary/ampath-dictionary.json', 'utf8'),
  ),
);
if (!model) {
  process.stderr.write(`${file.form} is not a form: ${report.held[0]?.what ?? ''}\n`);
  process.exit(1);
}
let answers = {};
const states = [];
let text = '';
for (const step of file.steps) {
  answers = { ...answers, ...step.set };
  const state = workOut(model, {
    patient: { sex: file.patient.sex ?? null, birthDate: date(file.patient.birthDate) },
    encounterDate: date(file.encounterDate),
    answers: { ...answers },
  });
  // A hidden question's answer is emptied, and does not come back when the question shows again.
  const hidden = new Set(state.questions.filter((each) => !each.shown).map((each) => each.address));
  answers = Object.fromEntries(Object.entries(answers).filter(([address]) => !hidden.has(address)));
  states.push({ name: step.name, state });
  text += `== ${step.name} ==\n${printState(state, model)}\n`;
}
process.stdout.write(
  process.argv.includes('--json') ? JSON.stringify(states, null, 2) + '\n' : text,
);
