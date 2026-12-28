// What a refused edit left on the server, told from the form as it was opened, what was entered and
// what is read afterwards (docs/forms/nested-groups-finding.md, at the top of the repository,
// section 17, part 1). Pure: no screen, no call.
import type { HeldEncounter, Value } from '@o4/forms';

/** What became of one address: held as entered, held as it was, or held as neither. */
export type Became = 'recorded' | 'notRecorded' | 'otherwise';

/**
 * Each address that was to change, or did, with what became of it. An address is whatever the three
 * sets are keyed by: an answer, a test, the date, the place, the provider. One that was not to
 * change and did not is not listed.
 */
export function sortAddresses(
  before: Record<string, Value>,
  wanted: Record<string, Value>,
  after: Record<string, Value>,
  same: (address: string, one: Value | undefined, other: Value | undefined) => boolean,
): { address: string; became: Became }[] {
  const all = new Set([...Object.keys(before), ...Object.keys(wanted), ...Object.keys(after)]);
  return [...all].flatMap((address): { address: string; became: Became }[] => {
    const asWas = same(address, after[address], before[address]);
    const asEntered = same(address, after[address], wanted[address]);
    if (asWas && asEntered) return [];
    return [{ address, became: asEntered ? 'recorded' : asWas ? 'notRecorded' : 'otherwise' }];
  });
}

/** Everything a change on the server would show in: by identity and value, in no order. */
function heldInShort(held: HeldEncounter): string {
  const rows = (list: (string | number | null)[][]): string[] =>
    list.map((each) => JSON.stringify(each)).sort();
  return JSON.stringify([
    held.instant,
    held.location,
    rows(held.providers.map((each) => [each.uuid ?? null, each.provider])),
    rows(
      held.observations.map((each) => [
        each.uuid,
        each.path,
        each.concept,
        each.value,
        each.date ?? null,
      ]),
    ),
    rows(
      (held.diagnoses ?? []).map((each) => [each.uuid, each.concept, each.rank, each.certainty]),
    ),
    rows((held.orders ?? []).map((each) => [each.uuid, each.concept])),
  ]);
}

/**
 * Whether an edit changes an answer already held. Its list of replacements alone does not say so:
 * with a new date or place every answer is sent again, unchanged ones too.
 */
export function changesHeld(
  opened: HeldEncounter,
  replace: { uuid: string; value: number | string; kind?: string }[],
): boolean {
  return replace.some((each) => {
    const held = opened.observations.find((one) => one.uuid === each.uuid)?.value;
    // A time of day is sent again as its clock time, however the server wrote it.
    if (each.kind === 'time') return !String(held).includes(String(each.value));
    return held !== each.value;
  });
}

/** True where the server holds the encounter as it was opened: nothing of an edit was recorded. */
export const sameAsOpened = (opened: HeldEncounter, read: HeldEncounter): boolean =>
  heldInShort(opened) === heldInShort(read);
