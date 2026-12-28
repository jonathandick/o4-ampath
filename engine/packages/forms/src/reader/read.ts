// Part A: the reader. Takes a form file as its author wrote it and gives the form model and the
// form's report. Every key met is looked up in the key table; a key nothing claims is a finding.
// The slice reads what triage v1.2 uses; anything else the key table says is acted on is listed
// as "not built", never passed over.
import type {
  SharedName,
  Answer,
  Dictionary,
  Finding,
  FormModel,
  FormReport,
  Holder,
  NotBuilt,
  Page,
  Place,
  Question,
  MoreQuestionKind,
  QuestionKind,
  Rule,
  RuleNode,
  RuleSite,
  SaveWay,
  Section,
  ValueType,
} from '../model/model.js';
import { returnDateUnit } from '@o4/clinical';
import { constantOf, liveNames, rings } from '../rules/fold.js';
import { parseNoteLookup, parseRule } from '../rules/parse.js';
import { findConcept, typeRule } from '../rules/type.js';
import { DATA_SOURCES } from '../rules/vocabulary.js';
import { questionKeys } from '../save/plan.js';
import { DIALECTS, type Dialect } from './o3-key-table.js';
import { misplacedSettings } from './misplaced.js';

export interface ReadResult {
  /** Null when the file is not a form at all (H11). */
  model: FormModel | null;
  /** `dialect`: which of the two tables the file was read through. */
  report: FormReport & { dialect: Dialect['name'] };
}

export interface ReadOptions {
  /** Said by the caller, never guessed from the file. None is AMPATH's. */
  dialect?: string;
}

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
type JsonObject = { [key: string]: Json };

const KIND_TYPES: Record<QuestionKind | MoreQuestionKind, ValueType> = {
  markdown: 'empty',
  toggle: 'coded',
  'fixed-value': 'coded',
  'checkbox-searchable': 'codedList',
  number: 'number',
  decimal: 'number',
  text: 'text',
  textarea: 'text',
  date: 'date',
  datetime: 'date',
  time: 'text',
  select: 'coded',
  radio: 'coded',
  'select-concept-answers': 'coded',
  checkbox: 'codedList',
  multiCheckbox: 'codedList',
  group: 'record',
  repeating: 'rows',
  'ui-select-extended': 'coded',
  'remote-select': 'coded',
  problem: 'coded',
  drug: 'coded',
  file: 'text',
  'workspace-launcher': 'empty',
  'encounter-location': 'coded',
};

const SAVE_WAYS_READ: Record<string, SaveWay> = {
  obs: 'obs',
  obsGroup: 'obsGroup',
  encounterDatetime: 'encounterDatetime',
  encounterProvider: 'encounterProvider',
  encounterLocation: 'encounterLocation',
  control: 'notSaved',
  diagnosis: 'diagnosis',
  testOrder: 'testOrder',
  personAttribute: 'personAttribute',
};

const Q = 'pages.sections.questions';

/** The three rules the project owner is asked about, by form and question (the amendment, part 0b). */
const LOOKS_WRONG: Readonly<Record<string, readonly (readonly [string, string])[]>> = {
  'POC Adult Return Visit Form v2.1': [
    ['delDate', 'the message on the expected date of delivery'],
    ['cragTest', 'the fluconazole warning is given on a negative result and not on a positive one'],
    ['rtc', 'a return date is required even for a patient transferred out'],
  ],
};
const isObject = (value: Json | undefined): value is JsonObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * True for a holder (docs/forms/nested-groups-finding.md, section 3): a label and questions and no
 * id, `type` or `questionOptions`. Any other key, such as a hide, would be lost with it, so such an
 * entry is not read as a holder. `isExpanded` only says how it starts out.
 */
export function isHolder(entry: unknown): entry is { label: string; questions: unknown[] } {
  if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) return false;
  const { label, questions, isExpanded, ...rest } = entry as Record<string, unknown>;
  void isExpanded;
  return typeof label === 'string' && Array.isArray(questions) && Object.keys(rest).length === 0;
}

/** What the report says of a holder that was read. */
export const holderWords = (label: string): string =>
  `"${label}": this entry has no id and no kind. It is read as a holder: a heading over its questions, which are asked in its place and saved as they are. Nothing is saved for the holder itself.`;

interface PendingRule {
  rule: Rule;
  owner: Question | null;
  /** The repeating group the rule's question is in, if any. */
  repeat: string | undefined;
  /** The rule is on a question's date part (R7, R8, and R13 of the date part). */
  datePart: boolean;
  /** R3 ("required when"): the text is the id of the question it waits on, not a rule to parse. */
  direct: boolean;
}

/** A question as the reader found it: where it is, and the labels of the groups it sits in. */
interface Entry {
  question: Question;
  repeat: string | undefined;
  where: Place;
  groups: string[];
  /** The group the question sits directly in, if any. */
  inside?: Question;
}

/** What a held finding says to do: always to the form's author (sprint 6, item 7). */
const AUTHOR = "For the form's author:";

/** Where a rule sits, for the report's words. */
function ruleOn(owner: Question | null, where: Place): string {
  return owner
    ? `"${owner.label}"`
    : where.section !== undefined
      ? `the section "${where.section}"`
      : `the page "${where.page ?? ''}"`;
}

/** The panels of the chart a form's button opens. */
const PANELS: readonly string[] = ['order-basket', 'add-drug-order', 'add-lab-order'];

/**
 * An encounter has one place, one provider and one date. A second or later question of one of them
 * has nowhere to be kept, and is marked: Save is refused while it is answered (S10-Ca, Cb).
 */
function markNotKept(model: FormModel): void {
  const what = {
    encounterDatetime: 'date',
    encounterLocation: 'place',
    encounterProvider: 'provider',
  } as const;
  const met = new Set<string>();
  const visit = (questions: Question[]): void => {
    for (const question of questions) {
      const save = question.save as keyof typeof what;
      if (Object.hasOwn(what, save)) {
        if (met.has(save)) question.settings.notKept = what[save];
        met.add(save);
      }
      visit(question.questions);
    }
  };
  for (const page of model.pages) for (const section of page.sections) visit(section.questions);
}

/** Reads one form file. The same text and dictionary always give the same result. */
export function readForm(
  fileText: string,
  dictionary: Dictionary,
  options: ReadOptions = {},
): ReadResult {
  const mark = options.dialect ?? 'ampath';
  if (mark !== 'ampath' && mark !== 'o3') throw new Error(`There is no dialect "${mark}".`);
  return readNaming(fileText, dictionary, new Map(), DIALECTS[mark]);
}

/**
 * Every concept the form names, its questions', its answers' and those inside its rules, each as
 * written and whatever its shape (S9-Pa). The screen asks the server for exactly these.
 */
export function conceptsNamed(fileText: string): string[] {
  const namedConcepts = new Map<string, Place>();
  readNaming(fileText, { concepts: {} }, namedConcepts, DIALECTS.ampath);
  // And every one written on a question, whether or not the reader took the question.
  const written = (concept: unknown): void => {
    if (typeof concept === 'string' && concept.trim() !== '') namedConcepts.set(concept, {});
  };
  const visit = (node: unknown): void => {
    if (Array.isArray(node)) node.forEach(visit);
    if (typeof node !== 'object' || node === null || Array.isArray(node)) return;
    const options = (node as { questionOptions?: unknown }).questionOptions as
      { concept?: unknown; answers?: unknown } | undefined;
    written(options?.concept);
    if (Array.isArray(options?.answers))
      for (const answer of options.answers as ({ concept?: unknown } | null)[])
        written(answer?.concept);
    Object.values(node).forEach(visit);
  };
  try {
    visit((JSON.parse(fileText) as { pages?: unknown } | null)?.pages);
  } catch {
    // Not a form at all: it names nothing more.
  }
  return [...namedConcepts.keys()];
}

/** The concepts a parsed rule names: texts set against a coded question, and last-visit lookups. */
function conceptsIn(tree: RuleNode, coded: (side: RuleNode) => boolean): string[] {
  const found: string[] = [];
  const texts = (node: RuleNode): void => {
    if (node.kind === 'value' && typeof node.value === 'string' && node.value.trim() !== '')
      found.push(node.value);
    if (node.kind === 'list') node.items.forEach(texts);
  };
  walk(tree, (node) => {
    if (node.kind === 'comparison') {
      if (coded(node.left)) texts(node.right);
      if (coded(node.right)) texts(node.left);
    } else if (node.kind === 'listTest' && node.arg && coded(node.of)) texts(node.arg);
    else if (node.kind === 'helper' && node.name.startsWith('arrayContains')) {
      const [list, wanted] = node.args;
      if (list && wanted && coded(list)) texts(wanted);
    }
  });
  return [...found, ...lastVisits(tree)];
}

function readNaming(
  fileText: string,
  dictionary: Dictionary,
  namedConcepts: Map<string, Place>,
  dialect: Dialect,
): ReadResult {
  const held: Finding[] = [];
  const reported: Finding[] = [];
  const notBuilt: NotBuilt[] = [];
  const keysMet: Record<string, number> = {};
  const pending: PendingRule[] = [];
  const shortHides: { field: string; where: Place }[] = [];
  const questions: Entry[] = [];
  const concepts = new Set<string>();
  const rows = new Map(dialect.rows.map((row) => [row.key, row]));
  const o3 = dialect.name === 'o3';
  /** "Required when" rules written as a text, to be checked once every question is known. */
  const requiredTexts: { name: string; where: Place }[] = [];
  /** Keys laid over an object from its `behaviours`: counted where the file wrote them. */
  const laidOver = new WeakMap<object, Set<string>>();

  const emptyReport = (name: string): ReadResult['report'] => ({
    dialect: dialect.name,
    form: { name },
    state: 'held',
    held,
    reported,
    notBuilt,
    counts: {
      pages: 0,
      sections: 0,
      questions: 0,
      rules: 0,
      rulesBySite: {},
      rulesTyped: 0,
      rulesWavedThrough: 0,
      tickBoxComparisons: 0,
      keysMet,
      conceptsNamed: 0,
      standInConcepts: 0,
    },
  });

  let file: Json;
  try {
    file = JSON.parse(fileText) as Json;
  } catch {
    held.push({
      cause: 'H11',
      where: {},
      what: 'The file is not JSON, so it is not a form.',
      toDo: `${AUTHOR} give the engine a form file.`,
    });
    return { model: null, report: emptyReport('') };
  }
  if (!isObject(file) || !Array.isArray(file['pages'])) {
    held.push({
      cause: 'H11',
      where: {},
      what: 'The file has no pages, so it is not a form.',
      toDo: `${AUTHOR} give the engine a form file.`,
    });
    return { model: null, report: emptyReport('') };
  }

  const claimed = new WeakSet<object>();
  /** Sections written as a group: their `type` is counted, and said at `questionOptions` (S8-Sc). */
  const asGroups = new WeakSet<object>();
  // The closed list is not read in a form that names sub-forms: it cannot be opened either way, and
  // reading it there turns `s2-unknown-held` red (reported for the architect's ruling).
  const subForms = Array.isArray(file['referencedForms']) && file['referencedForms'].length > 0;
  // AMPATH's list of misplaced settings is a matter of its dialect alone.
  const misplaced = misplacedSettings(o3 ? {} : file, subForms);
  /** Where the file wrote each setting that is read elsewhere. */
  const writtenAt = new WeakMap<object, Map<string, string>>();
  /**
   * Walks an object's keys at a place. Each key is counted and looked up in the key table. A key with
   * a reader in `readers` is the reader's to follow into (it calls `meet` on what is inside); a key
   * without one has what is inside it counted here, so every key in the file is met (scenario 2).
   * `quiet` is for what sits under a key already held: counted, not said again.
   */
  function meet(
    object: JsonObject,
    place: string,
    where: Place,
    readers: Record<string, (value: Json) => void>,
    quiet = false,
  ): void {
    claimed.add(object);
    for (const [key, value] of Object.entries(object)) {
      // A question inside a group has the same place as any other question (the key table's rule).
      const path = place === '' ? key : place === Q && key === 'questions' ? Q : `${place}.${key}`;
      if (!misplaced.isCopy(object) && !laidOver.get(object)?.has(key))
        keysMet[path] = (keysMet[path] ?? 0) + 1;
      if (key === 'type' && asGroups.has(object)) continue;
      const moved = misplaced.of(object);
      const row = moved?.unknown.has(key) ? undefined : rows.get(path);
      const at = { ...where, key: path };
      const inside = (soft: boolean): void => {
        for (const child of Array.isArray(value) ? value : [value])
          if (isObject(child) && !claimed.has(child)) meet(child, path, where, {}, soft);
      };
      const said = moved?.handled.get(key);
      if (said !== undefined) {
        writtenAt.set(object, (writtenAt.get(object) ?? new Map<string, string>()).set(key, path));
        reported.push({ cause: 'P3', where: at, what: said });
        inside(true);
        continue;
      }
      if (!row || row.class === 'unknown' || row.class === 'notCarried') {
        if (!quiet)
          hold(
            at,
            o3
              ? `The key \`${key}\` is not carried. ${row?.note ?? 'It has no row in the key table.'}`
              : row
                ? `The key \`${key}\` is not understood here. ${row.note}`
                : `The key \`${key}\` is on no row of the key table.`,
          );
        inside(true);
        continue;
      }
      if (row.class === 'notActedOn' && row.reported) {
        reported.push({
          cause: 'P3',
          where: at,
          what: o3
            ? `The key \`${key}\` is not acted on. ${row.note}.`
            : `No engine reads the key \`${key}\`; it does nothing, as today.`,
        });
      }
      const reader = readers[key];
      if (reader) reader(value);
      else inside(quiet);
    }
    for (const { name, value, from, key } of misplaced.of(object)?.added ?? []) {
      const before = pending.length;
      readers[name]?.(value);
      const written = writtenAt.get(from)?.get(key);
      if (written === undefined) continue;
      const read = place === '' ? name : `${place}.${name}`;
      for (const { rule } of pending.slice(before))
        if (rule.where.key?.startsWith(read))
          rule.where = { ...rule.where, key: written + rule.where.key.slice(read.length) };
    }
  }

  /** A key that is not understood where it stands holds the form (H1). */
  function hold(where: Place, what: string): void {
    held.push({
      cause: 'H1',
      where,
      what,
      toDo: `${AUTHOR} correct the form, or ask for the key's meaning to be added to the engine.`,
    });
  }

  /**
   * `behaviours` (O3): an entry for "*" is laid over the object's own keys, each then read as if
   * written there; an entry for a named intent is reported and not acted on.
   */
  function overlay(object: JsonObject, place: string, where: Place): JsonObject {
    const written = object['behaviours'];
    const path = `${place}.behaviours`;
    if (!o3 || written === undefined) return object;
    const { behaviours, ...own } = object;
    const out: JsonObject = own;
    const over = new Set<string>();
    keysMet[path] = (keysMet[path] ?? 0) + 1;
    const count = (value: Json, at: string): void => {
      for (const one of Array.isArray(value) ? value : [value])
        if (isObject(one))
          for (const [key, inner] of Object.entries(one)) {
            keysMet[`${at}.${key}`] = (keysMet[`${at}.${key}`] ?? 0) + 1;
            count(inner, `${at}.${key}`);
          }
    };
    count(behaviours as Json, path);
    /** A copy whose keys are not counted a second time. */
    const copy = (value: Json): Json => {
      if (Array.isArray(value)) return value.map(copy);
      if (!isObject(value)) return value;
      const made = Object.fromEntries(Object.entries(value).map(([k, v]) => [k, copy(v)]));
      laidOver.set(made, new Set(Object.keys(made)));
      return made;
    };
    for (const entry of Array.isArray(written) ? written : [written]) {
      const intent = isObject(entry) ? entry['intent'] : undefined;
      if (!isObject(entry) || typeof intent !== 'string') {
        hold({ ...where, key: path }, 'This entry of `behaviours` names no intent: not carried.');
      } else if (intent !== '*') {
        reported.push({
          cause: 'P3',
          where: { ...where, key: path },
          what: `What is written for the intent "${intent}" is not carried: the form is read as "*".`,
        });
      } else
        for (const [key, value] of Object.entries(entry))
          if (key !== 'intent') {
            out[key] = copy(value);
            over.add(key);
          }
    }
    laidOver.set(out, over);
    return out;
  }

  const stringsOf = (value: Json): string[] =>
    (Array.isArray(value) ? value : [value]).filter(
      (one): one is string => typeof one === 'string',
    );

  const refuse = (where: Place, path: string, value: Json): void => {
    held.push({
      cause: 'H1',
      where: { ...where, key: path },
      what: o3
        ? `The value ${JSON.stringify(value)} is not carried: the key's row does not accept it.`
        : `The value ${JSON.stringify(value)} is not one the key's row accepts.`,
      toDo: `${AUTHOR} correct the form.`,
    });
  };
  const text = (set: (value: string) => void, where: Place, path: string) => (value: Json) => {
    if (typeof value === 'string') set(value);
    else refuse(where, path, value);
  };
  const yesNo = (set: (value: boolean) => void, where: Place, path: string) => (value: Json) => {
    if (value === true || value === 'true') set(true);
    else if (value === false || value === 'false') set(false);
    else refuse(where, path, value);
  };
  const number = (set: (value: number) => void, where: Place, path: string) => (value: Json) => {
    const read =
      typeof value === 'number'
        ? value
        : typeof value === 'string' && value.trim() !== ''
          ? Number(value)
          : NaN;
    if (Number.isFinite(read)) set(read);
    else refuse(where, path, value);
  };

  /** A limit: an empty text is no limit, and is said; anything else must be a number. */
  const limit = (set: (value: number) => void, where: Place, path: string) => (value: Json) => {
    if (value === '')
      reported.push({
        cause: 'P3',
        where: { ...where, key: path },
        what: 'The limit is written as an empty text: it is no limit.',
      });
    else number(set, where, path)(value);
  };

  function addRule(
    list: Rule[],
    site: RuleSite,
    value: Json,
    where: Place,
    path: string,
    owner: Question | null,
    repeat: string | undefined,
    acts = true,
    datePart = false,
    direct = false,
  ): Rule | null {
    const at = { ...where, key: path };
    if (typeof value !== 'string') {
      refuse(where, path, value);
      return null;
    }
    if (value.trim() === '') {
      reported.push({ cause: 'P2', where: at, what: "The rule's text is empty: no rule." });
      return null;
    }
    const rule: Rule = { site, text: value, where: at, acts, tree: null };
    list.push(rule);
    pending.push({ rule, owner, repeat, datePart, direct });
    return rule;
  }

  /** For a repeating group inside a repeating group, by its id: the outer one's. */
  const repeatAbove = new Map<string, string>();
  /** Whether a rule asked in `asker` shares the rows of a name in `named`, so it means one answer. */
  const sharesRows = (named: string | undefined, asker: string | undefined): boolean => {
    for (let at = asker; at !== undefined; at = repeatAbove.get(at)) if (at === named) return true;
    return named === undefined;
  };
  /** How many groups each question is inside, itself among them where it is one. */
  const groupsDownTo = new Map<Question, number>();

  /** One entry of a list of questions: the question it is, or those of the holder it is. */
  function readEntry(
    written: Json,
    where: Place,
    repeat: string | undefined,
    groups: string[] = [],
    inside?: Question,
    holders: Holder[] = [],
  ): Question[] {
    // AMPATH's matter alone: its own engine reads such an entry so (the page, section 3).
    if (!o3 && isObject(written) && isHolder(written)) {
      const holder: Holder = { label: written.label };
      let inner: Json[] = [];
      meet(written, Q, where, {
        label: () => undefined,
        questions: (value) => (inner = value as Json[]),
      });
      reported.push({
        cause: 'P3',
        where: { ...where, key: Q },
        what: holderWords(holder.label),
        toDo: `${AUTHOR} an entry with no id and no kind is a slip in the file: say what it is meant to be.`,
      });
      return inner.flatMap((item) =>
        readEntry(item, where, repeat, groups, inside, [...holders, holder]),
      );
    }
    const question = readQuestion(written, where, repeat, groups, inside);
    if (question && holders.length > 0) question.holders = holders;
    return question ? [question] : [];
  }

  function readQuestion(
    written: Json,
    where: Place,
    repeat: string | undefined,
    groups: string[] = [],
    inside?: Question,
  ): Question | null {
    if (!isObject(written)) {
      refuse(where, Q, written);
      return null;
    }
    const id = typeof written['id'] === 'string' ? written['id'] : '';
    const at: Place = { ...where, question: id };
    const raw = overlay(written, Q, at);
    const question: Question = {
      id,
      label: '',
      kind: 'text',
      save: 'notSaved',
      valueType: 'empty',
      answers: [],
      settings: {},
      rules: [],
      questions: [],
    };
    let kind: string | undefined;
    let type: string | undefined;
    let byDefault: string | number | string[] | undefined;
    // Read where the question's type and kind are known (S8-Sb, S8-Se).
    const marked = { simpleValue: false, multiple: false };
    let units: Json | undefined;
    let inner: Json[] = [];
    const list: { name?: string; has: boolean; elsewhere?: true } = { has: false };
    /** Answers whose `concept` is written as a number, and where each stands. */
    const numbered: { answer: Answer; value: number; where: Place }[] = [];
    // A `dataSource` written as a bare text, beside a `datasource` (K1).
    let named: string | undefined;
    const O = `${Q}.questionOptions`;
    const objects = (value: Json, path: string): JsonObject[] => {
      const list = Array.isArray(value) ? value : [value];
      const out: JsonObject[] = [];
      for (const item of list) {
        if (isObject(item)) out.push(item);
        else refuse(at, path, item);
      }
      return out;
    };
    /** The checks of a question (R4) or of its date part (R8). */
    const checks = (value: Json, V: string, site: RuleSite, datePart: boolean): void => {
      if (!Array.isArray(value)) {
        refuse(at, V, value);
        return;
      }
      for (const item of value) {
        if (!isObject(item)) {
          refuse(at, V, item);
          continue;
        }
        const check: {
          type?: string;
          text?: Json;
          message?: string;
          places?: number;
          waitsOn?: string;
          answers?: string[];
          warning?: string;
        } = {};
        meet(item, V, at, {
          ...(o3
            ? { warningMessage: text((v) => (check.warning = v), at, `${V}.warningMessage`) }
            : {}),
          decimalPlace: number((v) => (check.places = v), at, `${V}.decimalPlace`),
          referenceQuestionId: text((v) => (check.waitsOn = v), at, `${V}.referenceQuestionId`),
          referenceQuestionAnswers: (v) => (check.answers = stringsOf(v)),
          type: text((v) => (check.type = v), at, `${V}.type`),
          message: text((v) => (check.message = v), at, `${V}.message`),
          failsWhenExpression: (v) => (check.text = v),
          allowFutureDates: yesNo(
            (v) => {
              if (!datePart) question.settings.allowFutureDates = v;
            },
            at,
            `${V}.allowFutureDates`,
          ),
        });
        const warns = check.warning !== undefined;
        if (warns && (datePart || check.type !== 'js_expression' || check.message !== undefined))
          hold(
            { ...at, key: `${V}.warningMessage` },
            'A `warningMessage` here is not carried: only a rule of its own can warn.',
          );
        if (check.type === 'js_expression') {
          // A check that only warns is an alert: it refuses nothing.
          if (warns) check.message ??= check.warning as string;
          const rule = addRule(
            question.rules,
            warns && !datePart ? 'R5' : site,
            check.text ?? '',
            at,
            `${V}.failsWhenExpression`,
            question,
            repeat,
            true,
            datePart,
          );
          if (rule && check.message !== undefined) rule.message = check.message;
        } else if (check.type === 'conditionalAnswered' && !datePart) {
          if (check.waitsOn !== undefined && check.waitsOn.trim() !== '')
            question.answeredOnlyIf = {
              question: check.waitsOn,
              answers: check.answers ?? [],
              ...(check.message === undefined ? {} : { message: check.message }),
            };
        } else if (check.type === 'conditionalRequired' || check.type === 'conditionalAnswered') {
          reported.push({
            cause: 'P4',
            where: { ...at, key: `${V}.type` },
            what: `\`${check.type}\` inside \`validators\` can never match; it does nothing, as today.`,
          });
        } else if (check.type === 'date' && !datePart) {
          // A date check refuses a future date unless it says `allowFutureDates: "true"` (meaning 1.10).
          question.settings.allowFutureDates ??= false;
        } else if (check.type === 'number' && !datePart) {
          question.settings.numberCheck = check.message ?? '';
        } else if (check.type === 'decimal' && !datePart) {
          if (check.places !== undefined) question.settings.decimalPlaces = check.places;
        } else if (!['date', 'decimal', 'number'].includes(check.type ?? '')) {
          refuse(at, `${V}.type`, check.type ?? null);
        }
      }
    };
    /** A rule under a key of the form `{ <expressionKey>: '<rule>' }`, such as `hide`. */
    const under = (
      value: Json,
      path: string,
      expressionKey: string,
      site: RuleSite,
      list: Rule[],
      datePart = false,
      acts = true,
    ): void => {
      for (const one of objects(value, path))
        meet(one, path, at, {
          [expressionKey]: (v) =>
            void addRule(
              list,
              site,
              v,
              at,
              `${path}.${expressionKey}`,
              question,
              repeat,
              acts,
              datePart,
            ),
        });
    };
    const options = (value: Json): void => {
      if (!isObject(value)) {
        refuse(at, O, value);
        return;
      }
      const dataSource = (path: string) => (value: Json) => {
        if (
          path === `${O}.dataSource` &&
          typeof value === 'string' &&
          isObject((raw['questionOptions'] as JsonObject)['datasource'])
        ) {
          named = value;
          return;
        }
        list.has = true;
        const name = isObject(value) ? value['name'] : value;
        const config = isObject(value) ? value['config'] : undefined;
        if (name === 'endpoint' && isObject(config) && typeof config['endpointUrl'] === 'string')
          list.elsewhere = true;
        if (typeof name === 'string') list.name = name;
        for (const one of objects(value, path)) meet(one, path, at, {});
      };
      // Read and reported with the other misplaced settings; here only noted for the screen.
      for (const key of ['useMostRecentValue', 'autoPopulateWithMostRecentValue'])
        if (value[key] === true || value[key] === 'true') question.settings.mostRecentValue = true;
      const D = `${O}.diagnosis`;
      const T = `${O}.toggleOptions`;
      const added: Record<string, (value: Json) => void> = {
        defaultValue: text((v) => (byDefault = v), at, `${O}.defaultValue`),
        locationTag: text((v) => (question.settings.locationTag = v), at, `${O}.locationTag`),
        allowMultiple: yesNo((v) => (marked.multiple = v), at, `${O}.allowMultiple`),
        allowedFileTypes: (v) => {
          if (Array.isArray(v) && v.every((one) => typeof one === 'string'))
            question.settings.fileTypes = stringsOf(v);
          else refuse(at, `${O}.allowedFileTypes`, v);
        },
        toggleOptions: (v) => {
          if (!isObject(v)) {
            refuse(at, T, v);
            return;
          }
          const labels = { yes: '', no: '' };
          meet(v, T, at, {
            labelTrue: text((t) => (labels.yes = t), at, `${T}.labelTrue`),
            labelFalse: text((t) => (labels.no = t), at, `${T}.labelFalse`),
          });
          question.settings.toggleLabels = labels;
        },
        diagnosis: (v) => {
          if (!isObject(v)) {
            refuse(at, D, v);
            return;
          }
          const from: NonNullable<Question['settings']['diagnosisFrom']> = {};
          meet(v, D, at, {
            rank: number((n) => (question.settings.rank = n), at, `${D}.rank`),
            isConfirmed: (c) => {
              if (c !== true && c !== 'true') refuse(at, `${D}.isConfirmed`, c);
            },
            conceptClasses: (c) => (from.conceptClasses = stringsOf(c)),
            conceptSet: text((c) => (from.conceptSet = c), at, `${D}.conceptSet`),
          });
          if (Object.keys(from).length > 0) question.settings.diagnosisFrom = from;
        },
      };
      meet(value, O, at, {
        ...(o3 ? added : {}),
        rendering: text((v) => (kind = v), at, `${O}.rendering`),
        concept: text((v) => (question.concept = v), at, `${O}.concept`),
        min: limit((v) => (question.settings.min = v), at, `${O}.min`),
        max: limit((v) => (question.settings.max = v), at, `${O}.max`),
        rows: number((v) => (question.settings.rows = v), at, `${O}.rows`),
        rank: number((v) => (question.settings.rank = v), at, `${O}.rank`),
        attributeType: text((v) => (question.settings.attributeType = v), at, `${O}.attributeType`),
        orderType: text((v) => (question.settings.orderType = v), at, `${O}.orderType`),
        isSimpleValue: () => (marked.simpleValue = true),
        units: (v) => (units = v),
        orderSettingUuid: text(
          (v) => (question.settings.careSetting = v),
          at,
          `${O}.orderSettingUuid`,
        ),
        selectableOrders: (value) => {
          if (!Array.isArray(value)) {
            refuse(at, `${O}.selectableOrders`, value);
            return;
          }
          for (const item of value) {
            if (!isObject(item)) {
              refuse(at, `${O}.selectableOrders`, item);
              continue;
            }
            const test: Answer = { concept: '', label: '', rules: [] };
            meet(item, `${O}.selectableOrders`, at, {
              concept: text((v) => (test.concept = v), at, `${O}.selectableOrders.concept`),
              label: text((v) => (test.label = v), at, `${O}.selectableOrders.label`),
            });
            // A test listed twice is offered once (K6).
            if (question.answers.some((each) => each.concept === test.concept))
              reported.push({
                cause: 'P4',
                where: { ...at, key: `${O}.selectableOrders` },
                what: `The test "${test.label.trim()}" is listed twice; it is offered once.`,
              });
            else question.answers.push(test);
          }
        },
        showDate: (v) => {
          if (v === true || v === 'true') question.hasDatePart = true;
        },
        datasource: dataSource(`${O}.datasource`),
        dataSource: dataSource(`${O}.dataSource`),
        weeksList: (v) => {
          const numbers = Array.isArray(v) ? v.map(Number).filter(Number.isFinite) : [];
          // An empty text, or an empty list, is no list.
          if (numbers.length === 0) return;
          const unit = returnDateUnit(numbers);
          question.settings.returnDates = unit ? { unit, numbers } : { unit: 'neither' };
          const where = { ...at, key: `${O}.weeksList` };
          if (unit === null)
            reported.push({
              cause: 'P4',
              where,
              what: 'The list of return-date numbers fits neither days nor weeks; it was not guessed. No buttons are drawn.',
            });
          else if (unit === 'weeks')
            reported.push({
              cause: 'P10',
              where,
              what: "The return-date numbers are taken as weeks, by the project owner's recollection.",
            });
        },
        answers: (list) => {
          if (!Array.isArray(list)) {
            refuse(at, `${O}.answers`, list);
            return;
          }
          for (const item of list) {
            if (!isObject(item)) {
              refuse(at, `${O}.answers`, item);
              continue;
            }
            const answer: Answer = { concept: '', label: '', rules: [] };
            const inAnswer: Place = {
              ...at,
              ...(typeof item['concept'] === 'string' ? { answer: item['concept'] } : {}),
            };
            meet(item, `${O}.answers`, inAnswer, {
              concept: (v) => {
                if (typeof v === 'number') numbered.push({ answer, value: v, where: at });
                else text((t) => (answer.concept = t), at, `${O}.answers.concept`)(v);
              },
              label: text((v) => (answer.label = v), at, `${O}.answers.label`),
              disableWhenExpression: (v) =>
                void addRule(
                  answer.rules,
                  'R9',
                  v,
                  inAnswer,
                  `${O}.answers.disableWhenExpression`,
                  question,
                  repeat,
                ),
              hide: (v) => {
                if (!isObject(v)) {
                  refuse(inAnswer, `${O}.answers.hide`, v);
                  return;
                }
                meet(v, `${O}.answers.hide`, inAnswer, {
                  hideWhenExpression: (x) =>
                    void addRule(
                      answer.rules,
                      'R10',
                      x,
                      inAnswer,
                      `${O}.answers.hide.hideWhenExpression`,
                      question,
                      repeat,
                    ),
                });
              },
            });
            question.answers.push(answer);
          }
        },
        calculate: (calculate) => {
          under(calculate, `${O}.calculate`, 'calculateExpression', 'R6', question.rules);
        },
        shownDateOptions: (shown) => {
          if (!isObject(shown)) {
            refuse(at, `${O}.shownDateOptions`, shown);
            return;
          }
          question.hasDatePart = true;
          const S = `${O}.shownDateOptions`;
          meet(shown, S, at, {
            hide: (hide) => {
              under(hide, `${S}.hide`, 'hideWhenExpression', 'R7', question.rules, true);
            },
            validators: (list) => {
              checks(list, `${S}.validators`, 'R8', true);
            },
            historicalExpression: (v) =>
              void addRule(
                question.rules,
                'R13',
                v,
                at,
                `${S}.historicalExpression`,
                question,
                repeat,
                true,
                true,
              ),
          });
        },
      });
    };
    const more: Record<string, (value: Json) => void> = {
      value: (v) => {
        const words = Array.isArray(v) ? v : [v];
        if (words.every((one) => typeof one === 'string')) question.settings.words = stringsOf(v);
        else refuse(at, `${Q}.value`, v);
      },
      isDisabled: yesNo((v) => (question.settings.disabled = v), at, `${Q}.isDisabled`),
      readonly: yesNo((v) => (question.settings.readOnly = v), at, `${Q}.readonly`),
      disabled: (v) => {
        const D = `${Q}.disabled`;
        for (const one of objects(v, D))
          meet(one, D, at, {
            disableWhenExpression: (x) =>
              void addRule(
                question.rules,
                'R2',
                x,
                at,
                `${D}.disableWhenExpression`,
                question,
                repeat,
              ),
          });
      },
    };
    /** O3: `required` as a rule that says only that a coded question's answer is one concept. */
    const requiredText = (value: string): void => {
      const parsed = parseRule(value);
      const tree = parsed.ok ? parsed.tree : null;
      if (
        tree?.kind !== 'comparison' ||
        (tree.op !== '===' && tree.op !== '==') ||
        tree.left.kind !== 'questionValue' ||
        tree.left.part !== 'answer' ||
        tree.right.kind !== 'value' ||
        typeof tree.right.value !== 'string'
      ) {
        refuse(at, `${Q}.required`, value);
        return;
      }
      const where = `${Q}.required`;
      const name = tree.left.name;
      const rule = addRule(
        question.rules,
        'R3',
        name,
        at,
        where,
        question,
        repeat,
        true,
        false,
        true,
      );
      if (rule) rule.answers = [tree.right.value];
      requiredTexts.push({ name, where: { ...at, key: where } });
    };
    meet(raw, Q, at, {
      ...(o3 ? more : {}),
      id: text(() => undefined, at, `${Q}.id`),
      questionInfo: (v) => {
        if (typeof v === 'string' && v.trim() !== '') question.settings.help = v;
      },
      label: text((v) => (question.label = v), at, `${Q}.label`),
      type: text((v) => (type = v), at, `${Q}.type`),
      required: (value) => {
        if (!isObject(value)) {
          if (o3 && typeof value === 'string' && value !== 'true' && value !== 'false') {
            requiredText(value);
            return;
          }
          yesNo((v) => (question.settings.required = v), at, `${Q}.required`)(value);
          return;
        }
        const R = `${Q}.required`;
        let waitsOn: Json | undefined;
        let answers: Json | undefined;
        meet(value, R, at, {
          referenceQuestionId: (v) => (waitsOn = v),
          referenceQuestionAnswers: (v) => (answers = v),
        });
        let required: Rule | null = null;
        if (typeof waitsOn === 'string' && waitsOn.trim() !== '')
          required = addRule(
            question.rules,
            'R3',
            waitsOn,
            at,
            `${R}.referenceQuestionId`,
            question,
            repeat,
            true,
            false,
            true,
          );
        if (required) required.answers = stringsOf(answers ?? []);
        const joined = (Array.isArray(answers) ? answers : [answers]).filter(
          (one) => typeof one === 'string' && one.includes(','),
        );
        if (joined.length > 0)
          reported.push({
            cause: 'P4',
            where: { ...at, key: `${R}.referenceQuestionAnswers` },
            what: 'The answers that make the question required are joined by commas as one text, so none can match; it never fires, as today.',
          });
      },
      readOnly: yesNo((v) => (question.settings.readOnly = v), at, `${Q}.readOnly`),
      historicalPrepopulate: yesNo(
        (v) => (question.settings.prefill = v),
        at,
        `${Q}.historicalPrepopulate`,
      ),
      resetValueOnDisable: yesNo(
        (v) => (question.settings.keepWhenDisabled = !v),
        at,
        `${Q}.resetValueOnDisable`,
      ),
      questionOptions: options,
      questions: (value) => {
        if (Array.isArray(value)) inner = value;
        else refuse(at, `${Q}.questions`, value);
      },
      hide: (value) => {
        for (const one of objects(value, `${Q}.hide`)) {
          const short: { field?: string; values?: string[] } = {};
          meet(one, `${Q}.hide`, at, {
            value: (v) => (short.values = stringsOf(v)),
            hideWhenExpression: (v) =>
              void addRule(
                question.rules,
                'R1',
                v,
                at,
                `${Q}.hide.hideWhenExpression`,
                question,
                repeat,
              ),
            // The short form: the question is hidden unless `field`'s answer is one of `value`.
            field: (v) => {
              if (typeof v === 'string') {
                short.field = v;
                shortHides.push({ field: v, where: { ...at, key: `${Q}.hide.field` } });
              } else refuse(at, `${Q}.hide.field`, v);
            },
          });
          if (short.field !== undefined && short.values !== undefined)
            question.shortHide = { field: short.field, values: short.values };
        }
      },
      disable: (value) => {
        // A text is a rule, as the old engine reads it; "true" is always yes (table of part 2).
        if (value === true || value === 'true') {
          question.settings.disabled = true;
          return;
        }
        if (value === false || value === 'false') return;
        if (typeof value === 'string') {
          addRule(question.rules, 'R2', value, at, `${Q}.disable`, question, repeat);
          return;
        }
        if (!isObject(value)) {
          refuse(at, `${Q}.disable`, value);
          return;
        }
        // No engine reads `disableExpression` (P3, from the key table). Its rule is still parsed and typed.
        under(value, `${Q}.disable`, 'disableExpression', 'R2', question.rules, false, false);
      },
      alert: (value) => {
        for (const one of objects(value, `${Q}.alert`)) {
          const alerts: { rule?: Rule | null; message?: string } = {};
          meet(one, `${Q}.alert`, at, {
            message: text((v) => (alerts.message = v), at, `${Q}.alert.message`),
            useConceptReferenceRange: yesNo(
              (v) => (question.settings.rangeAlert = v),
              at,
              `${Q}.alert.useConceptReferenceRange`,
            ),
            alertWhenExpression: (v) =>
              (alerts.rule = addRule(
                question.rules,
                'R5',
                v,
                at,
                `${Q}.alert.alertWhenExpression`,
                question,
                repeat,
              )),
          });
          if (alerts.rule && alerts.message !== undefined) alerts.rule.message = alerts.message;
        }
      },
      historicalExpression: (v) =>
        void addRule(question.rules, 'R13', v, at, `${Q}.historicalExpression`, question, repeat),
      historicalPrepopulateCondition: (v) =>
        void addRule(
          question.rules,
          'R13',
          v,
          at,
          `${Q}.historicalPrepopulateCondition`,
          question,
          repeat,
        ),
      validators: (value) => {
        checks(value, `${Q}.validators`, 'R4', false);
      },
      default: (value) => {
        // An empty text is no default (F044).
        if (value === null || value === '') return;
        if (typeof value === 'string' || typeof value === 'number') byDefault = value;
        else if (Array.isArray(value)) byDefault = stringsOf(value);
        else refuse(at, `${Q}.default`, value);
      },
    });

    if (id !== id.trim())
      reported.push({
        cause: 'P9',
        where: at,
        what: `The id "${id}" has a space at its end or start; it is kept exactly.`,
      });
    const rendering =
      kind === 'numeric'
        ? 'number'
        : // On a text concept only: the place's id is saved as text (Q18).
          kind === 'encounterLocation' &&
            type === 'obs' &&
            findConcept(dictionary, question.concept ?? '')?.datatype === 'Text'
          ? 'encounter-location'
          : // AMPATH's `Time`, on a concept that holds a time only. The old engine matched `time` by its
            // letters exactly and drew a plain text box for this one, so no other spelling is folded.
            !o3 &&
              kind === 'Time' &&
              findConcept(dictionary, question.concept ?? '')?.datatype === 'Time'
            ? 'time'
            : kind;
    let kindIsHeld = false;
    if (rendering !== undefined && dialect.kinds.includes(rendering)) {
      question.kind = rendering as QuestionKind | MoreQuestionKind;
      question.valueType = KIND_TYPES[question.kind];
    } else {
      kindIsHeld = true;
      held.push({
        cause: 'H2',
        where: { ...at, key: `${Q}.questionOptions.rendering` },
        what: o3
          ? `The kind of question "${kind ?? '(none)'}" is not carried: it is not on the closed list.`
          : `The kind of question "${kind ?? '(none)'}" is not on the closed list.`,
        toDo: `${AUTHOR} correct the form, or ask for the kind's meaning to be added to the engine.`,
      });
    }
    // A time of day on a concept that holds a number (S9-Fg). `Time`, still held for its spelling
    // there, is taken for a time. A stand-in of our own file has no datatype to go by.
    const timed = findConcept(dictionary, question.concept ?? '');
    if (
      (rendering === 'time' || rendering === 'Time') &&
      timed?.datatype === 'Numeric' &&
      timed.source !== 'stand-in'
    )
      held.push({
        cause: 'H5',
        where: { ...at, key: `${Q}.questionOptions.concept` },
        what: `"${question.label}": the question asks a time of day and its concept holds a number.`,
        toDo: `${AUTHOR} name a concept that holds a time, or ask the question as a number.`,
      });
    // AMPATH writes some questions of a time of day as a date marked `timer`. On a concept that
    // holds a time they are asked as a time; on a date, or a date and time, the mark changes nothing.
    if (
      question.kind === 'date' &&
      raw['datePickerFormat'] === 'timer' &&
      timed?.datatype === 'Time'
    ) {
      question.kind = 'time';
      question.valueType = KIND_TYPES[question.kind];
    }
    // The facility picker: an observation whose list is the server's places. AMPATH writes it with
    // the rendering `encounterLocation`, read above (21a, A3); the encounter's own place is another.
    if (
      type === 'obs' &&
      ['ui-select-extended', 'remote-select'].includes(question.kind) &&
      ['location', 'location_datasource'].includes(list.name ?? named ?? '')
    ) {
      question.kind = 'encounter-location';
      question.valueType = 'coded';
    }
    // A question that only shows words may say so as its `type` too.
    if (question.kind === 'markdown' && type === 'markdown') type = undefined;
    const save = type === undefined ? undefined : SAVE_WAYS_READ[type];
    if (save !== undefined) question.save = save;
    else if (type === undefined) {
      // A group, a repeating group and a button hold no answer of their own; the rest need a `type`.
      if (!['record', 'rows', 'empty'].includes(question.valueType))
        held.push({
          cause: 'H2',
          where: { ...at, key: `${Q}.type` },
          what: 'The question has no `type`, and its kind holds an answer.',
          toDo: `${AUTHOR} correct the form.`,
        });
    } else refuse(at, `${Q}.type`, type);
    if (marked.simpleValue) {
      const where = { ...at, key: `${O}.isSimpleValue` };
      if (question.save === 'personAttribute')
        reported.push({
          cause: 'P3',
          where,
          what: `"${question.label}": \`isSimpleValue\` does nothing; a detail of the person is sent as typed.`,
        });
      else hold(where, 'The key `isSimpleValue` is understood only on a detail of the person.');
    }
    if (units !== undefined) {
      const path = `${O}.units`;
      const where = { ...at, key: path };
      if (question.kind !== 'number')
        hold(where, 'The key `units` is understood only on a number.');
      else if (typeof units !== 'string') refuse(at, path, units);
      else {
        if (units.trim() !== '') question.settings.unit = units.trim();
        const known = (
          findConcept(dictionary, question.concept ?? '') as { units?: string } | undefined
        )?.units;
        const differs =
          known !== undefined && known !== units.trim()
            ? ` The dictionary's unit is "${known}".`
            : '';
        reported.push({
          cause: 'P3',
          where,
          what: `"${question.label}": the form's unit "${units}" is shown after the label and is not sent.${differs}`,
        });
      }
    }
    // A button that opens a part of the patient's chart takes no answer. One for a panel off the
    // closed list (the screen holds the same one) is read and not acted on (S7-Ki, S8-Pa).
    if (question.kind === 'markdown') question.save = 'notSaved';
    if (marked.multiple) {
      if (question.kind === 'drug') question.valueType = 'codedList';
      else
        hold(
          { ...at, key: `${O}.allowMultiple` },
          'The key `allowMultiple` is not carried on this kind of question.',
        );
    }
    // The answer of a fixed value is one concept; any other kind of value is not carried.
    const holds = findConcept(dictionary, question.concept ?? '')?.datatype;
    if (question.kind === 'fixed-value' && holds !== undefined && holds !== 'Coded')
      hold(
        { ...at, key: `${O}.concept` },
        'A `fixed-value` that is not a coded answer is not carried.',
      );
    if (question.kind === 'workspace-launcher') {
      question.save = 'notSaved';
      const panel = (raw['questionOptions'] as JsonObject | undefined)?.['workspaceName'];
      if (typeof panel !== 'string' || !PANELS.includes(panel))
        reported.push({
          cause: 'P3',
          where: at,
          what: `"${question.label}": the button is read and not acted on; it is done from the patient's chart.`,
        });
    }
    if (list.elsewhere) {
      question.settings.notKeptHere = true;
      reported.push({
        cause: 'P3',
        where: at,
        what: `"${question.label}": its list is not kept on this server, so it takes no answer and the place is not recorded.`,
      });
    }
    // A list of diagnoses, or of tests, in one question is a list of concepts (item 2, item 3).
    if (
      (question.save === 'diagnosis' || question.save === 'testOrder') &&
      question.kind === 'repeating' &&
      inner.length === 0
    )
      question.valueType = 'codedList';
    if (byDefault !== undefined) {
      if (question.valueType === 'codedList')
        question.settings.byDefault = Array.isArray(byDefault) ? byDefault : [String(byDefault)];
      else if (question.valueType === 'number' && Number.isFinite(Number(byDefault)))
        question.settings.byDefault = Number(byDefault);
      else if (!Array.isArray(byDefault)) question.settings.byDefault = byDefault;
    }
    if (named !== undefined && !(named === 'diagnoses' && list.name === 'diagnoses'))
      held.push({
        cause: 'H9',
        where: { ...at, key: `${O}.dataSource` },
        what: `The question names two lists: "${named}" (dataSource) and "${list.name ?? '(none named)'}" (datasource).`,
        toDo: `${AUTHOR} name one list, once.`,
      });
    else if (list.has && (list.name === undefined || !DATA_SOURCES.includes(list.name)))
      held.push({
        cause: 'H9',
        where: { ...at, key: `${O}.datasource` },
        what: `The list comes from the data source "${list.name ?? '(none named)'}", which is not on the closed list.`,
        toDo: `${AUTHOR} correct the form, or ask for the data source to be added to the engine.`,
      });
    else if (
      !list.has &&
      ['select', 'radio', 'checkbox', 'multiCheckbox', 'checkbox-searchable'].includes(
        question.kind,
      ) &&
      question.answers.length === 0 &&
      !kindIsHeld
    )
      held.push({
        cause: 'H9',
        where: { ...at, key: `${O}.answers` },
        what: 'The list of answers has no source: no answers and no data source.',
        toDo: `${AUTHOR} correct the form.`,
      });

    // A list whose every answer is a number, on a concept that holds a number, is a choice of
    // numbers by their labels; any other number among answers is refused.
    if (numbered.length > 0) {
      const holdsNumber =
        findConcept(dictionary, question.concept ?? '')?.datatype === 'Numeric' &&
        question.kind === 'select' &&
        numbered.length === question.answers.length;
      if (holdsNumber) {
        question.settings.numberChoices = numbered.map(({ answer, value }) => ({
          value,
          label: answer.label,
        }));
        question.answers = [];
        question.valueType = 'number';
      } else for (const { value, where } of numbered) refuse(where, `${O}.answers.concept`, value);
    }

    for (const concept of [question.concept, ...question.answers.map((answer) => answer.concept)]) {
      if (concept === undefined || concept === '') continue;
      concepts.add(concept);
      if (!namedConcepts.has(concept)) namedConcepts.set(concept, at);
      const found = findConcept(dictionary, concept);
      if (found && concept === question.concept) {
        const taken: NonNullable<Question['dictionary']> = {};
        if (found.allowDecimal === false) taken.wholeNumber = true;
        if (typeof found.limits?.lowAbsolute === 'number') taken.low = found.limits.lowAbsolute;
        if (typeof found.limits?.hiAbsolute === 'number') taken.high = found.limits.hiAbsolute;
        if (
          found.datatype === 'N/A' &&
          found.source !== 'stand-in' &&
          (question.valueType === 'coded' || question.valueType === 'codedList')
        )
          taken.noAnswers = true;
        if (Object.keys(taken).length > 0) question.dictionary = taken;
      }
      if (!found) {
        held.push({
          cause: 'H10',
          where: at,
          what: `The dictionary file does not have the concept ${concept}.`,
          toDo: `${AUTHOR} correct the concept, or have it added to the dictionary.`,
        });
      }
    }
    // A group inside a group is saved, plain or repeating. With two groups above it, or written
    // inside something in a group that is no group itself, it is read, and held: the plan has no
    // place for its answers.
    const above = inside === undefined ? 0 : (groupsDownTo.get(inside) ?? 0);
    if (question.save === 'obsGroup' && above > 0 && (above > 1 || inside?.save !== 'obsGroup'))
      held.push({
        cause: 'H12',
        where: { ...at, key: `${Q}.questionOptions.rendering` },
        what: `"${question.label || id}": a group inside a group is not built: its answers would not be saved.`,
        toDo: `${AUTHOR} nothing is wrong in the form; it opens when the engine can save this.`,
      });
    groupsDownTo.set(question, above + (question.save === 'obsGroup' ? 1 : 0));
    questions.push({ question, repeat, where: at, groups, ...(inside ? { inside } : {}) });
    const innerRepeat = question.kind === 'repeating' ? id : repeat;
    if (question.kind === 'repeating' && repeat !== undefined) repeatAbove.set(id, repeat);
    for (const item of inner)
      question.questions.push(
        ...readEntry(item, where, innerRepeat, [...groups, question.label], question),
      );
    return question;
  }

  const model: FormModel = { name: '', pages: [] };
  let sectionCount = 0;
  meet(
    file,
    '',
    {},
    {
      name: text((v) => (model.name = v), {}, 'name'),
      uuid: text((v) => (model.uuid = v), {}, 'uuid'),
      version: text((v) => (model.version = v), {}, 'version'),
      encounterType: text((v) => (model.encounterType = v), {}, 'encounterType'),
      processor: text((v) => (model.processor = v), {}, 'processor'),
      ...(o3
        ? {
            availableIntents: (list: Json) => {
              const offered = (Array.isArray(list) ? list : [list]).map((one) =>
                isObject(one) ? one['intent'] : undefined,
              );
              const where = { key: 'availableIntents' };
              reported.push({
                cause: 'P3',
                where,
                what: 'Intents are not carried: the form is read as "*".',
              });
              if (!offered.includes('*'))
                hold(where, 'A form that does not offer the intent "*" is not carried.');
              for (const one of Array.isArray(list) ? list : [list])
                if (isObject(one)) meet(one, 'availableIntents', {}, {});
            },
          }
        : {}),
      referencedForms: (list) => {
        if (!Array.isArray(list)) {
          refuse({}, 'referencedForms', list);
          return;
        }
        if (list.length > 0)
          held.push({
            cause: 'H11',
            where: { key: 'referencedForms' },
            what: 'The form names sub-forms in `referencedForms`; the sub-forms are not public.',
            toDo: `${AUTHOR} publish the form with its sub-forms put in.`,
          });
        for (const item of list) if (isObject(item)) meet(item, 'referencedForms', {}, {}, true);
      },
      pages: (pages) => {
        for (const writtenPage of pages as Json[]) {
          if (!isObject(writtenPage)) {
            refuse({}, 'pages', writtenPage);
            continue;
          }
          const label = typeof writtenPage['label'] === 'string' ? writtenPage['label'] : '';
          const rawPage = overlay(writtenPage, 'pages', { page: label });
          const page: Page = {
            label: typeof rawPage['label'] === 'string' ? rawPage['label'] : '',
            rules: [],
            sections: [],
          };
          const inPage: Place = { page: page.label };
          meet(rawPage, 'pages', inPage, {
            label: text(() => undefined, inPage, 'pages.label'),
            hide: (hide) => {
              if (!isObject(hide)) {
                refuse(inPage, 'pages.hide', hide);
                return;
              }
              meet(hide, 'pages.hide', inPage, {
                hideWhenExpression: (v) =>
                  void addRule(
                    page.rules,
                    'R12',
                    v,
                    inPage,
                    'pages.hide.hideWhenExpression',
                    null,
                    undefined,
                  ),
              });
            },
            sections: (sections) => {
              if (!Array.isArray(sections)) {
                refuse(inPage, 'pages.sections', sections);
                return;
              }
              for (const rawSection of sections) {
                if (!isObject(rawSection)) {
                  refuse(inPage, 'pages.sections', rawSection);
                  continue;
                }
                const open = rawSection['isExpanded'];
                const section: Section = {
                  startsOpen: open !== false && open !== 'false',
                  label: typeof rawSection['label'] === 'string' ? rawSection['label'] : '',
                  rules: [],
                  questions: [],
                };
                const inSection: Place = { ...inPage, section: section.label };
                sectionCount += 1;
                const written = rawSection['questionOptions'];
                const asGroup =
                  rawSection['type'] === 'obsGroup' &&
                  isObject(written) &&
                  written['rendering'] === 'group';
                if (asGroup) asGroups.add(rawSection);
                meet(rawSection, 'pages.sections', inSection, {
                  questionOptions: (value) => {
                    const path = 'pages.sections.questionOptions';
                    const where = { ...inSection, key: path };
                    if (asGroup)
                      reported.push({
                        cause: 'P3',
                        where,
                        what: `The section "${section.label}" is written as a group. Its questions are saved outside any group, as today.`,
                        toDo: `${AUTHOR} say whether a group was meant.`,
                      });
                    else hold(where, 'The section is written as if it were a question.');
                    for (const one of Array.isArray(value) ? value : [value])
                      if (isObject(one)) meet(one, path, inSection, {}, !asGroup);
                  },
                  required: (value) => {
                    const path = 'pages.sections.required';
                    const where = { ...inSection, key: path };
                    if (written !== undefined && !asGroup)
                      hold(where, 'The key `required` is not understood on this section.');
                    else if (![true, false, 'true', 'false'].includes(value as string | boolean))
                      refuse(inSection, path, value);
                    else
                      reported.push({
                        cause: 'P3',
                        where,
                        what: `\`required\` on the section "${section.label}" makes no question required, as today.`,
                        toDo: `${AUTHOR} say whether the section's questions were meant to be required.`,
                      });
                  },
                  label: text(() => undefined, inSection, 'pages.sections.label'),
                  hide: (hide) => {
                    if (!isObject(hide)) {
                      refuse(inSection, 'pages.sections.hide', hide);
                      return;
                    }
                    meet(hide, 'pages.sections.hide', inSection, {
                      hideWhenExpression: (v) =>
                        void addRule(
                          section.rules,
                          'R11',
                          v,
                          inSection,
                          'pages.sections.hide.hideWhenExpression',
                          null,
                          undefined,
                        ),
                    });
                  },
                  questions: (list) => {
                    if (!Array.isArray(list)) {
                      refuse(inSection, Q, list);
                      return;
                    }
                    for (const item of list)
                      section.questions.push(...readEntry(item, inSection, undefined));
                  },
                });
                page.sections.push(section);
              }
            },
          });
          model.pages.push(page);
        }
      },
    },
  );

  markNotKept(model);

  // One id on two or more questions (a "shared name") is reported and the form opens: each
  // question keeps its own answer under its own key, and a rule that names the id is told which
  // question it means by place, or is worked out once for each (specs/o4-forms-s8-amendment.md).
  // Two or more questions with no id at all are still held.
  const byId = new Map<string, Entry>();
  const sharing = new Map<string, Entry[]>();
  const keys = questionKeys(model);
  const keyOf = (entry: Entry): string => keys.get(entry.question) ?? entry.question.id;
  /** What the report says of each shared name, filled as the rules are read. */
  const sharedSaid = new Map<string, { finding: Finding; apart: boolean; rules: string[] }>();
  const placeOf = (entry: Entry): string =>
    [
      `"${entry.question.label}"`,
      ...[...entry.groups].reverse().map((group) => `in the group "${group}"`),
      `section "${entry.where.section ?? ''}"`,
      `page "${entry.where.page ?? ''}"`,
    ].join(', ');
  for (const entry of questions) {
    if (!byId.has(entry.question.id)) byId.set(entry.question.id, entry);
    sharing.set(entry.question.id, [...(sharing.get(entry.question.id) ?? []), entry]);
  }
  for (const [id, entries] of sharing) {
    const second = entries[1];
    if (second === undefined) continue;
    const count = entries.length === 2 ? 'two' : String(entries.length);
    const finding: Finding = {
      cause: 'H8',
      where: second.where,
      what: `The id "${id}" is on ${count} questions: ${entries.map(placeOf).join('; and ')}.`,
      toDo: `${AUTHOR} give each question an id of its own.`,
    };
    if (id === '') {
      held.push(finding);
      continue;
    }
    const parents = entries.map((entry) => entry.inside);
    const apart =
      parents.every((parent) => parent !== undefined) &&
      new Set(parents).size === parents.length &&
      !entries.some((entry) => parents.includes(entry.question));
    sharedSaid.set(id, { finding, apart, rules: [] });
  }
  /**
   * Which of the questions that share `name` a rule means, by place: the question the rule sits
   * on; else the only one in the rule's own group; else, with none in that group, the only one in
   * its own section. Otherwise it cannot be told, and the rule is read once for each of the
   * nearest that it could mean (those of its group; else of its section; else all of them).
   */
  const told = (name: string, owner: Question | null, where: Place): SharedName | null => {
    const sharers = sharing.get(name) ?? [];
    if (sharers.length < 2 || name === '') return null;
    const on = owner === null ? undefined : questions.find((entry) => entry.question === owner);
    if (on && sharers.includes(on)) return { name, by: 'itself', keys: [keyOf(on)] };
    const inGroup = sharers.filter((one) => on?.inside !== undefined && one.inside === on.inside);
    const [onlyInGroup] = inGroup;
    if (inGroup.length === 1 && onlyInGroup)
      return { name, by: 'group', keys: [keyOf(onlyInGroup)] };
    const inSection = sharers.filter(
      (one) =>
        where.section !== undefined &&
        one.where.section === where.section &&
        one.where.page === where.page,
    );
    const [onlyInSection] = inSection;
    if (inGroup.length === 0 && inSection.length === 1 && onlyInSection)
      return { name, by: 'section', keys: [keyOf(onlyInSection)] };
    const nearest = inGroup.length > 1 ? inGroup : inSection.length > 1 ? inSection : sharers;
    return { name, by: 'cannotBeTold', keys: nearest.map(keyOf) };
  };
  const toldWords = (one: SharedName): string => {
    const which = (key: string): string => {
      const entry = questions.find((each) => keyOf(each) === key);
      const nth = (sharing.get(one.name) ?? []).findIndex((each) => each === entry) + 1;
      return `question ${String(nth)}`;
    };
    return one.by === 'itself'
      ? `taken to mean its own question (${which(one.keys[0] ?? '')})`
      : one.by === 'group'
        ? `taken to mean ${which(one.keys[0] ?? '')}, the only one in its own group`
        : one.by === 'section'
          ? `taken to mean ${which(one.keys[0] ?? '')}, the only one in its own section`
          : `cannot be told by place: worked out once for each of ${one.keys.map(which).join(', ')}`;
  };
  // A question that takes an answer and has no id is one no rule can name and no report can point
  // to by id: the form is held even when it is the only one (the owner, 22 Dec 2026; section 20a,
  // item 3). Two or more of them share the id "" and are held just above.
  const nameless = sharing.get('') ?? [];
  const alone = nameless[0];
  if (
    alone !== undefined &&
    nameless.length === 1 &&
    alone.question.save !== 'notSaved' &&
    alone.question.save !== 'obsGroup'
  )
    held.push({
      cause: 'H8',
      where: alone.where,
      what: `A question has no id: ${placeOf(alone)}.`,
      toDo: `${AUTHOR} give the question an id of its own.`,
    });
  const questionTypes = new Map([...byId].map(([id, entry]) => [id, entry.question.valueType]));

  // Parse, lower and type every rule, now that every question is known.
  const rulesBySite: Partial<Record<RuleSite, number>> = {};
  let rulesTyped = 0;
  let tickBoxComparisons = 0;
  const dateParts = new Set(
    questions
      .filter((entry) => entry.question.hasDatePart === true)
      .map((entry) => entry.question.id),
  );
  const timeQuestions = new Set(
    [...byId].filter(([, entry]) => entry.question.kind === 'time').map(([id]) => id),
  );
  const order = [...byId.keys()];
  const hideEdges = new Map<string, Set<string>>(order.map((id) => [id, new Set<string>()]));
  const selfHidden = new Map<string, string>();
  const hides = new Set<RuleSite>(['R1', 'R7', 'R10', 'R11', 'R12']);
  const dropDowns = ['select', 'select-concept-answers', 'ui-select-extended'];
  for (const { rule, owner, repeat, datePart, direct } of pending) {
    rulesBySite[rule.site] = (rulesBySite[rule.site] ?? 0) + 1;
    if (direct) {
      // "Required when": the text is the id of the question it waits on.
      const known = byId.get(rule.text);
      if (known === undefined)
        reported.push({
          cause: 'P1',
          where: rule.where,
          what: `The rule names \`${rule.text}\`, and no question in the form has that id.`,
          ruleText: rule.text,
        });
      rule.tree = {
        kind: 'questionValue',
        name: rule.text,
        part: 'answer',
        types:
          known === undefined
            ? ['empty']
            : ([known.question.valueType, 'empty'].sort() as ValueType[]),
      };
      const waitsOn = told(rule.text, owner, rule.where);
      if (waitsOn) {
        rule.shared = [waitsOn];
        sharedSaid
          .get(rule.text)
          ?.rules.push(
            `Rule "required when", on ${ruleOn(owner, rule.where)}: ${toldWords(waitsOn)}`,
          );
      }
      rulesTyped += 1;
      continue;
    }
    // The one rule that reaches outside the form, told by its whole shape: turned into a typed
    // lookup on the question, and no rule is kept. Only as a text question's own last-visit
    // rule, outside a repeating group; in any other place the text is lowered as any other rule,
    // and its names hold the form.
    const lookup =
      rule.site === 'R13' &&
      owner !== null &&
      owner.valueType === 'text' &&
      repeat === undefined &&
      rule.where.key === `${Q}.historicalExpression`
        ? parseNoteLookup(rule.text)
        : null;
    if (lookup !== null && owner !== null) {
      owner.settings.noteLookup = lookup;
      owner.rules.splice(owner.rules.indexOf(rule), 1);
      reported.push({
        cause: 'P7',
        where: rule.where,
        what: `The rule asks the server for a note of this same visit (encounter type \`${lookup.encounterType}\`, concept \`${lookup.concept}\`). It is read as a lookup: what is found is offered beside the question, and never filled in.`,
        ruleText: rule.text,
      });
      rulesTyped += 1;
      continue;
    }
    const parsed = parseRule(rule.text, dialect.helpers);
    if (!parsed.ok) {
      held.push({
        cause: parsed.cause === 'notBuilt' ? 'H4' : parsed.cause,
        where: rule.where,
        what:
          parsed.cause === 'H3'
            ? `The rule cannot be read: ${parsed.reason}.`
            : o3
              ? `Not carried: the rule reaches outside what a rule may do: ${parsed.reason}.`
              : `The rule reaches outside what a rule may do: ${parsed.reason}.`,
        toDo: `${AUTHOR} correct the rule.`,
        ruleText: rule.text,
      });
      continue;
    }
    // A name is the form's own question of that id where the form has one, `visitType` among them
    // (section 22f). `encDate` is left: it is worked out from the question, or else the encounter.
    walk(parsed.tree, (node) => {
      if (node.kind === 'patientFact' && node.name !== 'encDate' && byId.has(node.name))
        Object.assign(node, { kind: 'questionValue', part: 'answer' });
    });
    const codedType = (type: ValueType | undefined): boolean =>
      type === 'coded' || type === 'codedList';
    for (const concept of conceptsIn(parsed.tree, (side) =>
      side.kind !== 'questionValue'
        ? false
        : codedType(
            side.part === 'myValue' ? owner?.valueType : byId.get(side.name)?.question.valueType,
          ),
    ))
      if (!namedConcepts.has(concept)) namedConcepts.set(concept, rule.where);
    // From outside a repeating group, a question inside it means the list of its values (decision 4).
    const across = namesIn(parsed.tree).filter(
      (name) =>
        byId.get(name) !== undefined &&
        byId.get(name)?.repeat !== undefined &&
        !sharesRows(byId.get(name)?.repeat, repeat),
    );
    const typesHere = new Map(questionTypes);
    for (const name of across) typesHere.set(name, 'rows');
    const isCondition = rule.where.key?.endsWith('historicalPrepopulateCondition') === true;
    const noMyValue =
      rule.site === 'R11' || rule.site === 'R12' || rule.site === 'R3' || owner === null;
    const myValueType: ValueType | null = noMyValue
      ? null
      : datePart && (rule.site === 'R7' || rule.site === 'R8')
        ? 'date'
        : owner.valueType;
    // Each shared name the rule uses, told by place; and every way the rule can then be read.
    const shared = namesIn(parsed.tree)
      .map((name) => told(name, owner, rule.where))
      .filter((one): one is SharedName => one !== null);
    let ways: Record<string, string>[] = [{}];
    for (const one of shared)
      ways = ways.flatMap((way) => one.keys.map((key) => ({ ...way, [one.name]: key })));
    const untold = shared.filter((one) => one.by === 'cannotBeTold');
    for (const one of shared)
      sharedSaid
        .get(one.name)
        ?.rules.push(`Rule \`${rule.text}\`, on ${ruleOn(owner, rule.where)}: ${toldWords(one)}`);
    const typeWith = (questionTypesNow: Map<string, ValueType>) =>
      typeRule(parsed.tree, {
        site: rule.site,
        myValueType,
        ...(isCondition ? { isCondition: true } : {}),
        ...(owner && !isCondition && (rule.site === 'R6' || rule.site === 'R13')
          ? {
              resultType: datePart ? ('date' as const) : owner.valueType,
              ...(datePart ? { resultForDatePart: true } : {}),
              resultAnswers: datePart ? [] : owner.answers.map((answer) => answer.concept),
            }
          : {}),
        ...(owner && rule.site === 'R13' && !datePart ? { histValueType: owner.valueType } : {}),
        questionTypes: questionTypesNow,
        dateParts,
        timeQuestions,
        ...(myValueType !== null && !datePart && owner?.kind === 'time'
          ? { myValueIsTime: true }
          : {}),
        dictionary,
        moreHelpers: dialect.helpers,
      });
    const typed = ways.map((way) => {
      const typesNow = new Map(typesHere);
      for (const [name, key] of Object.entries(way)) {
        const meant = questions.find((entry) => keyOf(entry) === key);
        if (!meant) continue;
        // A name that cannot be told is worked out row by row, so it is one answer, not the list.
        const overRows =
          meant.repeat !== undefined &&
          !sharesRows(meant.repeat, repeat) &&
          !untold.some((one) => one.name === name);
        typesNow.set(name, overRows ? 'rows' : meant.question.valueType);
      }
      return { way, result: typeWith(typesNow) };
    });
    const first = typed[0] as (typeof typed)[number];
    // What every reading found, each thing once; one reading's findings are left as they are.
    const foundOnce = new Map<string, (typeof first.result.findings)[number]>();
    for (const each of typed)
      for (const finding of each.result.findings)
        if (!foundOnce.has(`${finding.cause} ${finding.what}`))
          foundOnce.set(`${finding.cause} ${finding.what}`, finding);
    const result =
      typed.length === 1 ? first.result : { ...first.result, findings: [...foundOnce.values()] };
    tickBoxComparisons += result.tickBoxComparisons;
    for (const node of lastVisits(result.tree)) concepts.add(node);
    const inertRule = result.findings.some((finding) => finding.inert === true);
    let ruleHeld = false;
    const said = new Map<string, number>();
    for (const finding of result.findings)
      said.set(
        `${finding.cause} ${finding.what}`,
        (said.get(`${finding.cause} ${finding.what}`) ?? 0) + 1,
      );
    for (const finding of result.findings) {
      // One line for each thing found in a rule, with how many times.
      const times = said.get(`${finding.cause} ${finding.what}`) ?? 0;
      if (times === 0) continue;
      said.set(`${finding.cause} ${finding.what}`, 0);
      if (times > 1) finding.what += ` (${String(times)} times in this rule)`;
      const full: Finding = {
        cause: finding.cause,
        where: rule.where,
        what: `The rule ${finding.what}.`,
        ruleText: rule.text,
      };
      if (finding.cause.startsWith('H')) {
        ruleHeld = true;
        held.push({ ...full, toDo: `${AUTHOR} correct the rule.` });
      } else reported.push(full);
    }
    // A value has no safe side: a calculation, a last-visit rule or an alert that names a shared
    // name that cannot be told holds the form.
    if (
      !ruleHeld &&
      untold.length > 0 &&
      (rule.site === 'R5' || rule.site === 'R6' || rule.site === 'R13')
    ) {
      ruleHeld = true;
      held.push({
        cause: 'H8',
        where: rule.where,
        what: `The rule gives a value or an alert and names ${untold.map((one) => `"${one.name}"`).join(', ')}, an id that several questions share; which of them it means cannot be told by place.`,
        toDo: `${AUTHOR} give each question an id of its own.`,
        ruleText: rule.text,
      });
    }
    if (!ruleHeld) {
      // A rule that can never give its question anything is read and counted, and never worked out.
      if (!inertRule) {
        rule.tree = result.tree;
        if (shared.length > 0) rule.shared = shared;
        if (typed.length > 1)
          rule.readings = typed.map((each) => ({ means: each.way, tree: each.result.tree }));
      }
      rulesTyped += 1;
    }
    if (
      (rule.site === 'R9' || rule.site === 'R10') &&
      owner !== null &&
      dropDowns.includes(owner.kind) &&
      isMyValueIs(result.tree)
    )
      reported.push({
        cause: 'P5',
        where: rule.where,
        what: "The rule compares `myValue` with one answer's id on a drop-down: it is not acted on, as today.",
        ruleText: rule.text,
      });
    // Fixed parts are folded before loops are looked for.
    if (!ruleHeld && rule.acts) {
      const fixed = constantOf(result.tree);
      const yesNoRule =
        rule.site !== 'R3' && rule.site !== 'R6' && (rule.site !== 'R13' || isCondition);
      if (yesNoRule && fixed === false)
        reported.push({
          cause: 'P7',
          where: rule.where,
          what: 'The rule works out the same whatever is entered: it is never yes.',
          ruleText: rule.text,
        });
      else if (yesNoRule && fixed === true && hides.has(rule.site))
        reported.push({
          cause: 'P7',
          where: rule.where,
          what: 'The hide works out the same whatever is entered: it is always yes, so the thing is never shown.',
          ruleText: rule.text,
        });
    }
    // A section or page whose rule asks about a question inside itself would take away the answer
    // that hid it, and come back empty: the form is held (amendment, part 0a; section 18b, item 1).
    // A part of the rule that folds away is not asked, as for a question's own hide.
    if ((rule.site === 'R11' || rule.site === 'R12') && rule.acts && !ruleHeld) {
      const part = rule.site === 'R11' ? 'section' : 'page';
      const inside = liveNames(result.tree).filter((name) =>
        questions.some(
          (entry) =>
            entry.question.id === name &&
            entry.where.page === rule.where.page &&
            (part === 'page' || entry.where.section === rule.where.section),
        ),
      );
      if (inside.length > 0)
        held.push({
          cause: 'H7',
          where: rule.where,
          what: `The ${part} is hidden by the answer to ${inside.map((name) => `"${name}"`).join(', ')}, asked inside it.`,
          ruleText: rule.text,
          toDo: `${AUTHOR} change the ${part}'s hide rule, so that it asks about a question outside it.`,
        });
    }
    // Shown only for an answer the question asked about does not offer: never shown (S7-H8).
    if (rule.site === 'R1' && rule.acts && !ruleHeld && owner !== null) {
      const never = (node: RuleNode): boolean => {
        if (node.kind === 'logic' && node.op === 'or') return node.parts.some(never);
        if (node.kind !== 'comparison' || (node.op !== '!==' && node.op !== '!=')) return false;
        const { left, right } = node;
        if (left.kind !== 'questionValue' || left.part !== 'answer') return false;
        if (right.kind !== 'value' || typeof right.value !== 'string') return false;
        const offered = questions.find((entry) => entry.question.id === left.name)?.question
          .answers;
        const wanted = right.value.toLowerCase();
        return (
          offered !== undefined &&
          offered.length > 0 &&
          !offered.some((answer) => answer.concept.toLowerCase() === wanted)
        );
      };
      if (never(result.tree))
        reported.push({
          cause: 'P7',
          where: rule.where,
          what: 'The question is shown only for an answer that the question it asks about does not offer, so it is never shown.',
          ruleText: rule.text,
        });
    }
    if (rule.site === 'R1' && owner !== null) {
      const live = liveNames(result.tree).filter((name) => hideEdges.has(name));
      if (live.includes(owner.id)) selfHidden.set(owner.id, rule.text);
      else for (const name of live) hideEdges.get(owner.id)?.add(name);
    }
  }
  for (const entry of questions)
    if (selfHidden.has(entry.question.id) && byId.get(entry.question.id) === entry) {
      held.push({
        cause: 'H7',
        where: entry.where,
        // By its label, which is what the form's author sees, and its id, which a rule names.
        what: `The question "${entry.question.label}" (id "${entry.question.id}") is hidden by its own answer.`,
        ruleText: selfHidden.get(entry.question.id) as string,
        toDo: `${AUTHOR} change the hide rule, so that it does not ask the question's own answer.`,
      });
      selfHidden.delete(entry.question.id);
    }
  for (const entry of questions) {
    const short = entry.question.shortHide;
    if (short && short.field !== entry.question.id && hideEdges.has(short.field))
      hideEdges.get(entry.question.id)?.add(short.field);
    const only = entry.question.answeredOnlyIf;
    if (only && !byId.has(only.question))
      reported.push({
        cause: 'P1',
        where: entry.where,
        what: `The check names \`${only.question}\`, and no question in the form has that id.`,
      });
  }
  for (const ring of rings(hideEdges, order)) {
    const first = byId.get(ring[0] as string);
    const each = ring.map((id) => {
      const by = byId
        .get(id)
        ?.question.rules.filter((rule) => rule.acts && rule.site === 'R1')
        .map((rule) => `\`${rule.text}\``);
      return by === undefined || by.length === 0
        ? `"${id}"`
        : `"${id}" is hidden when ${by.join(' or ')}`;
    });
    held.push({
      cause: 'H6',
      where: first?.where ?? {},
      what: `These questions hide one another in a ring: ${each.join('; ')}.`,
      toDo: `${AUTHOR} change one of the hide rules, so that the ring is broken.`,
    });
  }
  for (const { name, where } of requiredTexts) {
    const waited = byId.get(name)?.question;
    if (waited?.valueType !== 'coded' || sharing.get(name)?.length !== 1)
      hold(
        where,
        `A \`required\` rule that asks \`${name}\` is not carried: it is no one coded question.`,
      );
  }
  for (const short of shortHides)
    if (!byId.has(short.field))
      reported.push({
        cause: 'P1',
        where: short.where,
        what: `The hide names \`${short.field}\`, and no question in the form has that id.`,
      });

  // The short hide and the short check name a question as a rule does, and are told the same way.
  for (const entry of questions) {
    const { shortHide, answeredOnlyIf } = entry.question;
    const tell = (name: string, what: string): string[] | undefined => {
      const one = told(name, entry.question, entry.where);
      if (!one) return undefined;
      sharedSaid
        .get(name)
        ?.rules.push(`${what}, on ${ruleOn(entry.question, entry.where)}: ${toldWords(one)}`);
      return one.keys;
    };
    if (shortHide) {
      const keys = tell(shortHide.field, 'Its short hide');
      if (keys) shortHide.keys = keys;
    }
    if (answeredOnlyIf) {
      const keys = tell(answeredOnlyIf.question, 'Its check "answered only if"');
      if (keys) answeredOnlyIf.keys = keys;
    }
  }
  for (const said of sharedSaid.values()) {
    reported.push({
      cause: 'P9',
      where: said.finding.where,
      what:
        said.apart && said.rules.length === 0
          ? `${said.finding.what} Each is inside a different group and no rule names the id, so the form opens.`
          : said.rules.length === 0
            ? `${said.finding.what} No rule names the id; each question keeps its own answer.`
            : `${said.finding.what} Each question keeps its own answer. ${said.rules.map((rule) => `${rule}.`).join(' ')}`,
      toDo: said.finding.toDo as string,
    });
  }
  // Where the form is followed and looks wrong, the report says so by question (S7 79).
  for (const [id, what] of LOOKS_WRONG[model.name] ?? []) {
    const entry = byId.get(id);
    if (!entry) continue;
    reported.push({
      cause: 'P10',
      where: entry.where,
      what: `"${entry.question.label.replace(/:\s*$/, '')}": ${what}: as AMPATH wrote it; looks wrong; waiting on the project owner.`,
    });
  }
  // An id of another shape is asked for as written, and told to the form's author (S9-Pf).
  for (const entry of byId.values())
    for (const concept of entry.question.answeredOnlyIf?.answers ?? [])
      if (!namedConcepts.has(concept)) namedConcepts.set(concept, entry.where);
  // Several ids written as one, joined by commas, are no id, and have their own line already.
  for (const { rule } of pending)
    for (const concept of (rule.answers ?? []).filter((each) => !each.includes(',')))
      if (!namedConcepts.has(concept)) namedConcepts.set(concept, rule.where);
  for (const [concept, where] of namedConcepts)
    if (concept.length !== 36)
      reported.push({
        cause: 'P4',
        where,
        what: `The form writes the concept \`${concept}\`, which is not an id of 36 characters: it is asked of the server as written.`,
      });
  const standIns = [...concepts].filter(
    (concept) => findConcept(dictionary, concept)?.source === 'stand-in',
  ).length;
  if (standIns > 0) {
    reported.push({
      cause: 'P11',
      where: {},
      what: `${String(standIns)} of the form's ${String(concepts.size)} concepts are stand-ins, made from the form's own wording.`,
    });
  }

  const report: ReadResult['report'] = {
    dialect: dialect.name,
    form: {
      name: model.name,
      ...(model.uuid !== undefined ? { uuid: model.uuid } : {}),
      ...(model.version !== undefined ? { version: model.version } : {}),
    },
    state:
      held.length > 0
        ? 'held'
        : notBuilt.length > 0
          ? 'not judged'
          : reported.length > 0
            ? 'would open whole, with things reported'
            : 'would open whole, nothing reported',
    held,
    reported,
    notBuilt,
    counts: {
      pages: model.pages.length,
      sections: sectionCount,
      questions: questions.length,
      rules: pending.length,
      rulesBySite,
      rulesTyped,
      rulesWavedThrough: 0,
      tickBoxComparisons,
      keysMet: Object.fromEntries(
        Object.entries(keysMet).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
      ),
      conceptsNamed: concepts.size,
      standInConcepts: standIns,
    },
  };
  return { model, report };
}

function isMyValueIs(tree: RuleNode): boolean {
  return (
    tree.kind === 'comparison' &&
    (tree.op === '===' || tree.op === '!==') &&
    tree.left.kind === 'questionValue' &&
    tree.left.part === 'myValue' &&
    tree.right.kind === 'value' &&
    typeof tree.right.value === 'string'
  );
}

function walk(node: RuleNode, each: (node: RuleNode) => void): void {
  each(node);
  const children: RuleNode[] =
    node.kind === 'list'
      ? node.items
      : node.kind === 'comparison'
        ? [node.left, node.right]
        : node.kind === 'tickBoxHolds'
          ? [node.list, node.answer]
          : node.kind === 'logic' || node.kind === 'arithmetic'
            ? node.parts
            : node.kind === 'ifThenElse'
              ? [node.test, node.then, node.else]
              : node.kind === 'helper'
                ? node.args
                : node.kind === 'dateOperation'
                  ? [
                      ...(node.start ? [node.start] : []),
                      ...node.calls.flatMap((call) => call.args),
                    ]
                  : node.kind === 'lastVisitPart'
                    ? node.of
                      ? [node.of]
                      : []
                    : node.kind === 'listTest'
                      ? [node.of, ...(node.arg ? [node.arg] : [])]
                      : node.kind === 'patternTest'
                        ? [node.of]
                        : [];
  for (const child of children) walk(child, each);
}
function namesIn(tree: RuleNode): string[] {
  const names = new Set<string>();
  walk(tree, (node) => {
    if (node.kind === 'questionValue' && node.part !== 'myValue') names.add(node.name);
  });
  return [...names];
}
function lastVisits(tree: RuleNode): string[] {
  const found: string[] = [];
  walk(tree, (node) => {
    if (node.kind === 'lastVisit') {
      found.push(node.concept);
      if (node.group !== undefined) found.push(node.group);
    }
  });
  return found;
}
