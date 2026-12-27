import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ampathProgram } from './ampath-program.ts';

test('AMPATH’s program loads unedited and gives its own words for a row; what it borrowed is taken away', async () => {
  const generate = await ampathProgram();
  const scope = globalThis as { require?: unknown; module?: unknown };
  assert.equal(scope.require, undefined);
  assert.equal(scope.module, undefined);
  const row = { person_id: 7, person_uuid: 'u', birth_date: '1987-04-01', not_on_modern_contraception: 1 };
  const result = await generate([row], []);
  assert.deepEqual(
    result.reminders.map((r) => [r.title, r.type]),
    [
      ['TPT Initiation Reminder', 'danger'],
      ['Contraception start reminder', 'info'],
    ],
  );
  assert.equal(result.person_uuid, 'u');
});
