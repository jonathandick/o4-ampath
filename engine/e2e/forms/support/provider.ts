// What the rows on a provider changed in an edit need (specs/o4-forms-s5-amendment.md, S5-P1 to P4;
// part 0a, Q5 and the owner's fourth answer), shared by the core's checks, the backend's, and the
// two checks of sprint 3 that hold the refusal until the change is built. Written by session 5E-2
// from the amendment and the design note's sections 14 and 16; the engine's code was not read.
import { expect } from 'vitest';
import { pendingList } from './forms.js';
import type { EditPlan, EditResult, HeldEncounter } from './save.js';

/** D4's words, sprint 3's and 4's refusal. */
export const D4 = 'changing the provider of a saved encounter is not built';
/** D3's words, when a date or a location changes. */
export const D3 = 'every answer again';
/** Another made-up provider. */
export const OTHER = '5e0f0000-0000-4000-8000-0000000000b1';

/**
 * True until the build takes S5-P1's entry off e2e/forms/pending.json. The two checks of sprint 3
 * hold the refusal, exactly as before, while it is true, and the change from then on: never either.
 */
export const refusalStands = (): boolean => pendingList().includes('s5-P1-plan');

/**
 * A made-up held encounter whose provider's row has an identity of its own. ASSUMED: it is handed as
 * `uuid` beside `provider` and `role`, as the backend writes it; no interface states the name.
 */
export function withProviderRows(held: HeldEncounter): HeldEncounter {
  return {
    ...held,
    providers: held.providers.map((p, i) => ({
      ...p,
      uuid: `5e0f0000-0000-4000-8000-0000000000c${String(i)}`,
    })),
  };
}

export function editPlanned(result: EditResult): EditPlan {
  expect('planned' in result && result.planned, JSON.stringify(result).slice(0, 600)).toBe(true);
  return (result as { planned: true; edit: EditPlan }).edit;
}
const idOf = (item: unknown): unknown =>
  typeof item === 'string' ? item : (item as { uuid?: unknown }).uuid;

/** S5-P1 in the plan: the provider and nothing else; every held observation kept. */
export function expectProviderAlone(result: EditResult, saved: HeldEncounter): void {
  const edit = editPlanned(result);
  // No field is stated for the provider in an edit's plan, so the new one is looked for anywhere.
  expect(JSON.stringify(edit)).toContain(OTHER);
  expect(edit.void).toEqual([]);
  expect(edit.replace).toEqual([]);
  expect(edit.add).toEqual([]);
  expect(edit.keep.map(idOf).sort()).toEqual(saved.observations.map((o) => o.uuid).sort());
  const encounter = (edit['encounter'] ?? {}) as Record<string, unknown>;
  expect([encounter['date'], encounter['location']]).toEqual([undefined, undefined]);
  expect(JSON.stringify(edit).toLowerCase()).not.toContain(D3);
}
