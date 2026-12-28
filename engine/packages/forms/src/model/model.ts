// Part B: the form model. Data only. Everything past the reader works from these types.
// specs/o4-forms-s1-amendment.md has the closed lists; the names here are theirs.

/** The types a value in a rule can have. A node's type is a set of these: every one it may be. */
export const VALUE_TYPES = [
  'number',
  'text',
  'date',
  'coded',
  'codedList',
  'rows',
  'record',
  'yesNo',
  'empty',
] as const;
export type ValueType = (typeof VALUE_TYPES)[number];

/** Rule sites R1 to R13 of the amendment. */
export const RULE_SITES = [
  'R1',
  'R2',
  'R3',
  'R4',
  'R5',
  'R6',
  'R7',
  'R8',
  'R9',
  'R10',
  'R11',
  'R12',
  'R13',
] as const;
export type RuleSite = (typeof RULE_SITES)[number];

/** The closed list of rule kinds, in the amendment's order (1 to 15). */
export const RULE_KINDS = [
  'value',
  'list',
  'questionValue',
  'patientFact',
  'comparison',
  'tickBoxHolds',
  'logic',
  'ifThenElse',
  'arithmetic',
  'helper',
  'dateOperation',
  'lastVisit',
  'lastVisitPart',
  'listTest',
  'patternTest',
] as const;
export type RuleKind = (typeof RULE_KINDS)[number];

export type ComparisonOp = '===' | '!==' | '<' | '<=' | '>' | '>=' | '==' | '!=';

/** A rule as a tree of the closed kinds. `types` is absent until the type step has run. */
export type RuleNode = (
  | { kind: 'value'; value: number | string | boolean | null }
  | { kind: 'list'; items: RuleNode[] }
  | { kind: 'questionValue'; name: string; part: 'answer' | 'date' | 'myValue' }
  | { kind: 'patientFact'; name: PatientFact }
  | { kind: 'comparison'; op: ComparisonOp; left: RuleNode; right: RuleNode }
  | { kind: 'tickBoxHolds'; negated: boolean; list: RuleNode; answer: RuleNode }
  | { kind: 'logic'; op: 'and' | 'or' | 'not'; parts: RuleNode[]; forValue?: true }
  | { kind: 'ifThenElse'; test: RuleNode; then: RuleNode; else: RuleNode }
  | { kind: 'arithmetic'; op: '+' | '-' | '*' | '/' | '%' | 'negate'; parts: RuleNode[] }
  | { kind: 'helper'; name: string; args: RuleNode[] }
  /**
   * `group`: the lookup was written "group.member"; `concept` is the member, looked for inside a
   * group of that concept only. `inert`: the lookup was given two values and can never find
   * anything (sprint 7, shapes C and D).
   */
  | { kind: 'lastVisit'; concept: string; group?: string; inert?: true }
  /** Kind 11: `moment(x)`, `new moment(x)` or `dayjs(x)` (`start` null for none), then listed methods in order. */
  | {
      kind: 'dateOperation';
      library: 'moment' | 'dayjs';
      start: RuleNode | null;
      calls: { method: DateMethod; args: RuleNode[] }[];
    }
  /** Kind 13, on a last-visit value only: a test of its kind, a field, an item, or `histValue` itself. */
  | {
      kind: 'lastVisitPart';
      part: 'typeof' | 'isArray' | 'field' | 'item' | 'histValue';
      of?: RuleNode;
      name?: string;
      index?: number;
    }
  /** Kind 14: `indexOf`, `includes`, `length`, and `some` with the one named test on identifiers. */
  | {
      kind: 'listTest';
      test: 'indexOf' | 'includes' | 'length' | 'identifierTypeIs';
      of: RuleNode;
      arg?: RuleNode;
      /** For `identifierTypeIs`: the identifier type's uuid written out in the rule. */
      uuid?: string;
    }
  /** Kind 15: a pattern written out, with `.test`. */
  | { kind: 'patternTest'; pattern: string; flags: string; of: RuleNode }
) & { types?: ValueType[] };

/** The methods on a date that rules may call (the spec's vocabulary). */
export const DATE_METHODS = [
  'isBefore',
  'isAfter',
  'isSame',
  'diff',
  'add',
  'subtract',
  'startOf',
  'isValid',
  'format',
  'toDate',
] as const;
export type DateMethod = (typeof DATE_METHODS)[number];

export const PATIENT_FACTS = [
  'age',
  'sex',
  'birthdate',
  'encDate',
  'visitTypeUuid',
  'visitType',
  'identifiers',
] as const;
export type PatientFact = (typeof PATIENT_FACTS)[number];

/** Where something sits in the form, for a finding's words. */
export interface Place {
  page?: string;
  section?: string;
  /** The question's id, exactly as written. */
  question?: string;
  /** An answer's concept, for a rule on a single answer. */
  answer?: string;
  /** The key, by its place in the file, as the key table writes it. */
  key?: string;
}

export interface Rule {
  site: RuleSite;
  /** The rule's text exactly as the file has it. */
  text: string;
  where: Place;
  /** False for a rule on a key no engine reads (`disable.disableExpression`): read and typed, never acted on. */
  acts: boolean;
  /** The typed tree; null when the rule was not parsed, lowered or typed (a finding says why). */
  tree: RuleNode | null;
  /** For a check (R4, R8): the message shown when it refuses. For an alert (R5): its words. */
  message?: string;
  /** For R3: the answers of the other question that make this one required. */
  answers?: string[];
  /**
   * Present where the rule names an id that several questions share: for each such name, the
   * questions it could mean, by their keys (`questionKeys`), and how that was told. One key: told
   * by place. Several: it cannot be told, and the rule is worked out once for each.
   */
  shared?: SharedName[];
  /**
   * Present where at least one name cannot be told: the rule typed once for each way of reading
   * it, `means` giving the one key each shared name stands for in that reading. `tree` is then the
   * first reading's.
   */
  readings?: RuleReading[];
}

/** How a rule's shared name was told: the rule sits on one of the questions; one is alone in its group; alone in its section. */
export type ToldBy = 'itself' | 'group' | 'section' | 'cannotBeTold';
export interface SharedName {
  name: string;
  by: ToldBy;
  keys: string[];
}
export interface RuleReading {
  means: Record<string, string>;
  tree: RuleNode;
}

/** The closed list of kinds of question (`questionOptions.rendering`). `numeric` is read as `number`. */
export const QUESTION_KINDS = [
  'number',
  'decimal',
  'text',
  'textarea',
  'date',
  'datetime',
  'time',
  'select',
  'radio',
  'checkbox',
  'multiCheckbox',
  'select-concept-answers',
  'group',
  'repeating',
  'ui-select-extended',
  'remote-select',
  'problem',
  'drug',
  'file',
  'workspace-launcher',
  'encounter-location',
] as const;
export type QuestionKind = (typeof QUESTION_KINDS)[number];

/** Kinds the model has gained since: a key table says whether a file may write them. */
export const MORE_QUESTION_KINDS = [
  'markdown',
  'toggle',
  'fixed-value',
  'checkbox-searchable',
] as const;
export type MoreQuestionKind = (typeof MORE_QUESTION_KINDS)[number];

/** Ways of being saved (the file's `type`), "not saved" among them. Only triage's are here yet. */
export const SAVE_WAYS = [
  'obs',
  'obsGroup',
  'encounterDatetime',
  'encounterProvider',
  'encounterLocation',
  'diagnosis',
  'testOrder',
  'personAttribute',
  'notSaved',
] as const;
export type SaveWay = (typeof SAVE_WAYS)[number];

export interface Answer {
  concept: string;
  label: string;
  rules: Rule[];
}

export type ReturnDates = { unit: 'days' | 'weeks'; numbers: number[] } | { unit: 'neither' };

/**
 * A calculated question the nurse may also answer while the calculation gives nothing (Q14): one
 * the form marks required and not read-only, which could otherwise never be saved. Every other
 * calculated question takes no answer (sprint 2, S2-13 and S2-17).
 */
export function nurseMayAnswer(question: Question): boolean {
  return question.settings.required === true && question.settings.readOnly !== true;
}

/** A number as it may be written: digits, a sign, a decimal point, an exponent. */
export const NUMBER_WRITTEN = /^\s*[-+]?(\d+(\.\d*)?|\.\d+)([eE][-+]?\d+)?\s*$/;

/**
 * A holder: an entry that has a label and questions and nothing else. It is no question: it has no
 * answer and nothing is saved for it. Its questions stand where it stands, under its label.
 */
export interface Holder {
  label: string;
}

export interface Question {
  /** Exactly as written; never tidied. */
  id: string;
  label: string;
  kind: QuestionKind | MoreQuestionKind;
  save: SaveWay;
  /** The type of the question's own answer, from its kind. */
  valueType: ValueType;
  concept?: string;
  answers: Answer[];
  /** Plain settings, read in sprint 1 and acted on later. */
  settings: {
    required?: boolean;
    readOnly?: boolean;
    min?: number;
    max?: number;
    rows?: number;
    allowFutureDates?: boolean;
    rangeAlert?: boolean;
    decimalPlaces?: number;
    /** `disable: "true"`: never to be typed in; what it holds is kept. */
    disabled?: boolean;
    /** `resetValueOnDisable: false`: a rule that disables keeps the answer. */
    keepWhenDisabled?: boolean;
    /** `historicalPrepopulate: "true"`: filled from the last visit. */
    prefill?: boolean;
    /** The form asks for the most recent earlier value: shown, and taken by a button. */
    mostRecentValue?: boolean;
    /**
     * The form asks for a note of this same visit: the newest encounter of this type in the visit,
     * and its answer to this concept (sprint 9, Q4). Offered beside the question, never filled in.
     */
    noteLookup?: { encounterType: string; concept: string };
    /** `rank`, on a diagnosis question: sent as the form writes it (sprint 6, K4). */
    rank?: number;
    /** A test order's `orderType`, and its care setting (`orderSettingUuid`) (K7). */
    orderType?: string;
    careSetting?: string;
    /** A person's detail: the attribute type's id (K8). */
    attributeType?: string;
    /** The `number` check: its message, or empty where the form writes none (F038). */
    numberCheck?: string;
    /** `default`: the answer a question of a new form starts with (F044). */
    byDefault?: string | number | string[];
    /** A list whose answers are numbers: the choices, by their labels, in the form's order. */
    numberChoices?: { value: number; label: string }[];
    /** `weeksList`: the numbers of the return-date buttons and their unit (S7-Kf). */
    returnDates?: ReturnDates;
    /** A number's `units`, as written: shown after the label, never sent (S8-Se). */
    unit?: string;
    /** `questionInfo`: the form's help words. */
    help?: string;
    /** Its list is at an address outside the server: it takes no answer (S7-Fk). */
    notKeptHere?: boolean;
    /** A second question of the encounter's date, place or provider: its answer is not saved. */
    notKept?: 'date' | 'place' | 'provider';
    /** The words a question that only shows text holds, as written. */
    words?: string[];
    /** The words on the two sides of a toggle. */
    toggleLabels?: { yes: string; no: string };
    /** Only places with this tag may be chosen. */
    locationTag?: string;
    /** Only these concepts may be chosen as a diagnosis: by their classes, or by the set. */
    diagnosisFrom?: { conceptClasses?: string[]; conceptSet?: string };
    /** Only files of these kinds may be attached. */
    fileTypes?: string[];
  };
  /** The short hide: shown only when `field`'s answer is among `values` (a tick list: every tick). */
  /** `keys`: where `field` is an id several share, the questions it could mean (one if told by place). */
  shortHide?: { field: string; values: string[]; keys?: string[] };
  /** `conditionalAnswered`: refused when answered and `question`'s answer is not one of `answers`. */
  answeredOnlyIf?: { question: string; answers: string[]; message?: string; keys?: string[] };
  /**
   * What the dictionary says of the question's concept that the state acts on: whole numbers only,
   * and the dictionary's own limits (specs/o4-forms-s2-amendment.md, S2-3 and S2-6).
   */
  dictionary?: {
    wholeNumber?: boolean;
    low?: number;
    high?: number;
    /** A coded question whose concept holds no kind of answer on the server (S9-Ma). */
    noAnswers?: boolean;
  };
  /** Every rule of this question, each with its site. */
  rules: Rule[];
  /** True when the question has a date part (`showDate` or `shownDateOptions`); its rules are at R7, R8 and R13. */
  hasDatePart?: boolean;
  /** The questions inside a group or a repeating group. */
  questions: Question[];
  /**
   * The holders this question is written inside, within its section or group, outermost first. One
   * object for each holder, so questions of one holder share it.
   */
  holders?: Holder[];
}

export interface Section {
  label: string;
  rules: Rule[];
  questions: Question[];
  /** The form's `isExpanded`; a section that does not say opens unfolded (S7-Kj). */
  startsOpen?: boolean;
}

export interface Page {
  label: string;
  rules: Rule[];
  sections: Section[];
}

export interface FormModel {
  name: string;
  uuid?: string;
  version?: string;
  encounterType?: string;
  processor?: string;
  pages: Page[];
}

/** A row of the key table. */
export interface KeyRow {
  key: string;
  class: 'actedOn' | 'notActedOn' | 'unknown';
  /** "Understood, not acted on" with a line in the form's report (P3). */
  reported: boolean;
  note: string;
}

/** The dictionary the core is handed (harness/forms-dictionary/ampath-dictionary.json has this shape). */
export interface Dictionary {
  concepts: Record<string, DictionaryConcept>;
}
export interface DictionaryConcept {
  source: string;
  datatype?: string;
  answers?: string[];
  /** For a numeric concept: false where the dictionary takes whole numbers only. */
  allowDecimal?: boolean;
  /** The dictionary's absolute limits for a numeric concept. */
  limits?: { lowAbsolute?: number; hiAbsolute?: number };
}

export const HELD_CAUSES = [
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6',
  'H7',
  'H8',
  'H9',
  'H10',
  'H11',
  'H12',
] as const;
export const REPORTED_CAUSES = [
  'P1',
  'P2',
  'P3',
  'P4',
  'P5',
  'P6',
  'P7',
  'P8',
  'P9',
  'P10',
  'P11',
] as const;
export type HeldCause = (typeof HELD_CAUSES)[number];
export type ReportedCause = (typeof REPORTED_CAUSES)[number];

export interface Finding {
  cause: HeldCause | ReportedCause;
  where: Place;
  /** In plain words. */
  what: string;
  /** What to do about it, for a held finding. */
  toDo?: string;
  /** The rule's text, where the finding is about a rule. */
  ruleText?: string;
}

/** Something the file has that the slice has not built yet. Never counted as fine, held or reported. */
export interface NotBuilt {
  where: Place;
  what: string;
  ruleText?: string;
}

export type FormState =
  | 'would open whole, nothing reported'
  | 'would open whole, with things reported'
  | 'held'
  | 'not judged';

export interface FormReport {
  form: { name: string; uuid?: string; version?: string };
  /** "not judged" while `notBuilt` has anything in it: the slice never calls such a form fine. */
  state: FormState;
  held: Finding[];
  reported: Finding[];
  notBuilt: NotBuilt[];
  counts: {
    pages: number;
    sections: number;
    questions: number;
    rules: number;
    rulesBySite: Partial<Record<RuleSite, number>>;
    /** Rules parsed, lowered to the closed kinds and typed against the dictionary. */
    rulesTyped: number;
    /** Rules accepted without a type for every part. Always 0: the typer has no such path. */
    rulesWavedThrough: 0;
    /** Kind 6: a tick-box list compared with one answer. */
    tickBoxComparisons: number;
    /** Every key met, by its place, with how many times. */
    keysMet: Record<string, number>;
    conceptsNamed: number;
    standInConcepts: number;
  };
}
