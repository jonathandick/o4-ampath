// The interpreter: a typed tree of the closed kinds, walked over a scope. Nothing is executed.
// the design note, decision 3 and section 12; specs/o4-forms-meanings.md,
// tables 2b, 2c and 4.1 to 4.23. Every part works out to a value, to empty, or to "cannot be
// said, because X"; "cannot be said" passes up unchanged and the rule's site decides at the top.
import {
  addToDate,
  bmiForAgeZscore,
  bodyMassIndex,
  bodySurfaceArea,
  compareDates,
  dateUnit,
  gravida,
  heightForAgeZscore,
  parseOpenmrsDate,
  wholeDifference,
  weightForHeightZscore,
  zscoreBand,
  type CalendarDate,
  type Child,
  type ZscoreResult,
} from '@o4/clinical';
import type { RuleNode } from '../model/model.js';
import { TIME_OF_DAY } from '../model/time.js';
import { matchesPattern, parsePattern } from './pattern.js';

/** An answer as the engine holds it: `null` is empty; a tick-box list is a list of concept ids. */
export type Value = number | string | string[] | null;

export interface Scope {
  /** The rule's own question's answer, where the site has one. */
  myValue?: Value;
  /** Every question the form has, by id. A name that is not a key here is not in the form. */
  values: Record<string, Value | Value[]>;
  patient: {
    age: number | null;
    sex: 'M' | 'F' | null;
    /** Whole months and whole days lived on the encounter's date; the growth z-scores need them. Absent or null: no birth date. */
    ageMonths?: number | null;
    ageDays?: number | null;
    birthDate?: CalendarDate | null;
    visitTypeUuid?: string | null;
  };
  /** The day given to the core: "now" in a rule, and the encounter's date where the form asks none. */
  encounterDate: CalendarDate;
  /** For a last-visit condition: what the question's own last-visit rule gives (`histValue`). */
  histValue?: Value;
  /** The earlier encounter's answers by concept, and its day (R13). Absent or null: there is none. */
  lastVisit?: {
    date: string;
    observations: readonly {
      concept: string;
      value: number | string | null;
      group: string | null;
      /** The observation's own id, so that a member's group can be told by its concept. */
      uuid?: string;
    }[];
  } | null;
}

export type Outcome =
  | { kind: 'value'; value: Value | boolean; because?: string }
  | { kind: 'cannotBeSaid'; because: string };

type Held = Value | boolean | Value[];
type Part = { ok: true; value: Held } | { ok: false; because: string };

/** What a walk notes on its way: the last empty thing read, and each accident row it stood on. */
interface Notes {
  lastEmpty?: string;
  /** What that empty thing was, where it was a question's answer or WHO's table (S9-Cd). */
  cause?: { name: string; because: string } | { outsideTable: true; because: string };
  met: Set<string>;
}

const value = (held: Held): Part => ({ ok: true, value: held });
const cannot = (because: string): Part => ({ ok: false, because });
const notBuilt = (what: string): Part => cannot(`${what} is not built in the slice`);

const isEmpty = (held: Held): boolean =>
  held === null || held === '' || (Array.isArray(held) && held.length === 0);

/** A number, or a text that is wholly a number; anything else is empty (meanings 4.7, 4.8, E8). */
function asNumber(held: Held): number | null {
  if (typeof held === 'number') return Number.isFinite(held) ? held : null;
  if (typeof held === 'string' && /^\s*-?(\d+\.?\d*|\.\d+)\s*$/.test(held)) return Number(held);
  return null;
}

/** The characters of a number as it is held, written out in full where JavaScript uses a power of ten. */
function charactersOf(n: number): number {
  const written = String(n);
  const [mantissa = '', power] = written.split('e');
  if (power === undefined) return written.length;
  const digits = mantissa.replace(/[-.]/g, '').length;
  const exponent = Number(power);
  return (n < 0 ? 1 : 0) + (exponent > 0 ? exponent + 1 : digits + 1 - exponent);
}

const two = (n: number): string => String(n).padStart(2, '0');
export const dayText = (date: CalendarDate): string =>
  `${String(date.year)}-${two(date.month)}-${two(date.day)}`;
const asDay = (held: Held): CalendarDate | null =>
  typeof held === 'string' ? parseOpenmrsDate(held) : null;
const listOf = (held: Held): string[] =>
  Array.isArray(held)
    ? (held as readonly unknown[]).filter((item): item is string => typeof item === 'string')
    : typeof held === 'string' && held !== ''
      ? [held]
      : [];

const PREGNANCY_DAYS = 280;
function daysAfter(date: CalendarDate, days: number): CalendarDate {
  const moved = new Date(Date.UTC(date.year, date.month - 1, date.day + days));
  return { year: moved.getUTCFullYear(), month: moved.getUTCMonth() + 1, day: moved.getUTCDate() };
}
/** A real calendar day written year-month-day, and nothing after it. */
export const isDay = (text: string): boolean => {
  const day = /^\d{4}-\d{2}-\d{2}$/.test(text) ? asDay(text) : null;
  return day !== null && dayText(daysAfter(day, 0)) === text;
};

/** A date from `moment(x)` and its chain (table 3a). Days only; an empty or unreadable start is empty, never now. */
function dateChain(
  node: Extract<RuleNode, { kind: 'dateOperation' }>,
  scope: Scope,
  notes: Notes,
): Part {
  let day: CalendarDate | null = scope.encounterDate;
  if (node.start) {
    const walked = walk(node.start, scope, notes);
    if (!walked.ok) return walked;
    day = asDay(walked.value);
  }
  let result: Held = day === null ? null : dayText(day);
  for (const call of node.calls) {
    const args: Held[] = [];
    for (const arg of call.args) {
      const walked = walk(arg, scope, notes);
      if (!walked.ok) return walked;
      args.push(walked.value);
    }
    const [first, second] = args;
    switch (call.method) {
      case 'isBefore':
      case 'isAfter':
      case 'isSame': {
        const other = call.args.length === 0 ? scope.encounterDate : asDay(first ?? null);
        if (day === null || other === null) result = false;
        else {
          const order = compareDates(day, other);
          result =
            call.method === 'isBefore'
              ? order < 0
              : call.method === 'isAfter'
                ? order > 0
                : order === 0;
        }
        break;
      }
      case 'isValid':
        result = day !== null;
        break;
      case 'diff': {
        const other = asDay(first ?? null);
        const unit = dateUnit(typeof second === 'string' ? second : 'days');
        if (day === null || other === null)
          return cannot(notes.lastEmpty ?? 'one of the dates is empty');
        if (unit === null) return cannot('the unit of the difference is not one O4 knows');
        result = wholeDifference(day, other, unit);
        break;
      }
      case 'add':
      case 'subtract': {
        const amount = asNumber(first ?? null);
        const unit = typeof second === 'string' ? dateUnit(second) : null;
        if (unit === null) return cannot('the unit added to a date is not one O4 knows');
        day =
          day === null || amount === null
            ? null
            : addToDate(day, call.method === 'add' ? amount : -amount, unit);
        result = day === null ? null : dayText(day);
        break;
      }
      case 'startOf':
        if (day !== null && first === 'month') day = { ...day, day: 1 };
        else if (day !== null && first === 'year') day = { year: day.year, month: 1, day: 1 };
        else if (first !== 'day') return cannot('the start of that is not one O4 knows');
        result = day === null ? null : dayText(day);
        break;
      case 'toDate':
        break;
      case 'format':
        if (first !== 'YYYY-MM-DD') return cannot('only the format YYYY-MM-DD is known');
        result = day === null ? null : dayText(day);
        break;
    }
  }
  return value(result);
}

const isCoded = (node: RuleNode): boolean => node.types?.includes('coded') ?? false;

function same(left: Held, right: Held, coded: boolean): boolean {
  if (isEmpty(left) || isEmpty(right)) return isEmpty(left) && isEmpty(right);
  if (typeof left === 'string' && typeof right === 'string')
    return coded ? left.toLowerCase() === right.toLowerCase() : left === right;
  return left === right;
}

const ZSCORE_HELPERS = [
  'calcWeightForHeightZscore',
  'calcBMIForAgeZscore',
  'calcHeightForAgeZscore',
];

/**
 * The three growth helpers (meanings 4.3 to 4.5, decision 13): the band of WHO's z-score for the
 * patient's sex and age. The table the form names is not an argument here; the helper says which.
 * A missing birth date or sex is looked at first, as the amendment's S2-11 wants; then height, then
 * weight (height-for-age needs no weight). A result with no value says why.
 */
function growthZscore(name: string, args: RuleNode[], scope: Scope, notes: Notes): Part {
  const { ageMonths, ageDays, sex } = scope.patient;
  if (ageMonths === undefined || ageMonths === null || ageDays === undefined || ageDays === null) {
    notes.lastEmpty = 'no birth date';
    return value(null);
  }
  if (sex === null) {
    notes.lastEmpty = 'no sex recorded';
    return value(null);
  }
  const [first, second] = args;
  if (!first || (name !== 'calcHeightForAgeZscore' && !second))
    return cannot(
      `${name} needs a height${name === 'calcHeightForAgeZscore' ? '' : ' and a weight'}`,
    );
  const height = walk(first, scope, notes);
  if (!height.ok) return height;
  if (isEmpty(height.value)) return value(null);
  let weight: Held = null;
  if (name !== 'calcHeightForAgeZscore' && second) {
    const walked = walk(second, scope, notes);
    if (!walked.ok) return walked;
    if (isEmpty(walked.value)) return value(null);
    weight = walked.value;
  }
  const h = asNumber(height.value);
  const w = asNumber(weight);
  if (h === null || (name !== 'calcHeightForAgeZscore' && w === null))
    return cannot('height and weight must be numbers');
  const child: Child = { sex, ageDays, ageMonths };
  const result: ZscoreResult =
    name === 'calcHeightForAgeZscore'
      ? heightForAgeZscore(child, h)
      : name === 'calcBMIForAgeZscore'
        ? bmiForAgeZscore(child, h, w ?? 0)
        : weightForHeightZscore(child, h, w ?? 0);
  if (name === 'calcHeightForAgeZscore' && second) {
    // O4: height-for-age does not need a weight, where today's engine gives nothing without one.
    const walked = walk(second, scope, notes);
    if (walked.ok && isEmpty(walked.value)) notes.met.add('O4');
  }
  if (!result.ok) {
    if (result.reason === 'outsideTable' && name === 'calcWeightForHeightZscore')
      notes.met.add('O2');
    notes.lastEmpty = result.because;
    if (result.reason === 'outsideTable')
      notes.cause = { outsideTable: true, because: result.because };
    return value(null);
  }
  return value(zscoreBand(result.z));
}

function walk(node: RuleNode, scope: Scope, notes: Notes): Part {
  switch (node.kind) {
    case 'value':
      return value(node.value === '' ? null : node.value);

    case 'questionValue': {
      if (node.part === 'date') {
        if (!Object.hasOwn(scope.values, `date_${node.name}`))
          return cannot(`date_${node.name} is not in this form`);
        const held = scope.values[`date_${node.name}`] ?? null;
        if (isEmpty(held)) {
          notes.lastEmpty = `date_${node.name} is empty`;
          notes.cause = { name: `date_${node.name}`, because: notes.lastEmpty };
        }
        return value(isEmpty(held) ? null : held);
      }
      if (node.part === 'myValue') {
        if (scope.myValue === undefined) return cannot('this rule has no answer of its own');
        if (isEmpty(scope.myValue)) notes.lastEmpty = 'this answer is empty';
        return value(isEmpty(scope.myValue) ? null : scope.myValue);
      }
      if (!Object.hasOwn(scope.values, node.name))
        return cannot(`${node.name} is not in this form`);
      const held = scope.values[node.name] ?? null;
      if (isEmpty(held)) {
        notes.lastEmpty = `${node.name} is empty`;
        notes.cause = { name: node.name, because: notes.lastEmpty };
      }
      return value(isEmpty(held) ? null : held);
    }

    case 'patientFact': {
      if (node.name === 'age') {
        if (scope.patient.age === null) notes.lastEmpty = 'no birth date';
        return value(scope.patient.age);
      }
      if (node.name === 'sex') {
        if (scope.patient.sex === null) notes.lastEmpty = 'no sex recorded';
        return value(scope.patient.sex);
      }
      if (node.name === 'encDate') {
        const asked = scope.values['encDate'];
        return value(
          typeof asked === 'string' && asked !== '' ? asked : dayText(scope.encounterDate),
        );
      }
      if (node.name === 'birthdate') {
        const born = scope.patient.birthDate;
        if (!born) notes.lastEmpty = 'no birth date';
        return value(born ? dayText(born) : null);
      }
      if (node.name === 'visitType' || node.name === 'visitTypeUuid')
        return value(scope.patient.visitTypeUuid ?? null);
      return notBuilt(`the patient fact ${node.name}`);
    }

    case 'list': {
      const items: string[] = [];
      for (const each of node.items) {
        const part = walk(each, scope, notes);
        if (!part.ok) return part;
        if (typeof part.value === 'string' && part.value !== '') items.push(part.value);
        else if (typeof part.value === 'number') items.push(String(part.value));
      }
      return value(items);
    }

    case 'dateOperation':
      return dateChain(node, scope, notes);

    case 'lastVisit': {
      if (node.inert) {
        notes.lastEmpty = 'the lookup can never find a value';
        return value(null);
      }
      // A group's row names its own id; a member names its group's id (or, where whoever hands
      // the visit over has already said it, the group's concept).
      const all = scope.lastVisit?.observations ?? [];
      const wanted = node.group?.toLowerCase();
      const groupIds = new Set(
        all
          .filter((each) => each.uuid !== undefined && each.concept.toLowerCase() === wanted)
          .map((each) => each.uuid),
      );
      const found = all.filter(
        (each) =>
          (wanted === undefined
            ? each.group === null
            : each.group !== null &&
              (groupIds.has(each.group) || each.group.toLowerCase() === wanted)) &&
          each.value !== null &&
          each.concept.toLowerCase() === node.concept.toLowerCase(),
      );
      // A concept typed "N/A" is only ever tested for being empty: it is there when the last visit
      // has an observation of it, whatever it holds (shape B).
      if (node.types?.includes('record'))
        return value(
          all.some((each) => each.concept.toLowerCase() === node.concept.toLowerCase())
            ? node.concept
            : null,
        );
      if (found.length === 0) notes.lastEmpty = 'there is no answer at the last visit';
      // Over several groups, the first value found (S7-Rc).
      if (found.length > 1 && wanted === undefined)
        return value(found.map((each) => String(each.value)));
      return value(found[0]?.value ?? null);
    }

    case 'lastVisitPart': {
      if (node.part === 'histValue') {
        if (scope.histValue === undefined) return cannot('there is no last value here');
        if (isEmpty(scope.histValue)) notes.lastEmpty = 'there is no answer at the last visit';
        return value(isEmpty(scope.histValue) ? null : scope.histValue);
      }
      const of = walk(node.of as RuleNode, scope, notes);
      if (!of.ok) return of;
      if (node.part === 'isArray') return value(Array.isArray(of.value));
      if (node.part === 'typeof')
        return value(
          typeof of.value === 'number' ? 'number' : of.value === null ? 'undefined' : 'string',
        );
      if (node.part === 'item') {
        const item = Array.isArray(of.value) ? of.value[node.index ?? 0] : undefined;
        return value((item as Held | undefined) ?? null);
      }
      if (node.name === 'valueDate')
        return value(isEmpty(of.value) ? null : (scope.lastVisit?.date ?? null));
      if (node.name === 'uuid') return value(typeof of.value === 'string' ? of.value : null);
      return cannot(`the field ${node.name ?? ''} of a last-visit value is not known here`);
    }

    case 'patternTest': {
      const of = walk(node.of, scope, notes);
      if (!of.ok) return of;
      if (isEmpty(of.value))
        return cannot(notes.lastEmpty ?? 'there is no text to hold against the pattern');
      const pattern = parsePattern(node.pattern, node.flags);
      if (!pattern.ok || typeof of.value !== 'string')
        return cannot('the pattern cannot be held against this');
      return value(matchesPattern(pattern, of.value));
    }

    case 'listTest': {
      if (node.test === 'identifierTypeIs') return notBuilt('a test on identifiers');
      const of = walk(node.of, scope, notes);
      if (!of.ok) return of;
      // An empty number box has no length to give (S9-Rc); an empty text has a length of 0.
      if (node.test === 'length' && isEmpty(of.value) && node.of.types?.includes('number'))
        return cannot(notes.lastEmpty ?? 'the number is empty');
      if (node.test === 'length' && typeof of.value === 'number')
        return value(charactersOf(of.value));
      const list = Array.isArray(of.value)
        ? listOf(of.value)
        : typeof of.value === 'string'
          ? of.value
          : [];
      if (node.test === 'length') return value(list.length);
      const arg = node.arg ? walk(node.arg, scope, notes) : value(null);
      if (!arg.ok) return arg;
      const wanted = typeof arg.value === 'string' ? arg.value : null;
      const at = wanted === null ? -1 : list.indexOf(wanted);
      return value(node.test === 'indexOf' ? at : at >= 0);
    }

    case 'comparison': {
      const left = walk(node.left, scope, notes);
      if (!left.ok) return left;
      const right = walk(node.right, scope, notes);
      if (!right.ok) return right;
      if (['===', '!==', '==', '!='].includes(node.op)) {
        const equal = same(left.value, right.value, isCoded(node.left) || isCoded(node.right));
        return value(node.op === '===' || node.op === '==' ? equal : !equal);
      }
      // Meanings C3 and 4.13 to 4.16: an empty side cannot be said; so can a text that is no number.
      if (isEmpty(left.value) || isEmpty(right.value))
        return cannot(notes.lastEmpty ?? 'a part of the comparison is empty');
      const days = [asDay(left.value), asDay(right.value)] as const;
      const dated = days[0] !== null && days[1] !== null;
      // Two times of day, `HH:MM`, are ordered as written: that is the order of the clock.
      const [l, r] = [left.value, right.value];
      const timed =
        typeof l === 'string' &&
        typeof r === 'string' &&
        TIME_OF_DAY.test(l) &&
        TIME_OF_DAY.test(r);
      const a = dated ? compareDates(days[0], days[1]) : timed ? l.localeCompare(r) : asNumber(l);
      const b = dated || timed ? 0 : asNumber(r);
      if (a === null || b === null) return cannot('a part of the comparison is not a number');
      if (node.op === '<') return value(a < b);
      if (node.op === '<=') return value(a <= b);
      if (node.op === '>') return value(a > b);
      return value(a >= b);
    }

    case 'tickBoxHolds': {
      const list = walk(node.list, scope, notes);
      if (!list.ok) return list;
      const answer = walk(node.answer, scope, notes);
      if (!answer.ok) return answer;
      const wanted = typeof answer.value === 'string' ? answer.value.toLowerCase() : null;
      const items = Array.isArray(list.value)
        ? list.value
        : isEmpty(list.value)
          ? []
          : [list.value];
      const holds =
        wanted !== null &&
        items.some((item) => typeof item === 'string' && item.toLowerCase() === wanted);
      // O1: today the whole list is compared with one answer and is never equal to it.
      if (holds) notes.met.add('O1');
      return value(node.negated ? !holds : holds);
    }

    case 'logic': {
      if (node.op === 'not') {
        const [only] = node.parts;
        if (!only) return cannot('a "not" with nothing after it');
        const part = walk(only, scope, notes);
        if (!part.ok) return part;
        if (isEmpty(part.value)) return value(true);
        if (typeof part.value !== 'boolean') return cannot('a part is not a yes or no');
        return value(!part.value);
      }
      if (node.forValue) {
        // Meanings 4.18: `a && b` for its value is "if a is filled, b, else empty".
        if (node.parts.length !== 2) return cannot('"and" or "or" without two parts');
        const [first, second] = node.parts as [RuleNode, RuleNode];
        const filled = walk(first, scope, notes);
        if (!filled.ok) return filled;
        if (node.op === 'or')
          return isEmpty(filled.value) || filled.value === false
            ? walk(second, scope, notes)
            : filled;
        if (isEmpty(filled.value) || filled.value === false) return value(null);
        return walk(second, scope, notes);
      }
      // Left part first, in the order written; a part that is not needed is not worked out.
      for (const each of node.parts) {
        const part = walk(each, scope, notes);
        if (!part.ok) return part;
        // A number is "no" when empty or 0, as the forms write `myValue && …` (table 3b).
        const yes = isEmpty(part.value)
          ? false
          : typeof part.value === 'number'
            ? part.value !== 0
            : part.value;
        if (typeof yes !== 'boolean') return cannot('a part is not a yes or no');
        if (node.op === 'and' && !yes) return value(false);
        if (node.op === 'or' && yes) return value(true);
      }
      return value(node.op === 'and');
    }

    case 'ifThenElse': {
      const test = walk(node.test, scope, notes);
      if (!test.ok) return test;
      const yes = isEmpty(test.value) ? false : test.value;
      if (typeof yes !== 'boolean') return cannot('a condition is not a yes or no');
      return walk(yes ? node.then : node.else, scope, notes);
    }

    case 'arithmetic': {
      const numbers: number[] = [];
      for (const each of node.parts) {
        const part = walk(each, scope, notes);
        if (!part.ok) return part;
        if (isEmpty(part.value)) {
          // A remainder of nothing cannot be said; a sum, difference or product of nothing is empty.
          return node.op === '%' ? cannot(notes.lastEmpty ?? 'a part is empty') : value(null);
        }
        if (typeof part.value !== 'number') return cannot('a part of the sum is not a number');
        numbers.push(part.value);
      }
      const [first = 0, ...rest] = numbers;
      if (node.op === 'negate') return value(-first);
      const out = rest.reduce(
        (total, n) =>
          node.op === '+'
            ? total + n
            : node.op === '-'
              ? total - n
              : node.op === '*'
                ? total * n
                : node.op === '/'
                  ? total / n
                  : total % n,
        first,
      );
      return Number.isFinite(out) ? value(out) : cannot('a division by zero');
    }

    case 'helper': {
      const [first, second] = node.args;
      if (node.name === 'isFinite') {
        // `isFinite(Number(x))` asks about x: of an empty box it cannot be said (S9-Ha).
        const asked = first?.kind === 'helper' && first.name === 'Number' ? first.args[0] : first;
        if (!asked) return cannot('isFinite with nothing to work on');
        const part = walk(asked, scope, notes);
        if (!part.ok) return part;
        if (isEmpty(part.value)) return cannot(notes.lastEmpty ?? 'the number is empty');
        const n = asNumber(part.value);
        return value(n !== null && Number.isFinite(n));
      }
      if (node.name === 'calcBMI') {
        if (!first || !second) return cannot('calcBMI needs a height and a weight');
        // Height first; the first empty input is the one named (meanings 4.2, C13).
        const height = walk(first, scope, notes);
        if (!height.ok) return height;
        if (isEmpty(height.value)) return value(null);
        const weight = walk(second, scope, notes);
        if (!weight.ok) return weight;
        if (isEmpty(weight.value)) return value(null);
        if (typeof height.value !== 'number' || typeof weight.value !== 'number')
          return cannot('height and weight must be numbers');
        const bmi = bodyMassIndex(height.value, weight.value);
        if (bmi.ok) return value(bmi.value);
        notes.lastEmpty = 'height and weight must be above 0';
        return value(null);
      }
      if (ZSCORE_HELPERS.includes(node.name))
        return growthZscore(node.name, node.args, scope, notes);
      if (!first) return cannot(`${node.name} with nothing to work on`);
      const given = walk(first, scope, notes);
      if (!given.ok) return given;
      if (node.name === 'isEmpty' || node.name === '_.isEmpty') return value(isEmpty(given.value));
      if (node.name === 'calcEDD') {
        const day = asDay(given.value);
        return value(day === null ? null : dayText(daysAfter(day, PREGNANCY_DAYS)));
      }
      if (node.name === 'isDateBefore') {
        if (!second) return cannot('isDateBefore with nothing to compare with');
        const other = walk(second, scope, notes);
        if (!other.ok) return other;
        const [first, last] = [asDay(given.value), asDay(other.value)];
        return value(first !== null && last !== null && dayText(first) < dayText(last));
      }
      if (node.name === 'String') return value(isEmpty(given.value) ? null : String(given.value));
      if (['parseInt', 'Math.round', 'Math.floor'].includes(node.name)) {
        const n = asNumber(given.value);
        if (n === null) return value(null);
        return value(
          node.name === 'parseInt'
            ? Math.trunc(n) + 0
            : node.name === 'Math.round'
              ? Math.round(n)
              : Math.floor(n),
        );
      }
      if (node.name === 'arrayContains' || node.name === 'arrayContainsAny') {
        if (!second) return cannot(`${node.name} with nothing to look for`);
        const other = walk(second, scope, notes);
        if (!other.ok) return other;
        const lower = (held: Held): string[] => listOf(held).map((item) => item.toLowerCase());
        const held = lower(given.value);
        const wanted = lower(other.value);
        const found = (item: string): boolean => held.includes(item);
        return value(
          wanted.length > 0 &&
            (node.name === 'arrayContains' ? wanted.every(found) : wanted.some(found)),
        );
      }
      if (node.name === 'calcBSA' || node.name === 'calcGravida') {
        const other = second ? walk(second, scope, notes) : value(null);
        if (!other.ok) return other;
        const sum = node.name === 'calcBSA' ? bodySurfaceArea : gravida;
        return value(sum(asNumber(given.value), asNumber(other.value)));
      }
      if (!['Number', 'parseFloat', 'isNaN'].includes(node.name))
        return notBuilt(`the helper ${node.name}`);
      if (node.name === 'isNaN') return value(asNumber(given.value) === null);
      const number = asNumber(given.value);
      if (number === null && !isEmpty(given.value)) notes.lastEmpty = 'a text is not a number';
      return value(number);
    }

    default:
      return notBuilt('a rule of a kind the engine does not know');
  }
}

/** Why a rule gave nothing, by the name in the rule. */
export type Why =
  | { kind: 'empty'; name: string }
  | { kind: 'divisionByZero' }
  | { kind: 'outsideTable' }
  | { kind: 'other' };

/** The outcome with what the walk noted. For `workOut`; not part of the stated interface. */
export function evaluateRuleNoting(
  tree: RuleNode,
  scope: Scope,
): { outcome: Outcome; met: string[]; cause?: Why } {
  const notes: Notes = { met: new Set() };
  const part = walk(tree, scope, notes);
  const met = [...notes.met].sort();
  const causeOf = (because: string): Why => {
    if (because === 'a division by zero') return { kind: 'divisionByZero' };
    if (notes.cause?.because !== because) return { kind: 'other' };
    return 'name' in notes.cause
      ? { kind: 'empty', name: notes.cause.name }
      : { kind: 'outsideTable' };
  };
  if (!part.ok)
    return {
      outcome: { kind: 'cannotBeSaid', because: part.because },
      met,
      cause: causeOf(part.because),
    };
  if (isEmpty(part.value)) {
    const because = notes.lastEmpty ?? 'the rule gives no value for these answers';
    return { outcome: { kind: 'value', value: null, because }, met, cause: causeOf(because) };
  }
  return { outcome: { kind: 'value', value: part.value as Value | boolean }, met };
}

/**
 * Works a typed tree out over a scope. It never throws. An empty result carries `because`,
 * naming the empty input where one was read.
 */
export function evaluateRule(tree: RuleNode, scope: Scope): Outcome {
  return evaluateRuleNoting(tree, scope).outcome;
}
