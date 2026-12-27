/* global URL */
// Reads the forms for the checks and for the command that prints the measure. The reader is reached
// by its stated interface alone; the mark is the caller's, as the design has it:
//   readForm(text, dictionary, { dialect: 'o3' })      no mark: AMPATH's dialect, as today
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const at = (name) => fileURLToPath(new URL(name, import.meta.url));
export const suiteDir = at('..');
export const demoDir = at('../forms');
export const ampathDir = at('../../../harness/forms/ampath');
export const readJson = (name) => JSON.parse(readFileSync(at(name), 'utf8'));
export const madeUpDictionary = readJson('../made-up-dictionary.json');
export const ampathDictionary = readJson(
  '../../../harness/forms-dictionary/ampath-dictionary.json',
);
export const filesIn = (dir) =>
  readdirSync(dir)
    .filter((name) => name.endsWith('.json'))
    .sort();

/** One text read, with the mark given or with none. */
export function readText(forms, file, text, dictionary, dialect) {
  const { report } =
    dialect === undefined
      ? forms.readForm(text, dictionary)
      : forms.readForm(text, dictionary, { dialect });
  const { state, held, reported } = report;
  return { file, state, dialect: report.dialect, held, reported };
}
export const readFolder = (forms, dir, dictionary, dialect) =>
  filesIn(dir).map((file) =>
    readText(forms, file, readFileSync(`${dir}/${file}`, 'utf8'), dictionary, dialect),
  );
export const readDemo = (forms, dialect) => readFolder(forms, demoDir, madeUpDictionary, dialect);
export const readAmpath = (forms, dialect) =>
  readFolder(forms, ampathDir, ampathDictionary, dialect);

/** A finding in a few letters: its cause and a digest of all it says and where. */
const digest = (f) => {
  const { page, section, question, answer, key } = f.where;
  const all = [f.cause, page, section, question, answer, key, f.what, f.toDo, f.ruleText];
  const text = JSON.stringify(all.map((one) => one ?? null));
  return `${f.cause} ${createHash('sha256').update(text).digest('hex').slice(0, 10)}`;
};
export const keep = (readings) =>
  Object.fromEntries(
    readings.map(({ file, state, held, reported }) => [
      file,
      { state, held: held.map(digest).sort(), reported: reported.map(digest).sort() },
    ]),
  );
export const STATES = [
  'would open whole, nothing reported',
  'would open whole, with things reported',
  'held',
];
export const statesOf = (readings) =>
  STATES.map((state) => readings.filter((one) => one.state === state).length);

/** How each question of the demo forms is drawn, by its id. */
export function drawings() {
  const out = {};
  const walk = (questions) => {
    for (const q of questions ?? []) {
      out[q.id] = q.questionOptions?.rendering ?? '';
      walk(q.questions);
    }
  };
  for (const file of filesIn(demoDir))
    for (const page of readJson(`../forms/${file}`).pages)
      for (const section of page.sections ?? []) walk(section.questions);
  return out;
}
