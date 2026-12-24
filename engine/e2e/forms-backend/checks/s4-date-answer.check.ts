// Sprint 4, row S4-15f (specs/o4-forms-s4-amendment.md, part 2, scenario 15; part 0a, Q1): the
// date, or the location, changed together with an answer, through the engine (planEdit) and the
// data layer (editEncounter), on the Docker backend. Written by session 4E from what the backend
// must hold afterwards (item 3), by the read-back alone, not from the request's shape: the count
// held equals the count planned; the changed answer once, with its new value and never its old;
// every other answer with its value unchanged; every observation new and pointing back to the one
// it replaced; none dated other than the encounter's date; the encounter at the new date (or
// location). Case 2, with its two rows of complaints and its tick-boxes, made-up patient, removed.
import { describe, expect, test } from 'vitest';
import { marks } from '../../forms/support/forms.js';
import { triage } from '../../forms/support/state.js';
import {
  CASE_DAY,
  afterSave,
  hold,
  named,
  planned,
  save,
  type EncounterAnswers,
} from '../../forms/support/save.js';
import {
  BACKEND,
  data,
  dataNamed,
  fixtures,
  nowForBackend,
  read,
  restOk,
  withPatient,
} from '../../forms/support/backend.js';

interface WireObs {
  uuid: string;
  value: unknown;
  obsDatetime: string;
  location?: { uuid: string } | null;
  formFieldPath?: string | null;
  previousVersion?: { uuid: string } | null;
  groupMembers?: WireObs[] | null;
}
interface Wire {
  encounterDatetime: string;
  location?: { uuid: string } | null;
  obs: WireObs[];
}
const REP =
  'custom:(encounterDatetime,location:(uuid),obs:(uuid,value,obsDatetime,location:(uuid),formFieldPath,' +
  'previousVersion:(uuid),groupMembers:(uuid,value,obsDatetime,location:(uuid),formFieldPath,previousVersion:(uuid))))';
async function wire(uuid: string): Promise<WireObs[] & { enc: Wire }> {
  const enc = await restOk<Wire>('GET', `/encounter/${uuid}?v=${REP}`);
  const flat = enc.obs.flatMap((o) => [o, ...(o.groupMembers ?? [])]);
  return Object.assign(flat, { enc });
}
const valueOf = (v: unknown): unknown =>
  v && typeof v === 'object' ? (v as { uuid: string }).uuid : v;
const at = (o: WireObs): string => (o.formFieldPath ?? '').replace(/^o4-forms-/, '');

async function anotherLocation(than: string): Promise<string> {
  const all = (
    await restOk<{ results: { uuid: string; retired: boolean }[] }>(
      'GET',
      '/location?v=custom:(uuid,retired)&limit=100',
    )
  ).results;
  const other = all.find((l) => !l.retired && l.uuid !== than);
  if (!other) throw new Error('the backend has one location only');
  return other.uuid;
}

const NEW_DAY = '2026-12-20';
describe('S4-15f: the date or location changed together with an answer (item 3; Q1)', () => {
  for (const [id, which] of [
    ['s4-15f-date-and-answer', 'date'],
    ['s4-15f-location-and-answer', 'location'],
  ] as const) {
    test(
      `${id}: case 2 saved, then the ${which} and the pulse (96 to 104) changed in one edit: afterwards, by the read-back alone, the count held is the count planned; the pulse once, 104, never 96; every other answer unchanged; every observation new and pointing back; none dated other than the encounter's date; the encounter at the new ${which}`,
      marks(id),
      async () => {
        await withPatient('2', async (patient) => {
          const f = await fixtures();
          const enc: EncounterAnswers = {
            encDate: CASE_DAY,
            encLocation: f.location.uuid,
            encProvider: f.provider.uuid,
          };
          const steps = afterSave('2', []);
          const h = hold('2', steps, enc);
          const plan = planned(
            save.planSave(
              triage,
              h.state,
              h.answers,
              { patient, form: f.form, providerRole: f.role.uuid },
              nowForBackend(),
            ),
          );
          const created = await data.createEncounter(plan, BACKEND);
          if (!created.ok) throw new Error(`the save was refused: ${JSON.stringify(created)}`);
          const before = await wire(created.uuid);
          const held = await read(created.uuid);
          const newLocation = which === 'location' ? await anotherLocation(f.location.uuid) : '';
          const changes =
            which === 'date'
              ? { encDate: NEW_DAY, pulseRate: 104 }
              : { encLocation: newLocation, pulseRate: 104 };
          const answers0 = { ...named('readAnswers')(triage, held), ...enc };
          const h2 = hold(
            '2',
            [
              { name: 'read back', set: answers0 },
              { name: 'changed', set: changes },
            ],
            enc,
          );
          const result = named('planEdit')(triage, h2.state, h2.answers, held, nowForBackend());
          expect('planned' in result && result.planned, JSON.stringify(result)).toBe(true);
          if (!('planned' in result) || !result.planned) return;
          const sent = await dataNamed('editEncounter')(created.uuid, result.edit, BACKEND);
          expect(sent).toEqual({ ok: true });
          const after = await wire(created.uuid);
          // Scenario 15 as approved: a changed answer carries what the form's rules work out from
          // it. An answer the form calculates (tewsScore, from the pulse) is held to what the
          // engine's own working-out gives for the edited answers; every other answer keeps its
          // value exactly. (Decided without asking, sprint 4 session 4H; the decisions record.)
          const workedOut = new Map(
            h2.state.questions.filter((q) => q.calculation).map((q) => [q.address, q.value]),
          );

          expect(after.length, 'the count held is the count planned').toBe(before.length);
          const pulses = after.filter((o) => at(o) === 'pulseRate');
          expect(pulses.map((o) => o.value)).toEqual([104]);
          // The early-warning score itself, worked by hand from the form's scoring table and not
          // taken from the engine (section 17, item 3(b); session 5A): breathing 18 (15 to 20) 1,
          // pulse 104 (101 to 110) 1, systolic 120 (101 to 199) 0, temperature 38.6 (over 38.4) 2,
          // reacts to voice 1, walks with help 1, no injury 0: 6. It was 5 at pulse 96 (0).
          const scores = (list: WireObs[]) =>
            list.filter((o) => at(o) === 'tewsScore').map((o) => o.value);
          expect(scores(before), 'the score before the edit').toEqual([5]);
          expect(scores(after), 'the score at pulse 104').toEqual([6]);
          for (const o of after) {
            const was = before.find((b) => b.uuid === o.previousVersion?.uuid);
            expect(
              before.some((b) => b.uuid === o.uuid),
              `${at(o)} kept its old identity`,
            ).toBe(false);
            expect(was, `${at(o)} does not point back`).toBeDefined();
            if (workedOut.has(at(o)))
              expect(valueOf(o.value), `${at(o)}'s value, as worked out`).toEqual(
                workedOut.get(at(o)),
              );
            else if (at(o) !== 'pulseRate')
              expect(valueOf(o.value), `${at(o)}'s value`).toEqual(valueOf(was?.value));
            expect(Date.parse(o.obsDatetime), `${at(o)}'s date`).toBe(
              Date.parse(after.enc.encounterDatetime),
            );
            if (which === 'location')
              expect(o.location?.uuid, `${at(o)}'s location`).toBe(newLocation);
          }
          if (which === 'date') expect(after.enc.encounterDatetime.slice(0, 10)).toBe(NEW_DAY);
          else expect(after.enc.location?.uuid).toBe(newLocation);
        });
      },
    );
  }
});
