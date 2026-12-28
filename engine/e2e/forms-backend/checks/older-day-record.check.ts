// A day on a concept held with a time was once sent as 00:00 UTC, which a server on Africa/Nairobi's
// time holds as 03:00 of that day. A record saved so still opens as its day, and an edit sends
// nothing for it. Made against the Docker backend; every patient is made up and removed.
import { expect, test } from 'vitest';
import { marks } from '../../forms/support/forms.js';
import { from21, without } from '../../forms/support/s7.js';
import {
  datatypeOf,
  openedOnServer,
  planEdit7,
  planOf7,
  saveAndTake,
  withSeven,
} from '../../forms/support/s7-backend.js';
import { eightOf } from '../../forms/support/s8.js';

test(
  'older-day-instant: a day saved as 00:00 UTC, the older way, opens as that day and an edit sends nothing for it',
  marks('older-day-instant'),
  async () => {
    const DAY = '2026-12-15';
    const asked = without(
      from21('cercanDate'),
      'hide',
      'validators',
      'historicalExpression',
      'required',
    );
    const concept = (asked['questionOptions'] as { concept: string }).concept;
    const conceptDatatypes = { [concept]: await datatypeOf(concept) };
    expect(conceptDatatypes[concept]).toBe('Datetime');
    await withSeven(
      await openedOnServer(eightOf(asked)),
      async (v) => {
        const plan = await planOf7(v, [{ cercanDate: DAY }]);
        for (const each of plan.observations) each.value = `${DAY}T00:00:00.000Z`;
        const { uuid } = await saveAndTake(plan);
        const again = await planEdit7(v, uuid, []);
        expect(again.opened).toMatchObject({ cercanDate: DAY });
        expect(again.result).toEqual({ nothingChanged: true });
      },
      { facts: { conceptDatatypes } },
    );
  },
);
