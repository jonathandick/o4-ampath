import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { makeQuery, tablesNamed } from './query.ts';

test('the kept query is what the program makes from AMPATH’s two report files today', () => {
  const kept = readFileSync(new URL('./clinical-reminder.sql', import.meta.url), 'utf8');
  assert.equal(`${makeQuery().sql}\n`, kept);
});
test('the patient and the day are bound as values: nothing is pasted into the text', () => {
  const { sql, parameters } = makeQuery();
  assert.equal(sql.split('?').length - 1, parameters.length);
  assert.doesNotMatch(sql, /[{}]/);
  assert.equal(parameters.filter((p) => p === 'patientUuid').length, 2);
});
test('the tables it names are the summary, the person, and the seven that stand empty', () => {
  assert.deepEqual(tablesNamed(makeQuery().sql), [
    'amrs.patient_program',
    'amrs.person',
    'amrs.relationship',
    'etl.flat_cervical_cancer_screening',
    'etl.flat_hiv_summary_ext',
    'etl.flat_hiv_summary_v15b',
    'etl.flat_labs_and_imaging',
    'etl.pre_appointment_summary',
    'predictions.ml_weekly_predictions',
  ]);
});
