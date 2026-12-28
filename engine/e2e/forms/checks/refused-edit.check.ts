// A refused edit, what of it needs no screen (docs/forms/nested-groups-finding.md, at the top of the
// repository, section 17: check 20 and, under part (4), what check 13 rests on). Written from that page
// before the read-back was built; the engine's code decides nothing here. The other checks of sections
// 16 and 17 are the screen's: e2e/forms-screen/checks/refused-*.scenario.ts. Everything is made up.
import path from 'node:path';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { marks, numberQuestion, repoRoot } from '../support/forms.js';
import { INNER, OUTER } from '../support/refused-edit.js';
import { DETECTED, editOf, engine, fourJson, rawIn, type Held6, type Json } from '../support/s6.js';
import { groupOf, opened, seven } from '../support/s7.js';

const FORM_DAY = '2026-12-18T00:00:00.000+0000';
const OWN_DAY = '2026-12-12';
const RESULT = rawIn(fourJson, 'genexpertResult').questionOptions?.concept ?? '';
/** FOUR's dated question under another id: its rules name the id. */
const dated = (id: string): Json =>
  JSON.parse(
    JSON.stringify(rawIn(fourJson, 'genexpertResult')).replaceAll('genexpertResult', id),
  ) as Json;

// ---- A server that gives what it is asked for, and nothing else.

type Fields = Map<string, Fields | null>;
/** `custom:(uuid,obs:(uuid,value))` as the names asked for, each with what is asked of it. */
function askedFor(representation: string): Fields {
  let at = representation.indexOf('(') + 1;
  const list = (): Fields => {
    const out: Fields = new Map();
    for (;;) {
      const [name = ''] = /^\w*/.exec(representation.slice(at)) ?? [];
      at += name.length;
      let inner: Fields | null = null;
      if (representation.startsWith(':(', at)) {
        at += 2;
        inner = list();
      }
      out.set(name, inner);
      const next = representation[at++];
      if (next !== ',') return out;
    }
  };
  return list();
}
function given(value: unknown, fields: Fields | null): unknown {
  if (Array.isArray(value)) return value.map((each) => given(each, fields));
  if (fields === null || value === null || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value)
      .filter(([name]) => fields.has(name))
      .map(([name, each]) => [name, given(each, fields.get(name) ?? null)]),
  );
}
const wire = (place: string, concept: string, more: Json): Json => ({
  uuid: `held ${place}`,
  concept: { uuid: concept },
  value: null,
  obsDatetime: FORM_DAY,
  voided: false,
  formFieldNamespace: 'o4-forms',
  formFieldPath: `o4-forms-${place}`,
  groupMembers: null,
  ...more,
});
const result = (place: string, own?: string): Json =>
  wire(place, RESULT, {
    value: { uuid: DETECTED },
    ...(own === undefined ? {} : { obsDatetime: `${own}T00:00:00.000+0000` }),
  });
const ENCOUNTER: Json = {
  uuid: 'encounter-made-up',
  encounterDatetime: FORM_DAY,
  voided: false,
  obs: [
    result('alone', OWN_DAY),
    wire('outer', OUTER, {
      groupMembers: [
        result('member', OWN_DAY),
        result('plain'),
        wire('inner', INNER, { groupMembers: [result('deep', OWN_DAY)] }),
      ],
    }),
  ],
};

type Read = (
  uuid: string,
  backend?: { base: string },
) => Promise<{ ok: true; encounter: Held6 } | { ok: false }>;

describe('a refused edit: what is read of the server', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });
  test(
    'refused-20-read-back: the read-back sees the own date of a member of a group, and of a group in it, and gives none where the server holds the form’s: the answers opened hold each date. The fault: the date is not asked for, so a member held with another date than entered is no difference',
    marks('refused-20-read-back'),
    async () => {
      const file = path.join(repoRoot, 'packages/core/src/data/encounters.ts');
      const { readEncounter } = (await import(file)) as { readEncounter: Read };
      vi.stubGlobal('fetch', (asked: string) => {
        const fields = askedFor(new URL(asked).searchParams.get('v') ?? '');
        return Promise.resolve(Response.json(given(ENCOUNTER, fields)));
      });
      const read = await readEncounter('encounter-made-up', { base: 'http://made-up' });
      if (!read.ok) throw new Error('the made-up server was not read');
      const dates = read.encounter.observations
        .filter((o) => o.value !== null)
        .map((o) => [o.path?.replace('o4-forms-', ''), (o as { date?: string }).date]);
      expect(Object.fromEntries(dates)).toEqual({
        alone: OWN_DAY,
        member: OWN_DAY,
        plain: undefined,
        deep: OWN_DAY,
      });
      const { model } = opened(
        seven([
          dated('alone'),
          groupOf('outer', 'Outer', OUTER, [
            dated('member'),
            dated('plain'),
            groupOf('inner', 'Inner', INNER, [dated('deep')]),
          ]),
        ]),
      );
      expect(engine.readAnswers(model, read.encounter)).toMatchObject({
        date_alone: OWN_DAY,
        date_member: OWN_DAY,
        date_plain: '2026-12-18',
        date_deep: OWN_DAY,
      });
    },
  );
  test(
    'refused-13-listing: the server lists the rows of a repeating group, and the members of a row, the other way about: every answer is opened in its own row, and there is nothing to send. The fault: a row is told by its place in the listing, and not by the place it holds in the form',
    marks('refused-13-listing'),
    () => {
      const { model } = opened(
        seven([
          groupOf(
            'drugs',
            'Drugs',
            OUTER,
            [numberQuestion('tablets'), numberQuestion('days')],
            'repeating',
          ),
        ]),
      );
      const { concept = '' } = (numberQuestion('x')['questionOptions'] ?? {}) as Json;
      const rows = [0, 1, 2].flatMap((n) => {
        const at = (id: string, value: number | null, group: string | null): Json => ({
          uuid: `held ${id}-${String(n)}`,
          namespace: 'o4-forms',
          path: `o4-forms-${id}-${String(n)}`,
          concept: value === null ? OUTER : concept,
          value,
          group,
        });
        const group = `held drugs-${String(n)}`;
        return [at('drugs', null, null), at('tablets', 10 + n, group), at('days', 30 + n, group)];
      });
      const held = {
        uuid: 'encounter-made-up',
        instant: '2026-12-22T00:00:00.000+0000',
        encounterType: null,
        form: null,
        location: '5e6d0000-0000-4000-8000-0000000000c1',
        visit: null,
        patient: null,
        providers: [{ uuid: 'row', provider: '5e6d0000-0000-4000-8000-0000000000b1', role: 'r' }],
        observations: rows,
      } as unknown as Held6;
      const other = { ...held, observations: [...held.observations].reverse() };
      expect(engine.readAnswers(model, other)).toEqual(engine.readAnswers(model, held));
      expect(engine.readAnswers(model, other)).toMatchObject({ 'tablets#0': 10, 'days#2': 32 });
      expect(editOf(model, other, []).result).toEqual({ nothingChanged: true });
    },
  );
});
