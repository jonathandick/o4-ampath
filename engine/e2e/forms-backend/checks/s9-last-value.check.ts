// Which kind of visit a last value came from, read from the Docker backend and worked out on AMPATH's
// return visit v2.1 (specs/o4-forms-s9-amendment.md, S9-Ea and Eb, and trials 19 and 20; docs/design/
// the design note.md, section 22e, item 4, "The last value"). Written from those; the code was
// not read. Section 22e names what comes out, `LastValue.from`, and not where the read puts the name:
// so what is read is handed on whole, as the screen hands it, and the question's last value is looked
// at. The words on the screen are e2e/forms-screen's. Every patient and visit is made up.
import { describe, expect, test } from 'vitest';
import { nowForBackend, withPatient } from '../../forms/support/backend.js';
import { marks } from '../../forms/support/forms.js';
import { at7, fill7, open21, question, type State7 } from '../../forms/support/s7.js';
import { fixtures6 } from '../../forms/support/s6-backend.js';
import { encounterAnswers, fixtures7, okOf } from '../../forms/support/s7-backend.js';
import { withTestData } from '../../forms/support/s9-forms-backend.js';
import {
  earlier,
  lastTriage,
  nameOfKind,
  withNoName,
} from '../../forms/support/s9-visit-backend.js';

const WEIGHT = question(open21().model, 'weight').concept ?? '';
const HEIGHT = question(open21().model, 'height').concept ?? '';
const RETURN_DAY = '2026-09-24';
const TRIAGE_DAY = '2026-06-26';

/** The last value beside a question of v2.1, opened today for this patient after such a visit. */
async function lastValue(
  patient: string,
  encounterType: string,
  id: 'weight' | 'height',
): Promise<State7['lastValue']> {
  const now = nowForBackend();
  const { encounter } = okOf(await lastTriage(patient, encounterType, now.instant));
  const facts = { lastVisit: encounter };
  const work = fill7(open21().model, [await encounterAnswers(true)], { facts, day: now.day });
  return at7(work, id).lastValue;
}

describe('the kind of visit a last value came from', () => {
  test(
    's9-Ea-from: a weight of a return visit and a height of a triage: each with its own day and the name the server has for its own kind of encounter, not the name of the kind of visit it was made in',
    marks('s9-Ea-from'),
    async () => {
      const { encounterType: triage } = await fixtures6();
      const { returnEncounterType, unnamedKind } = await fixtures7();
      const names = [await nameOfKind(returnEncounterType), await nameOfKind(triage)];
      expect(new Set(names).size).toBe(2);
      await withPatient('four', async (patient) => {
        const weight = [{ concept: WEIGHT, value: 64 }];
        await earlier(patient, RETURN_DAY, returnEncounterType, unnamedKind, weight);
        const height = [{ concept: HEIGHT, value: 171 }];
        await earlier(patient, TRIAGE_DAY, triage, unnamedKind, height);
        expect(await lastValue(patient, returnEncounterType, 'weight')).toEqual({
          value: 64,
          date: RETURN_DAY,
          from: names[0],
        });
        expect(await lastValue(patient, triage, 'height')).toEqual({
          value: 171,
          date: TRIAGE_DAY,
          from: names[1],
        });
      });
    },
  );
  test(
    's9-Ea-as-written: a kind of encounter whose name has signs in it that the server writes otherwise is named as it was written',
    marks('s9-Ea-as-written'),
    async () => {
      const kind = {
        uuid: '9e200000-0000-4000-8000-0000000000e1',
        name: 'Made up: HIV & TB return visit, < 5 years',
      };
      const { unnamedKind } = await fixtures7();
      await withTestData({ encounterTypes: [kind] }, (keep) =>
        withPatient('four', async (patient) => {
          const weight = [{ concept: WEIGHT, value: 64 }];
          await keep(await earlier(patient, RETURN_DAY, kind.uuid, unnamedKind, weight));
          const last = await lastValue(patient, kind.uuid, 'weight');
          expect(last).toEqual({ value: 64, date: RETURN_DAY, from: kind.name });
        }),
      );
    },
  );
  test(
    's9-Eb-no-name: the server gives no name for the kind: the value and its day, and no name in its place; with the name there, it is given',
    marks('s9-Eb-no-name'),
    async () => {
      const { encounterType: triage } = await fixtures6();
      const { unnamedKind } = await fixtures7();
      await withPatient('four', async (patient) => {
        const height = [{ concept: HEIGHT, value: 171 }];
        await earlier(patient, TRIAGE_DAY, triage, unnamedKind, height);
        const plain = { value: 171, date: TRIAGE_DAY };
        for (const [none, said] of [
          [null, 'null'],
          ['', 'empty'],
          [undefined, 'left out'],
        ] as const) {
          const last = await withNoName(triage, none, () => lastValue(patient, triage, 'height'));
          expect(last, `the name is ${said}`).toEqual(plain);
        }
        expect(await lastValue(patient, triage, 'height')).toEqual({
          ...plain,
          from: await nameOfKind(triage),
        });
      });
    },
  );
});
