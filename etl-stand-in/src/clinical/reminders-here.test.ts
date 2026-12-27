import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ageOfCopy, passedOn, startWasLost, type TheList } from './reminders-here.ts';

const list = JSON.parse(
  readFileSync(new URL('./worked-out-here.json', import.meta.url), 'utf8'),
) as TheList;
const tpt = { title: 'TPT Initiation Reminder', message: 'm1', type: 'danger' };
const cd4 = { title: 'CD4 Reminder', message: ' m2', type: 'success' };
const start = { title: 'Contraception start reminder', message: 'm3', type: 'info' };
const never = { on_ipt: 0, ipt_start_date: null };

test('what is on the list passes untouched and in the order given; the rest is named with a reason', () => {
  const { shown, withheld } = passedOn([tpt, cd4, start], never, list);
  assert.deepEqual(shown, [tpt, start]);
  assert.equal(shown[0], tpt);
  assert.deepEqual(withheld.map((w) => w.title), ['CD4 Reminder']);
  assert.ok((withheld[0]?.why ?? '').split(' ').length > 8);
});
test('a title not on the list and with no reason of its own gets the common reason', () => {
  const { shown, withheld } = passedOn([{ title: 'DRT/DST Reminders' }], never, list);
  assert.deepEqual(shown, []);
  assert.equal(withheld[0]?.why, list.whyNotOtherwise);
});
test('the guard: on TPT with the start lost, the TPT reminder is left out in silence and nothing else changes', () => {
  const lost = { on_ipt: 1, ipt_start_date: null };
  assert.equal(startWasLost(lost), true);
  const { shown, withheld } = passedOn([tpt, start], lost, list);
  assert.deepEqual(shown, [start]);
  assert.deepEqual(withheld, []);
  for (const visit of [never, { on_ipt: null, ipt_start_date: null }, { on_ipt: 1, ipt_start_date: new Date(0) }])
    assert.deepEqual(passedOn([tpt, start], visit, list).shown, [tpt, start]);
});
test('a copy is fresh for a day and older than a day after it', () => {
  const taken = new Date('2026-12-27T09:10:00Z');
  assert.equal(ageOfCopy(taken, new Date('2026-12-28T08:10:00Z')), 'fresh');
  assert.equal(ageOfCopy(taken, new Date('2026-12-28T10:10:00Z')), 'older than a day');
});
