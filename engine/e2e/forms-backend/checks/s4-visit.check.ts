// Sprint 4's planted fault 23, row S4-Va's part on the backend (sprint 5, session 5A;
// the design note, section 17, item 4): a triage saved for a patient with an
// open visit is under that visit because O4 sent it, and the comparison names the visit when it is
// absent.
//
// Why the visit here is at another location than the triage: the backend, given an encounter with
// no visit, puts it by itself under the patient's open visit when that visit is at the encounter's
// location (its `visits.assignmentHandler`, the EMR API module's). Every other check's visit is at
// the triage's own location, so there a visit left out of what is sent reads back the same. At
// another location the backend leaves the encounter with no visit (tried by request, 21 Dec 2026;
// the second check here holds that, so that the first cannot go blind unseen).
import { describe, expect, test } from 'vitest';
import { marks } from '../../forms/support/forms.js';
import { triage } from '../../forms/support/state.js';
import {
  afterSave,
  hold,
  planned,
  save,
  type EncounterFields,
  type SavePlan,
} from '../../forms/support/save.js';
import {
  BACKEND,
  data,
  fixtures,
  nowForBackend,
  read,
  restOk,
  withPatient,
} from '../../forms/support/backend.js';

/** A location the visit can be at that is not the fixtures' (where the triage is recorded). */
async function anotherLocation(than: string): Promise<string> {
  const all = (
    await restOk<{ results: { uuid: string; retired: boolean; tags: { display: string }[] }[] }>(
      'GET',
      '/location?v=custom:(uuid,retired,tags:(display))&limit=100',
    )
  ).results;
  const other = all.find(
    (l) => !l.retired && l.uuid !== than && l.tags.some((t) => t.display === 'Visit Location'),
  );
  if (!other) throw new Error('the backend has one visit location only');
  return other.uuid;
}
/** An open visit for the made-up patient at a location, begun an hour ago. */
async function openVisitAt(patient: string, location: string): Promise<string> {
  const types = await restOk<{ results: { uuid: string; retired: boolean }[] }>(
    'GET',
    '/visittype?v=custom:(uuid,retired)',
  );
  const visit = await restOk<{ uuid: string }>('POST', '/visit', {
    patient,
    visitType: types.results.find((t) => !t.retired)?.uuid,
    location,
    startDatetime: new Date(Date.now() - 60 * 60_000).toISOString(),
  });
  return visit.uuid;
}
type PlanWithVisit = SavePlan & { visit?: string };
/** Case 1's plan as the screen makes it, with the visit the slot hands. */
async function planUnder(patient: string, visit: string): Promise<PlanWithVisit> {
  const f = await fixtures();
  // Dated today, whatever day the check runs, so that the triage is sent at an instant inside the
  // visit: the backend refuses one outside it.
  const now = nowForBackend();
  const [year, month, day] = now.day.split('-').map(Number);
  const enc = { encDate: now.day, encLocation: f.location.uuid, encProvider: f.provider.uuid };
  const held = hold('1', afterSave('1', []), enc, {
    year: year ?? 0,
    month: month ?? 0,
    day: day ?? 0,
  });
  const fields = {
    patient,
    form: f.form,
    providerRole: f.role.uuid,
    visit,
  } as EncounterFields;
  return planned(save.planSave(triage, held.state, held.answers, fields, now));
}
async function create(plan: SavePlan): Promise<string> {
  const created = await data.createEncounter(plan, BACKEND);
  if (!created.ok) throw new Error(`the save was refused: ${JSON.stringify(created)}`);
  return created.uuid;
}
/** The visit the backend holds for the encounter, by the check's own request. */
async function visitOf(encounter: string): Promise<string | null> {
  const held = await restOk<{ visit: { uuid: string } | null }>(
    'GET',
    `/encounter/${encounter}?v=custom:(visit:(uuid))`,
  );
  return held.visit?.uuid ?? null;
}

describe('S4-Va: the triage is under the open visit (planted fault 23)', () => {
  test(
    's4-Va-visit-sent: case 1 for a patient whose open visit is at another location than the triage: the plan carries that visit, the encounter read back from the server is under it, and the comparison says "the same"',
    marks('s4-Va-visit-sent'),
    async () => {
      await withPatient('1', async (patient) => {
        const f = await fixtures();
        const visit = await openVisitAt(patient, await anotherLocation(f.location.uuid));
        const plan = await planUnder(patient, visit);
        expect(plan.visit).toBe(visit);
        const uuid = await create(plan);
        expect(await visitOf(uuid), 'the visit the server holds').toBe(visit);
        const held = await read(uuid);
        expect(held.visit).toBe(visit);
        expect(save.compareSaved(plan, held)).toEqual({ same: true });
      });
    },
  );
  test(
    's4-Va-visit-absent: the same triage sent with no visit: the server does not attach it by itself, and the comparison with the plan that carries the visit is not the same, one difference, the visit, held none',
    marks('s4-Va-visit-absent'),
    async () => {
      await withPatient('1', async (patient) => {
        const f = await fixtures();
        const visit = await openVisitAt(patient, await anotherLocation(f.location.uuid));
        const plan = await planUnder(patient, visit);
        const without: PlanWithVisit = { ...plan };
        delete without.visit;
        const uuid = await create(without);
        expect(await visitOf(uuid), 'the visit the server holds').toBeNull();
        const compared = save.compareSaved(plan, await read(uuid));
        expect(compared).toEqual({
          same: false,
          differences: [{ kind: 'encounterField', field: 'visit', planned: visit, held: null }],
        });
        if (compared.same) return;
        const [difference] = compared.differences;
        expect(difference && save.describeDifference(difference)).toMatch(/visit/i);
      });
    },
  );
});
