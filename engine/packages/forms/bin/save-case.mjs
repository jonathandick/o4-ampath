#!/usr/bin/env node
/* global process, URL */
// npm run --silent forms:save-case -- 2 [--keep]
// Saves a case of harness/forms/cases as a new encounter on the Docker backend, through the
// engine's plan and the data layer, reads it back, and prints entered, planned and read back side
// by side, then "the same" or "not the same" with each difference.
// the design note, section 14, point 7. Cases 1, 1b, 2 and 3 are built.
//
// Exit: 0 the same; 1 not the same; 2 the engine refused to plan (nothing was sent);
// 3 the backend refused or could not be reached; 64 a case this command does not know.
// --keep leaves the made-up patient and the encounter on the backend, and prints their ids.
import fs from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';
import { forms } from './_load.mjs';

// The data layer's sources import each other as './x.js' too.
registerHooks({
  resolve(specifier, context, next) {
    if (
      specifier.startsWith('.') &&
      specifier.endsWith('.js') &&
      /\/packages\/core\/src\/data\//.test(context.parentURL ?? '')
    ) {
      return next(specifier.slice(0, -3) + '.ts', context);
    }
    return next(specifier, context);
  },
});
const here = (path) => fileURLToPath(new URL(path, import.meta.url));
// encounters.ts alone, not the data layer's index: http.ts has syntax Node cannot run from source.
const { createEncounter, readEncounter } = await import(here('../../core/src/data/encounters.ts'));
const { BACKEND, CASE_PATIENTS, fixtures, newPatient, removePatient } = await import(
  here('../../../harness/forms-fixtures.mjs')
);

/** Each case: its file, and the step after which it is saved (the amendment's part 3). */
const CASES = {
  1: { file: 'harness/forms/cases/case-1-boy-of-5.json', saveAfter: '1.4' },
  // Case 1b borrows case 1's steps 1.2 and 1.3 (the vital signs the engine rightly asks for).
  '1b': {
    file: 'harness/forms/cases/case-1b-boy-of-4.json',
    saveAfter: '1b.1',
    borrow: { file: 'harness/forms/cases/case-1-boy-of-5.json', steps: ['1.2', '1.3'] },
  },
  2: { file: 'harness/forms/cases/case-2-woman-of-27.json', saveAfter: '2.5b' },
  // Case 3's arm circumference is refused by the test backend (D2): the saving that shows it.
  3: { file: 'harness/forms/cases/case-3-girl-of-12.json', saveAfter: '3.5c' },
};

const args = process.argv.slice(2);
const keep = args.includes('--keep');
const [name] = args.filter((arg) => !arg.startsWith('--'));
const chosen = CASES[name];
if (!chosen) {
  process.stderr.write(
    `usage: npm run --silent forms:save-case -- <case> [--keep]\ncases built: ${Object.keys(CASES).join(', ')}\n`,
  );
  process.exit(64);
}

const { readForm, workOut, dropHidden, planSave, compareSaved, printSaved, nameRefused } = forms;
const file = JSON.parse(fs.readFileSync(chosen.file, 'utf8'));
const { model, report } = readForm(
  fs.readFileSync(file.form, 'utf8'),
  JSON.parse(fs.readFileSync(file.dictionary, 'utf8')),
);
if (!model) {
  process.stderr.write(`${file.form} is not a form: ${report.held[0]?.what ?? ''}\n`);
  process.exit(64);
}
const who = CASE_PATIENTS[name];
if (who.gender !== file.patient.sex || who.birthdate !== file.patient.birthDate)
  throw new Error(`the made-up patient of case ${name} is not the case file's patient`);
const date = (text) => {
  const [year, month, day] = text.split('-').map(Number);
  return { year, month, day };
};
const input = (answers) => ({
  patient: { sex: file.patient.sex, birthDate: date(file.patient.birthDate) },
  encounterDate: date(file.encounterDate),
  answers: { ...answers },
});

// The case's steps, up to the one it is saved after; hidden answers dropped after each.
let answers = {};
let reached = false;
const borrowed = chosen.borrow
  ? JSON.parse(fs.readFileSync(chosen.borrow.file, 'utf8')).steps.filter((step) =>
      chosen.borrow.steps.includes(step.name.split(' ')[0]),
    )
  : [];
for (const step of [...borrowed, ...file.steps]) {
  const merged = { ...answers, ...step.set };
  answers = Object.fromEntries(Object.entries(merged).filter(([, value]) => value !== null));
  answers = dropHidden(answers, workOut(model, input(answers)));
  if (step.name.startsWith(chosen.saveAfter)) {
    reached = true;
    break;
  }
}
if (!reached) throw new Error(`${chosen.file} has no step "${chosen.saveAfter}"`);

// The encounter's own three questions, which the case file leaves empty.
const found = await fixtures();
answers = {
  ...answers,
  encDate: file.encounterDate,
  encProvider: found.provider.uuid,
  encLocation: found.location.uuid,
};
const state = workOut(model, input(answers));
answers = dropHidden(answers, state);

const patient = await newPatient(name);
let code;
try {
  // The clock is read here, never in the core. The test backend's day is UTC's.
  const instant = new Date(Date.now() - 1000).toISOString();
  const planned = planSave(
    model,
    state,
    answers,
    { patient, form: found.form, providerRole: found.role.uuid },
    { day: instant.slice(0, 10), instant },
  );
  if (!planned.planned) {
    process.stdout.write('not saved: the engine refused to plan, and nothing was sent\n');
    for (const stop of planned.stops)
      process.stdout.write(`  ${stop.address ?? 'the encounter'}: ${stop.message}\n`);
    code = 2;
  } else {
    const { plan } = planned;
    const created = await createEncounter(plan, BACKEND);
    const read = created.ok ? await readEncounter(created.uuid, BACKEND) : created;
    if (!read.ok) {
      process.stdout.write(printSaved(model, state, answers, plan, null, null));
      process.stdout.write(
        `${created.ok ? 'saved, but not read back' : 'not saved'}: ` +
          (read.reached
            ? `the backend answered ${read.status ?? ''}: ${read.message ?? ''}`
            : 'the backend could not be reached') +
          (read.nothingRecorded ? '; nothing was recorded' : '') +
          '\n',
      );
      if (!created.ok && created.status === 400)
        for (const stop of nameRefused(model, plan))
          process.stdout.write(
            `  the answer refused: ${stop.address ?? stop.question}: ${stop.message}\n`,
          );
      code = 3;
    } else {
      const comparison = compareSaved(plan, read.encounter);
      process.stdout.write(printSaved(model, state, answers, plan, read.encounter, comparison));
      if (keep) process.stdout.write(`kept: patient ${patient}, encounter ${created.uuid}\n`);
      code = comparison.same ? 0 : 1;
    }
  }
} finally {
  if (!keep) await removePatient(patient);
}
process.exit(code);
