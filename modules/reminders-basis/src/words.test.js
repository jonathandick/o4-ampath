import assert from 'node:assert/strict';
import { test } from 'node:test';
import { wordsOf } from './words.js';

const now = new Date(2026, 11, 27, 12, 0);
const answered = (takenAt, state = 'fresh') => ({
  state: 'answered',
  o4: { workedOutHere: ['a', 'b'], basis: { copyTakenAt: takenAt.toISOString(), state } },
});
const whole = (w) => w.strong + w.rest;
const NONE = /\bno (clinical )?reminders?\b(?! can\b)/i;

test('a fresh copy: the mockup’s words, with "on a stand-in server"', () => {
  assert.equal(
    whole(wordsOf(answered(new Date(2026, 11, 27, 9, 10)), now)),
    'Demonstration on a stand-in server, made-up data. Reminders from a copy of the record taken today at 09:10; 2 of AMPATH’s 25 are worked out here.',
  );
});
test('older than a day: the age first and in bold, and that what was saved since is not counted', () => {
  const w = wordsOf(answered(new Date(2026, 11, 24, 9, 10)), now);
  assert.equal(w.strong, 'Copy of the record 3 days old');
  assert.match(whole(w), /taken on 24 Dec at 09:10\): anything saved since is not counted\./);
  assert.match(whole(w), /made-up/);
});
test('no HIV visit is said of that patient only', () => {
  const taken = new Date(2026, 11, 27, 9, 10);
  assert.match(whole(wordsOf(answered(taken, 'no rows for this patient'), now)), /no HIV visit/);
  assert.doesNotMatch(whole(wordsOf(answered(taken), now)), /no HIV visit/);
});
test('no copy, a copy that could not be read, and a stand-in that is silent are each said, and none reads as "no reminder"', () => {
  for (const state of ['no table', 'could not be read', 'not answering']) {
    const said = whole(wordsOf({ state }, now));
    assert.match(said, /stand-in/);
    assert.match(said, /made-up/);
    assert.match(said, /copy/);
    assert.doesNotMatch(said, NONE);
  }
  assert.match(whole(wordsOf({ state: 'no table' }, now)), /No copy of the record has been taken/);
});
