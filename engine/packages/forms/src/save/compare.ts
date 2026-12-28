// The comparison: a plan and what the backend holds afterwards, "the same" or each difference
// (specs/o4-forms-s3-amendment.md, part 2; the design note, section 14,
// point 5). Pure. Nothing here forgives: an observation that was not planned is a difference.
import { heldAsWritten, type ConceptIds } from '../model/ids.js';
import { clockOf, momentOf } from '../model/time.js';
import { encounterDay } from '../state/visit.js';
import { FORM_FIELD_NAMESPACE, type SavePlan, type PlannedObservation } from './plan.js';

/** One observation the backend holds, in the plan's terms. Voided ones are never here. */
export interface HeldObservation {
  /** Its identity on the backend. */
  uuid: string;
  /** What the server calls the value, where it says: a place's name (S7-Fe). */
  display?: string;
  /** `formFieldNamespace`, null when it has none. */
  namespace: string | null;
  /** `formFieldPath`, null when it has none. */
  path: string | null;
  concept: string;
  /** A number, a text or a date as the backend gives it, a concept's id; null for a group. */
  value: number | string | null;
  /** The identity of the group it is a member of, or null. */
  group: string | null;
  /** For a group: its members' identities, in the backend's order. Absent for anything else. */
  members?: string[];
  /** The observation's day, there only where it is not the encounter's own. */
  date?: string;
  /** The reference range the server holds with this observation, when it holds one (Q1). */
  range?: {
    lowNormal: number | null;
    hiNormal: number | null;
    lowCritical: number | null;
    hiCritical: number | null;
  };
}

/** One diagnosis the backend holds with an encounter. Struck-out ones are never here. */
export interface HeldDiagnosis {
  /** Its identity on the backend. */
  uuid: string;
  namespace: string | null;
  path: string | null;
  /** The diagnosis's concept; null for "a diagnosis of nothing", which the server accepts. */
  concept: string | null;
  rank: number | null;
  /** As the server writes it: `CONFIRMED` or `PROVISIONAL`. */
  certainty: string | null;
  /** The concept's name, from the read-back; never compared. */
  display?: string;
}

/** One test order the backend holds with an encounter. Struck-out ones are never here. */
export interface HeldOrder {
  uuid: string;
  concept: string;
  display: string;
  orderNumber: string;
  /** The provider's id. */
  orderer: string;
  careSetting: string;
  dateActivated: string;
  /** The laboratory has set a status or an accession number. */
  begun: boolean;
  stopped: boolean;
}

/** What the data layer gives for an encounter (the representation of the amendment's trial 3). */
export interface HeldEncounter {
  uuid: string;
  /** The encounter's instant as the backend writes it, e.g. `2026-12-21T05:00:00.000+0000`. */
  instant: string;
  encounterType: string | null;
  form: string | null;
  location: string | null;
  visit: string | null;
  /** The patient's id (sprint 4): there when the read-back asked for it. Not yet compared. */
  patient?: string | null;
  /** The providers in force; `uuid` is the identity of that row on the server. */
  providers: { uuid?: string; provider: string; role: string | null }[];
  /** Every unvoided observation, a group before its members. */
  observations: HeldObservation[];
  /** Every diagnosis not struck out (sprint 6). Absent when the encounter holds none. */
  diagnoses?: HeldDiagnosis[];
  /** Every test order not struck out (sprint 6). Absent when the encounter holds none. */
  orders?: HeldOrder[];
}

export type SaveDifference =
  | { kind: 'plannedNotHeld'; path: string; concept: string; planned: number | string | null }
  | {
      kind: 'heldNotPlanned';
      path: string | null;
      concept: string;
      held: number | string | null;
      uuid: string;
    }
  | {
      kind: 'otherValue';
      path: string;
      concept: string;
      planned: number | string | null;
      held: number | string | null;
      uuid: string;
    }
  | {
      kind: 'otherGroup';
      path: string;
      concept: string;
      plannedGroup: string | null;
      heldGroup: string | null;
      uuid: string;
    }
  | {
      /** A test order: paired by the test; another test of the form's held is not planned. */
      kind: 'order';
      what: 'plannedNotHeld' | 'heldNotPlanned' | 'otherOrderer' | 'otherCareSetting';
      concept: string;
      uuid?: string;
    }
  | {
      /** A diagnosis: planned and not held; held under O4's namespace and not planned; or held otherwise. */
      kind: 'diagnosis';
      what: 'plannedNotHeld' | 'heldNotPlanned' | 'noConcept' | 'otherRank' | 'otherCertainty';
      path: string | null;
      /** The planned concept; for `heldNotPlanned` the held one. */
      concept: string | null;
      planned?: string;
      held?: string | null;
      uuid?: string;
    }
  | {
      kind: 'encounterField';
      field: 'encounterType' | 'form' | 'date' | 'location' | 'provider' | 'visit' | 'patient';
      planned: string;
      held: string | null;
    };

export type Comparison = { same: true } | { same: false; differences: SaveDifference[] };

/**
 * The day of a date as held, never read by the clock of whoever reads it. A bare day, or a day at
 * exactly 00:00:00 in any zone (the day alone, by the server's clock): the day as written. Any other
 * instant with a zone: its UTC calendar day.
 */
export function dayOf(written: string): string {
  if (!/T.*(Z|[+-]\d{2}:?\d{2})$/.test(written) || /T00:00:00(\.0+)?[Z+-]/.test(written))
    return written.slice(0, 10);
  const at = instantOf(written);
  return Number.isNaN(at) ? written.slice(0, 10) : new Date(at).toISOString().slice(0, 10);
}

/** A place is given back as its record, `{ uuid, display }`, or as its id (trial 11). */
export function placeId(held: unknown): string {
  const uuid = (held as { uuid?: unknown } | null)?.uuid;
  return typeof uuid === 'string' ? uuid : String(held);
}

interface PlannedItem {
  planned: PlannedObservation;
  /** The path of the group it is planned in, or null. */
  group: string | null;
}

function sameValue(planned: PlannedObservation, held: number | string | null): boolean {
  switch (planned.kind) {
    case 'group':
      return held === null;
    case 'number':
      // Numbers as numbers: 60 and 60.0 are one number; a text that reads as a number is not.
      return typeof held === 'number' && held === planned.value;
    case 'date':
      // A date answer as its day.
      return typeof held === 'string' && dayOf(held) === dayOf(String(planned.value));
    case 'datetime':
      // To the minute, by the digits, as a time of day is compared.
      return typeof held === 'string' && momentOf(held) === momentOf(String(planned.value));
    case 'time':
      return typeof held === 'string' && clockOf(held) === planned.value;
    case 'text':
      return held !== null && placeId(held) === planned.value;
    default:
      return held === planned.value;
  }
}

/**
 * Whether the held instant is the bare day sent (D5): that day at 00:00 by the clock the server
 * writes its times on, whatever its offset from UTC. Another time of the day is not.
 */
function isDayAlone(held: string, day: string): boolean {
  const found = /^(\d{4}-\d{2}-\d{2})(?:T00:00:00(?:\.0+)?(?:Z|[+-]\d{2}:?\d{2}))?$/.exec(held);
  return found?.[1] === day;
}
/** The backend writes `+0000`; `Date.parse` wants `+00:00`. */
function instantOf(written: string): number {
  return Date.parse(written.replace(/([+-]\d{2})(\d{2})$/, '$1:$2'));
}

export function compareSaved(
  plan: SavePlan,
  saved: HeldEncounter,
  conceptIds?: ConceptIds,
): Comparison {
  const held = heldAsWritten(saved, conceptIds);
  const differences: SaveDifference[] = [];
  const fieldDiffers = (
    field: 'encounterType' | 'form' | 'date' | 'location' | 'provider' | 'visit' | 'patient',
    planned: string,
    heldValue: string | null,
  ): void => {
    differences.push({ kind: 'encounterField', field, planned, held: heldValue });
  };
  if (held.encounterType !== plan.encounterType)
    fieldDiffers('encounterType', plan.encounterType, held.encounterType);
  if (held.form !== plan.form) fieldDiffers('form', plan.form, held.form);
  if (held.location !== plan.location) fieldDiffers('location', plan.location, held.location);
  // The visit is compared only where the plan carries one (sprint 4, Q5).
  if (plan.visit !== undefined && held.visit !== plan.visit)
    fieldDiffers('visit', plan.visit, held.visit);
  // The patient is compared where the read-back gives one (sprint 4, Review 3, item 3).
  if (typeof held.patient === 'string' && held.patient !== plan.patient)
    fieldDiffers('patient', plan.patient, held.patient);
  const [only] = held.providers;
  if (
    held.providers.length !== 1 ||
    only?.provider !== plan.provider ||
    only.role !== plan.providerRole
  )
    fieldDiffers(
      'provider',
      `${plan.provider} as ${plan.providerRole}`,
      held.providers.map((each) => `${each.provider} as ${each.role ?? 'no role'}`).join('; ') ||
        null,
    );
  // An instant is compared as an instant (never equal where either cannot be read); a day as a day.
  const sameDate =
    plan.date.kind === 'instant'
      ? instantOf(held.instant) === instantOf(plan.date.sent)
      : isDayAlone(held.instant, plan.date.sent);
  if (!sameDate) fieldDiffers('date', plan.date.sent, held.instant);

  // Every planned observation, members too, each with the path of its group.
  const plannedItems: PlannedItem[] = [];
  const list = (observation: PlannedObservation, group: string | null): void => {
    plannedItems.push({ planned: observation, group });
    for (const member of observation.members ?? []) list(member, observation.path);
  };
  for (const top of plan.observations) list(top, null);
  const heldByUuid = new Map(held.observations.map((each) => [each.uuid, each]));
  const key = (path: string | null, concept: string): string => `${path ?? ''}\n${concept}`;
  // Only an observation under O4's namespace can match a planned one.
  const left = new Map<string, HeldObservation[]>();
  const strangers: HeldObservation[] = [];
  for (const each of held.observations) {
    if (each.namespace !== FORM_FIELD_NAMESPACE || each.path === null) {
      strangers.push(each);
      continue;
    }
    const at = key(each.path, each.concept);
    left.set(at, [...(left.get(at) ?? []), each]);
  }
  const checkGroup = (item: PlannedItem, match: HeldObservation): void => {
    const heldGroup = match.group === null ? null : (heldByUuid.get(match.group)?.path ?? '');
    if (heldGroup !== item.group)
      differences.push({
        kind: 'otherGroup',
        path: item.planned.path,
        concept: item.planned.concept,
        plannedGroup: item.group,
        heldGroup: match.group === null ? null : (heldGroup ?? match.group),
        uuid: match.uuid,
      });
  };
  // A planned day of an answer's own must be the held one's (the encounter's, where it has none).
  const heldDay = (each: HeldObservation): string => each.date ?? encounterDay(held.instant);
  const sameDay = (planned: PlannedObservation, each: HeldObservation): boolean =>
    planned.date === undefined || heldDay(each) === planned.date;
  // First each planned one with a held one of the same value; then what is left over, pairwise.
  const unmatched: PlannedItem[] = [];
  for (const item of plannedItems) {
    const candidates = left.get(key(item.planned.path, item.planned.concept)) ?? [];
    const at = candidates.findIndex(
      (each) => sameValue(item.planned, each.value) && sameDay(item.planned, each),
    );
    if (at < 0) {
      unmatched.push(item);
      continue;
    }
    const [match] = candidates.splice(at, 1);
    if (match) checkGroup(item, match);
  }
  for (const item of unmatched) {
    const { path, concept, value } = item.planned;
    const other = (left.get(key(path, concept)) ?? []).shift();
    if (other === undefined) {
      differences.push({ kind: 'plannedNotHeld', path, concept, planned: value });
      continue;
    }
    differences.push({
      kind: 'otherValue',
      path,
      concept,
      planned: value,
      held: other.value,
      uuid: other.uuid,
    });
    checkGroup(item, other);
  }
  for (const each of [...[...left.values()].flat(), ...strangers])
    differences.push({
      kind: 'heldNotPlanned',
      path: each.path,
      concept: each.concept,
      held: each.value,
      uuid: each.uuid,
    });
  compareDiagnoses(plan, held, differences);
  compareOrders(plan, held, differences);
  return differences.length === 0 ? { same: true } : { same: false, differences };
}

/**
 * Diagnoses are paired by path and concept. A planned one with no such held one is
 * `plannedNotHeld`; a held one under O4's namespace with no such planned one is `heldNotPlanned`,
 * or `noConcept` when it is a diagnosis of nothing; a pair is looked at for its rank and its
 * certainty. One made elsewhere (no namespace of O4's) is not the form's and is not looked at.
 */
function compareDiagnoses(plan: SavePlan, held: HeldEncounter, out: SaveDifference[]): void {
  const left = (held.diagnoses ?? []).filter(
    (each) => each.namespace === FORM_FIELD_NAMESPACE && each.path !== null,
  );
  for (const planned of plan.diagnoses ?? []) {
    const at = left.findIndex(
      (each) => each.path === planned.path && each.concept === planned.concept,
    );
    const match = at < 0 ? undefined : left.splice(at, 1)[0];
    const base = { kind: 'diagnosis' as const, path: planned.path, concept: planned.concept };
    if (match === undefined) {
      out.push({ ...base, what: 'plannedNotHeld' });
      continue;
    }
    if (match.rank !== planned.rank)
      out.push({
        ...base,
        what: 'otherRank',
        planned: String(planned.rank),
        held: match.rank === null ? null : String(match.rank),
        uuid: match.uuid,
      });
    if (match.certainty !== planned.certainty)
      out.push({
        ...base,
        what: 'otherCertainty',
        planned: planned.certainty,
        held: match.certainty,
        uuid: match.uuid,
      });
  }
  for (const each of left)
    out.push({
      kind: 'diagnosis',
      what: each.concept === null ? 'noConcept' : 'heldNotPlanned',
      path: each.path,
      concept: each.concept,
      uuid: each.uuid,
    });
}

/**
 * Orders are paired by test. A planned one with none is `plannedNotHeld`; a held one of a test the
 * form lists that nothing pairs with is `heldNotPlanned`. An order of a test the form does not
 * list is not the form's, and one that was stopped is not looked at.
 */
function compareOrders(plan: SavePlan, held: HeldEncounter, out: SaveDifference[]): void {
  const left = (held.orders ?? []).filter((each) => !each.stopped);
  for (const planned of plan.orders ?? []) {
    const at = left.findIndex((each) => each.concept === planned.concept);
    const match = at < 0 ? undefined : left.splice(at, 1)[0];
    const base = { kind: 'order' as const, concept: planned.concept };
    if (match === undefined) {
      out.push({ ...base, what: 'plannedNotHeld' });
      continue;
    }
    if (match.orderer !== planned.orderer)
      out.push({ ...base, what: 'otherOrderer', uuid: match.uuid });
    if (match.careSetting !== planned.careSetting)
      out.push({ ...base, what: 'otherCareSetting', uuid: match.uuid });
  }
  const listed = new Set(plan.orderTests ?? []);
  for (const each of left)
    if (listed.has(each.concept))
      out.push({ kind: 'order', what: 'heldNotPlanned', concept: each.concept, uuid: each.uuid });
}
