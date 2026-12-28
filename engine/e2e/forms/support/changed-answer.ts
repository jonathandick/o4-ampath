// What the checks of a changed answer share, here and on the Docker backend (docs/forms/nested-groups-finding.md,
// at the top of the repository, section 19, checks 23 to 25; docs/forms/three-requests-trial.md, on the branch
// three-requests-trial, the trial of it). Written from those two pages before the requests were built.
//
// The rule they hold: a changed answer is sent as the held observation's identity with its new value, and
// never in a request that also holds a diagnosis or a test order. So one press is one, two or three
// requests, in this order: the answers (and the provider), the diagnoses and orders, the date and place.
import { expect } from 'vitest';
import { forms } from './forms.js';
import type { Edit6, Held6, Json } from './s6.js';

interface Parting {
  /** Section 19, part (1), "What is sent": the edits to send, in their order. */
  requestsOf?: (edit: Edit6, held: Held6) => Edit6[];
  /** What it takes the place of: the date and the place alone sent apart. */
  dateApart?: (edit: Edit6, held: Held6) => { first: Edit6; second: Edit6 } | null;
}
/**
 * The edits to send, in their order, by the engine's own `requestsOf`. Until that is built they are those
 * of `dateApart`, as the panel sends them today, so that a check here is red for what is sent and not for
 * a missing name; and `changed-23-date-alone`, which section 19 has built before it, can be green.
 */
export function inRequests(edit: Edit6, held: Held6): Edit6[] {
  const { requestsOf, dateApart } = forms as unknown as Parting;
  if (requestsOf) return requestsOf(edit, held);
  if (!dateApart) throw new Error('the forms package has no requestsOf (section 19, part (1))');
  const apart = dateApart(edit, held);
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

/**
 * The observations a request truly changes: named by a held identity, with a value or an own date that is
 * not the one held. One sent again as it is held, which a changed date brings, is not among them.
 */
export function changedIn(body: unknown, held: Held6): Named[] {
  const holds = new Map(held.observations.map((o) => [o.uuid, o]));
  return namedIn(body).filter(({ entry }) => {
    if (!('uuid' in entry) || !('value' in entry)) return false;
    const was = holds.get(String(entry['uuid']));
    if (!was) return true;
    const day = (at: unknown): string => String(at).slice(0, 10);
    const { date = held.instant } = was as { date?: string };
    const moved = 'obsDatetime' in entry && day(entry['obsDatetime']) !== day(date);
    return entry['value'] !== was.value || moved;
  });
}
/** The rule itself: no request holds both a changed answer and a diagnosis or a test order. */
export function neverBeside(body: unknown, held: Held6): void {
  const { diagnoses = [], orders = [] } = (body ?? {}) as { diagnoses?: unknown[]; orders?: unknown[] }; // prettier-ignore
  if (diagnoses.length + orders.length === 0) return;
  expect(
    changedIn(body, held).map(({ entry }) => entry),
    'a held answer changed in the same request as a diagnosis or a test order',
  ).toEqual([]);
}
