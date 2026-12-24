// The provider changed in an edit, the part with no backend (specs/o4-forms-s5-amendment.md, S5-P1,
// P2 and P4; the project owner's fourth answer, part 0a). S5-P3 (changed back) has no row here: how
// the plan is told of the struck-out row is not stated, so it is held on the backend and in the
// browser. Written by session 5E-2 from the amendment and section 14 of the design note; the
// engine's code was not read. Every patient is made up.
import { describe, expect, test } from 'vitest';
import { marks } from '../support/forms.js';
import { triage, type Step } from '../support/state.js';
import {
  CASE_DAY,
  afterSave,
  heldFrom,
  hold,
  named,
  plan,
  planned,
  save,
  type EditResult,
  type EncounterAnswers,
  type EncounterFields,
  type HeldEncounter,
  type Now,
} from '../support/save.js';
import {
  D3,
  OTHER,
  editPlanned,
  expectProviderAlone,
  withProviderRows,
} from '../support/provider.js';

const FIELDS: EncounterFields = {
  patient: '5e0f0000-0000-4000-8000-000000000001',
  form: 'b7a1f2e0-03a3-4c1e-9d0f-0f4a5e3c2a01',
  providerRole: '5e0f0000-0000-4000-8000-000000000002',
};
const ENC: EncounterAnswers = {
  encDate: CASE_DAY,
  encLocation: '5e0f0000-0000-4000-8000-000000000003',
  encProvider: '5e0f0000-0000-4000-8000-000000000004',
};
const NOW: Now = { day: CASE_DAY, instant: `${CASE_DAY}T09:30:15.250+03:00` };
const PROVIDER: Step = { name: 'provider', set: { encProvider: OTHER } };

const savedCase2 = () => planned(plan(hold('2', afterSave('2', []), ENC), { ...FIELDS }, NOW));
function editOf(saved: HeldEncounter, more: Step[]): EditResult {
  const held = hold('2', [...afterSave('2', []), ...more], ENC);
  return named('planEdit')(triage, held.state, held.answers, saved, NOW);
}

describe('the provider changed in an edit (S5-P1, P2, P4)', () => {
  test(
    "s5-P1-plan: case 2, the provider changed and nothing else: planned, not refused; the new provider in the edit; all 24 observations kept; no date, no location, none of D3's words",
    marks('s5-P1-plan'),
    () => {
      const saved = withProviderRows(heldFrom(savedCase2()));
      expect(saved.observations).toHaveLength(24);
      expectProviderAlone(editOf(saved, [PROVIDER]), saved);
    },
  );
  test(
    's5-P2-plan-answer: the provider changed with an answer (pulse 98): the answers are voided, replaced, added and kept exactly as without the provider',
    marks('s5-P2-plan-answer'),
    () => {
      const saved = withProviderRows(heldFrom(savedCase2()));
      const pulse: Step = { name: 'pulse', set: { pulseRate: 98 } };
      const without = editPlanned(editOf(saved, [pulse]));
      expect(without.replace).toHaveLength(1);
      const edit = editPlanned(editOf(saved, [pulse, PROVIDER]));
      expect(JSON.stringify(edit)).toContain(OTHER);
      for (const part of ['void', 'replace', 'add', 'keep'] as const)
        expect(edit[part], part).toEqual(without[part]);
    },
  );
  test(
    "s5-P2-plan-date: the provider changed with the date: the date and D3's words exactly as without the provider, and the new provider",
    marks('s5-P2-plan-date'),
    () => {
      const saved = withProviderRows(heldFrom(savedCase2()));
      const day: Step = { name: 'date', set: { encDate: '2026-12-20' } };
      const without = editPlanned(editOf(saved, [day]));
      const edit = editPlanned(editOf(saved, [day, PROVIDER]));
      expect(JSON.stringify(edit)).toContain(OTHER);
      expect(JSON.stringify(edit).toLowerCase()).toContain(D3);
      const dateOf = (e: Record<string, unknown>) =>
        (e['encounter'] as { date?: unknown } | undefined)?.date;
      expect(dateOf(without)).toBeDefined();
      expect(dateOf(edit)).toEqual(dateOf(without));
      for (const part of ['void', 'replace', 'add', 'keep'] as const)
        expect(edit[part], part).toEqual(without[part]);
    },
  );
  test(
    's5-P4-compare: a read-back with no provider, or with two, is not the same: one difference, the provider, and it can be said in words',
    marks('s5-P4-compare'),
    () => {
      const p = savedCase2();
      const second = { provider: OTHER, role: FIELDS.providerRole };
      expect(save.compareSaved(p, heldFrom(p))).toEqual({ same: true });
      for (const providers of [[], [{ provider: p.provider, role: p.providerRole }, second]]) {
        const result = save.compareSaved(p, { ...heldFrom(p), providers });
        const differences = result.same ? [] : result.differences;
        expect(
          differences.map((d) => [d.kind, d.field]),
          `${String(providers.length)} providers held`,
        ).toEqual([['encounterField', 'provider']]);
        expect(differences.map((d) => save.describeDifference(d)).join(' ')).toMatch(/provider/i);
      }
    },
  );
});
