// What the checks of a changed answer share, here and on the Docker backend (docs/forms/nested-groups-finding.md,
// at the top of the repository, section 18, checks 23 and 24, and docs/forms/changed-answer-trial.md, the
// trial of it). Written from those two pages before the mend was built.
//
// The rule they hold: what is sent for a changed answer is the held observation struck out and a new one
// beside it, and never an identity with a value. The trial found that it is taken every time only when the
// date goes apart, so an edit is sent here as the panel sends it: in the two requests of `dateApart` where
// the engine says two, and in one where it says one. An answer that did not change is not in a request
// at all (the trial's leaner first request).
import { expect } from 'vitest';
import { forms } from './forms.js';
import type { Edit6, Held6, Json } from './s6.js';

type Apart = (edit: Edit6, held: Held6) => { first: Edit6; second: Edit6 } | null;
/** The edits to send, in their order: one, or the answers and then the date and place alone. */
export function inRequests(edit: Edit6, held: Held6): Edit6[] {
  const apart = (forms as unknown as { dateApart: Apart }).dateApart(edit, held);
  return apart === null ? [edit] : [apart.first, apart.second];
}

/** One observation of a request, and the identities of the groups it is in, outermost first. */
export interface Named {
  entry: Json;
  within: string[];
}
/** Every observation a request names or makes, to any depth. */
export function namedIn(body: unknown): Named[] {
  const walk = (list: Json[], within: string[]): Named[] =>
    list.flatMap((entry) => [
      { entry, within },
      ...walk((entry['groupMembers'] ?? []) as Json[], [...within, String(entry['uuid'])]),
    ]);
  return walk(((body as Json | undefined)?.['obs'] ?? []) as Json[], []);
}
export const isNew = ({ entry }: Named): boolean => !('uuid' in entry);
export const isStruck = ({ entry }: Named): boolean => entry['voided'] === true;

/** The rule itself: no observation of the request carries both an identity and a value. */
export function noneChangedInPlace(body: unknown): void {
  const both = namedIn(body)
    .filter(({ entry }) => 'uuid' in entry && 'value' in entry)
    .map(({ entry }) => entry);
  expect(both, 'an identity with a value: the held observation changed in place').toEqual([]);
}
