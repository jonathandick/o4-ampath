// Made-up patients that turn the guard on and off. No backend: node --test reports/replica/*.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { refused } from './guard-rule.mjs';

// H typed a start date; I is on a regimen, with no start date anywhere (docs/reports/steps/start-date-crossing.md).
const H = { person: 'H', day: '2026-03-05', question: 1499, coded: null, date: '2025-06-02' };
const on = (person, day) => ({ person, day, question: 1088, coded: 6964, date: null });
const row = (person, day, start) => ({ person, record: `${person} ${day}`, day, start });
const answers = [H, on('I', '2026-01-08'), on('I', '2026-03-10')];

test("off: each patient's own date, typed for H, 1900 for I", () => {
  const rows = [
    row('H', '2026-03-05', '2025-06-02'),
    row('I', '2026-01-08', '1900-01-01'),
    row('I', '2026-03-10', '1900-01-01'),
  ];
  assert.deepEqual(refused(rows, answers), []);
});

test("on: H's date in I's second row, and it says whose", () => {
  const rows = [
    row('H', '2026-03-05', '2025-06-02'),
    row('I', '2026-01-08', '1900-01-01'),
    row('I', '2026-03-10', '2025-06-02'),
  ];
  const bad = refused(rows, answers);
  assert.equal(bad.length, 1);
  assert.equal(bad[0].record, 'I 2026-03-10');
  assert.deepEqual(bad[0].typedFor, ['H']);
});

test('off: started on a visit, by the plan or by a regimen, and kept on later rows', () => {
  const started = [
    { person: 'P', day: '2026-02-01', question: 1255, coded: 1256, date: null },
    { person: 'Q', day: '2026-02-02', question: 1250, coded: 6964, date: null },
  ];
  const rows = [
    row('P', '2026-02-01', '2026-02-01'),
    row('P', '2026-03-01', '2026-02-01'),
    row('Q', '2026-02-02', '2026-02-02'),
  ];
  assert.deepEqual(refused(rows, started), []);
});

test('on: the day of a visit where the plan was another than "Start"', () => {
  const plan = [{ person: 'P', day: '2026-02-01', question: 1255, coded: 1257, date: null }];
  assert.equal(refused([row('P', '2026-02-01', '2026-02-01')], plan).length, 1);
});

test("on: a date the patient's records hold only later than the row", () => {
  const later = [{ ...H, person: 'P', day: '2026-04-01' }];
  assert.equal(refused([row('P', '2026-03-05', '2025-06-02')], later).length, 1);
  assert.equal(refused([row('P', '2026-04-01', '2025-06-02')], later).length, 0);
});

test('on: 1900 for a patient with no answer about a regimen', () => {
  assert.equal(refused([row('P', '2026-03-05', '1900-01-01')], answers).length, 1);
});

test('not judged: a row with no date', () => {
  assert.deepEqual(refused([row('P', '2026-03-05', null)], answers), []);
});

test("cannot see: another patient's date that is by chance this one's too", () => {
  const both = [H, { ...H, person: 'P' }];
  assert.deepEqual(refused([row('P', '2026-03-05', '2025-06-02')], both), []);
});
