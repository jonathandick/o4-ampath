// Ids of any shape (specs/o4-forms-s9-amendment.md, S9-Pc): a concept the server holds under an id
// of its own is the form's concept, under the id the form writes. Pure.
import type { HeldEncounter, HeldObservation } from '../save/compare.js';

/** The id as the form writes it, to the server's own. */
export type ConceptIds = Readonly<Record<string, string>>;

/** Gives a held id back as the form writes it, case ignored; anything else as it is. */
function writer(ids: ConceptIds): (held: string) => string {
  const written = new Map<string, string>();
  for (const [form, server] of Object.entries(ids)) written.set(server.toLowerCase(), form);
  for (const form of Object.keys(ids)) written.set(form.toLowerCase(), form);
  return (held) => written.get(held.toLowerCase()) ?? held;
}

export function observationsAsWritten(
  observations: readonly HeldObservation[],
  ids: ConceptIds,
): HeldObservation[] {
  const as = writer(ids);
  return observations.map((each) => ({
    ...each,
    concept: as(each.concept),
    value: typeof each.value === 'string' ? as(each.value) : each.value,
  }));
}

/** The held encounter with each concept under the form's id; with no ids handed, as it is. */
export function heldAsWritten(held: HeldEncounter, ids: ConceptIds | undefined): HeldEncounter {
  if (ids === undefined) return held;
  const as = writer(ids);
  return {
    ...held,
    observations: observationsAsWritten(held.observations, ids),
    ...(held.diagnoses
      ? {
          diagnoses: held.diagnoses.map((each) => ({
            ...each,
            concept: each.concept === null ? null : as(each.concept),
          })),
        }
      : {}),
    ...(held.orders
      ? { orders: held.orders.map((each) => ({ ...each, concept: as(each.concept) })) }
      : {}),
  };
}
