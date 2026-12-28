// Row S4-15f (specs/o4-forms-s4-amendment.md, part 2, scenario 15): the date, or the location, changed
// together with an answer, on the Docker backend. In one request the server answers it as saved and
// damages the record: each member of a group that the request names is held twice, each it does not name
// is lost (docs/forms/date-rejudges-trial.md, at the top of the repository, "Found beside the brief").
// So the saving function refuses that shape before anything is sent (docs/forms/shape-refused.md, the
// interface; written before it was built), and the engine's own edit path sends the date last and alone.
// Case 2, with its two rows of complaints, made-up patient, removed.
import { describe, expect, test } from 'vitest';
// First of the support files: it must stand in front of `fetch` before the data layer is loaded.
import { recorded } from '../../forms/support/requests.js';
import { inRequests } from '../../forms/support/changed-answer.js';
import { marks } from '../../forms/support/forms.js';
import type { Edit6, Held6 } from '../../forms/support/s6.js';
import { triage } from '../../forms/support/state.js';
import {
  CASE_DAY,
  afterSave,
  hold,
  named,
  planned,
  save,
  type EncounterAnswers,
  type SavePlan,
} from '../../forms/support/save.js';
import {
  BACKEND,
  data,
  dataNamed,
  fixtures,
  nowForBackend,
  obsOf,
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
/** The encounter as REST gives it, and its observations in one list, members and groups. */
async function wire(uuid: string): Promise<{ enc: Wire; flat: WireObs[] }> {
  const enc = await restOk<Wire>('GET', `/encounter/${uuid}?v=${REP}`);
  return { enc, flat: enc.obs.flatMap((o) => [o, ...(o.groupMembers ?? [])]) };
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

/** Case 2 saved for a made-up patient: what was planned, and what the server then holds. */
async function savedCase2(patient: string): Promise<{
  uuid: string;
  plan: SavePlan;
  before: { enc: Wire; flat: WireObs[] };
  planEdit: (changes: Record<string, string | number>) => Promise<{ edit: Edit6; held: Held6 }>;
}> {
  const f = await fixtures();
  const enc: EncounterAnswers = {
    encDate: CASE_DAY,
    encLocation: f.location.uuid,
    encProvider: f.provider.uuid,
  };
  const h = hold('2', afterSave('2', []), enc);
  const fields = { patient, form: f.form, providerRole: f.role.uuid };
  const plan = planned(save.planSave(triage, h.state, h.answers, fields, nowForBackend()));
  const created = await data.createEncounter(plan, BACKEND);
  if (!created.ok) throw new Error(`the save was refused: ${JSON.stringify(created)}`);
  const { uuid } = created;
  /** The form opened again and changed: the engine's own plan of the edit. */
  const planEdit = async (changes: Record<string, string | number>) => {
    const held = await read(uuid);
    const answers = { ...named('readAnswers')(triage, held), ...enc };
    const steps = [
      { name: 'read back', set: answers },
      { name: 'changed', set: changes },
    ];
    const now = hold('2', steps, enc);
    const result = named('planEdit')(triage, now.state, now.answers, held, nowForBackend());
    if (!('planned' in result) || !result.planned) throw new Error(JSON.stringify(result));
    return { edit: result.edit as Edit6, held: held as unknown as Held6 };
  };
  return { uuid, plan, before: await wire(uuid), planEdit };
}

const uuids = (list: { uuid: string }[]): string[] => list.map((o) => o.uuid).sort();
/** Every observation by its place on the form, with its value. */
const readings = (list: WireObs[]): [string, unknown][] =>
  list
    .map((o): [string, unknown] => [at(o), valueOf(o.value)])
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
/**
 * Every reading held once: no place on the form twice, and nothing in force for the patient that the
 * encounter does not list. The second is what sees a reading left live under a struck-out group.
 */
async function heldOnce(patient: string, after: WireObs[]): Promise<void> {
  const places = after.map(at);
  expect(places.length, 'two observations at one place').toBe(new Set(places).size);
  expect(uuids(await obsOf(patient)), 'in force for the patient, by identity').toEqual(
    uuids(after),
  );
}

describe('S4-15f: the date or location changed together with an answer (scenario 15)', () => {
  for (const [id, which] of [
    ['s4-15f-date-and-answer', 'date'],
    ['s4-15f-location-and-answer', 'location'],
  ] as const) {
    test(
      `${id}: case 2 saved, then one request that changes the ${which} and names an observation (the pulse changed, as the engine plans it; one answer changed, one struck out, one added): the saving function refuses each, says so as it says any refusal, and sends nothing; the encounter is read back as it was, the same ${which} and the same observations by identity, and every reading is held once. The fault: it is sent, the server answers 200, and the members of groups are held twice or lost`,
      marks(id),
      async () => {
        await withPatient('2', async (patient) => {
          const { uuid, plan, before, planEdit } = await savedCase2(patient);
          const place = before.enc.location?.uuid ?? '';
          const { edit } = await planEdit(
            which === 'date'
              ? { encDate: NEW_DAY, pulseRate: 104 }
              : { encLocation: await anotherLocation(place), pulseRate: 104 },
          );
          // The shape is the damaging one: the new date or location, and nothing else of the
          // encounter's own, with observations beside it.
          expect(Object.keys(edit.encounter ?? {})).toEqual([which]);
          expect(edit.replace.length, 'observations named').toBeGreaterThan(0);

          const none: Edit6 = { ...edit, void: [], replace: [], add: [], keep: [] };
          const pulse = before.flat.find((o) => at(o) === 'pulseRate');
          const added = plan.observations.find((o) => o.path === pulse?.formFieldPath);
          if (!pulse || !added) throw new Error('case 2 holds no pulse');
          const shapes: [string, Edit6][] = [
            ['as the engine plans it', edit],
            ['one changed', { ...none, replace: edit.replace.slice(0, 1) }],
            ['one struck out', { ...none, void: [{ uuid: pulse.uuid, group: null }] }],
            ['one added', { ...none, add: [added] }],
          ];
          for (const [shape, each] of shapes) {
            const { value, all } = await recorded(() =>
              dataNamed('editEncounter')(uuid, each, BACKEND),
            );
            // No status: no server answered. The words are the builder's.
            expect(value, `${shape}: refused`).toEqual({
              ok: false,
              reached: false,
              message: expect.stringMatching(/\S/) as string,
              nothingRecorded: true,
            });
            expect(all, `${shape}: nothing sent`).toEqual([]);
          }

          const after = await wire(uuid);
          expect(after.enc.encounterDatetime).toBe(before.enc.encounterDatetime);
          expect(after.enc.location?.uuid).toBe(place);
          expect(uuids(after.flat), 'the same observations').toEqual(uuids(before.flat));
          expect(readings(after.flat)).toEqual(readings(before.flat));
          await heldOnce(patient, after.flat);
        });
      },
    );
  }

  test(
    's4-15f-edit-path-grouped: case 2 saved, then the date and an answer in a group (the "specify" text of the second complaint) changed in one edit and sent as the engine parts it, one press: each request is taken, the date last and alone; afterwards the encounter is at the new date, that answer has its new value in its own row, every other answer its own, and every reading is held once. The faults: the date goes beside the answer, and members of groups are left in force twice or lost; or the refusal of that shape stops the engine’s own requests too',
    marks('s4-15f-edit-path-grouped'),
    async () => {
      await withPatient('2', async (patient) => {
        const { uuid, before, planEdit } = await savedCase2(patient);
        const [member, text] = ['OtherSpecificComplaints#1', 'Lower back pain'];
        const { edit, held } = await planEdit({ encDate: NEW_DAY, [member]: text });
        const bodies: unknown[] = [];
        for (const each of inRequests(edit, held)) {
          const { value, writes } = await recorded(() =>
            dataNamed('editEncounter')(uuid, each, BACKEND),
          );
          expect(value).toEqual({ ok: true });
          bodies.push(...writes.map((w) => w.body));
        }
        expect(bodies).toHaveLength(2);
        expect(Object.keys(bodies[0] as object)).toEqual(['obs']);
        expect(bodies[1]).toEqual({ encounterDatetime: NEW_DAY });

        const after = await wire(uuid);
        expect(after.enc.encounterDatetime.slice(0, 10)).toBe(NEW_DAY);
        const path = member.replace('#', '-');
        const meant = readings(before.flat).map(([place, value]) => [
          place,
          place === path ? text : value,
        ]);
        expect(meant).toContainEqual([path, text]);
        expect(readings(after.flat)).toEqual(meant);
        const rowOf = (enc: Wire): string[] =>
          enc.obs.filter((o) => (o.groupMembers ?? []).some((m) => at(m) === path)).map(at);
        expect(rowOf(before.enc), 'the answer is in a group').toHaveLength(1);
        expect(rowOf(after.enc), 'in its own row').toEqual(rowOf(before.enc));
        await heldOnce(patient, after.flat);
      });
    },
  );
});
