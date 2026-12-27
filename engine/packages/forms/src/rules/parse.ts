// Part C, step 1: a rule's text to a tree of the closed kinds. Only this file knows jsep.
// The text is parsed and lowered; nothing is ever executed.
import jsepDefault from 'jsep';
import jsepNew from '@jsep-plugin/new';
import jsepRegex from '@jsep-plugin/regex';
import jsepArrow from '@jsep-plugin/arrow';
import jsepObject from '@jsep-plugin/object';
import type { ComparisonOp, PatientFact, RuleNode } from '../model/model.js';
import { DATE_METHODS, PATIENT_FACTS } from '../model/model.js';
import { parsePattern } from './pattern.js';
import { HELPERS, NAMES_OUTSIDE, TABLE_NAMES, type HelperRow } from './vocabulary.js';

const jsep = jsepDefault;
jsep.plugins.register(jsepNew, jsepRegex, jsepArrow, jsepObject);
jsep.addUnaryOp('typeof');

export type ParseResult =
  | { ok: true; tree: RuleNode }
  /** H3: does not parse. H4: lowers to no kind on the list. notBuilt: on the list, not in the slice. */
  | { ok: false; cause: 'H3' | 'H4' | 'notBuilt'; reason: string };

class Refused extends Error {
  why: 'H4' | 'notBuilt';
  constructor(why: 'H4' | 'notBuilt', reason: string) {
    super(reason);
    this.why = why;
  }
}

interface Raw {
  type: string;
  [key: string]: unknown;
}

const COMPARISONS = ['===', '!==', '<', '<=', '>', '>=', '==', '!='];
const ARITHMETIC = ['+', '-', '*', '/', '%'];

/** Parses a rule's text and lowers it. An empty text is not given to this function (P2 is the reader's). */
/** Helpers this one reading allows besides the vocabulary's own. */
let allowed: readonly HelperRow[] = [];

export function parseRule(text: string, more: readonly HelperRow[] = []): ParseResult {
  allowed = more;
  let raw: Raw;
  try {
    raw = jsep(text);
  } catch (error) {
    return {
      ok: false,
      cause: 'H3',
      reason: error instanceof Error ? error.message : 'does not parse',
    };
  }
  try {
    return { ok: true, tree: lower(raw) };
  } catch (error) {
    if (error instanceof Refused) return { ok: false, cause: error.why, reason: error.message };
    throw error;
  }
}

/** A typed lookup: this visit's newest note of one encounter type, and its answer to one concept. */
export interface NoteLookup {
  encounterType: string;
  concept: string;
}

/**
 * The one rule that reaches outside the form (sprint 9, Q4), told by its shape: "if the visit has
 * notes, the latest note of type T, if it is one of this visit's: its answer, not struck out, to
 * concept C; otherwise nothing". The text must be that shape whole, with the names of its three
 * arrow parameters free and T and C written out. Anything else is null, and is lowered as any
 * other rule, where its names hold it (H4). Nothing of the text is run.
 */
export function parseNoteLookup(text: string): NoteLookup | null {
  let raw: Raw;
  try {
    raw = jsep(text);
  } catch {
    return null;
  }
  const written = canonical(raw, new Map());
  if (written === null) return null;
  const match = NOTE_LOOKUP.exec(written);
  if (!match) return null;
  const [, encounterType, concept] = match;
  return encounterType && concept ? { encounterType, concept } : null;
}

const NOTE_LOOKUP = new RegExp(
  '^' +
    [
      '((visit.encounters && visit.encounters.length) ? ',
      "api.getPreviousEncounter(patient.id, 'TEXT').then(($1) => ",
      '(($1 && visit.encounters.some(($2) => ($2.uuid === $1.uuid))) ? ',
      "$1.obs.find(($2) => (!$2.voided && ($2.concept.uuid === 'TEXT'))) : null)) : null)",
    ]
      .join('')
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      .replaceAll('TEXT', '([0-9A-Za-z-]+)') +
    '$',
);

/** A rule's tree written one way, its arrow parameters numbered by how deep they stand; null for anything not in the shape's parts. */
function canonical(node: Raw, names: Map<string, string>): string | null {
  const all = (nodes: Raw[]): string[] | null => {
    const out = nodes.map((each) => canonical(each, names));
    return out.every((each): each is string => each !== null) ? out : null;
  };
  switch (node.type) {
    case 'Identifier': {
      const name = node['name'] as string;
      return name.startsWith('$') ? null : (names.get(name) ?? name);
    }
    case 'Literal':
      return node['value'] === null
        ? 'null'
        : typeof node['value'] === 'string' && !node['value'].includes("'")
          ? `'${node['value']}'`
          : null;
    case 'MemberExpression': {
      if (node['computed'] !== false) return null;
      const object = canonical(node['object'] as Raw, names);
      const property = node['property'] as Raw;
      return object !== null && property.type === 'Identifier'
        ? `${object}.${property['name'] as string}`
        : null;
    }
    case 'UnaryExpression': {
      const argument = canonical(node['argument'] as Raw, names);
      return node['operator'] === '!' && argument !== null ? `!${argument}` : null;
    }
    case 'BinaryExpression': {
      const operator = node['operator'] as string;
      const sides = all([node['left'] as Raw, node['right'] as Raw]);
      return (operator === '&&' || operator === '===') && sides
        ? `(${sides[0] ?? ''} ${operator} ${sides[1] ?? ''})`
        : null;
    }
    case 'ConditionalExpression': {
      const parts = all([node['test'] as Raw, node['consequent'] as Raw, node['alternate'] as Raw]);
      return parts ? `(${parts[0] ?? ''} ? ${parts[1] ?? ''} : ${parts[2] ?? ''})` : null;
    }
    case 'CallExpression': {
      const callee = canonical(node['callee'] as Raw, names);
      const args = all(node['arguments'] as Raw[]);
      return callee !== null && args ? `${callee}(${args.join(', ')})` : null;
    }
    case 'ArrowFunctionExpression': {
      const params = (node['params'] as Raw[] | null) ?? [];
      const only = params[0];
      if (params.length !== 1 || only?.type !== 'Identifier') return null;
      const name = only['name'] as string;
      if (names.has(name)) return null;
      const inner = new Map(names);
      inner.set(name, `$${String(names.size + 1)}`);
      const body = canonical(node['body'] as Raw, inner);
      return body === null ? null : `(${inner.get(name) ?? ''}) => ${body}`;
    }
    default:
      return null;
  }
}

function calleeName(node: Raw): string | null {
  if (node.type === 'Identifier') return node['name'] as string;
  if (node.type === 'MemberExpression' && node['computed'] === false) {
    const left = calleeName(node['object'] as Raw);
    const right = calleeName(node['property'] as Raw);
    return left !== null && right !== null ? `${left}.${right}` : null;
  }
  return null;
}

function textArgument(node: Raw | undefined): string | null {
  return node && node.type === 'Literal' && typeof node['value'] === 'string'
    ? node['value']
    : null;
}

function lower(node: Raw): RuleNode {
  switch (node.type) {
    case 'Literal': {
      const value = node['value'];
      if (
        typeof value === 'number' ||
        typeof value === 'string' ||
        typeof value === 'boolean' ||
        value === null
      ) {
        return { kind: 'value', value };
      }
      throw new Refused('H4', 'a pattern written out is on the list only with `.test`');
    }
    case 'Identifier': {
      const name = node['name'] as string;
      if (name === 'undefined') return { kind: 'value', value: null };
      if (name === 'myValue') return { kind: 'questionValue', name, part: 'myValue' };
      if ((PATIENT_FACTS as readonly string[]).includes(name))
        return { kind: 'patientFact', name: name as PatientFact };
      if (name === 'histValue') return { kind: 'lastVisitPart', part: 'histValue' };
      if (NAMES_OUTSIDE.includes(name) || name === 'HD' || TABLE_NAMES.includes(name)) {
        throw new Refused('H4', `the name \`${name}\` is outside the vocabulary`);
      }
      if (name.startsWith('date_'))
        return { kind: 'questionValue', name: name.slice(5), part: 'date' };
      return { kind: 'questionValue', name, part: 'answer' };
    }
    case 'UnaryExpression': {
      const operator = node['operator'] as string;
      const argument = lower(node['argument'] as Raw);
      if (operator === '!') return { kind: 'logic', op: 'not', parts: [argument] };
      if (operator === '-') return { kind: 'arithmetic', op: 'negate', parts: [argument] };
      if (operator === 'typeof') {
        if (!fromLastVisit(argument))
          throw new Refused('H4', '`typeof` is on the list for a last-visit value only');
        return { kind: 'lastVisitPart', part: 'typeof', of: argument };
      }
      throw new Refused('H4', `the operator \`${operator}\` is not on the list of rule kinds`);
    }
    case 'BinaryExpression': {
      const operator = node['operator'] as string;
      const left = lower(node['left'] as Raw);
      const right = lower(node['right'] as Raw);
      if (operator === '&&') return { kind: 'logic', op: 'and', parts: [left, right] };
      if (operator === '||') return { kind: 'logic', op: 'or', parts: [left, right] };
      if (COMPARISONS.includes(operator))
        return { kind: 'comparison', op: operator as ComparisonOp, left, right };
      if (ARITHMETIC.includes(operator)) {
        return {
          kind: 'arithmetic',
          op: operator as '+' | '-' | '*' | '/' | '%',
          parts: [left, right],
        };
      }
      throw new Refused('H4', `the operator \`${operator}\` is not on the list of rule kinds`);
    }
    case 'ConditionalExpression':
      return {
        kind: 'ifThenElse',
        test: lower(node['test'] as Raw),
        then: lower(node['consequent'] as Raw),
        else: lower(node['alternate'] as Raw),
      };
    case 'ArrayExpression':
      return { kind: 'list', items: (node['elements'] as Raw[]).map(lower) };
    case 'CallExpression': {
      const callee = node['callee'] as Raw;
      const args = node['arguments'] as Raw[];
      const date = dateChain(node);
      if (date) return date;
      // The last visit's value: HD.getObject('prevEnc').getValue('<concept>').
      if (
        callee.type === 'MemberExpression' &&
        calleeName(callee['property'] as Raw) === 'getValue'
      ) {
        const inner = callee['object'] as Raw;
        const isLookup =
          inner.type === 'CallExpression' &&
          calleeName(inner['callee'] as Raw) === 'HD.getObject' &&
          textArgument((inner['arguments'] as Raw[])[0]) === 'prevEnc';
        const concept = textArgument(args[0]);
        if (isLookup && concept !== null && args.length === 1) {
          // "group.member": the member's value inside a group of that concept (shape C).
          const dot = concept.indexOf('.');
          if (dot > 0 && dot === concept.lastIndexOf('.') && dot < concept.length - 1)
            return {
              kind: 'lastVisit',
              concept: concept.slice(dot + 1),
              group: concept.slice(0, dot),
            };
          return { kind: 'lastVisit', concept };
        }
        // Two values written out: the second is read as a place in a list of visits and is never
        // one, so nothing is ever found (shape D). Read, inert, and reported.
        if (isLookup && concept !== null && args.length === 2 && textArgument(args[1]) !== null)
          return { kind: 'lastVisit', concept, inert: true };
        if (isLookup)
          throw new Refused('H4', 'a last-visit lookup must name exactly one concept, written out');
      }
      const name = calleeName(callee);
      if (name !== null && [...HELPERS, ...allowed].some((row) => row.name === name)) {
        // A z-score helper may name the host's table first; the helper already says which table.
        const first = args[0];
        const named = first?.type === 'Identifier' && TABLE_NAMES.includes(first['name'] as string);
        return { kind: 'helper', name, args: (named ? args.slice(1) : args).map(lower) };
      }
      if (name === 'Array.isArray' && args.length === 1)
        return { kind: 'lastVisitPart', part: 'isArray', of: lower(args[0] as Raw) };
      if (callee.type === 'MemberExpression' && callee['computed'] === false) {
        const method = calleeName(callee['property'] as Raw);
        const object = callee['object'] as Raw;
        if ((method === 'indexOf' || method === 'includes') && args.length === 1)
          return {
            kind: 'listTest',
            test: method,
            of: lower(object),
            arg: lower(args[0] as Raw),
          };
        if (method === 'some' && args.length === 1 && calleeName(object) === 'identifiers') {
          const uuid = identifierTest(args[0] as Raw);
          if (uuid !== null)
            return { kind: 'listTest', test: 'identifierTypeIs', of: lower(object), uuid };
          throw new Refused('H4', 'an arrow function that is not a named test');
        }
        const regex =
          object.type === 'Literal' && object['value'] instanceof RegExp
            ? object['value']
            : undefined;
        if (method === 'test' && regex && args.length === 1) {
          const read = parsePattern(regex.source, regex.flags);
          if (!read.ok)
            throw new Refused(
              'H4',
              `the part \`${read.part}\` of its pattern is not on the closed list`,
            );
          return {
            kind: 'patternTest',
            pattern: regex.source,
            flags: regex.flags,
            of: lower(args[0] as Raw),
          };
        }
      }
      throw new Refused('H4', `\`${name ?? 'this call'}(…)\` is not a helper in the vocabulary`);
    }
    case 'NewExpression': {
      const date = dateChain(node);
      if (date) return date;
      throw new Refused('H4', '`new` is on the list for `new moment(x)` only');
    }
    case 'MemberExpression': {
      // `visitType.uuid` is `visitTypeUuid` (shape E); any other field of the kind of visit is held.
      if (
        node['computed'] === false &&
        calleeName(node['object'] as Raw) === 'visitType' &&
        calleeName(node['property'] as Raw) === 'uuid'
      )
        return { kind: 'patientFact', name: 'visitTypeUuid' };
      const object = lower(node['object'] as Raw);
      const property = node['property'] as Raw;
      if (node['computed'] === true) {
        const index = property.type === 'Literal' ? property['value'] : undefined;
        if (typeof index === 'number' && fromLastVisit(object))
          return { kind: 'lastVisitPart', part: 'item', of: object, index };
        throw new Refused('H4', 'an item of a list is on the list for a last-visit value only');
      }
      const name = property.type === 'Identifier' ? (property['name'] as string) : null;
      if (name === 'length') return { kind: 'listTest', test: 'length', of: object };
      if (name !== null && fromLastVisit(object))
        return { kind: 'lastVisitPart', part: 'field', of: object, name };
      throw new Refused('H4', 'a field of a value is on the list for a last-visit value only');
    }
    case 'ObjectExpression':
      throw new Refused('H4', 'a record written out by hand is not on the list of rule kinds');
    case 'ArrowFunctionExpression':
      throw new Refused('H4', 'an arrow function is lowered only as a named test (kind 14)');
    default:
      throw new Refused('H4', `\`${node.type}\` is not on the list of rule kinds`);
  }
}

/** A last-visit value, or a part of one (kind 13 is on the list for these only). */
function fromLastVisit(node: RuleNode): boolean {
  return (
    node.kind === 'lastVisit' ||
    (node.kind === 'lastVisitPart' &&
      (node.part === 'histValue' || node.part === 'field' || node.part === 'item'))
  );
}

/** `moment(x)`, `new moment(x)` or `dayjs(x)`, then the listed methods in a chain (kind 11); null if it is not one. */
function dateChain(node: Raw): RuleNode | null {
  const callee = node['callee'] as Raw | undefined;
  if (!callee) return null;
  const args = node['arguments'] as Raw[];
  if (
    (node.type === 'CallExpression' || node.type === 'NewExpression') &&
    callee.type === 'Identifier' &&
    (callee['name'] === 'moment' || callee['name'] === 'dayjs')
  ) {
    if (args.length > 1)
      throw new Refused(
        'H4',
        `\`${callee['name'] as string}\` is on the list with at most one value`,
      );
    return {
      kind: 'dateOperation',
      library: callee['name'] === 'dayjs' ? 'dayjs' : 'moment',
      start: args[0] ? lower(args[0]) : null,
      calls: [],
    };
  }
  if (
    node.type === 'CallExpression' &&
    callee.type === 'MemberExpression' &&
    callee['computed'] === false
  ) {
    const method = calleeName(callee['property'] as Raw);
    const base = dateChain(callee['object'] as Raw);
    if (base && base.kind === 'dateOperation') {
      if (method === null || !(DATE_METHODS as readonly string[]).includes(method))
        throw new Refused('H4', `the date method \`${method ?? '?'}\` is not on the list`);
      base.calls.push({
        method: method as (typeof DATE_METHODS)[number],
        args: args.map(lower),
      });
      return base;
    }
  }
  return null;
}

/** `(id) => id.identifierType?.uuid === '<uuid>'`, the one named test over identifiers: its uuid, else null. */
function identifierTest(arrow: Raw): string | null {
  if (arrow.type !== 'ArrowFunctionExpression') return null;
  const params = arrow['params'] as Raw[];
  const body = arrow['body'] as Raw;
  if (params.length !== 1 || params[0]?.type !== 'Identifier') return null;
  if (body.type !== 'BinaryExpression' || body['operator'] !== '===') return null;
  const left = body['left'] as Raw;
  const uuid = textArgument(body['right'] as Raw);
  if (uuid === null || left.type !== 'MemberExpression') return null;
  const inner = left['object'] as Raw;
  if (calleeName(left['property'] as Raw) !== 'uuid') return null;
  if (
    inner.type !== 'MemberExpression' ||
    calleeName(inner['property'] as Raw) !== 'identifierType'
  )
    return null;
  const base = inner['object'] as Raw;
  return base.type === 'Identifier' && base['name'] === params[0]['name'] ? uuid : null;
}
