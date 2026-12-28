// The builder's own small tests of how a refused edit is sorted. These are NOT the locked checks.
// Everything here is made up.
import { describe, expect, it } from 'vitest';
import type { HeldEncounter, Value } from '@o4/forms';
import { changesHeld, sameAsOpened, sortAddresses } from './sorting.js';

const same = (_: string, one: Value | undefined, other: Value | undefined): boolean =>
  JSON.stringify(one ?? null) === JSON.stringify(other ?? null);
const sort = (
  before: Record<string, Value>,
  wanted: Record<string, Value>,
  after: Record<string, Value>,
): Record<string, string> =>
  Object.fromEntries(
    sortAddresses(before, wanted, after, same).map((each) => [each.address, each.became]),
  );

describe('each address of a refused edit', () => {
  it('is recorded, not recorded, or held as neither', () => {
    expect(sort({ a: 1, b: 2, c: 3 }, { a: 10, b: 20, c: 30 }, { a: 10, b: 2, c: 33 })).toEqual({
      a: 'recorded',
      b: 'notRecorded',
      c: 'otherwise',
    });
  });
  it('is not listed where nothing was to change and nothing did', () => {
    expect(sort({ a: 1 }, { a: 1 }, { a: 1 })).toEqual({});
  });
  it('is held as neither where it changed though nothing was to change it', () => {
    expect(sort({ a: 1 }, { a: 1 }, { a: 2 })).toEqual({ a: 'otherwise' });
  });
  it('counts an answer struck out or added, which one of the three does not hold', () => {
    expect(sort({ gone: 1, kept: 2 }, {}, { kept: 2 })).toEqual({
      gone: 'recorded',
      kept: 'notRecorded',
    });
    expect(sort({}, { added: 1, lost: 2 }, { added: 1 })).toEqual({
      added: 'recorded',
      lost: 'notRecorded',
    });
  });
});

const held = (more: Partial<HeldEncounter> = {}): HeldEncounter => ({
  uuid: 'encounter',
  instant: '2026-12-18T00:00:00.000+0000',
  encounterType: null,
  form: null,
  location: 'place',
  visit: null,
  providers: [{ uuid: 'row', provider: 'nurse', role: 'role' }],
  observations: ['one', 'two'].map((uuid) => ({
    uuid,
    namespace: 'o4-forms',
    path: `o4-forms-${uuid}`,
    concept: 'concept',
    value: 1,
    group: null,
  })),
  ...more,
});

describe('the encounter read, against the one opened', () => {
  it('is the same whatever order the server lists it in', () => {
    const other = held();
    other.observations.reverse();
    expect(sameAsOpened(held(), { ...other, orders: [] })).toBe(true);
  });
  it('differs by an identity, a value, the date or an answer’s own date', () => {
    const [first, second] = held().observations;
    if (!first || !second) throw new Error('two are made up');
    for (const observations of [
      [{ ...first, uuid: 'new' }, second],
      [{ ...first, value: 2 }, second],
      [{ ...first, date: '2026-12-01' }, second],
      [first],
    ])
      expect(sameAsOpened(held(), held({ observations }))).toBe(false);
    expect(sameAsOpened(held(), held({ instant: '2026-12-15T00:00:00.000+0000' }))).toBe(false);
  });
});

describe('whether an edit changes a held answer', () => {
  it('does not where each is only sent again, as with a new date', () => {
    expect(changesHeld(held(), [{ uuid: 'one', value: 1, kind: 'number' }])).toBe(false);
    expect(changesHeld(held(), [])).toBe(false);
  });
  it('does where one is sent with another value', () => {
    expect(
      changesHeld(held(), [
        { uuid: 'one', value: 1 },
        { uuid: 'two', value: 2 },
      ]),
    ).toBe(true);
  });
});
