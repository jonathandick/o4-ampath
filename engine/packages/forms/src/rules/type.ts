// Part C, step 2: every part of a rule's tree is given its type, from the form's questions and
// the dictionary. There is no path that accepts a part without a type: what cannot be typed is
// a finding (held for type, H5, and the others below), never waved through.
import type {
  DateMethod,
  Dictionary,
  DictionaryConcept,
  HeldCause,
  ReportedCause,
  RuleNode,
  RuleSite,
  ValueType,
} from '../model/model.js';
import { isDay } from './evaluate.js';
import { HELPERS, type HelperRow } from './vocabulary.js';

export interface TypeFinding {
  cause: HeldCause | ReportedCause;
  what: string;
  /** The rule can never give its question anything: read, reported, never worked out. */
  inert?: true;
}

/** What the type step needs to know about the rule's place. */
export interface TypeContext {
  /** Helpers this form's key table allows besides the vocabulary's own. */
  moreHelpers?: readonly HelperRow[];
  site: RuleSite;
  /** The type of "my value" at this site (the amendment's rule-site table); null where there is none. */
  myValueType: ValueType | null;
  /** For R6 and R13: the type of the question the result goes into, and its answers if it is coded. */
  resultType?: ValueType;
  /** The result is for an answer's own date, not the answer. */
  resultForDatePart?: boolean;
  resultAnswers?: readonly string[];
  /** Every question of the form by id as written: its answer's type. */
  questionTypes: ReadonlyMap<string, ValueType>;
  dictionary: Dictionary;
  /** True for R13's condition (`historicalPrepopulateCondition`): a yes or no, not a value. */
  isCondition?: boolean;
  /** The ids of questions that have a date part (`date_<id>` names it). Without it no name reaches a date part. */
  dateParts?: ReadonlySet<string>;
  /** The ids of the questions that ask a time of day: two times are ordered by the clock (S9-Fe). */
  timeQuestions?: ReadonlySet<string>;
  /** "My value" at this site is a time of day. */
  myValueIsTime?: boolean;
  /** For R13: the type of the last visit's value of the question's own concept (what `histValue` is). */
  histValueType?: ValueType;
}

export interface TypeResult {
  /** The same tree with `types` on every node, and kind 6 in place of a tick-box comparison. */
  tree: RuleNode;
  findings: TypeFinding[];
  /** Kind 6 nodes in this rule. */
  tickBoxComparisons: number;
}

const DATATYPES: Record<string, ValueType> = {
  Numeric: 'number',
  Coded: 'coded',
  Text: 'text',
  Date: 'date',
  Datetime: 'date',
  Boolean: 'yesNo',
};

const DATE_RESULT: Record<DateMethod, ValueType> = {
  isBefore: 'yesNo',
  isAfter: 'yesNo',
  isSame: 'yesNo',
  isValid: 'yesNo',
  diff: 'number',
  format: 'text',
  add: 'date',
  subtract: 'date',
  startOf: 'date',
  toDate: 'date',
};

/** The fields of a last-visit value that rules read, and their types (the others have no row). */
const FIELD_TYPES: Record<string, ValueType> = {
  valueDate: 'date',
  uuid: 'text',
  display: 'text',
  name: 'text',
};

function isLastVisitTree(node: RuleNode): boolean {
  return (
    node.kind === 'lastVisit' ||
    (node.kind === 'lastVisitPart' && node.part !== 'typeof' && node.part !== 'isArray')
  );
}

const PATIENT_FACT_TYPES: Record<string, ValueType[]> = {
  age: ['number'],
  sex: ['text'],
  birthdate: ['date'],
  encDate: ['date'],
  visitTypeUuid: ['text', 'empty'],
  visitType: ['text', 'empty'],
  identifiers: ['rows'],
};

const lowerCased: WeakMap<Dictionary, Map<string, DictionaryConcept>> = new WeakMap();

/** A concept by its id, without regard to case (meanings 4.11). */
export function findConcept(dictionary: Dictionary, id: string): DictionaryConcept | undefined {
  let index = lowerCased.get(dictionary);
  if (!index) {
    index = new Map(
      Object.entries(dictionary.concepts).map(([key, value]) => [key.toLowerCase(), value]),
    );
    lowerCased.set(dictionary, index);
  }
  return index.get(id.toLowerCase());
}

function union(...sets: (readonly ValueType[])[]): ValueType[] {
  return [...new Set(sets.flat())].sort();
}
function filled(types: readonly ValueType[]): ValueType[] {
  return types.filter((type) => type !== 'empty');
}
function words(types: readonly ValueType[]): string {
  return types.join(' or ');
}

/** Types a rule's tree for its site. */
export function typeRule(tree: RuleNode, context: TypeContext): TypeResult {
  const findings: TypeFinding[] = [];
  let tickBoxComparisons = 0;
  let lengthOfNumber = false;
  const held = (what: string): void => void findings.push({ cause: 'H5', what });
  const yesNoSite =
    context.isCondition === true || (context.site !== 'R6' && context.site !== 'R13');

  // `asYesNo`: this part is used as a yes or no (meanings 4.10), not for its value.
  function visit(node: RuleNode, asYesNo: boolean): RuleNode {
    switch (node.kind) {
      case 'value': {
        const value = node.value;
        const type: ValueType =
          value === null || value === ''
            ? 'empty'
            : typeof value === 'number'
              ? 'number'
              : typeof value === 'boolean'
                ? 'yesNo'
                : 'text';
        return { ...node, types: [type] };
      }
      case 'list': {
        const items = node.items.map((item) => visit(item, false));
        return { ...node, items, types: ['codedList'] };
      }
      case 'questionValue': {
        if (node.part === 'myValue') {
          if (context.site === 'R13') {
            findings.push({
              cause: 'P6',
              what: 'names `myValue`, which is always empty in a fill from the last visit',
            });
            return { ...node, types: ['empty'] };
          }
          if (context.myValueType === null) {
            held(`names \`myValue\`, and there is no "my value" at site ${context.site}`);
            return { ...node, types: ['empty'] };
          }
          return { ...node, types: union([context.myValueType], ['empty']) };
        }
        if (node.part === 'date') {
          if (context.dateParts?.has(node.name)) return { ...node, types: ['date', 'empty'] };
          findings.push({
            cause: 'P1',
            what: `names \`date_${node.name}\`, the date part of a question, and no question here has one`,
          });
          return { ...node, types: ['empty'] };
        }
        const type = context.questionTypes.get(node.name);
        if (type === undefined) {
          findings.push({
            cause: 'P1',
            what: `names \`${node.name}\`, and no question in the form has that id`,
          });
          return { ...node, types: ['empty'] };
        }
        return { ...node, types: union([type], ['empty']) };
      }
      case 'patientFact':
        return { ...node, types: PATIENT_FACT_TYPES[node.name] ?? ['empty'] };
      case 'comparison': {
        let left = visit(node.left, false);
        let right = visit(node.right, false);
        // A number compared for equality with a number written as a text is compared as that number.
        if (['===', '!==', '==', '!='].includes(node.op)) {
          const asNumber = (text: RuleNode, other: RuleNode): RuleNode => {
            if (text.kind !== 'value' || typeof text.value !== 'string') return text;
            const others = filled(other.types ?? []);
            if (others.length !== 1 || others[0] !== 'number') return text;
            if (!/^-?\d+(\.\d+)?$/.test(text.value)) return text;
            findings.push({
              cause: 'P4',
              what: `compares a number with the text "${text.value}": read as that number`,
            });
            return { kind: 'value', value: Number(text.value), types: ['number'] };
          };
          right = asNumber(right, left);
          left = asNumber(left, right);
        }
        const a = filled(left.types ?? []);
        const b = filled(right.types ?? []);
        // `==` and `!=` are `===` and `!==` where both sides are of one type (table 3b).
        const loose = node.op === '==' || node.op === '!=';
        const equality = loose || node.op === '===' || node.op === '!==';
        if (
          !loose &&
          equality &&
          a.length === 1 &&
          a[0] === 'codedList' &&
          right.kind === 'value' &&
          b[0] === 'text'
        ) {
          // Kind 6: a tick-box list compared with one answer reads "the list holds that answer".
          tickBoxComparisons += 1;
          findings.push({
            cause: 'P10',
            what: `compares a tick-box list with one answer by \`${node.op}\`: read as "the list ${node.op === '===' ? 'holds' : 'does not hold'} that answer". Differs from today, where it is never true`,
          });
          return {
            kind: 'tickBoxHolds',
            negated: node.op === '!==',
            list: left,
            answer: right,
            types: ['yesNo'],
          };
        } else {
          const isTime = (side: RuleNode): boolean =>
            side.kind === 'questionValue' &&
            (side.part === 'myValue'
              ? context.myValueIsTime === true
              : side.part === 'answer' && context.timeQuestions?.has(side.name) === true);
          const times = isTime(left) && isTime(right);
          for (const x of a) {
            for (const y of b) {
              const same =
                x === y &&
                (equality
                  ? x !== 'rows' && x !== 'record' && x !== 'codedList'
                  : x === 'number' || x === 'date' || (times && x === 'text'));
              // A coded answer against a text written out is a concept against a concept id.
              const codedText =
                equality && ((x === 'coded' && y === 'text') || (x === 'text' && y === 'coded'));
              if (!same && !codedText)
                held(
                  `uses \`${node.op}\`, which has no row in the meaning tables for ${x} against ${y}`,
                );
            }
          }
        }
        return { ...node, left, right, types: ['yesNo'] };
      }
      case 'tickBoxHolds':
        // Only this step makes kind 6; a tree that already has one is typed again as it stands.
        return {
          ...node,
          list: visit(node.list, false),
          answer: visit(node.answer, false),
          types: ['yesNo'],
        };
      case 'logic': {
        if (node.op === 'not')
          return { ...node, parts: node.parts.map((part) => visit(part, true)), types: ['yesNo'] };
        if (asYesNo)
          return { ...node, parts: node.parts.map((part) => visit(part, true)), types: ['yesNo'] };
        // Used for its value. `a && b` has a row (4.18): "if a is filled, b, else empty". `a || b` has none.
        // `a || b` for its value (table 3b): a, or b where a is empty.
        const or = node.op === 'or';
        const [first, second] = [
          visit(node.parts[0] as RuleNode, !or),
          visit(node.parts[1] as RuleNode, false),
        ];
        return {
          ...node,
          parts: [first, second],
          forValue: true,
          types: or
            ? union(first.types ?? [], second.types ?? [])
            : union(second.types ?? [], ['empty']),
        };
      }
      case 'ifThenElse': {
        const test = visit(node.test, true);
        const then = visit(node.then, asYesNo);
        const otherwise = visit(node.else, asYesNo);
        return {
          ...node,
          test,
          then,
          else: otherwise,
          types: union(then.types ?? [], otherwise.types ?? []),
        };
      }
      case 'arithmetic': {
        const parts = node.parts.map((part) => visit(part, false));
        let mayBeEmpty = false;
        for (const part of parts) {
          for (const type of part.types ?? []) {
            if (type === 'empty') mayBeEmpty = true;
            else if (type !== 'number')
              held(
                `does arithmetic (\`${node.op}\`) on ${type}, which has no row in the meaning tables`,
              );
          }
        }
        return { ...node, parts, types: mayBeEmpty ? ['empty', 'number'] : ['number'] };
      }
      case 'helper': {
        const row = [...HELPERS, ...(context.moreHelpers ?? [])].find(
          (helper) => helper.name === node.name,
        );
        const args = node.args.map((arg) => visit(arg, false));
        if (!row) {
          findings.push({
            cause: 'H4',
            what: `calls \`${node.name}\`, which is not a helper in the vocabulary`,
          });
          return { ...node, args, types: ['empty'] };
        }
        if (args.length !== row.takes.length)
          held(
            `gives \`${node.name}\` ${String(args.length)} value(s), and it takes ${String(row.takes.length)}`,
          );
        args.forEach((arg, index) => {
          const takes = row.takes[index];
          for (const type of arg.types ?? []) {
            if (takes && !takes.includes(type))
              held(
                `gives \`${node.name}\` ${type} as its value ${String(index + 1)}, which has no row in the meaning tables`,
              );
          }
        });
        const day = node.name === 'isDateBefore' ? node.args[1] : undefined;
        if (day?.kind === 'value' && typeof day.value === 'string' && !isDay(day.value))
          held(
            `gives \`isDateBefore\` the text "${day.value}", which is not a date written year-month-day`,
          );
        return { ...node, args, types: [...row.gives] };
      }
      case 'lastVisit': {
        if (node.inert) {
          findings.push({
            cause: 'P7',
            what: `asks for the last visit's value of concept ${node.concept} with a second value, so the lookup can never find a value`,
          });
          return { ...node, types: ['empty'] };
        }
        if (node.group !== undefined && !findConcept(context.dictionary, node.group)) {
          findings.push({
            cause: 'H10',
            what: `asks for the last visit's value inside a group of concept ${node.group}, which the dictionary file does not have`,
          });
          return { ...node, types: ['empty'] };
        }
        const concept = findConcept(context.dictionary, node.concept);
        if (!concept) {
          findings.push({
            cause: 'H10',
            what: `asks for the last visit's value of concept ${node.concept}, which the dictionary file does not have`,
          });
          return { ...node, types: ['empty'] };
        }
        const type = concept.datatype === undefined ? undefined : DATATYPES[concept.datatype];
        // A concept typed "N/A" is a group: its lookup may be tested for empty and nothing else
        // (shape B). Any other use meets `record` where the tables have no row, and is held.
        if (concept.datatype === 'N/A' && node.group === undefined)
          return { ...node, types: ['empty', 'record'] };
        if (type === undefined) {
          held(
            `asks for the last visit's value of concept ${node.concept}, whose datatype "${concept.datatype ?? 'none'}" has no row in the meaning tables`,
          );
          return { ...node, types: ['empty'] };
        }
        return { ...node, types: union([type], ['empty']) };
      }
      case 'dateOperation': {
        const start = node.start ? visit(node.start, false) : null;
        for (const type of start?.types ?? []) {
          if (!['date', 'text', 'number', 'empty'].includes(type))
            held(`makes a date from ${type}, which has no row in the meaning tables`);
        }
        let current: ValueType = 'date';
        const calls = node.calls.map((call) => {
          const args = call.args.map((arg) => visit(arg, false));
          if (current !== 'date')
            held(`calls \`${call.method}\` on ${current}, which has no row in the meaning tables`);
          current = DATE_RESULT[call.method];
          return { ...call, args };
        });
        return { ...node, start, calls, types: [current] };
      }
      case 'lastVisitPart': {
        if (node.part === 'histValue') {
          if (context.histValueType === undefined) {
            findings.push({
              cause: 'H4',
              what: 'names `histValue`, which is on the list in a last-visit condition only',
            });
            return { ...node, types: ['empty'] };
          }
          return { ...node, types: union([context.histValueType], ['empty']) };
        }
        const of = visit(node.of as RuleNode, false);
        const typed = { ...node, of };
        if (node.part === 'typeof') return { ...typed, types: ['text'] };
        if (node.part === 'isArray') {
          if (of.kind === 'questionValue') {
            // The question's kind is known when the form is loaded: a fixed part, folded.
            const known = filled(of.types ?? []);
            if (known.length === 1)
              return { kind: 'value', value: known[0] === 'codedList', types: ['yesNo'] };
          }
          if (!isLastVisitTree(of)) {
            findings.push({
              cause: 'H4',
              what: 'asks whether a value is a list where its kind is not known when the form is loaded',
            });
          }
          return { ...typed, types: ['yesNo'] };
        }
        if (node.part === 'field') {
          const field = FIELD_TYPES[node.name ?? ''];
          if (field === undefined) {
            held(
              `reads the field \`${node.name ?? ''}\` of a last-visit value, which has no row in the meaning tables`,
            );
            return { ...typed, types: ['empty'] };
          }
          return { ...typed, types: union([field], ['empty']) };
        }
        held('reads an item of a last-visit value, which has no row in the meaning tables');
        return { ...typed, types: ['empty'] };
      }
      case 'listTest': {
        const of = visit(node.of, false);
        const arg = node.arg ? visit(node.arg, false) : undefined;
        for (const type of filled(of.types ?? [])) {
          // The length of a number is read, as the count of its characters; one line a rule.
          if (node.test === 'length' && type === 'number') {
            if (!lengthOfNumber)
              findings.push({
                cause: 'P4',
                what: 'asks the length of a number: read as the count of the characters in the number, so a leading zero is not counted, and a minus sign and a decimal point are',
              });
            lengthOfNumber = true;
            continue;
          }
          const wanted =
            node.test === 'identifierTypeIs' ? ['rows'] : ['text', 'codedList', 'rows'];
          if (!wanted.includes(type))
            held(
              `tests a list or text (\`${node.test}\`) on ${type}, which has no row in the meaning tables`,
            );
        }
        return {
          ...node,
          of,
          ...(arg ? { arg } : {}),
          types: [node.test === 'length' || node.test === 'indexOf' ? 'number' : 'yesNo'],
        };
      }
      case 'patternTest': {
        const of = visit(node.of, false);
        for (const type of filled(of.types ?? []))
          if (type !== 'text')
            held(`tests a pattern against ${type}, which has no row in the meaning tables`);
        return { ...node, of, types: ['yesNo'] };
      }
    }
  }

  const typed = visit(tree, yesNoSite);

  if (yesNoSite) {
    const wrong = (typed.types ?? []).filter((type) => type !== 'yesNo');
    if (wrong.length > 0)
      held(`must give a yes or no at site ${context.site}, and may give ${words(wrong)}`);
  } else if (context.resultType !== undefined) {
    checkResult(typed, context, findings);
  }
  return { tree: typed, findings, tickBoxComparisons };
}

/** The parts of a tree that can be its result: the branches of if-then-else and of `a && b` used for its value. */
function resultParts(node: RuleNode): RuleNode[] {
  if (node.kind === 'ifThenElse') return [...resultParts(node.then), ...resultParts(node.else)];
  if (node.kind === 'logic' && node.forValue)
    return node.op === 'and'
      ? resultParts(node.parts[1] as RuleNode)
      : node.parts.flatMap(resultParts);
  return [node];
}

function checkResult(typed: RuleNode, context: TypeContext, findings: TypeFinding[]): void {
  const want = context.resultType as ValueType;
  const answers = (context.resultAnswers ?? []).map((answer) => answer.toLowerCase());
  const outside = new Set<string>();
  for (const part of resultParts(typed)) {
    // A text written out, into a coded question, is a concept's id.
    if (
      want === 'coded' &&
      part.kind === 'value' &&
      typeof part.value === 'string' &&
      part.value !== ''
    ) {
      if (!answers.includes(part.value.toLowerCase())) outside.add(part.value);
      continue;
    }
    // A last visit's one coded answer, into tick-boxes, is a list of that one (table 3b).
    const oneForList = want === 'codedList' && part.kind === 'lastVisit';
    const wrong = (part.types ?? []).filter(
      (type) => type !== want && type !== 'empty' && !(oneForList && type === 'coded'),
    );
    // A last visit's yes or no, into a question whose answers are concepts (shape A): reported,
    // not held. It is offered only when it is one of the question's own answers, so a bare yes
    // or no offers nothing.
    if (
      want === 'coded' &&
      part.kind === 'lastVisit' &&
      wrong.length === 1 &&
      wrong[0] === 'yesNo'
    ) {
      findings.push({
        cause: 'P8',
        what: `may give a yes or no from the last visit, which a question whose answers are concepts cannot hold; a bare yes or no is not offered`,
      });
      continue;
    }
    // A last visit's value that is no date, written for an answer's own date: the old engine hands
    // back the value with the visit's date beside it, and the rule can give the date nothing.
    if (context.resultForDatePart && part.kind === 'lastVisit' && wrong.length > 0) {
      findings.push({
        cause: 'P7',
        what: `gives ${words(wrong)} from the last visit for an answer's own date, which can hold a date only; nothing is offered`,
        inert: true,
      });
      continue;
    }
    if (wrong.length > 0) {
      findings.push({
        cause: 'H5',
        what: `must give ${want} (the question's type) or empty, and may give ${words(wrong)}`,
      });
    }
  }
  if (outside.size > 0) {
    findings.push({
      cause: 'P8',
      what: `may give a concept that is not one of the question's answers: ${[...outside].sort().join(', ')}`,
    });
  }
}
