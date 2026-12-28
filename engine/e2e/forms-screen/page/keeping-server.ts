// A made-up server that KEEPS: an edit handed to it is carried out on the encounter it holds, and what
// is read afterwards is what came of it. Used where a check sets `setup.server`; without it the page is
// what it was. Written from docs/forms/refused-edit-trial.md, docs/forms/two-request-trial.md and
// docs/forms/nested-groups-finding.md (sections 16 and 17), at the top of the repository, which say what
// the real one was seen to do; the screen's code is not read. In particular:
//   - an identity the server no longer holds is refused, so an edit planned on a stale read is seen;
//   - a group whose every member is struck out is struck out with them;
//   - a changed date or place gives every observation a new identity, moves those with no date of their
//     own, and (the trial's row D3) those whose own instant is the encounter's old one;
//   - beside a new test order, a changed date leaves the observations already held under the old one,
//     answered as taken (row E3);
//   - a provider changed and a diagnosis struck out in one request are refused with 400 every time, and
//     with a new test order there too the struck orders and the new date are kept (rows W0 to W-sdx).
//   - where `setup.server.guards` is set, a held answer changed in place beside a diagnosis or a test is
//     refused with 400, as the server's guard does (page/guard.ts).
//   - where `setup.server.judgesAgain` is set, a changed date or place has every number held with a range
//     inside a group judged by today's, which are `setup.ranges`, and no other (date-rejudges-trial.md).
// `setup.server.answers` says, one entry to each edit, where it is to do otherwise.
import { guardRefuses } from './guard.js';
import type { EditAnswer, KeepingServer, Setup } from '../support/types.js';

interface Obs {
  uuid: string;
  path: string | null;
  concept: string;
  value: unknown;
  group: string | null;
  members?: string[];
  date?: string;
  [more: string]: unknown;
}
interface Row {
  uuid: string;
  [more: string]: unknown;
}
interface Encounter {
  uuid: string;
  instant: string;
  location: string;
  providers: { uuid: string; provider: string; role: string }[];
  observations: Obs[];
  diagnoses?: Row[];
  orders?: Row[];
  [more: string]: unknown;
}
interface Planned {
  path: string;
  concept: string;
  value: unknown;
  date?: string;
  members?: Planned[];
  inGroup?: string;
}
interface Edit {
  void: { uuid: string }[];
  replace: { uuid: string; value: unknown; date?: string }[];
  add: Planned[];
  encounter: {
    date?: { sent: string };
    location?: string;
    provider?: { provider: string; role: string; strike: string };
  };
  diagnoses?: { void: { uuid: string }[]; add: Row[] };
  orders?: { void: { uuid: string }[]; add: Row[] };
}

let made = 0;
const newId = (): string => `kept-${String(++made).padStart(4, '0')}`;
const instantOf = (sent: string): string =>
  sent.length === 10 ? `${sent}T00:00:00.000+0000` : sent.replace(/Z$/, '+0000');

class Refused extends Error {}

/**
 * No server answers within the press itself. Were an answer to come that soon, "Save changes" of the
 * confirmation would be the form's own button again before the browser had done with the press, and the
 * browser would press it.
 */
const aMoment = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 20));

/** The encounter after the edit; throws where the server would refuse it for what it names. */
function after(before: Encounter, edit: Edit, nameOf: (concept: string) => string): Encounter {
  const e = structuredClone(before);
  // Each observation's own instant, as the server holds it: the encounter's, where it has no other.
  const at = new Map(e.observations.map((o) => [o.uuid, o.date ? instantOf(o.date) : e.instant]));
  const heldBefore = new Set(e.observations.map((o) => o.uuid));
  const find = (uuid: string): Obs => {
    const found = e.observations.find((o) => o.uuid === uuid);
    if (!found) throw new Refused(`the server holds no observation ${uuid}`);
    return found;
  };
  const strike = (uuid: string): void => {
    e.observations = e.observations.filter((o) => o.uuid !== uuid);
  };
  const rename = (o: Obs): void => {
    const old = o.uuid;
    o.uuid = newId();
    at.set(o.uuid, at.get(old) ?? e.instant);
    if (heldBefore.has(old)) heldBefore.add(o.uuid);
    for (const m of e.observations) if (m.group === old) m.group = o.uuid;
  };
  for (const v of edit.void) find(v.uuid);
  for (const v of edit.void) strike(v.uuid);
  for (const r of edit.replace) {
    const o = find(r.uuid);
    o.value = r.value;
    at.set(o.uuid, r.date === undefined ? (at.get(o.uuid) ?? e.instant) : instantOf(r.date));
    rename(o);
  }
  const hold = (p: Planned, group: string | null): void => {
    const uuid = newId();
    e.observations.push({
      uuid,
      namespace: 'o4-forms',
      path: p.path,
      concept: p.concept,
      value: p.members ? null : p.value,
      group,
    } as Obs);
    at.set(uuid, p.date === undefined ? e.instant : instantOf(p.date));
    for (const m of p.members ?? []) hold(m, uuid);
  };
  const groups = new Set(before.observations.filter((o) => o.members).map((o) => o.uuid));
  for (const p of edit.add) {
    if (p.inGroup !== undefined) find(p.inGroup);
    hold(p, p.inGroup ?? null);
  }
  // A group with nothing left in it goes with its members.
  for (const uuid of groups)
    if (!e.observations.some((o) => o.group === uuid))
      e.observations = e.observations.filter((o) => o.uuid !== uuid);

  const { date, location, provider } = edit.encounter;
  if (provider) {
    if (!e.providers.some((p) => p.uuid === provider.strike))
      throw new Refused(`the server holds no provider ${provider.strike}`);
    e.providers = e.providers
      .filter((p) => p.uuid !== provider.strike)
      .concat({ uuid: newId(), provider: provider.provider, role: provider.role });
  }
  const beside = (
    held: Row[],
    change: { void: { uuid: string }[]; add: Row[] },
    row: (r: Row) => Row,
  ) => {
    // prettier-ignore
    for (const v of change.void)
      if (!held.some((r) => r.uuid === v.uuid)) throw new Refused(`the server holds no ${v.uuid}`);
    return held
      .filter((r) => !change.void.some((v) => v.uuid === r.uuid))
      .concat(change.add.map(row));
  };
  if (edit.diagnoses)
    e.diagnoses = beside(e.diagnoses ?? [], edit.diagnoses, (d) => ({
      uuid: newId(),
      namespace: 'o4-forms',
      path: d['path'],
      concept: d['concept'],
      rank: d['rank'],
      certainty: d['certainty'],
      display: nameOf(String(d['concept'])),
    }));
  if (edit.orders)
    e.orders = beside(e.orders ?? [], edit.orders, (o) => ({
      uuid: newId(),
      concept: o['concept'],
      display: nameOf(String(o['concept'])),
      orderNumber: `ORD-${String(++made)}`,
      orderer: o['orderer'],
      careSetting: o['careSetting'],
      dateActivated: '2026-12-22T09:30:05.000+0000',
      begun: false,
      stopped: false,
    }));
  if (location !== undefined) e.location = location;
  if (date !== undefined) {
    const [old, now] = [e.instant, instantOf(date.sent)];
    const leftBehind = (edit.orders?.add.length ?? 0) > 0;
    e.instant = now;
    for (const o of e.observations)
      if (at.get(o.uuid) === old && !(leftBehind && heldBefore.has(o.uuid))) at.set(o.uuid, now);
  }
  if (date !== undefined || location !== undefined) [...e.observations].forEach(rename);
  for (const o of e.observations) {
    const own = at.get(o.uuid) ?? e.instant;
    if (own === e.instant) delete o.date;
    else o.date = own.slice(0, 10);
    const members = e.observations.filter((m) => m.group === o.uuid).map((m) => m.uuid);
    if (members.length > 0) o.members = members;
    else delete o.members;
  }
  return e;
}

/** What the server does not hold as it was sent, though it took the edit. */
function spoil(e: Encounter, how: NonNullable<EditAnswer['holds']>): Encounter {
  const out = structuredClone(e);
  const at = (question: string): Obs[] =>
    out.observations.filter((o) => o.path === `o4-forms-${question}`);
  for (const [question, value] of Object.entries(how.values ?? {}))
    for (const o of at(question)) o.value = value;
  for (const [question, date] of Object.entries(how.ownDates ?? {}))
    for (const o of at(question)) o.date = date;
  if (how.without) {
    const [first] = at(how.without);
    out.observations = out.observations.filter((o) => o !== first);
  }
  if (how.twice) {
    const [first] = at(how.twice);
    if (first) out.observations.push({ ...first, uuid: newId() });
  }
  if (how.instant) out.instant = how.instant;
  if (how.location) out.location = how.location;
  return out;
}

/** The calls of the page that this server answers in place of the page's own. */
export function keepingCalls(
  setup: Setup & { server: KeepingServer },
  log: (call: string, ...args: unknown[]) => void,
) {
  const nameOf = (concept: string): string => setup.names?.[concept] ?? `Concept ${concept}`;
  let held = structuredClone(setup.saved) as unknown as Encounter;
  let edits = 0;
  let late: Edit | null = null;
  const refusal = (status: number, message: string) => ({
    ok: false as const,
    reached: true,
    status,
    message,
    // As the data layer marks it today: every POST answered 400. Section 17: the mark proves nothing.
    nothingRecorded: status === 400,
  });
  const unreached = (status?: number) => ({
    ok: false as const,
    reached: false,
    ...(status === undefined ? {} : { status }),
    nothingRecorded: false,
  });
  window.__o4Server = {
    held: () => structuredClone(held) as unknown as Record<string, unknown>,
    arrive: () => {
      if (late) held = after(held, late, nameOf);
      late = null;
    },
    readsAgain: () => {
      setup.server.readsFail = false;
    },
  };
  return {
    editEncounter: async (uuid: string, edit: Edit) => {
      log('editEncounter', uuid, edit);
      await aMoment();
      const how: EditAnswer = setup.server.answers?.[edits] ?? {};
      edits += 1;
      const guarded = setup.server.guards ? await guardRefuses(uuid, edit) : null;
      const answer = () => {
        if (guarded !== null) return refusal(400, guarded);
        if (how.noAnswer !== undefined) {
          if (how.noAnswer === 'late') late = structuredClone(edit);
          return unreached(how.noAnswerStatus);
        }
        if (how.refused !== undefined) {
          const { struckOrders, date, values } = how.keeping ?? {};
          const part: Edit = {
            void: [],
            replace: [],
            add: [],
            encounter: date === undefined ? {} : { date: { sent: date } },
            ...(struckOrders ? { orders: { void: edit.orders?.void ?? [], add: [] } } : {}),
          };
          if (how.keeping) held = after(held, part, nameOf);
          if (values) held = spoil(held, { values });
          return refusal(how.refused, 'made-up refusal');
        }
        if (edit.encounter.provider && (edit.diagnoses?.void.length ?? 0) > 0) {
          if ((edit.orders?.add.length ?? 0) > 0)
            held = after(
              held,
              {
                void: [],
                replace: [],
                add: [],
                encounter: edit.encounter.date ? { date: edit.encounter.date } : {},
                orders: { void: edit.orders?.void ?? [], add: [] },
              },
              nameOf,
            );
          return refusal(400, 'diagnoses on class org.openmrs.Encounter => made-up refusal');
        }
        try {
          held = after(held, edit, nameOf);
        } catch (error) {
          if (error instanceof Refused) return refusal(400, error.message);
          throw error;
        }
        const { date, location } = edit.encounter;
        if (setup.server.judgesAgain && (date !== undefined || location !== undefined))
          for (const o of held.observations) {
            const ranges = (setup.ranges ?? []) as { concept: string }[];
            const today = ranges.find((r) => r.concept === o.concept);
            if (o.group !== null && o['range'] !== undefined && today) o['range'] = today;
          }
        if (how.holds) held = spoil(held, how.holds);
        return { ok: true as const };
      };
      const answered = answer();
      if (how.thenReadsFail) setup.server.readsFail = true;
      return answered;
    },
    readEncounter: async (uuid: string) => {
      log('readEncounter', uuid);
      await aMoment();
      if (uuid !== held.uuid) return refusal(404, 'no such encounter');
      if (setup.server.readsFail) return refusal(500, 'made-up failure to read');
      const encounter = structuredClone(held);
      // After an edit the server lists them in another order (two-request-trial.md, "The rows").
      if (setup.server.reorders && edits > 0) encounter.observations.reverse();
      return { ok: true as const, encounter };
    },
  };
}
