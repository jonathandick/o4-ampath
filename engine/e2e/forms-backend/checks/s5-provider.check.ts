// The provider changed in an edit, on the Docker backend (specs/o4-forms-s5-amendment.md, S5-P1 to
// P4; part 0a, Q5 and the project owner's fourth answer; the trial `providerEdit` of
// harness/forms-trials/s5-trials.mjs). Each check makes its own made-up patient, saves case 2
// through the engine and the data layer, edits it the same way, reads the backend with its own
// requests, and removes the patient. Written by session 5E-2 from the amendment; the engine's and
// the data layer's code were not read.
//
// "One request" is one request that WRITES: the amendment does not say how the struck-out row that
// is taken back is found, so a read made for it is not refused here.
import { describe, expect, test } from 'vitest';
import { marks } from '../../forms/support/forms.js';
import { triage, type Step } from '../../forms/support/state.js';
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
  anotherProvider,
  countWrites,
  data,
  dataNamed,
  fixtures,
  listed,
  nowForBackend,
  providerRows,
  read,
  restOk,
  serverMidnight,
  withPatient,
  type RawEncounter,
} from '../../forms/support/backend.js';

interface Saved {
  uuid: string;
  plan: SavePlan;
  enc: EncounterAnswers;
  patient: string;
}
/** The plan of case 2's save with `more` laid over it, for these encounter answers. */
async function planOf(patient: string, enc: EncounterAnswers, more: Step[]): Promise<SavePlan> {
  const f = await fixtures();
  const held = hold('2', [...afterSave('2', []), ...more], enc);
  return planned(
    save.planSave(
      triage,
      held.state,
      held.answers,
      { patient, form: f.form, providerRole: f.role.uuid },
      nowForBackend(),
    ),
  );
}
async function saveCase2(patient: string): Promise<Saved> {
  const f = await fixtures();
  const enc = { encDate: CASE_DAY, encLocation: f.location.uuid, encProvider: f.provider.uuid };
  const plan = await planOf(patient, enc, []);
  const created = await data.createEncounter(plan, BACKEND);
  if (!created.ok) throw new Error(`the save was refused: ${JSON.stringify(created)}`);
  return { uuid: created.uuid, plan, enc, patient };
}
/**
 * The saved encounter read, `set` laid over its answers, planned as an edit and sent: planned, sent
 * and taken, with one request that writes.
 */
async function edit(
  saved: Saved,
  now: EncounterAnswers,
  set: Step['set'],
): Promise<{ before: RawEncounter; after: RawEncounter }> {
  const before = await listed(saved.uuid);
  const held = await read(saved.uuid);
  const answers = { ...named('readAnswers')(triage, held), ...now };
  const h = hold(
    '2',
    [
      { name: 'read back', set: answers },
      { name: 'edit', set },
    ],
    now,
  );
  const result = named('planEdit')(triage, h.state, h.answers, held, nowForBackend());
  if (!('planned' in result && result.planned))
    throw new Error(`the edit was not planned: ${JSON.stringify(result)}`);
  const sent = await countWrites(() =>
    dataNamed('editEncounter')(saved.uuid, result.edit, BACKEND),
  );
  expect(sent.value, JSON.stringify(sent.value).slice(0, 400)).toMatchObject({ ok: true });
  expect(sent.writes, 'requests that write').toBe(1);
  return { before, after: await listed(saved.uuid) };
}
const ids = (e: RawEncounter): string[] => e.obs.map((o) => o.uuid).sort();
async function expectAlone(e: RawEncounter, provider: string): Promise<void> {
  const f = await fixtures();
  expect(e.providers).toEqual([{ provider, role: f.role.uuid }]);
}

describe('the provider changed in an edit, on the backend', () => {
  test(
    's5-P1-provider: a saved triage, the provider changed and nothing else: one request; the new provider alone, the old row struck out; every observation keeps its identity; the read-back is the same as what was meant',
    marks('s5-P1-provider'),
    async () => {
      await withPatient('2', async (patient) => {
        const saved = await saveCase2(patient);
        const second = await anotherProvider();
        const { before, after } = await edit(saved, saved.enc, { encProvider: second });
        await expectAlone(after, second);
        expect(ids(after)).toEqual(ids(before));
        expect(after.datetime).toBe(before.datetime);
        expect((await providerRows(saved.uuid)).map((r) => [r.provider, r.voided]).sort()).toEqual(
          [
            [saved.enc.encProvider, true],
            [second, false],
          ].sort(),
        );
        expect(
          save.compareSaved({ ...saved.plan, provider: second }, await read(saved.uuid)),
        ).toEqual({ same: true });
      });
    },
  );
  test(
    's5-P2-provider-answer: the provider changed with an answer (pulse 98): one request; the new provider alone; the pulse replaced and pointing back; the other 23 observations keep their identities',
    marks('s5-P2-provider-answer'),
    async () => {
      await withPatient('2', async (patient) => {
        const saved = await saveCase2(patient);
        const second = await anotherProvider();
        const set = { encProvider: second, pulseRate: 98 };
        const { before, after } = await edit(saved, saved.enc, set);
        await expectAlone(after, second);
        const was = before.obs.find((o) => o.path === 'o4-forms-pulseRate');
        const now = after.obs.filter((o) => o.path === 'o4-forms-pulseRate');
        expect(now.map((o) => [o.value, o.previousVersion])).toEqual([[98, was?.uuid]]);
        const others = (e: RawEncounter) =>
          ids({ ...e, obs: e.obs.filter((o) => o.path !== 'o4-forms-pulseRate') });
        expect(others(before)).toHaveLength(23);
        expect(others(after)).toEqual(others(before));
        const meant = await planOf(patient, saved.enc, [{ name: 'pulse', set: { pulseRate: 98 } }]);
        expect(
          save.compareSaved(
            { ...meant, date: saved.plan.date, provider: second },
            await read(saved.uuid),
          ),
        ).toEqual({ same: true });
      });
    },
  );
  test(
    's5-P2-provider-date: the provider changed with the date: one request; the new provider alone; dated the new day; every observation saved again with its value, none held twice',
    marks('s5-P2-provider-date'),
    async () => {
      await withPatient('2', async (patient) => {
        const saved = await saveCase2(patient);
        const second = await anotherProvider();
        const set = { encProvider: second, encDate: '2026-12-20' };
        const { before, after } = await edit(saved, saved.enc, set);
        await expectAlone(after, second);
        expect(Date.parse(after.datetime)).toBe(await serverMidnight('2026-12-20'));
        expect(after.obs).toHaveLength(before.obs.length);
        const old = new Set(ids(before));
        expect(ids(after).filter((id) => old.has(id))).toEqual([]);
        expect(
          save.compareSaved(
            { ...saved.plan, date: { kind: 'day', sent: '2026-12-20' }, provider: second },
            await read(saved.uuid),
          ),
        ).toEqual({ same: true });
      });
    },
  );
  test(
    's5-P3-provider-back: changed and saved, then changed back and saved: the first provider alone, never none, its old row taken back by its identity; and changed once more, the second alone (the trap; planted fault 31)',
    marks('s5-P3-provider-back'),
    async () => {
      await withPatient('2', async (patient) => {
        const saved = await saveCase2(patient);
        const first = saved.enc.encProvider;
        const second = await anotherProvider();
        const [firstRow] = await providerRows(saved.uuid);
        const observations = ids(await listed(saved.uuid));
        let now = saved.enc;
        for (const to of [second, first, second]) {
          const { after } = await edit(saved, now, { encProvider: to });
          await expectAlone(after, to);
          expect(ids(after)).toEqual(observations);
          expect(
            save.compareSaved({ ...saved.plan, provider: to }, await read(saved.uuid)),
          ).toEqual({ same: true });
          const live = (await providerRows(saved.uuid)).filter((r) => !r.voided);
          expect(live.map((r) => r.provider)).toEqual([to]);
          if (to === first)
            expect(live[0]?.uuid, "the first provider's own row").toBe(firstRow?.uuid);
          now = { ...now, encProvider: to };
        }
      });
    },
  );
  test(
    's5-P4-none-or-two: an encounter the backend really holds with no provider, and one with two: read back, each is not the same as what was meant, the provider named',
    marks('s5-P4-none-or-two'),
    async () => {
      const f = await fixtures();
      const second = await anotherProvider();
      await withPatient('2', async (patient) => {
        const saved = await saveCase2(patient);
        const [row] = await providerRows(saved.uuid);
        const differs = async (count: number): Promise<void> => {
          expect((await listed(saved.uuid)).providers).toHaveLength(count);
          const result = save.compareSaved(saved.plan, await read(saved.uuid));
          const differences = result.same ? [] : result.differences;
          expect(differences.map((d) => [d.kind, d.field])).toEqual([
            ['encounterField', 'provider'],
          ]);
        };
        await restOk('POST', `/encounter/${saved.uuid}`, {
          encounterProviders: [{ provider: second, encounterRole: f.role.uuid }],
        });
        await differs(2);
        for (const r of await providerRows(saved.uuid))
          await restOk('POST', `/encounter/${saved.uuid}`, {
            encounterProviders: [{ uuid: r.uuid, voided: true }],
          });
        expect(row).toBeDefined();
        await differs(0);
      });
    },
  );
});
