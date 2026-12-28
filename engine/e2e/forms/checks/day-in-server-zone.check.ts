// A day with no time is compared as a day in the zone the server writes its times in. A server on
// Africa/Nairobi's time (UTC+3), sent the bare day 2026-03-04, holds and gives back
// `2026-03-04T00:00:00.000+0300` for the encounter's date and `2026-03-04` for a date answer (seen
// on the Docker test backend started on that zone). Every id is made up.
import { describe, expect, test } from 'vitest';
import { marks } from '../support/forms.js';
import { heldFrom, save, type HeldEncounter, type SavePlan } from '../support/save.js';

const DAY = '2026-03-04';
const PLAN: SavePlan = {
  patient: 'patient-made-up',
  encounterType: 'type-made-up',
  form: 'form-made-up',
  location: 'location-made-up',
  provider: 'provider-made-up',
  providerRole: 'role-made-up',
  date: { kind: 'day', sent: DAY },
  observations: [
    {
      question: 'when',
      path: 'o4-forms-when',
      concept: 'concept-made-up',
      kind: 'date',
      value: DAY,
    },
  ],
};

/** What a server gives back: the encounter's instant, and the date answer's value. */
function held(plan: SavePlan, instant: string, value: string = DAY): HeldEncounter {
  const back = heldFrom(plan);
  back.instant = instant;
  for (const each of back.observations) each.value = value;
  return back;
}
const fields = (back: HeldEncounter, plan: SavePlan = PLAN): string[] => {
  const result = save.compareSaved(plan, back);
  if (result.same) return [];
  return result.differences.map((d) => (d.kind === 'encounterField' ? String(d.field) : d.kind));
};

describe('a bare day, against a server on a time of its own', () => {
  test(
    'day-zone-same: the day sent, given back as that day at 00:00 by a server ahead of UTC, on it or behind it, is as sent',
    marks('day-zone-same'),
    () => {
      for (const offset of ['+0300', '+0000', '-0500', '+03:00', 'Z'])
        expect(fields(held(PLAN, `${DAY}T00:00:00.000${offset}`)), offset).toEqual([]);
    },
  );
  test(
    'day-zone-other-day: another day, or another time on the day, is still not what was sent',
    marks('day-zone-other-day'),
    () => {
      for (const instant of [
        '2026-03-03T00:00:00.000+0300',
        '2026-03-05T00:00:00.000+0300',
        // Midnight UTC of the day, as a server three hours ahead writes it: not the day alone.
        `${DAY}T03:00:00.000+0300`,
        // Midnight UTC of the day, written by the clock of the day before.
        '2026-03-03T19:00:00.000-0500',
        `${DAY}T00:00:01.000+0300`,
      ])
        expect(fields(held(PLAN, instant)), instant).toEqual(['date']);
      expect(fields(held(PLAN, `${DAY}T00:00:00.000+0300`, '2026-03-03'))).toEqual(['otherValue']);
    },
  );
  test(
    'day-zone-time: a date with a time is still compared as an instant: the same one written in another zone is as sent, a minute away is not',
    marks('day-zone-time'),
    () => {
      const timed: SavePlan = {
        ...PLAN,
        date: { kind: 'instant', sent: `${DAY}T06:30:00.000Z` },
        observations: [],
      };
      expect(fields(held(timed, `${DAY}T09:30:00.000+0300`), timed)).toEqual([]);
      for (const instant of [`${DAY}T09:31:00.000+0300`, `${DAY}T06:30:00.000+0300`])
        expect(fields(held(timed, instant), timed), instant).toEqual(['date']);
    },
  );
});
