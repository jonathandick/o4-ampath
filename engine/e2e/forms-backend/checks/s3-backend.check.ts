// Sprint 3's saving against the Docker backend in harness/ (specs/o4-forms-s3-amendment.md,
// scenarios 13 to 15, part 2's S3-1 to S3-19; the design note, section 14).
// Each check makes its own made-up patient with the fixture script, saves through the engine and
// the data layer, reads the backend with its own requests (trial 3's representation), and removes
// the patient and its encounters at the end. Written by session 3E from the amendment and section
// 14; the slice's code was not read. Run by `npm run check:forms-backend`, never against dev3.
import { describe, expect, test } from 'vitest';
import { marks } from '../../forms/support/forms.js';
import { triage, type Step, type Value } from '../../forms/support/state.js';
import {
  CASE_DAY,
  COUNT,
  D8_TRIAL,
  EXPECTED,
  TRIAGE_ENCOUNTER_TYPE,
  afterSave,
  conceptOf,
  expectedByPath,
  hold,
  named,
  planned,
  save,
  STEP_2_6,
  STEP_2_7A,
  valueMatches,
  type CaseName,
  type EditPlan,
  type EncounterAnswers,
  type Expected,
  type HeldEncounter,
  type SavePlan,
} from '../../forms/support/save.js';
import {
  BACKEND,
  anotherProvider,
  countRequests,
  data,
  dataNamed,
  encountersOf,
  fixture,
  fixtures,
  listed,
  nowForBackend,
  obsById,
  obsOf,
  patientsNamed,
  read,
  rest,
  restOk,
  saveCaseCommand,
  serverMidnight,
  unwrap,
  withPatient,
  byPath,
  type RawEncounter,
} from '../../forms/support/backend.js';
import { OTHER, refusalStands } from '../../forms/support/provider.js';

// ---- Saving a case through the engine and the data layer.

interface Saved {
  plan: SavePlan;
  enc: EncounterAnswers;
  answers: Record<string, Value>;
  uuid: string;
}
async function encounterAnswers(): Promise<EncounterAnswers> {
  const f = await fixtures();
  return { encDate: CASE_DAY, encLocation: f.location.uuid, encProvider: f.provider.uuid };
}
async function planFor(
  name: CaseName,
  patient: string,
  steps: Step[],
): Promise<{ plan: SavePlan; enc: EncounterAnswers; answers: Record<string, Value> }> {
  const f = await fixtures();
  const enc = await encounterAnswers();
  const held = hold(name, steps, enc);
  const result = save.planSave(
    triage,
    held.state,
    held.answers,
    { patient, form: f.form, providerRole: f.role.uuid },
    nowForBackend(),
  );
  return { plan: planned(result), enc, answers: held.answers };
}
async function saveSteps(name: CaseName, patient: string, steps: Step[]): Promise<Saved> {
  const p = await planFor(name, patient, steps);
  const created = await data.createEncounter(p.plan, BACKEND);
  if (!created.ok) throw new Error(`the save was refused: ${JSON.stringify(created)}`);
  return { ...p, uuid: created.uuid };
}

/** What the backend lists is exactly the table's, each under its question's path. */
function expectHeldTable(
  raw: RawEncounter,
  expected: Record<string, Expected>,
  count: number,
): void {
  const want = expectedByPath(expected);
  expect(raw.obs.length, raw.obs.map((o) => o.path).join(', ')).toBe(count);
  for (const o of raw.obs) expect(o.namespace, `${String(o.path)}'s namespace`).toBe('o4-forms');
  const got = byPath(raw);
  expect([...got.keys()].sort()).toEqual([...want.keys()].sort());
  for (const [key, list] of got) {
    expect(list.length, `${key} is listed ${String(list.length)} times`).toBe(1);
    const o = list[0];
    if (!o) continue;
    expect(
      valueMatches(o.value, want.get(key) ?? null),
      `${key}: held ${JSON.stringify(o.value)}`,
    ).toBe(true);
    expect(o.concept).toBe(conceptOf(key.replace(/-\d+$/, '')));
  }
  // Members are listed under their own row's group.
  for (const o of raw.obs) {
    const row = o.path?.match(/-(\d+)$/)?.[1];
    if (o.group === null) continue;
    const group = raw.obs.find((g) => g.uuid === o.group);
    expect(group?.path, `${String(o.path)}'s group`).toBe(
      `o4-forms-ComplaintLodgeByClient-${String(row)}`,
    );
  }
}
async function expectEncounterFields(raw: RawEncounter, plan: SavePlan): Promise<void> {
  const f = await fixtures();
  expect(raw.encounterType).toBe(TRIAGE_ENCOUNTER_TYPE);
  expect(raw.form).toBe(f.form);
  expect(raw.location).toBe(f.location.uuid);
  expect(raw.providers).toEqual([{ provider: f.provider.uuid, role: f.role.uuid }]);
  // Dated as entered (D5): today with the instant sent, a past day at 00:00 by the server's clock.
  if (plan.date.kind === 'instant')
    expect(Date.parse(raw.datetime)).toBe(Date.parse(plan.date.sent));
  else expect(Date.parse(raw.datetime)).toBe(await serverMidnight(plan.date.sent));
  expect(raw.datetime.slice(0, 10)).toBe(CASE_DAY);
}

describe('scenario 13: saved means the same data', () => {
  for (const [name, id, caseNo] of [
    ['1', 's3-1-saved', 1],
    ['1b', 's3-2-saved', '1b'],
    ['2', 's3-3-saved', 2],
  ] as const) {
    test(
      `${id}: case ${name} saved new: the backend holds the one encounter, dated, placed and provided as entered, and exactly the ${String(COUNT[name])} observations of the table; "the same"`,
      marks(id),
      async () => {
        await withPatient(String(caseNo), async (patient) => {
          const s = await saveSteps(name, patient, afterSave(name, []));
          expect(await encountersOf(patient)).toEqual([s.uuid]);
          const raw = await listed(s.uuid);
          expectHeldTable(raw, EXPECTED[name], COUNT[name]);
          await expectEncounterFields(raw, s.plan);
          expect(save.compareSaved(s.plan, await read(s.uuid))).toEqual({ same: true });
        });
      },
    );
  }

  test(
    's3-4-refused: case 3 as entered (muac 20.5) is refused by the backend: nothing is held for her, and the plan and answers are as before (D2)',
    marks('s3-4-refused'),
    async () => {
      await withPatient('3', async (patient) => {
        const p = await planFor('3', patient, afterSave('3', []));
        const planBefore = structuredClone(p.plan);
        const answersBefore = structuredClone(p.answers);
        const created = await data.createEncounter(p.plan, BACKEND);
        expect(created.ok).toBe(false);
        if (created.ok) return;
        expect(created.reached).toBe(true);
        expect(created.status).toBe(400);
        expect(created.nothingRecorded).toBe(true);
        expect(await encountersOf(patient)).toEqual([]);
        expect(await obsOf(patient)).toEqual([]);
        expect(p.plan).toEqual(planBefore);
        expect(p.answers).toEqual(answersBefore);
      });
    },
  );
  test(
    's3-4-without-muac: case 3 without muac: her 22 save and read back the same; the two mobility answers are told apart by their paths',
    marks('s3-4-without-muac'),
    async () => {
      await withPatient('3', async (patient) => {
        const s = await saveSteps(
          '3',
          patient,
          afterSave('3', [{ name: 'no muac', set: { muac: null } }]),
        );
        const raw = await listed(s.uuid);
        const rest22 = Object.fromEntries(
          Object.entries(EXPECTED['3']).filter(([k]) => k !== 'muac'),
        );
        expectHeldTable(raw, rest22, 22);
        const mobility = raw.obs.filter((o) => o.concept === conceptOf('mobilityAdult'));
        expect(mobility.map((o) => [o.path, String(o.value).slice(0, 8)]).sort()).toEqual([
          ['o4-forms-mobilityAdult', '47e7d083'],
          ['o4-forms-mobilityChild', 'a899e7b4'],
        ]);
        expect(save.compareSaved(s.plan, await read(s.uuid))).toEqual({ same: true });
      });
    },
  );
  test(
    's3-5-nothing-extra: an observation another client adds to case 2\'s encounter makes the comparison say "not the same" and name it',
    marks('s3-5-nothing-extra'),
    async () => {
      await withPatient('2', async (patient) => {
        const s = await saveSteps('2', patient, afterSave('2', []));
        const raw = await listed(s.uuid);
        const added = await restOk<{ uuid: string }>('POST', '/obs', {
          person: patient,
          encounter: s.uuid,
          concept: conceptOf('triageNotes'),
          obsDatetime: raw.datetime,
          value: 'Synthetic note added by another client',
        });
        const r = save.compareSaved(s.plan, await read(s.uuid));
        expect(r.same).toBe(false);
        if (r.same) return;
        expect(r.differences.map((d) => d.kind)).toEqual(['heldNotPlanned']);
        expect(JSON.stringify(r.differences[0])).toContain(added.uuid);
      });
    },
  );
});

describe('scenario 14: could not save says so, and loses nothing', () => {
  test(
    's3-6-nothing-sent: case 2 at step 2.2 (systolic empty): the engine refuses, no request is sent, the backend holds nothing for her',
    marks('s3-6-nothing-sent'),
    async () => {
      await withPatient('2', async (patient) => {
        const f = await fixtures();
        const enc = await encounterAnswers();
        const held = hold('2', afterSave('2', []).slice(0, 3), enc);
        expect(held.answers['sysBP']).toBeUndefined();
        const { value: r, requests } = await countRequests(() =>
          save.planSave(
            triage,
            held.state,
            held.answers,
            { patient, form: f.form, providerRole: f.role.uuid },
            nowForBackend(),
          ),
        );
        expect(r.planned).toBe(false);
        expect(requests).toBe(0);
        if (!r.planned) expect(r.stops.map((s) => s.question)).toContain('sysBP');
        expect(await encountersOf(patient)).toEqual([]);
      });
    },
  );
  test(
    's3-8-cannot-be-sent: the data layer pointed at a closed port: not saved, not reached; the plan and answers as before; nothing on the backend',
    marks('s3-8-cannot-be-sent'),
    async () => {
      await withPatient('2', async (patient) => {
        const p = await planFor('2', patient, afterSave('2', []));
        const planBefore = structuredClone(p.plan);
        const answersBefore = structuredClone(p.answers);
        const created = await data.createEncounter(p.plan, {
          base: 'http://127.0.0.1:9/openmrs',
          authorization: BACKEND.authorization,
        });
        expect(created.ok).toBe(false);
        if (created.ok) return;
        expect(created.reached).toBe(false);
        expect(p.plan).toEqual(planBefore);
        expect(p.answers).toEqual(answersBefore);
        expect(await encountersOf(patient)).toEqual([]);
      });
    },
  );
  test(
    's3-9-not-twice: a second save of the same form session sends nothing and says it is already saved; the backend holds one encounter',
    marks('s3-9-not-twice'),
    async () => {
      await withPatient('2', async (patient) => {
        const p = await planFor('2', patient, afterSave('2', []));
        const saveOnce = named('saveOnce');
        const send = (plan: SavePlan): Promise<unknown> => data.createEncounter(plan, BACKEND);
        await saveOnce(p.plan, send);
        const { value: second, requests } = await countRequests(() => saveOnce(p.plan, send));
        expect(requests).toBe(0);
        expect(JSON.stringify(second).toLowerCase()).toContain('already saved');
        expect((await encountersOf(patient)).length).toBe(1);
      });
    },
  );
});

// ---- Scenario 15: an edit through the engine (named in section 14, point 6; built by 3F).

interface Edited {
  saved: Saved;
  before: RawEncounter;
  after: RawEncounter;
  result: unknown;
  sent: unknown;
  requests: number;
}
/** Reads the saved encounter into answers, lays `steps` over them, plans the edit and sends it. */
async function edit(name: CaseName, saved: Saved, steps: Step[]): Promise<Omit<Edited, 'saved'>> {
  const before = await listed(saved.uuid);
  const held: HeldEncounter = await read(saved.uuid);
  const answers0 = { ...named('readAnswers')(triage, held), ...saved.enc };
  const h = hold(name, [{ name: 'read back', set: answers0 }, ...steps], saved.enc);
  const result = named('planEdit')(triage, h.state, h.answers, held, nowForBackend());
  let sent: unknown;
  let requests = 0;
  if ('planned' in result && result.planned) {
    const counted = await countRequests(() =>
      dataNamed('editEncounter')(saved.uuid, result.edit, BACKEND),
    );
    sent = counted.value;
    requests = counted.requests;
  }
  return { before, after: await listed(saved.uuid), result, sent, requests };
}
const ids = (e: RawEncounter): string[] => e.obs.map((o) => o.uuid).sort();
const pathOfId = (e: RawEncounter, id: string): string =>
  e.obs.find((o) => o.uuid === id)?.path?.replace(/^o4-forms-/, '') ?? id;
/** What an edit did: the paths no longer listed, the new identities' paths, the kept count. */
function moved(
  before: RawEncounter,
  after: RawEncounter,
): { gone: string[]; added: string[]; kept: number } {
  const b = new Set(ids(before));
  const a = new Set(ids(after));
  return {
    gone: [...b]
      .filter((x) => !a.has(x))
      .map((x) => pathOfId(before, x))
      .sort(),
    added: [...a]
      .filter((x) => !b.has(x))
      .map((x) => pathOfId(after, x))
      .sort(),
    kept: [...a].filter((x) => b.has(x)).length,
  };
}
async function expectVoided(before: RawEncounter, after: RawEncounter): Promise<void> {
  const a = new Set(ids(after));
  for (const o of before.obs)
    if (!a.has(o.uuid))
      expect((await obsById(o.uuid)).voided, `${String(o.path)} read by its id`).toBe(true);
}
/** Each new identity points back to the old one at its path, with the value given. */
function expectReplaced(
  before: RawEncounter,
  after: RawEncounter,
  values: Record<string, number | string>,
): void {
  for (const [key, value] of Object.entries(values)) {
    const now = after.obs.find((o) => o.path === `o4-forms-${key}`);
    const was = before.obs.find((o) => o.path === `o4-forms-${key}`);
    expect(now, key).toBeDefined();
    expect(now?.uuid, `${key} kept its identity`).not.toBe(was?.uuid);
    expect(now?.previousVersion, `${key} does not point back`).toBe(was?.uuid);
    expect(valueMatches(now?.value, value), `${key}: ${JSON.stringify(now?.value)}`).toBe(true);
  }
}
function expectSent(e: { result: unknown; sent: unknown }): void {
  expect((e.result as { planned?: boolean }).planned, JSON.stringify(e.result).slice(0, 400)).toBe(
    true,
  );
  expect((e.sent as { ok?: boolean }).ok, JSON.stringify(e.sent).slice(0, 400)).toBe(true);
}

describe('scenario 15: opened again and saved', () => {
  // Each id is written out, so that a row of features.json may name it (section 19, item 4, point 3).
  for (const [id, name, caseNo] of [
    ['s3-10-untouched-1', '1', 1],
    ['s3-10-untouched-1b', '1b', '1b'],
    ['s3-10-untouched-2', '2', 2],
  ] as const) {
    test(
      `${id}: case ${name} saved, read into answers, worked out again and saved with no change: "nothing changed", no request, every identity kept (D7)`,
      marks(id),
      async () => {
        await withPatient(String(caseNo), async (patient) => {
          const saved = await saveSteps(name, patient, afterSave(name, []));
          const e = await edit(name, saved, []);
          expect(e.result).toEqual({ nothingChanged: true });
          expect(e.requests).toBe(0);
          expect(ids(e.after)).toEqual(ids(e.before));
        });
      },
    );
  }
  test(
    's3-11-cleared: case 1, weight cleared (1.5): weight, bmiScore and bmiZScoreDiagnosis voided, each read by its id; the other 15 kept; nothing new',
    marks('s3-11-cleared'),
    async () => {
      await withPatient('1', async (patient) => {
        const saved = await saveSteps('1', patient, afterSave('1', []));
        const e = await edit('1', saved, [{ name: '1.5', set: { weight: null } }]);
        expectSent(e);
        expect(moved(e.before, e.after)).toEqual({
          gone: ['bmiScore', 'bmiZScoreDiagnosis', 'weight'],
          added: [],
          kept: 15,
        });
        await expectVoided(e.before, e.after);
      });
    },
  );
  test(
    's3-12-changed: case 1b, height 102 to 125 (1b.2): height, heightLengthScore, HeightLengthDiagnosis replaced and pointing back; WeightheightScore, weightHeightDiagnosis voided; 13 kept',
    marks('s3-12-changed'),
    async () => {
      await withPatient('1b', async (patient) => {
        const saved = await saveSteps('1b', patient, afterSave('1b', []));
        const e = await edit('1b', saved, [{ name: '1b.2', set: { height: 125 } }]);
        expectSent(e);
        expect(moved(e.before, e.after)).toEqual({
          gone: [
            'HeightLengthDiagnosis',
            'WeightheightScore',
            'height',
            'heightLengthScore',
            'weightHeightDiagnosis',
          ],
          added: ['HeightLengthDiagnosis', 'height', 'heightLengthScore'],
          kept: 13,
        });
        expectReplaced(e.before, e.after, {
          height: 125,
          heightLengthScore: 3,
          HeightLengthDiagnosis: 'a899e7b4',
        });
        await expectVoided(e.before, e.after);
      });
    },
  );
  test(
    's3-13-refused-edit: case 3 saved without muac; temperature 37.0 and muac 20.5 in one edit: refused; temperature still 36.8 with its identity; every identity as before; the engine names muac (D2)',
    marks('s3-13-refused-edit'),
    async () => {
      await withPatient('3', async (patient) => {
        const saved = await saveSteps(
          '3',
          patient,
          afterSave('3', [{ name: 'no muac', set: { muac: null } }]),
        );
        expect(saved.plan.observations.length).toBeGreaterThan(0);
        const e = await edit('3', saved, [
          { name: 'the edit', set: { temperature: 37.0, muac: 20.5 } },
        ]);
        expect((e.result as { planned?: boolean }).planned).toBe(true);
        const sent = e.sent as { ok?: boolean; status?: number };
        expect(sent.ok).toBe(false);
        expect(sent.status).toBe(400);
        expect(ids(e.after)).toEqual(ids(e.before));
        const temp = (x: RawEncounter) => x.obs.find((o) => o.path === 'o4-forms-temperature');
        expect(temp(e.after)?.uuid).toBe(temp(e.before)?.uuid);
        expect(temp(e.after)?.value).toBe(36.8);
        const f = await fixtures();
        const h = hold(
          '3',
          afterSave('3', [
            { name: 'no muac', set: { muac: null } },
            { name: 'the edit', set: { temperature: 37.0, muac: 20.5 } },
          ]),
          saved.enc,
        );
        const whole = planned(
          save.planSave(
            triage,
            h.state,
            h.answers,
            { patient, form: f.form, providerRole: f.role.uuid },
            nowForBackend(),
          ),
        );
        expect(named('nameRefused')(triage, whole).map((s) => s.question)).toEqual(['muac']);
      });
    },
  );
  test(
    's3-14-two-edits: case 2, weight cleared (2.6): three voided, 21 kept; then weight 60 and stretcher (2.7): heightForBMI voided, mobilityAdult and tewsScore replaced, tewsCategory and 17 others kept',
    marks('s3-14-two-edits'),
    async () => {
      await withPatient('2', async (patient) => {
        const saved = await saveSteps('2', patient, afterSave('2', []));
        const e1 = await edit('2', saved, [STEP_2_6]);
        expectSent(e1);
        expect(moved(e1.before, e1.after)).toEqual({
          gone: ['bmi', 'bmiCategorization', 'weightForBMI'],
          added: [],
          kept: 21,
        });
        await expectVoided(e1.before, e1.after);
        const e2 = await edit('2', saved, [STEP_2_7A]);
        expectSent(e2);
        expect(moved(e2.before, e2.after)).toEqual({
          gone: ['heightForBMI', 'mobilityAdult', 'tewsScore'],
          added: ['mobilityAdult', 'tewsScore'],
          kept: 18,
        });
        expectReplaced(e2.before, e2.after, { mobilityAdult: 'cc96cdb5', tewsScore: 6 });
        const cat = (x: RawEncounter) => x.obs.find((o) => o.path === 'o4-forms-tewsCategory');
        expect(cat(e2.after)?.uuid).toBe(cat(e2.before)?.uuid);
        expect(e2.after.obs.map((o) => o.path)).not.toContain('o4-forms-weightForBMI');
        await expectVoided(e2.before, e2.after);
      });
    },
  );
  test(
    's3-15-row-removed: case 2, complaint row 1 removed: its group and both members voided, each read by its id; 21 kept; a search of her observations no longer finds "Back pain" (D1)',
    marks('s3-15-row-removed'),
    async () => {
      await withPatient('2', async (patient) => {
        const saved = await saveSteps('2', patient, afterSave('2', []));
        const e = await edit('2', saved, [
          {
            name: 'row 1 removed',
            set: { 'cOmplaIntField#1': null, 'OtherSpecificComplaints#1': null },
          },
        ]);
        expectSent(e);
        expect(moved(e.before, e.after)).toEqual({
          gone: ['ComplaintLodgeByClient-1', 'OtherSpecificComplaints-1', 'cOmplaIntField-1'],
          added: [],
          kept: 21,
        });
        await expectVoided(e.before, e.after);
        expect((await obsOf(patient)).map((o) => o.value)).not.toContain('Back pain');
      });
    },
  );
  for (const [id, which, change] of [
    ['s3-16-date', 'date', () => Promise.resolve({ encDate: '2026-12-20' })],
    ['s3-16-location', 'location', async () => ({ encLocation: await anotherLocation() })],
  ] as const) {
    test(
      `${id}: case 2, the ${which} alone changed: the plan says beforehand every answer is saved again; afterwards 24 listed, each new and pointing back with the same question, concept, value and group; each old voided; the encounter holds the new ${which}; "the same" (D3)`,
      marks(id),
      async () => {
        await withPatient('2', async (patient) => {
          const saved = await saveSteps('2', patient, afterSave('2', []));
          const set = await change();
          const e = await edit('2', saved, [{ name: which, set }]);
          expectSent(e);
          expect(JSON.stringify((e.result as { edit: EditPlan }).edit).toLowerCase()).toContain(
            'every answer again',
          );
          expect(e.after.obs.length).toBe(24);
          const m = moved(e.before, e.after);
          expect(m.kept).toBe(0);
          for (const o of e.after.obs) {
            const was = e.before.obs.find((x) => x.uuid === o.previousVersion);
            expect(was, `${String(o.path)} does not point back`).toBeDefined();
            expect([was?.path, was?.concept, was?.value]).toEqual([o.path, o.concept, o.value]);
            const groupPath = (x: RawEncounter, g: string | null) =>
              g === null ? null : x.obs.find((y) => y.uuid === g)?.path;
            expect(groupPath(e.after, o.group)).toBe(groupPath(e.before, was?.group ?? null));
          }
          await expectVoided(e.before, e.after);
          const expected: SavePlan =
            which === 'date'
              ? { ...saved.plan, date: { kind: 'day', sent: '2026-12-20' } }
              : { ...saved.plan, location: (set as { encLocation: string }).encLocation };
          if (which === 'date')
            expect(Date.parse(e.after.datetime)).toBe(await serverMidnight('2026-12-20'));
          else expect(e.after.location).toBe((set as { encLocation: string }).encLocation);
          expect(save.compareSaved(expected, await read(saved.uuid))).toEqual({ same: true });
        });
      },
    );
  }
  test(
    "s3-16a-provider: case 2, the provider changed: refused before sending in D4's words; no request; the encounter still has the nurse alone; until S5-P1 is built, and from then on sent, the new provider alone",
    marks('s3-16a-provider'),
    async () => {
      await withPatient('2', async (patient) => {
        const saved = await saveSteps('2', patient, afterSave('2', []));
        const stands = refusalStands();
        const to = stands ? OTHER : await anotherProvider();
        const e = await edit('2', saved, [{ name: 'provider', set: { encProvider: to } }]);
        if (!stands) {
          expectSent(e);
          expect(e.after.providers).toEqual([{ provider: to, role: (await fixtures()).role.uuid }]);
          expect(ids(e.after)).toEqual(ids(e.before));
          return;
        }
        const r = e.result as { planned?: boolean; stops?: { message: string }[] };
        expect(r.planned).toBe(false);
        expect((r.stops ?? []).map((s) => s.message).join(' | ')).toContain(
          'changing the provider of a saved encounter is not built',
        );
        expect(e.requests).toBe(0);
        const f = await fixtures();
        expect(e.after.providers).toEqual([{ provider: f.provider.uuid, role: f.role.uuid }]);
        expect(ids(e.after)).toEqual(ids(e.before));
      });
    },
  );
});

async function anotherLocation(): Promise<string> {
  const f = await fixtures();
  const all = (
    await restOk<{ results: unknown[] }>('GET', '/location?v=custom:(uuid,retired)&limit=100')
  ).results as {
    uuid: string;
    retired: boolean;
  }[];
  const other = all.find((l) => !l.retired && l.uuid !== f.location.uuid);
  if (!other) throw new Error('the backend has one location only');
  return other.uuid;
}

// ---- Text as typed (D8).

describe('text as typed (D8)', () => {
  test(
    "s3-19-escaping-trial: the backend escapes &, < and > and nothing else, so a typed &lt; and a typed < come back unalike and the escaping can be undone exactly (3E's trial, kept)",
    marks('s3-19-escaping-trial'),
    async () => {
      await withPatient('2', async (patient) => {
        const f = await fixtures();
        const r = await rest('POST', '/encounter', {
          patient,
          encounterType: f.encounterType,
          form: f.form,
          location: f.location.uuid,
          encounterDatetime: nowForBackend().instant,
          encounterProviders: [{ provider: f.provider.uuid, encounterRole: f.role.uuid }],
          obs: D8_TRIAL.map(([typed], i) => ({
            concept: conceptOf('triageNotes'),
            value: typed,
            formFieldNamespace: 'o4-forms',
            formFieldPath: `o4-forms-d8trial-${String(i)}`,
          })),
        });
        expect(r.status, r.text.slice(0, 300)).toBe(201);
        const raw = await listed((r.json as { uuid: string }).uuid);
        const held = D8_TRIAL.map(
          (_, i) => raw.obs.find((o) => o.path === `o4-forms-d8trial-${String(i)}`)?.value,
        );
        expect(held).toEqual(D8_TRIAL.map(([, h]) => h));
        // Unalike in, unalike out: no two texts typed differently are held alike.
        expect(new Set(held).size).toBe(D8_TRIAL.length);
        // The checks' own undoing (one pass), to show it can be done; the data layer's is s3-19-unescape.
        const undo = (t: string): string =>
          t.replace(/&(amp|lt|gt);/g, (_, e: string) => ({ amp: '&', lt: '<', gt: '>' })[e] ?? '');
        expect(held.map((h) => undo(String(h)))).toEqual(D8_TRIAL.map(([t]) => t));
      });
    },
  );
  test(
    's3-19-text-as-typed: a note with <, >, & and quotes, and a typed &lt;, saved and read into answers is what was typed; "the same"; opened again untouched, "nothing changed" (planted fault 27)',
    marks('s3-19-text-as-typed'),
    async () => {
      const NOTE = `Synthetic note: SpO2 < 90 & "falling" > 2 min; typed &lt; too`;
      await withPatient('2', async (patient) => {
        const saved = await saveSteps(
          '2',
          patient,
          afterSave('2', [{ name: 'note', set: { triageNotes: NOTE } }]),
        );
        const held = await read(saved.uuid);
        expect(save.compareSaved(saved.plan, held)).toEqual({ same: true });
        expect(named('readAnswers')(triage, held)['triageNotes']).toBe(NOTE);
        const e = await edit('2', saved, []);
        expect(e.result).toEqual({ nothingChanged: true });
      });
    },
  );
});

// ---- What is fetched before the form opens (part 4): the last visit and the ranges.

async function earlierTriage(
  patient: string,
  day: string,
  set: { question: string; value: number }[],
): Promise<string> {
  const f = await fixtures();
  const created = await restOk<{ uuid: string }>('POST', '/encounter', {
    patient,
    encounterType: f.encounterType,
    form: f.form,
    location: f.location.uuid,
    encounterDatetime: day,
    encounterProviders: [{ provider: f.provider.uuid, encounterRole: f.role.uuid }],
    obs: set.map((x) => ({
      concept: conceptOf(x.question),
      value: x.value,
      formFieldNamespace: 'o4-forms',
      formFieldPath: `o4-forms-${x.question}`,
    })),
  });
  return created.uuid;
}
describe('the last visit (S3-17; R13, D9)', () => {
  test(
    's3-17-last-visit: the boy of 5 with triages on 1 Jun 2026 (height 100) and 1 Sep 2026 (104): the last visit before today is 1 Sep with 104; with none earlier, none; an earlier triage with no height gives that one, holding no height',
    marks('s3-17-last-visit'),
    async () => {
      const lastVisit = dataNamed('lastVisit');
      const height = conceptOf('height');
      const before = nowForBackend().instant;
      await withPatient('1', async (patient) => {
        expect(
          unwrap(await lastVisit(patient, TRIAGE_ENCOUNTER_TYPE, before, BACKEND), 'encounter') ??
            null,
        ).toBeNull();
        await earlierTriage(patient, '2026-06-01', [{ question: 'height', value: 100 }]);
        const sep = await earlierTriage(patient, '2026-09-01', [
          { question: 'height', value: 104 },
        ]);
        // Today's own triage, saved after the call's moment, never counts.
        await earlierTriage(patient, new Date(Date.now() - 2_000).toISOString(), [
          { question: 'height', value: 108 },
        ]);
        const last = unwrap(
          await lastVisit(patient, TRIAGE_ENCOUNTER_TYPE, before, BACKEND),
          'encounter',
        ) as HeldEncounter;
        expect(last.uuid).toBe(sep);
        expect(last.instant.slice(0, 10)).toBe('2026-09-01');
        expect(last.observations.filter((o) => o.concept === height).map((o) => o.value)).toEqual([
          104,
        ]);
      });
      await withPatient('1', async (patient) => {
        await earlierTriage(patient, '2026-06-01', [{ question: 'height', value: 100 }]);
        const sep = await earlierTriage(patient, '2026-09-01', [
          { question: 'temperature', value: 37.0 },
        ]);
        const last = unwrap(
          await lastVisit(patient, TRIAGE_ENCOUNTER_TYPE, before, BACKEND),
          'encounter',
        ) as HeldEncounter;
        expect(last.uuid).toBe(sep);
        expect(last.observations.filter((o) => o.concept === height)).toEqual([]);
      });
    },
  );
});

const VITALS = ['temperature', 'pulseRate', 'sysBP', 'diasBP', 'respRate', 'oxygenSat'];
/** The range given for a concept, whether the answer is a list or a map by concept. */
function rangeFor(result: unknown, concept: string): Record<string, unknown> | undefined {
  const inner = unwrap(result, 'ranges');
  if (Array.isArray(inner)) {
    const list = inner as Record<string, unknown>[];
    return list.find(
      (r) =>
        r['concept'] === concept ||
        (r['concept'] as { uuid?: string } | undefined)?.uuid === concept,
    );
  }
  return (inner as Record<string, Record<string, unknown>>)[concept];
}
describe('reference ranges (S3-18; RR-1, RR-2, D11)', () => {
  test(
    "s3-18-ranges: for the boy of 5, the six vital signs' ranges in one request; pulse holds the test range (CIEL 5087: normal 60 to 100, critical 45 to 110); the other five no normal and no critical range",
    marks('s3-18-ranges'),
    async () => {
      const referenceRanges = dataNamed('referenceRanges');
      await withPatient('1', async (patient) => {
        const concepts = VITALS.map(conceptOf);
        const { value, requests } = await countRequests(() =>
          referenceRanges(patient, concepts, BACKEND),
        );
        expect(requests).toBe(1);
        const pulse = rangeFor(value, fixture.TEST_PULSE_RANGE.concept);
        expect(pulse).toMatchObject({
          lowNormal: 60,
          hiNormal: 100,
          lowCritical: 45,
          hiCritical: 110,
        });
        for (const q of VITALS.filter((x) => x !== 'pulseRate')) {
          const r = rangeFor(value, conceptOf(q)) ?? {};
          for (const side of ['lowNormal', 'hiNormal', 'lowCritical', 'hiCritical'])
            expect(r[side] ?? null, `${q} ${side}`).toBeNull();
        }
      });
    },
  );
});

// ---- The command (section 14, point 7).

describe('the command', () => {
  test(
    's3-save-case-command: `forms:save-case -- 2` saves case 2, prints 24 planned and 24 read back and "the same", exits 0, and leaves no patient behind; a case it does not know exits 64',
    marks('s3-save-case-command'),
    async () => {
      const before = await patientsNamed('Formscasetwo');
      const run = saveCaseCommand(['2']);
      expect(run.status, run.out.slice(-1500)).toBe(0);
      expect(run.out).toContain('Planned: 24 observations. Read back: 24.');
      expect(
        run.out
          .trimEnd()
          .split('\n')
          .some((line) => line.trim() === 'the same'),
      ).toBe(true);
      expect(run.out).not.toContain('not the same');
      expect(await patientsNamed('Formscasetwo')).toBe(before);
      expect(saveCaseCommand(['9']).status).toBe(64);
    },
  );
});

// ---- Added by session 3G (21 Dec 2026): one member of a kept row, changed and cleared.
// Scenario 15 says one answer changed replaces that one alone, and one cleared voids that one
// alone; trials 6 and 7 of the amendment show the backend doing both, a member changed through its
// group keeping the group's identity. Session 3F tried both on the backend beyond the checks
// ("As built by session 3F"); these hold them. Planted faults s3 28 and s3 29.

describe('scenario 15: one member of a kept row (added by session 3G)', () => {
  const groupOf = (e: RawEncounter, row: number): RawEncounter['obs'][number] | undefined =>
    e.obs.find((o) => o.path === `o4-forms-ComplaintLodgeByClient-${String(row)}`);
  test(
    's3-12-member-changed: case 2, row 1\'s "specify" text changed: that member alone is replaced and points back, inside the same group; the group and the other 22 keep their identities (scenario 15; trial 6)',
    marks('s3-12-member-changed'),
    async () => {
      await withPatient('2', async (patient) => {
        const saved = await saveSteps('2', patient, afterSave('2', []));
        const e = await edit('2', saved, [
          {
            name: 'specify changed',
            set: { 'OtherSpecificComplaints#1': 'Synthetic neck pain' },
          },
        ]);
        expectSent(e);
        expect(moved(e.before, e.after)).toEqual({
          gone: ['OtherSpecificComplaints-1'],
          added: ['OtherSpecificComplaints-1'],
          kept: 23,
        });
        await expectVoided(e.before, e.after);
        expectReplaced(e.before, e.after, { 'OtherSpecificComplaints-1': 'Synthetic neck pain' });
        const member = e.after.obs.find((o) => o.path === 'o4-forms-OtherSpecificComplaints-1');
        expect(groupOf(e.after, 1)?.uuid).toBe(groupOf(e.before, 1)?.uuid);
        expect(member?.group).toBe(groupOf(e.before, 1)?.uuid);
      });
    },
  );
  test(
    's3-11-member-cleared: case 2, row 1\'s "specify" text cleared, its complaint kept: that member alone is voided, read by its id; its group, its complaint and the other 21 keep their identities; nothing new (scenario 15; trial 7)',
    marks('s3-11-member-cleared'),
    async () => {
      await withPatient('2', async (patient) => {
        const saved = await saveSteps('2', patient, afterSave('2', []));
        const e = await edit('2', saved, [
          { name: 'specify cleared', set: { 'OtherSpecificComplaints#1': null } },
        ]);
        expectSent(e);
        expect(moved(e.before, e.after)).toEqual({
          gone: ['OtherSpecificComplaints-1'],
          added: [],
          kept: 23,
        });
        await expectVoided(e.before, e.after);
        expect((await obsOf(patient)).map((o) => o.value)).not.toContain('Back pain');
      });
    },
  );
});
