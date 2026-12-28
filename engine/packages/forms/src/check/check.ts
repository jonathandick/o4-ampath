// The form checker: reads a form's file through the reader and lists its faults for the form's
// author. specs/form-checker.md and specs/form-checker-how.md. Pure: no file, no network, no clock.
// It is a second caller of `readForm`; nothing of the entry engine imports it, and it shuts no form.
import type {
  Dictionary,
  Finding,
  FormModel,
  NotBuilt,
  Place,
  Question,
  Rule,
} from '../model/model.js';
import { holderWords, isHolder, readForm } from '../reader/read.js';
import { findConcept } from '../rules/type.js';
import { cannotTake, type CannotTake } from '../save/edit.js';
import type { PlannedKind, PlannedObservation, SavePlan } from '../save/plan.js';

/** Between the wordings of one folded warning, in its `what`. */
export const OTHER_WORDING = ' Also: ';

/** The 16 names of the spec's part 2, a closed list. */
export const FAULT_KINDS = [
  'answer-kind',
  'visit-field-kind',
  'no-id',
  'repeated-id',
  'shared-concept',
  'setting-misplaced',
  'concept-missing',
  'concept-id-malformed',
  'label-is-identifier',
  'rule-names-missing',
  'list-without-source',
  'answer-twice',
  'second-visit-field',
  'visit-field-not-asked',
  'code-as-number',
  'reader',
] as const;
export type FaultKind = (typeof FAULT_KINDS)[number];

/** The kinds looked for. Where the reader finds one of the others, it is listed under `reader`. */
export const KINDS_BUILT: readonly FaultKind[] = [
  'answer-kind',
  'visit-field-kind',
  'no-id',
  'repeated-id',
  'shared-concept',
  'setting-misplaced',
  'concept-missing',
  'concept-id-malformed',
  'label-is-identifier',
  'rule-names-missing',
  'list-without-source',
  'answer-twice',
  'second-visit-field',
  'visit-field-not-asked',
  'code-as-number',
  'reader',
];

export const CERTAINTIES = ['certain', 'against the dictionary', 'warning'] as const;
export type Certainty = (typeof CERTAINTIES)[number];

/** What a user would meet, gravest first: the order of the list within a grade. */
export const MEETS = [
  'does not open',
  'cannot be saved',
  'wrong or lost record',
  'shown badly',
  'nothing a user sees',
] as const;
export type Meets = (typeof MEETS)[number];

export interface FaultPlace {
  page?: string;
  section?: string;
  /** The question's id, exactly as written; absent for `no-id` and for a place that is no question. */
  id?: string;
  /** The words a nurse sees. */
  label?: string;
  /** Where in the file: a JSON pointer (RFC 6901). The empty text is the whole file. */
  pointer: string;
  /** The rule the reader quoted here, on a place of a folded warning of the reader's. */
  rule?: string;
  /** Which of the question's answers, where the place is for an answer (rulings, F1). */
  answer?: { pointer: string; label?: string };
}

export interface Fault {
  kind: FaultKind;
  certainty: Certainty;
  against: 'the file itself' | 'the dictionary given' | 'the server given';
  meets: Meets;
  where: FaultPlace[];
  what: string;
  why: string;
  mend: string;
  probablyMeant?: boolean;
  /** The engine reads the file as its author plainly meant: nothing to mend (the last shelf). */
  enginesReading?: boolean;
  facts?: {
    /** How many places a folded warning of the reader's has. */
    count?: number;
    concept?: string;
    formDraws?: string;
    conceptHolds?: string;
    names?: string[];
    setting?: string;
  };
  /** The reader's own cause (H1 to H12, P1 to P11), where the fault came from the reader. */
  readerCause?: string;
}

export interface Note {
  kind: 'stand-in concepts' | 'not judged' | 'dictionary and server differ';
  what: string;
  where?: FaultPlace[];
  /** The reader's own cause, where the note carries a finding of the reader. */
  readerCause?: string;
}

export type CheckResult =
  | 'not a form'
  | 'certain faults'
  | 'faults against the dictionary'
  | 'warnings only'
  | 'no faults found';

export interface FormCheck {
  form: { file?: string; name: string; version?: string; uuid?: string };
  against: { dictionary?: string; server?: string; ownersOwn: boolean };
  result: CheckResult;
  faults: Fault[];
  notes: Note[];
}

export interface CheckGiven {
  fileName?: string;
  /** As printed: "the 2020 export" for the one kept in this repository. */
  dictionaryName?: string;
  /** The server's address. With it, `dictionary` is what that server said of the form's concepts. */
  serverName?: string;
  /** A dictionary file read beside a server (named by `dictionaryName`), for the note only. */
  beside?: Dictionary;
  /** The caller states that the dictionary or server is the form owner's own. Default false. */
  ownersOwn?: boolean;
}

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
const isObject = (value: Json | undefined): value is { [key: string]: Json } =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** A question of the model with where it is in the file. */
interface Placed {
  question: Question;
  place: FaultPlace;
  /** Its turn in the form's order, from 0. */
  order: number;
  /** Each of the model's answers as the file has it; absent where unsure which it is. */
  answers: FaultPlace['answer'][];
  /** The rules of the page and the section that hold the question. */
  holders: Rule[];
  /** The turn of the nearest group saved in the record that holds it; -1 outside any group. */
  group: number;
}

interface Places {
  questions: Placed[];
  pages: Map<string, { place: FaultPlace; order: number }>;
  sections: Map<string, { place: FaultPlace; order: number }>;
  /** Every page and section, in the file's order, with its heading. */
  headings: { label: string; place: FaultPlace; order: number }[];
  /** Every holder: a heading over questions, and no question itself. */
  holders: { label: string; place: FaultPlace; order: number }[];
}

const token = (index: number): string => String(index);

/**
 * Where each question of the reader's model is in the file. The model keeps the file's order, so
 * the two are walked together; where they do not line up the place falls back to the part above.
 */
function placesOf(file: Json, model: FormModel): Places {
  const out: Places = {
    questions: [],
    pages: new Map(),
    sections: new Map(),
    headings: [],
    holders: [],
  };
  let order = 0;
  const objects = (value: Json | undefined): { item: { [key: string]: Json }; index: number }[] =>
    Array.isArray(value)
      ? value.flatMap((item, index) => (isObject(item) ? [{ item, index }] : []))
      : [];
  interface Raw {
    item: { [key: string]: Json };
    own: string;
    /** The holders that start at this question, outermost first. */
    starts: { label: string; pointer: string }[];
  }
  /** The entries that are questions, a holder's among them in the holder's place, as the reader has them. */
  const entries = (raws: Json | undefined, pointer: string): Raw[] =>
    objects(raws).flatMap(({ item, index }) => {
      const own = `${pointer}/${token(index)}`;
      if (!isHolder(item)) return [{ item, own, starts: [] }];
      const inner = entries(item['questions'] as Json, `${own}/questions`);
      inner[0]?.starts.unshift({ label: item.label, pointer: own });
      return inner;
    });
  const walk = (
    raws: Json | undefined,
    questions: Question[],
    base: FaultPlace,
    pointer: string,
    holders: Rule[],
    group: number,
  ): void => {
    const found = entries(raws, pointer);
    const aligned = found.length === questions.length;
    questions.forEach((question, at) => {
      const raw = aligned ? found[at] : undefined;
      const own = raw ? raw.own : base.pointer;
      for (const holder of raw?.starts ?? []) {
        const at = {
          ...(base.page !== undefined ? { page: base.page } : {}),
          ...(base.section !== undefined ? { section: base.section } : {}),
          label: holder.label,
          pointer: holder.pointer,
        };
        out.holders.push({ label: holder.label, place: at, order });
        out.headings.push({ label: holder.label, place: at, order });
      }
      const place: FaultPlace = {
        ...(base.page !== undefined ? { page: base.page } : {}),
        ...(base.section !== undefined ? { section: base.section } : {}),
        ...(question.id !== '' ? { id: question.id } : {}),
        label: question.label,
        pointer: own,
      };
      const options = raw?.item['questionOptions'];
      const answers = objects(isObject(options) ? options['answers'] : undefined);
      const inFile = question.answers.map((_, a): FaultPlace['answer'] => {
        const answer = answers.length === question.answers.length ? answers[a] : undefined;
        if (!answer) return undefined;
        const label = answer.item['label'];
        return {
          pointer: `${own}/questionOptions/answers/${token(answer.index)}`,
          ...(typeof label === 'string' ? { label } : {}),
        };
      });
      const turn = order++;
      out.questions.push({ question, place, order: turn, answers: inFile, holders, group });
      walk(
        raw?.item['questions'],
        question.questions,
        { ...base, pointer: own },
        `${own}/questions`,
        holders,
        question.save === 'obsGroup' ? turn : group,
      );
    });
  };
  const rawPages = objects(isObject(file) ? file['pages'] : undefined);
  const pagesAligned = rawPages.length === model.pages.length;
  model.pages.forEach((page, p) => {
    const rawPage = pagesAligned ? rawPages[p] : undefined;
    const pagePointer = rawPage ? `/pages/${token(rawPage.index)}` : '';
    const pagePlace: FaultPlace = { page: page.label, pointer: pagePointer };
    if (!out.pages.has(page.label)) out.pages.set(page.label, { place: pagePlace, order });
    out.headings.push({ label: page.label, place: { ...pagePlace, label: page.label }, order });
    const rawSections = objects(rawPage?.item['sections']);
    const sectionsAligned = rawSections.length === page.sections.length;
    page.sections.forEach((section, s) => {
      const rawSection = sectionsAligned ? rawSections[s] : undefined;
      const sectionPointer = rawSection
        ? `${pagePointer}/sections/${token(rawSection.index)}`
        : pagePointer;
      const sectionPlace: FaultPlace = {
        page: page.label,
        section: section.label,
        pointer: sectionPointer,
      };
      const key = JSON.stringify([page.label, section.label]);
      if (!out.sections.has(key)) out.sections.set(key, { place: sectionPlace, order });
      out.headings.push({
        label: section.label,
        place: { ...sectionPlace, label: section.label },
        order,
      });
      walk(
        rawSection?.item['questions'],
        section.questions,
        sectionPlace,
        `${sectionPointer}/questions`,
        [...page.rules, ...section.rules],
        -1,
      );
    });
  });
  return out;
}

/** A place for one of a question's answers: the question's place, and which answer (rulings, F1). */
function answerPlace({ place, answers }: Placed, at: number): FaultPlace {
  const answer = answers[at];
  return answer ? { ...place, answer } : place;
}

/** A place for each time a concept is written, on a question or on an answer, in the file's order. */
function writings(
  questions: readonly Placed[],
  writes: (concept: string) => boolean,
): { place: FaultPlace; order: number }[] {
  return questions.flatMap((placed) => {
    const { question, place, order } = placed;
    return [
      ...(question.concept !== undefined && writes(question.concept) ? [{ place, order }] : []),
      ...question.answers.flatMap((answer, a) =>
        writes(answer.concept) ? [{ place: answerPlace(placed, a), order }] : [],
      ),
    ];
  });
}

/** The questions a finding could be about: those of its page and section with its id. */
function alikeQuestions(where: Place, places: Places): Placed[] {
  if (where.question === undefined) return [];
  return places.questions.filter(
    ({ question, place }) =>
      question.id === where.question &&
      (where.page === undefined || place.page === where.page) &&
      (where.section === undefined || place.section === where.section),
  );
}

/** The place a finding names, as nearly as the file can be pointed at. */
function placeOfFinding(where: Place, places: Places): { place: FaultPlace; order: number } {
  const [first] = alikeQuestions(where, places);
  if (first) return first;
  if (where.section !== undefined) {
    const found = places.sections.get(JSON.stringify([where.page ?? '', where.section]));
    if (found) return found;
  }
  if (where.page !== undefined) {
    const found = places.pages.get(where.page);
    if (found) return found;
  }
  return { place: { pointer: '' }, order: -1 };
}

const KIND_NOT_LISTED = /^The kind of question ".*" is not on the closed list\.$/s;
const SHORT_NAMES = /^The (check|hide) names `([^`]+)`/;

/** How the reader's model shows that a question has a finding's fault; null where it cannot. */
function showsFault(finding: Finding): ((question: Question) => boolean) | null {
  const { ruleText, what } = finding;
  if (ruleText !== undefined)
    return (question) =>
      [...question.rules, ...question.answers.flatMap((answer) => answer.rules)].some(
        (rule) => rule.text === ruleText,
      );
  const named = SHORT_NAMES.exec(what);
  if (named)
    return named[1] === 'check'
      ? (question) => question.answeredOnlyIf?.question === named[2]
      : (question) => question.shortHide?.field === named[2];
  // A kind off the closed list is left unread: the model's question holds no kind of answer.
  if (KIND_NOT_LISTED.test(what))
    return (question) => question.kind === 'text' && question.valueType === 'empty';
  return null;
}

/** What the model is asked about. */
const evidenceOf = (finding: Finding): string =>
  KIND_NOT_LISTED.test(finding.what) ? 'kind' : (finding.ruleText ?? finding.what);

interface Located {
  spots: { place: FaultPlace; order: number }[];
  /** Where the model cannot show which of the spots has the fault. */
  doubt?: Doubt;
}

interface Doubt {
  /** The questions given as places. */
  listed: number;
  /** The questions of that page and section with that id. */
  alike: number;
  /** They are alike in having no id. */
  noId: boolean;
}

/**
 * A pointer is never a guess (rulings, B1a). A run is the findings of one cause, place, rule or
 * other evidence, and sentence (D2c). Its findings go to the questions the model
 * shows to have the fault, one each in the file's order, where the two counts are the same; where
 * they are not, or the model cannot show it, each finding takes every question it could be about.
 */
function locate(findings: readonly Finding[], places: Places): Map<Finding, Located> {
  const runs = new Map<string, Finding[]>();
  for (const finding of findings) {
    const { page, section, question } = finding.where;
    const key = JSON.stringify([
      finding.cause,
      page,
      section,
      question,
      evidenceOf(finding),
      finding.what,
    ]);
    const run = runs.get(key);
    if (run) run.push(finding);
    else runs.set(key, [finding]);
  }
  const out = new Map<Finding, Located>();
  for (const run of runs.values())
    run.forEach((finding, turn) => {
      // A holder is no question: its own place is told by the words that name it.
      const holders = places.holders.filter(
        ({ label, place }) =>
          finding.what === holderWords(label) &&
          place.page === finding.where.page &&
          place.section === finding.where.section,
      );
      const holder = holders[Math.min(turn, holders.length - 1)];
      if (holder) {
        out.set(finding, { spots: [holder] });
        return;
      }
      const alike = alikeQuestions(finding.where, places);
      if (alike.length <= 1) {
        out.set(finding, { spots: [placeOfFinding(finding.where, places)] });
        return;
      }
      const shows = showsFault(finding);
      const shown = shows ? alike.filter(({ question }) => shows(question)) : [];
      const own = shown.length === 1 || shown.length === run.length;
      const found = own ? shown[Math.min(turn, shown.length - 1)] : undefined;
      const spots = found ? [found] : shown.length > 0 ? shown : alike;
      const noId = finding.where.question === '';
      out.set(finding, {
        spots,
        ...(spots.length > 1 ? { doubt: { listed: spots.length, alike: alike.length, noId } } : {}),
      });
    });
  return out;
}

/** The sentence that says the doubt: its number is of the questions the sentence names. */
function oneOf({ listed, alike, noId }: Doubt): string {
  const which = `${String(alike)} questions with ${noId ? 'no' : 'this'} id in this section`;
  const of = listed === alike ? `the ${which}` : `the ${String(listed)} listed, of the ${which}`;
  return ` (One of ${of}; the reader does not say which.)`;
}

// ---------------------------------------------------------------------------------------------
// Kind 16: everything the reader reports, carried with its cause.

const NO_ID_ALONE = /^A question has no id: /;
const NO_ID_SEVERAL = /^The id "" is on /;
const AUTHOR = /^For the form's author: /;

/**
 * What a user meets from a warning of the reader's, by its cause and the opening of its sentence
 * (rulings, B2, the table by cause). `read` marks the engine's own reading of the form, with nothing
 * to mend. A sentence that is in no line is taken as the gravest, so that it is seen first.
 */
const SHELF_TABLE: readonly { cause: string; says: RegExp; meets: Meets; read?: true }[] = [
  {
    cause: 'P10',
    says: /^The rule compares a tick-box list with one answer by /,
    meets: 'nothing a user sees',
    read: true,
  },
  {
    cause: 'P7',
    says: /^The rule (asks for the last visit's value|asks the server for a note of this same visit|gives .+ from the last visit)/s,
    meets: 'shown badly',
  },
  { cause: 'P7', says: /it is never yes\.$/, meets: 'nothing a user sees' },
  { cause: 'P8', says: /^The rule may give /, meets: 'shown badly' },
  {
    cause: 'P4',
    says: /^The rule compares a number with the text /,
    meets: 'nothing a user sees',
    read: true,
  },
  { cause: 'P4', says: /is listed twice; it is offered once/, meets: 'shown badly' },
  { cause: 'P3', says: /its list is not kept on this server/, meets: 'wrong or lost record' },
  // A slip in the file, and so not the engine's own reading: it says what the author may mend.
  { cause: 'P3', says: /It is read as a holder: /, meets: 'nothing a user sees' },
  { cause: 'P3', says: /./, meets: 'nothing a user sees', read: true },
  { cause: 'P2', says: /^The rule's text is empty/, meets: 'nothing a user sees' },
];
const UNSORTED: { meets: Meets; read?: true } = { meets: 'wrong or lost record' };

/** The reader's words with the rule, the quoted names and the figures set aside. */
const sentenceOf = (what: string): string =>
  (what.split(' The rule:')[0] as string)
    .replace(/"[^"]*"/g, '""')
    .replace(/`[^`]*`/g, '``')
    .replace(/\d+/g, '#');

/** One warning of the reader's before it is folded. */
interface Warned {
  fault: Fault;
  spots: Located['spots'];
  /** The reader's words, without the rule. */
  said: string;
}

/**
 * One fault for each cause and sentence in a form (rulings, B2, rule 1), with every place in the
 * file's order and, at each, the rule quoted there. Wordings and mendings that differ (in a name, a
 * figure) are all kept, each once.
 */
function fold(warned: readonly Warned[]): Ordered[] {
  const groups = new Map<string, Warned[]>();
  for (const each of warned) {
    const key = JSON.stringify([each.fault.readerCause, each.fault.against, sentenceOf(each.said)]);
    const group = groups.get(key);
    if (group) group.push(each);
    else groups.set(key, [each]);
  }
  const once = (words: string[]): string[] => [...new Set(words)];
  return [...groups.values()].map((group) => {
    const places = group
      .flatMap(({ fault, spots }) =>
        spots.map((spot, at) => {
          const rule = fault.where[at]?.rule;
          return {
            order: spot.order,
            place: rule === undefined ? spot.place : { ...spot.place, rule },
          };
        }),
      )
      .sort((a, b) => a.order - b.order);
    const first = (group[0] as Warned).fault;
    const settings = once(group.flatMap(({ fault }) => fault.facts?.setting ?? []));
    return {
      order: places[0]?.order ?? -1,
      fault: {
        ...first,
        // One finding keeps its words as they were, its rule in them.
        what:
          group.length === 1 ? first.what : once(group.map(({ said }) => said)).join(OTHER_WORDING),
        mend: once(group.map(({ fault }) => fault.mend)).join(' '),
        where: places.map(({ place }) => place),
        facts: {
          count: places.length,
          ...(settings.length > 0 ? { setting: settings.join(', ') } : {}),
        },
      },
    };
  });
}

const sameFinding = (finding: Finding): string =>
  JSON.stringify([finding.cause, finding.where, finding.what, finding.ruleText ?? null]);

/** The kinds of concept the probe dictionaries hold, beside the empty one. */
const PROBE_DATATYPES = ['Numeric', 'Text', 'Coded', 'Date'] as const;

/**
 * The findings the reader makes of this file whatever a dictionary says: those it makes, word for
 * word, under each of five probe dictionaries. The probes hold nothing, then every concept of the
 * dictionary given and of the form as a number, as text, as a list and as a date.
 */
function madeUnderEveryProbe(
  fileText: string,
  dictionary: Dictionary,
  model: FormModel | null,
  places: Places,
): ReadonlySet<string> {
  const ids = new Set(Object.keys(dictionary.concepts));
  if (model !== null)
    for (const { question } of places.questions) {
      if (question.concept) ids.add(question.concept);
      for (const answer of question.answers) if (answer.concept) ids.add(answer.concept);
    }
  const probes: Dictionary[] = [
    { concepts: {} },
    ...PROBE_DATATYPES.map((datatype) => ({
      concepts: Object.fromEntries([...ids].map((id) => [id, { source: 'made-up', datatype }])),
    })),
  ];
  let made: Set<string> | undefined;
  for (const probe of probes) {
    const { report } = readForm(fileText, probe);
    const here = new Set([...report.held, ...report.reported].map(sameFinding));
    made = made === undefined ? here : new Set([...made].filter((each) => here.has(each)));
  }
  return made ?? new Set();
}

/** A finding's sentence without what the form's author wrote: the rule, and what is quoted. */
function readersOwnWords({ what, ruleText }: Finding): string {
  const unruled = ruleText !== undefined && ruleText !== '' ? what.split(ruleText).join(' ') : what;
  return unruled.replace(/`[^`]*`|"[^"]*"/g, ' ');
}

/**
 * A finding of the reader rests on the dictionary when the reader's own words name the dictionary,
 * when it is the one kind of question the reader tells by the dictionary, or when the reader does
 * not make it under every probe dictionary. A grade is never told from the form's words (D2a).
 */
function restsOnDictionary(finding: Finding, underEveryProbe: ReadonlySet<string>): boolean {
  return (
    /dictionary|its concept holds/i.test(readersOwnWords(finding)) ||
    (finding.cause === 'H2' && finding.what.includes('"encounterLocation"')) ||
    !underEveryProbe.has(sameFinding(finding))
  );
}

// ---------------------------------------------------------------------------------------------
// Kinds 4 and 7: faults of their own made from a finding of the reader.

const REPEATED_ID = /^The id "(.+)" is on (?:two|\d+) questions: /s;
const LACKED = /^The dictionary file does not have the concept (.+)\.$/s;

// Kinds 6, 8, 10, 11 and 15: the reader's sentences that each have a kind of their own.
const NO_SOURCE = /^The list of answers has no source: /;
const MALFORMED = /^The form writes the concept `(.+)`, which is not an id of 36 characters/s;
/** A last-visit lookup's concept: a rule may name one that no question or answer of the form has. */
const LOOKED_UP =
  /value(?: inside a group)? of concept (.+?), which the dictionary file does not have/s;
/** A concept written as a mapping, such as `CIEL:5089`, is not a malformed id. */
const MAPPING = /^[^\s:]+:[^\s:]+$/;
/** An id is 36 characters, each a letter, a figure or a hyphen (rulings, D2b). */
const NOT_OF_AN_ID = /[^A-Za-z0-9-]/g;
const NAMES_MISSING = /names `([^`]+)`/;
const MISPLACED =
  /^(?:`([^`]+)` is written in the wrong place\.|No engine reads the key `([^`]+)`;)/;
const NUMBER_LENGTH = /^The rule asks the length of a number: /;

// ---------------------------------------------------------------------------------------------
// Kind 5: which questions that share a concept are plainly never shown together (rulings, C5). Five
// wordings of a pair of hide rules and no other: a wrong mark puts a real fault under a soft heading,
// so what is not plain is not marked.

const NAME_WORD = String.raw`([A-Za-z_$][\w$]*)`;
const TEXT_WRITTEN = String.raw`('[^']*'|"[^"]*")`;
const BY_FIGURE = new RegExp(String.raw`^${NAME_WORD}(<=|>=|<|>)(-?\d+(?:\.\d+)?)$`);
const BY_TEXT = new RegExp(String.raw`^${NAME_WORD}(===|!==)${TEXT_WRITTEN}$`);
const EMPTY = new RegExp(String.raw`^isEmpty\(${NAME_WORD}\)$`);
const OPPOSITE: Readonly<Record<string, string>> = { '<': '>=', '>=': '<', '>': '<=', '<=': '>' };

/** The rule with the spaces set aside, those inside a quoted text kept. */
const tight = (rule: string): string =>
  rule.replace(/('[^']*'|"[^"]*")|\s+/g, (_, quoted: string | undefined) => quoted ?? '');

/** Whether the second of two tight rules is the first written `!(…)`. */
const negation = (rule: string, other: string): boolean => other === `!(${rule})`;

/** Whether one of the two hide rules is yes whenever the other is no, told by their wording. */
function opposed(a: string, b: string, oneAnswer: (name: string) => boolean): boolean {
  if (negation(a, b) || negation(b, a)) return true;
  if (a === `!${b}` ? EMPTY.test(b) : b === `!${a}` && EMPTY.test(a)) return true;
  const [p, q] = [BY_FIGURE.exec(a), BY_FIGURE.exec(b)];
  if (p && q) return p[1] === q[1] && Number(p[3]) === Number(q[3]) && OPPOSITE[p[2]!] === q[2];
  const [x, y] = [BY_TEXT.exec(a), BY_TEXT.exec(b)];
  if (x && y && x[1] === y[1]) {
    const same = x[3]!.slice(1, -1) === y[3]!.slice(1, -1);
    if (x[2] !== y[2]) return same;
    return x[2] === '!==' && !same && oneAnswer(x[1]!);
  }
  return false;
}

/** The question's own hide rules that the engine acts on. */
const ownHides = (question: Question): Rule[] =>
  question.rules.filter((rule) => rule.site === 'R1' && rule.acts && rule.tree !== null);

/** A shared name in either rule that does not stand for the same one question in both. */
function namesApart(a: Rule, b: Rule): boolean {
  const meant = (rule: Rule): Map<string, string> =>
    new Map((rule.shared ?? []).map((one) => [one.name, one.keys.join(' ')]));
  const [first, second] = [meant(a), meant(b)];
  return [...first, ...second].some(
    ([name, keys]) => keys.includes(' ') || first.get(name) !== second.get(name),
  );
}

/** True when every two of the questions are plainly never shown together. */
function neverTogether(questions: Question[], oneAnswer: (name: string) => boolean): boolean {
  return questions.every((question, at) =>
    questions
      .slice(at + 1)
      .every((other) =>
        ownHides(question).some((a) =>
          ownHides(other).some(
            (b) => !namesApart(a, b) && opposed(tight(a.text), tight(b.text), oneAnswer),
          ),
        ),
      ),
  );
}

// ---------------------------------------------------------------------------------------------
// Kind 9: a programmer's identifier shown as a heading or a label (rulings, C2): one word, with a
// closing `:`, `?` or `.` set aside, that has an underscore between two letters, or begins with a
// small letter and later begins a new word with a capital. `eGFR`, `CrAg` and `PrEP` are neither.

const UNDERSCORED = /\p{L}_\p{L}/u;
const JOINED = /^\p{Ll}.*\p{Lu}\p{Ll}/u;
const isIdentifier = (label: string): boolean => {
  const word = label.replace(/[:?.]+$/, '');
  return !/\s/.test(word) && (UNDERSCORED.test(word) || JOINED.test(word));
};

// ---------------------------------------------------------------------------------------------
// Kind 14: which of the visit's date, place and provider a form asks for.

const VISIT_FIELDS = [
  { save: 'encounterDatetime', name: 'date', puts: "today's date" },
  { save: 'encounterLocation', name: 'place', puts: 'the place of the login' },
  { save: 'encounterProvider', name: 'provider', puts: 'the provider of the login' },
] as const;

const ALWAYS_HIDDEN = /it is always yes, so the thing is never shown/;
/** The hide rules of a question, a section and a page. */
const HIDES: ReadonlySet<string> = new Set(['R1', 'R11', 'R12']);

/**
 * Why a question of the visit's date, place or provider is not asked (rulings, B1b): the question,
 * its section or its page is hidden once the date is filled, or is one the reader says is always
 * hidden. Every other hide rule is taken as asked.
 */
function neverAsked(
  { question, holders }: Placed,
  date: string | undefined,
  alwaysHidden: ReadonlySet<string>,
): 'dated' | 'always' | null {
  const rules = [...question.rules, ...holders].filter((rule) => HIDES.has(rule.site) && rule.acts);
  if (rules.some((rule) => alwaysHidden.has(rule.text))) return 'always';
  const dated = date === undefined ? null : `!isEmpty(${date})`;
  return rules.some((rule) => rule.text.replace(/\s+/g, '') === dated) ? 'dated' : null;
}

// ---------------------------------------------------------------------------------------------
// Kind 1: the kind of answer the form draws against the kind its concept holds.

/** A date with a time is judged as a date: it fits a date, or a date and time. */
type DrawnKind = Exclude<PlannedKind, 'group' | 'datetime'>;

const DRAWS: Readonly<Record<DrawnKind, string>> = {
  number: 'a number',
  date: 'a date',
  time: 'a time of day',
  text: 'text',
  coded: 'a list',
};
/** A probe answer of each kind, never sent anywhere: what `cannotTake` is asked about. */
const PROBE: Readonly<Record<DrawnKind, number | string>> = {
  number: 0,
  date: '2000-01-01',
  time: '00:00',
  text: 'a',
  coded: '',
};
/** The kinds of concept each drawn kind is known to fit. Any other pair is a fault of kind 1. */
const FITS: Readonly<Record<DrawnKind, readonly string[]>> = {
  number: ['numeric'],
  date: ['date', 'datetime'],
  time: ['time'],
  text: ['text'],
  coded: ['coded'],
};
const COUNT_WORDS = [
  'no',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
];
const HOLDS: Readonly<Record<string, string>> = {
  numeric: 'a number',
  text: 'text',
  date: 'a date',
  datetime: 'a date and time',
  time: 'a time of day',
  boolean: 'yes or no',
  'n/a': 'no answer',
};
function holdsWords(datatype: string, answers: readonly string[] | undefined): string | null {
  if (datatype === 'coded') {
    if (answers === undefined) return 'a list';
    const count = COUNT_WORDS[answers.length] ?? String(answers.length);
    return `a list of ${count} answer${answers.length === 1 ? '' : 's'}`;
  }
  return HOLDS[datatype] ?? null;
}

const REFUSED: Readonly<Record<CannotTake['why'], string>> = {
  noAnswer: 'any answer for a concept that takes none',
  textOnList: 'text for a concept that holds a list',
  numberOnList: 'a number for a concept that holds a list',
  dateOnTime: 'a date for a concept that holds a time of day',
  textOnNumber: 'text that is not a number for a concept that holds a number',
};

/** What the entry engine would send for an answer to this question, as `planSave` decides it. */
function sentKind(question: Question, held: string): DrawnKind | null {
  switch (question.valueType) {
    case 'number':
      // Digits on a concept that holds a text are sent as that text.
      return held === 'text' ? null : 'number';
    case 'date':
      return 'date';
    case 'text':
      return question.kind === 'time' ? 'time' : 'text';
    case 'coded':
      // A place chosen from the server's list is sent as text.
      return question.kind === 'encounter-location' ? 'text' : 'coded';
    case 'codedList':
      return 'coded';
    default:
      return null;
  }
}

// ---------------------------------------------------------------------------------------------

interface Ordered {
  fault: Fault;
  /** The form's order of its first place; -1 for the form as a whole. */
  order: number;
}

/**
 * The concepts the form names, on its questions, its answers and in its rules' last-visit lookups,
 * as written, each once (ids compared without regard to capitals): what a caller with a server asks
 * it for. None for a file that is not a form.
 */
export function conceptsNamed(fileText: string): string[] {
  const named = new Map<string, string>();
  const take = (concept: string | undefined): void => {
    if (concept && !named.has(concept.toLowerCase())) named.set(concept.toLowerCase(), concept);
  };
  const walk = (questions: Question[]): void => {
    for (const question of questions) {
      take(question.concept);
      for (const answer of question.answers) take(answer.concept);
      walk(question.questions);
    }
  };
  const { model, report } = readForm(fileText, { concepts: {} });
  for (const page of model?.pages ?? [])
    for (const section of page.sections) walk(section.questions);
  // A rule's concept is taken from the reader, which names each one it looks up and does not find.
  // Of a lookup inside a group it names the group first, so it is read again with what was found
  // until it names nothing new.
  // A Map, so that no text a rule writes (`__proto__`) can fail to count as found.
  const found = new Map<string, { source: string }>();
  let held = report.held;
  for (;;) {
    const lookedUp = held.flatMap((finding) => {
      const concept = finding.cause === 'H10' ? LOOKED_UP.exec(finding.what)?.[1] : undefined;
      return concept !== undefined && !found.has(concept) ? [concept] : [];
    });
    if (lookedUp.length === 0) return [...named.values()];
    for (const concept of lookedUp) {
      take(concept);
      found.set(concept, { source: 'made-up' });
    }
    held = readForm(fileText, { concepts: Object.fromEntries(found) }).report.held;
  }
}

/** The note on the concepts a dictionary file and a server say differently of; null if none. */
function differences(
  file: Dictionary,
  server: Dictionary,
  questions: readonly Placed[],
  fileName: string,
  serverName: string,
): Note | null {
  const answersOf = (answers: readonly string[] | undefined): string =>
    JSON.stringify((answers ?? []).map((answer) => answer.toLowerCase()).sort());
  const how = new Map<string, string | null>();
  const compare = (concept: string): string | null => {
    const inFile = findConcept(file, concept);
    const onServer = findConcept(server, concept);
    if (!inFile || !onServer) {
      if (!inFile && !onServer) return null;
      return `only the ${inFile ? 'dictionary file' : 'server'} has it`;
    }
    const parts = [
      inFile.datatype?.toLowerCase() === onServer.datatype?.toLowerCase() ? '' : 'kind of answer',
      answersOf(inFile.answers) === answersOf(onServer.answers) ? '' : 'answers',
    ].filter((part) => part !== '');
    return parts.length === 0 ? null : `${parts.join(' and ')} differ`;
  };
  const listed: string[] = [];
  const where: FaultPlace[] = [];
  const look = (concept: string | undefined, place: FaultPlace): void => {
    if (!concept) return;
    const key = concept.toLowerCase();
    let differs = how.get(key);
    if (differs === undefined) {
      differs = compare(concept);
      how.set(key, differs);
      if (differs !== null) listed.push(`${concept} (${differs})`);
    }
    if (differs !== null) where.push(place);
  };
  for (const placed of questions) {
    look(placed.question.concept, placed.place);
    placed.question.answers.forEach((answer, a) => look(answer.concept, answerPlace(placed, a)));
  }
  if (listed.length === 0) return null;
  return {
    kind: 'dictionary and server differ',
    what: `${String(listed.length)} concept${listed.length === 1 ? ' differs' : 's differ'} between ${fileName} and ${serverName}, and the server's word is used: ${listed.join(', ')}.`,
    where,
  };
}

const plural = (count: number, one: string, many: string): string =>
  `${String(count)} ${count === 1 ? one : many}`;

/** Checks one form file. The same text, dictionary and statements always give the same list. */
export function checkForm(
  fileText: string,
  dictionary: Dictionary,
  given: CheckGiven = {},
): FormCheck {
  const ownersOwn = given.ownersOwn === true;
  // A server that has none of the form's concepts has still answered for each of them.
  const { serverName, beside } = given;
  const hasDictionary = serverName !== undefined || Object.keys(dictionary.concepts).length > 0;
  const fileName = given.dictionaryName ?? 'the dictionary given';
  const dictionaryName = serverName ?? fileName;
  const consulted = serverName === undefined ? dictionary : beside;
  const theDictionary = serverName === undefined ? 'the dictionary given' : 'the server given';
  const against: FormCheck['against'] = {
    ...(consulted && Object.keys(consulted.concepts).length > 0 ? { dictionary: fileName } : {}),
    ...(given.serverName !== undefined ? { server: given.serverName } : {}),
    ownersOwn,
  };
  const onDictionary: Certainty = ownersOwn ? 'certain' : 'against the dictionary';
  const { model, report } = readForm(fileText, dictionary);
  const form: FormCheck['form'] = {
    ...(given.fileName !== undefined ? { file: given.fileName } : {}),
    name: report.form.name,
    ...(report.form.version !== undefined ? { version: report.form.version } : {}),
    ...(report.form.uuid !== undefined ? { uuid: report.form.uuid } : {}),
  };

  let file: Json = null;
  try {
    file = JSON.parse(fileText) as Json;
  } catch {
    // The reader has said so (H11), and it is carried below.
  }
  const places: Places = model
    ? placesOf(file, model)
    : { questions: [], pages: new Map(), sections: new Map(), headings: [], holders: [] };
  const found: Ordered[] = [];
  const notes: Note[] = [];

  // Kind 3: a question with no id, where the reader holds the form for it. The reader's own line
  // (one for the form) is carried by these faults and is not printed a second time.
  const nameless = places.questions.filter(({ question }) => question.id === '');
  const readerNoId = report.held.find(
    (finding) =>
      finding.cause === 'H8' &&
      (NO_ID_ALONE.test(finding.what) || NO_ID_SEVERAL.test(finding.what)),
  );
  if (readerNoId !== undefined)
    for (const { question, place, order } of nameless) {
      const several = nameless.length > 1;
      found.push({
        order,
        fault: {
          kind: 'no-id',
          certainty: 'certain',
          against: 'the file itself',
          meets: 'does not open',
          where: [place],
          what: `The question "${question.label}" has no id.${several ? ` ${String(nameless.length)} questions of this form have none.` : ''}`,
          why: 'No rule can name a question with no id and no report can point to it, so the engine does not open the form.',
          mend: 'Give the question an id of its own, one that no other question of the form has.',
          readerCause: readerNoId.cause,
        },
      });
    }

  // The reader's findings, each with its cause: most under `reader` (kind 16), a repeated id and a
  // lacked concept under kinds of their own.
  const underEveryProbe = madeUnderEveryProbe(fileText, dictionary, model, places);
  const located = locate([...report.held, ...report.reported], places);
  // Kind 10: one fault for each name that no question has.
  const missing = new Map<
    string,
    {
      spots: Map<string, { place: FaultPlace; order: number }>;
      rules: Set<string>;
      cause: string;
      certainty: Certainty;
      against: Fault['against'];
      doubt?: Doubt;
      named: string;
    }
  >();
  const warned: Warned[] = [];
  const lacked = new Set<string>();
  /** The texts kind 8 reports as no id, in small letters. */
  const malformed = new Set<string>();
  let notJudgedForDictionary = 0;

  // A server has just been asked, so under --server nothing speaks of a dictionary's age.
  const mayBeOlder =
    serverName === undefined
      ? ' If the concept has changed since the dictionary was made, the form may be right.'
      : '';
  const askedFor = new Set(
    serverName === undefined ? [] : conceptsNamed(fileText).map((concept) => concept.toLowerCase()),
  );
  let notAsked = 0;

  // Kind 7: one fault for each concept, with a place for each time the form names it.
  const conceptMissing = (concept: string, finding: Finding): void => {
    const key = concept.toLowerCase();
    // A text that is no id is kind 8's alone, not a concept that is missing.
    if (lacked.has(key) || malformed.has(key)) return;
    lacked.add(key);
    const written = writings(places.questions, (each) => each.toLowerCase() === key);
    const named = written.map((each) => each.place);
    const first = written[0]?.order;
    const at = placeOfFinding(finding.where, places);
    const times = named.length > 1 ? ` The form names it ${String(named.length)} times.` : '';
    found.push({
      order: first ?? at.order,
      fault: {
        kind: 'concept-missing',
        certainty: onDictionary,
        against: theDictionary,
        meets: 'does not open',
        where: named.length > 0 ? named : [at.place],
        what: `The concept ${concept} is not there. Read against ${dictionaryName}, there is no such concept.${times}`,
        why: 'The engine holds a form that names a concept the server does not have: the form does not open.',
        mend: 'Correct the concept, or have it added to the dictionary.',
        facts: { concept },
        readerCause: finding.cause,
      },
    });
  };
  /** The groups inside a group (H12): the engine's lack, not the form's fault, so one note. */
  const innerGroups: { name: string; where: FaultPlace[] }[] = [];
  const carry = (finding: Finding, held: boolean): void => {
    if (finding === readerNoId) return;
    const { spots, doubt } = located.get(finding) as Located;
    const { place, order } = spots[0] as Located['spots'][number];
    const where = spots.map((spot) => spot.place);
    if (finding.cause === 'H12') {
      innerGroups.push({ name: /^"(.*)": /s.exec(finding.what)?.[1] ?? place.label ?? '', where });
      return;
    }
    if (finding.cause === 'P11') {
      notes.push({
        kind: 'stand-in concepts',
        what: `${finding.what.replace(/\.$/, '')}: concepts made in this repository's test dictionary (${dictionaryName}) because no source held here has them. That is a gap in the test data, not a fault of the form.`,
        readerCause: finding.cause,
      });
      return;
    }
    // Of a concept the server was not asked for it has said nothing, so it is not called missing.
    const lookedUp =
      serverName !== undefined && finding.cause === 'H10'
        ? LOOKED_UP.exec(finding.what)?.[1]
        : undefined;
    if (lookedUp !== undefined && !askedFor.has(lookedUp.toLowerCase())) {
      notAsked += 1;
      return;
    }
    const dictionaryRead = restsOnDictionary(finding, underEveryProbe);
    if (dictionaryRead && !hasDictionary) {
      notJudgedForDictionary += 1;
      return;
    }
    const rule = finding.ruleText !== undefined ? ` The rule: ${finding.ruleText}` : '';
    const named = dictionaryRead ? ` (Found by reading the form against ${dictionaryName}.)` : '';
    const toDo = finding.toDo?.replace(AUTHOR, '').trim();
    const concept = finding.cause === 'H10' ? LACKED.exec(finding.what)?.[1] : undefined;
    if (concept !== undefined) {
      conceptMissing(concept, finding);
      return;
    }
    // Kind 4: the reader's one line for an id that two or more questions have.
    const repeated =
      finding.cause === 'H8' || finding.cause === 'P9'
        ? REPEATED_ID.exec(finding.what)?.[1]
        : undefined;
    if (repeated !== undefined) {
      const having = places.questions.filter((each) => each.question.id === repeated);
      found.push({
        order: having[0]?.order ?? order,
        fault: {
          kind: 'repeated-id',
          certainty: dictionaryRead ? onDictionary : 'certain',
          against: dictionaryRead ? theDictionary : 'the file itself',
          meets: 'wrong or lost record',
          where: having.length > 0 ? having.map((each) => each.place) : where,
          what: `${finding.what}${named}`,
          why: 'A rule or a report that names this id may mean any of these questions.',
          mend: 'Give each question an id of its own.',
          readerCause: finding.cause,
        },
      });
      return;
    }
    const among = doubt ? oneOf(doubt) : '';
    const fileOrDictionary: Fault['against'] = dictionaryRead ? theDictionary : 'the file itself';
    // The grade of a kind the table calls certain: what rests on the dictionary never is, without
    // the statement.
    const sure: Certainty = !dictionaryRead ? 'certain' : held ? onDictionary : 'warning';
    const own = (fault: Omit<Fault, 'against' | 'where' | 'readerCause'>): void => {
      found.push({
        order,
        fault: {
          ...fault,
          against: fileOrDictionary,
          where,
          what: `${fault.what}${named}${among}`,
          readerCause: finding.cause,
        },
      });
    };

    // Kind 11: a list with no entries and no source.
    if (finding.cause === 'H9' && NO_SOURCE.test(finding.what)) {
      own({
        kind: 'list-without-source',
        certainty: sure,
        meets: 'does not open',
        what: finding.what,
        why: 'There is nothing to choose from, so the engine does not open the form.',
        mend: 'Give the list its answers, or name the source they come from.',
      });
      return;
    }
    // Kind 8: a concept that is not written as an id.
    const written = finding.cause === 'P4' ? MALFORMED.exec(finding.what)?.[1] : undefined;
    if (written !== undefined && !MAPPING.test(written)) {
      malformed.add(written.toLowerCase());
      // Every place that writes the text (rulings, D1 and F2).
      const every = writings(places.questions, (each) => each === written);
      const times = every.length > 1 ? ` The form writes it ${String(every.length)} times.` : '';
      found.push({
        order: every[0]?.order ?? order,
        fault: {
          kind: 'concept-id-malformed',
          certainty: sure,
          against: fileOrDictionary,
          meets: 'cannot be saved',
          where: every.length > 0 ? every.map((each) => each.place) : where,
          what: `The form writes the concept \`${written}\`, which is ${String(written.length)} characters long and not an id of 36: it is asked of the server as written.${named}${times}`,
          readerCause: finding.cause,
          why: 'The server has no concept by that id, so the answer cannot be saved.',
          mend: "Write the concept's id as the dictionary has it.",
          facts: { concept: written },
        },
      });
      return;
    }
    // Kind 10: gathered by the name, and listed below.
    const name = finding.cause === 'P1' ? NAMES_MISSING.exec(finding.what)?.[1] : undefined;
    if (name !== undefined) {
      const key = JSON.stringify([name, sure]);
      const each = missing.get(key) ?? {
        spots: new Map<string, { place: FaultPlace; order: number }>(),
        rules: new Set<string>(),
        cause: finding.cause,
        certainty: sure,
        against: fileOrDictionary,
        named,
      };
      missing.set(key, each);
      for (const spot of spots) each.spots.set(spot.place.pointer, spot);
      if (finding.ruleText !== undefined) each.rules.add(finding.ruleText);
      if (doubt && doubt.listed > (each.doubt?.listed ?? 0)) each.doubt = doubt;
      return;
    }
    // Kind 6: a setting written where it is not read, or one no engine reads.
    const moved = finding.cause === 'P3' ? MISPLACED.exec(finding.what) : null;
    const setting = moved?.[1] ?? moved?.[2];
    if (setting !== undefined) {
      own({
        kind: 'setting-misplaced',
        certainty: sure,
        meets: 'nothing a user sees',
        what: finding.what,
        why: "The engine's own table of settings has no such setting at this place.",
        mend: 'Write the setting where it belongs, or take it out.',
        facts: { setting },
      });
      return;
    }
    // Kind 15: a code kept as a number.
    if (finding.cause === 'P4' && NUMBER_LENGTH.test(finding.what)) {
      own({
        kind: 'code-as-number',
        certainty: 'warning',
        meets: 'wrong or lost record',
        what: `${finding.what}${rule}`,
        why: 'A code kept as a number loses its leading zeros: 00123 is kept as 123.',
        mend: 'If it is a code, ask for it as text, on a concept that holds text.',
      });
      return;
    }
    // The reader speaks of a dictionary file; under --server it is the server that lacks it.
    const words =
      serverName === undefined
        ? finding.what
        : finding.what.replace(
            'which the dictionary file does not have',
            'which the server does not have',
          );
    const row = held
      ? undefined
      : (SHELF_TABLE.find((each) => each.cause === finding.cause && each.says.test(finding.what)) ??
        UNSORTED);
    const fault: Fault = {
      kind: 'reader',
      certainty: !held ? 'warning' : dictionaryRead ? onDictionary : 'certain',
      against: fileOrDictionary,
      meets: row === undefined ? 'does not open' : row.meets,
      ...(row?.read ? { enginesReading: true } : {}),
      where:
        held || finding.ruleText === undefined
          ? where
          : where.map((each) => ({ ...each, rule: finding.ruleText as string })),
      what: `${words}${rule}${named}${among}`,
      why: held
        ? 'The engine holds a form that has this in it: the form does not open until it is mended.'
        : 'The engine opens the form and reports this. It may not be what the form means.',
      mend:
        toDo !== undefined
          ? toDo.charAt(0).toUpperCase() + toDo.slice(1)
          : 'Nothing, if it is meant. A person who knows the form must say.',
      ...(finding.where.key !== undefined ? { facts: { setting: finding.where.key } } : {}),
      readerCause: finding.cause,
    };
    // Only warnings are folded: a certain fault, or one against the dictionary, stays its own.
    if (held) found.push({ order, fault });
    else warned.push({ fault, spots, said: `${words}${named}${among}` });
  };
  // Kind 8, the checker's own: a text of an id's length with a character no id has. The reader
  // tells an id by its length alone, so it is told here, from the concept as the model holds it.
  const unlike = new Set(
    places.questions
      .flatMap(({ question }) => [
        question.concept ?? '',
        ...question.answers.map((answer) => answer.concept),
      ])
      .filter((text) => text.length === 36 && !MAPPING.test(text) && text.match(NOT_OF_AN_ID)),
  );
  for (const text of unlike) {
    malformed.add(text.toLowerCase());
    const every = writings(places.questions, (each) => each === text);
    const characters = [...new Set(text.match(NOT_OF_AN_ID))]
      .map((each) => (each === ' ' ? 'a space' : `"${each}"`))
      .join(' and ');
    const times = every.length > 1 ? ` The form writes it ${String(every.length)} times.` : '';
    found.push({
      order: every[0]?.order ?? -1,
      fault: {
        kind: 'concept-id-malformed',
        certainty: 'certain',
        against: 'the file itself',
        meets: 'cannot be saved',
        where: every.map((each) => each.place),
        what: `The form writes the concept \`${text}\`, which has ${characters} in it and is not an id: an id is 36 letters, figures and hyphens. It is asked of the server as written.${times}`,
        why: 'The server has no concept by that id, so the answer cannot be saved.',
        mend: "Write the concept's id as the dictionary has it.",
        facts: { concept: text },
      },
    });
  }

  for (const finding of report.held) carry(finding, true);
  for (const finding of report.reported) carry(finding, false);
  if (innerGroups.length > 0) {
    const names = innerGroups.map((group) => `"${group.name}"`).join(', ');
    notes.push({
      kind: 'not judged',
      what: `The engine has not built a group inside a group, so the answers in ${innerGroups.length === 1 ? 'this group' : `these ${String(innerGroups.length)} groups`} would not be saved: ${names}. The form does not open in this engine until that is built. Nothing is wrong in the form.`,
      where: innerGroups.flatMap((group) => group.where),
      readerCause: 'H12',
    });
  }
  found.push(...fold(warned));
  for (const [key, each] of missing) {
    const [name] = JSON.parse(key) as [string];
    const spots = [...each.spots.values()].sort((a, b) => a.order - b.order);
    const rules = [...each.rules];
    const said =
      rules.length > 0 ? ` The rule${rules.length === 1 ? '' : 's'}: ${rules.join('; ')}` : '';
    found.push({
      order: spots[0]?.order ?? -1,
      fault: {
        kind: 'rule-names-missing',
        certainty: each.certainty,
        against: each.against,
        meets: 'wrong or lost record',
        where: spots.map((spot) => spot.place),
        what: `A rule names \`${name}\`, and no question in the form has that id.${said}${each.named}${each.doubt ? oneOf(each.doubt) : ''}`,
        why: 'The rule cannot act as its author meant: what it asks about is never there.',
        mend: 'Correct the name in the rule, or give the question it means that id.',
        facts: { names: [name] },
        readerCause: each.cause,
      },
    });
  }
  report.notBuilt.forEach((part: NotBuilt) => {
    const { place } = placeOfFinding(part.where, places);
    notes.push({
      kind: 'not judged',
      what: `The engine has not built this, so it was not judged: ${part.what}${part.ruleText !== undefined ? ` The rule: ${part.ruleText}` : ''}`,
      where: [place],
    });
  });

  if (model !== null) {
    // Kind 2: the visit's date, place or provider drawn as something it cannot be. Only the first
    // question of each is the visit's own; a second is another kind's.
    for (const { question, place, order } of places.questions) {
      if (question.settings.notKept !== undefined) continue;
      const list = question.answers.length === 0 ? 'a list, and the list has no entries' : 'a list';
      const drawn =
        question.valueType === 'coded' || question.valueType === 'codedList'
          ? list
          : question.valueType === 'number'
            ? 'a number'
            : question.valueType === 'date'
              ? 'a date'
              : question.valueType === 'text'
                ? 'text'
                : `"${question.kind}"`;
      if (question.save === 'encounterDatetime' && question.valueType !== 'date')
        found.push({
          order,
          fault: {
            kind: 'visit-field-kind',
            certainty: 'certain',
            against: 'the file itself',
            meets: 'wrong or lost record',
            where: [place],
            what: `The visit's date is written as ${drawn}.`,
            why: 'A date cannot be entered that way, so the form can only be dated today.',
            mend: "Write the question's kind as a date.",
            facts: { formDraws: drawn },
          },
        });
      if (
        (question.save === 'encounterLocation' || question.save === 'encounterProvider') &&
        question.valueType !== 'coded'
      ) {
        const field = question.save === 'encounterLocation' ? 'place' : 'provider';
        found.push({
          order,
          fault: {
            kind: 'visit-field-kind',
            certainty: 'certain',
            against: 'the file itself',
            meets: 'wrong or lost record',
            where: [place],
            what: `The visit's ${field} is written as ${drawn}.`,
            why: `The visit's ${field} is one of the server's own, chosen from its list; it cannot be entered that way, so the visit is recorded with the ${field} of the login.`,
            mend: `Write the question as a list of the server's ${field}s.`,
            facts: { formDraws: drawn },
          },
        });
      }
    }

    // Kind 5: questions saved as observations with one concept at one place in the record: all
    // outside any group, or all inside the same group.
    const sharing = new Map<string, Placed[]>();
    for (const placed of places.questions) {
      const { question, group } = placed;
      if (question.save !== 'obs' || question.questions.length > 0) continue;
      if (question.valueType === 'empty' || question.settings.notKeptHere === true) continue;
      const concept = question.concept?.toLowerCase();
      if (concept === undefined || concept === '') continue;
      // Malformed and missing are kinds 8 and 7's alone. Where the dictionary had a concept from
      // plays no part: a stand-in is judged like any other (rulings, D1).
      if (malformed.has(concept) || lacked.has(concept)) continue;
      const key = JSON.stringify([group, concept]);
      const alike = sharing.get(key);
      if (alike) alike.push(placed);
      else sharing.set(key, [placed]);
    }
    /** Whether a name's answer is one thing, never several ticks at once. */
    const oneAnswer = (name: string): boolean => {
      const named = places.questions.filter(({ question }) => question.id === name);
      return named.length > 0 && named.every(({ question }) => question.valueType === 'coded');
    };
    for (const alike of sharing.values()) {
      const [first] = alike;
      if (first === undefined || alike.length < 2) continue;
      const concept = first.question.concept as string;
      const marked = neverTogether(
        alike.map(({ question }) => question),
        oneAnswer,
      );
      found.push({
        order: first.order,
        fault: {
          kind: 'shared-concept',
          certainty: 'warning',
          against: 'the file itself',
          meets: 'wrong or lost record',
          where: alike.map(({ place }) => place),
          what: `${String(alike.length)} questions${first.group === -1 ? '' : ' of one group'} are saved with one concept (${concept}).`,
          why: 'The record keeps only the concept, so an answer may be shown again under another of these questions, and a report cannot tell which was asked.',
          mend: 'Give each question a concept of its own. Nothing, if only one of them is ever asked.',
          facts: { concept },
          ...(marked ? { probablyMeant: true } : {}),
        },
      });
    }

    // Kind 12: the same concept written twice in one question's own list, whatever the labels.
    for (const { question, place, order } of places.questions) {
      const written = new Map<string, string[]>();
      for (const answer of question.answers) {
        if (answer.concept === '') continue;
        const key = answer.concept.toLowerCase();
        written.set(key, [...(written.get(key) ?? []), answer.label]);
      }
      const twice = [...written.values()].filter((labels) => labels.length > 1);
      if (twice.length === 0) continue;
      const names = [...new Set(twice.flat())];
      found.push({
        order,
        fault: {
          kind: 'answer-twice',
          certainty: 'certain',
          against: 'the file itself',
          meets: 'shown badly',
          where: [place],
          what: `The list of "${question.label}" writes one answer more than once: ${twice.map((labels) => labels.map((label) => `"${label}"`).join(' and ')).join('; ')}.`,
          why: 'Both lines are the same answer, so choosing one chooses the other.',
          mend: 'Take the second writing out, or give it the concept it was meant to have.',
          facts: { names },
        },
      });
    }

    // Kind 13: a second or later question of the visit's date, place or provider, as the reader
    // marks it.
    for (const { question, place, order } of places.questions) {
      const field = question.settings.notKept;
      if (field === undefined) continue;
      found.push({
        order,
        fault: {
          kind: 'second-visit-field',
          certainty: 'certain',
          against: 'the file itself',
          meets: 'cannot be saved',
          where: [place],
          what: `"${question.label}" is a second question of the visit's ${field}.`,
          why: `A visit has one ${field}. An answer to this question is not kept.`,
          mend: `Take the question out, or save it as something other than the visit's ${field}.`,
        },
      });
    }

    // Kind 9: one fault for each such heading or label, with every place it is shown.
    const shown = new Map<string, { places: FaultPlace[]; order: number }>();
    const labels = [
      ...places.headings,
      ...places.questions.flatMap((placed) => {
        const { question, place, order } = placed;
        return [
          { label: question.label, place, order },
          ...question.answers.map((answer, a) => ({
            label: answer.label,
            place: answerPlace(placed, a),
            order,
          })),
        ];
      }),
    ];
    for (const { label, place, order } of labels) {
      const word = label.trim();
      if (!isIdentifier(word)) continue;
      const each = shown.get(word) ?? { places: [], order };
      shown.set(word, each);
      each.places.push(place);
      each.order = Math.min(each.order, order);
    }
    for (const [word, each] of shown)
      found.push({
        order: each.order,
        fault: {
          kind: 'label-is-identifier',
          certainty: 'warning',
          against: 'the file itself',
          meets: 'shown badly',
          where: each.places,
          what: `"${word}" is shown to the person filling the form, and is written as a programmer's identifier, not as words.`,
          why: 'It may not be understood.',
          mend: 'Write it as words. Nothing, if it is a term the people who fill the form know.',
          facts: { names: [word] },
        },
      });

    // Kind 14: a form that asks for one or two of the three. A place or provider hidden as soon
    // as the date is filled is not asked for.
    const firstOf = VISIT_FIELDS.map((field) => ({
      ...field,
      first: places.questions.find(({ question }) => question.save === field.save),
    }));
    const date = firstOf[0]?.first?.question.id;
    const alwaysHidden = new Set(
      report.reported.flatMap((finding) =>
        finding.cause === 'P7' && ALWAYS_HIDDEN.test(finding.what) && finding.ruleText !== undefined
          ? [finding.ruleText]
          : [],
      ),
    );
    const fields = firstOf.map((field) => {
      const hidden = field.first ? neverAsked(field.first, date, alwaysHidden) : null;
      return { ...field, hidden, asked: field.first !== undefined && hidden === null };
    });
    if (fields.some((field) => field.asked))
      for (const { name, puts, first, asked, hidden } of fields) {
        if (asked) continue;
        found.push({
          order: first?.order ?? -1,
          fault: {
            kind: 'visit-field-not-asked',
            certainty: 'warning',
            against: 'the file itself',
            meets: 'nothing a user sees',
            where: [first?.place ?? { pointer: '' }],
            what: `The form does not ask for the visit's ${name}${hidden === 'dated' ? ': its question is hidden as soon as the date is filled' : hidden === 'always' ? ': its question is never shown' : ''}. O4 records ${puts}.`,
            why: `The visit is recorded with ${puts}, which may not be what was meant.`,
            mend: `Nothing, if that is meant. Otherwise ask for the visit's ${name}.`,
          },
        });
      }

    // Kind 1, with a dictionary only. A stand-in concept's kind was made from how the form draws
    // it, so it proves nothing and is not judged.
    if (hasDictionary) {
      let unknownKinds = 0;
      const onYesNo: FaultPlace[] = [];
      for (const { question, place, order } of places.questions) {
        if (question.save !== 'obs' || question.concept === undefined) continue;
        if (question.settings.notKeptHere === true) continue;
        const concept = findConcept(dictionary, question.concept);
        if (concept === undefined || concept.source === 'stand-in') continue;
        const held = concept.datatype?.toLowerCase();
        const sent = held === undefined ? null : sentKind(question, held);
        if (held === undefined || sent === null) {
          if (held === undefined && sentKind(question, '') !== null) unknownKinds += 1;
          continue;
        }
        const holds = holdsWords(held, concept.answers);
        if (holds === null) {
          unknownKinds += 1;
          continue;
        }
        // A time of day on a number is the reader's own finding, carried above.
        if (sent === 'time' && held === 'numeric') continue;
        const probe: PlannedObservation = {
          question: question.id,
          path: '',
          concept: question.concept,
          kind: sent,
          value: PROBE[sent],
        };
        // Only `observations` is read by `cannotTake`; nothing here is a plan to save.
        const plan: SavePlan = {
          patient: '',
          encounterType: '',
          form: '',
          date: { kind: 'day', sent: '' },
          location: '',
          provider: '',
          providerRole: '',
          observations: [probe],
        };
        const refused = cannotTake(plan, { [question.concept]: held })[0]?.why;
        // A list on a yes-or-no concept is untried: neither a fit nor a fault.
        if (refused === undefined && sent === 'coded' && held === 'boolean') {
          onYesNo.push(place);
          continue;
        }
        if (refused === undefined && FITS[sent].includes(held)) continue;
        const draws = DRAWS[sent];
        const proven = refused !== undefined;
        found.push({
          order,
          fault: {
            kind: 'answer-kind',
            certainty: proven ? onDictionary : 'warning',
            against: theDictionary,
            meets: 'cannot be saved',
            where: [place],
            what: `The form asks for ${draws}. Read against ${dictionaryName}, the concept (${question.concept}) holds ${holds}.`,
            why: proven
              ? refused === 'textOnNumber'
                ? 'The server refuses an answer that is not a number for a concept that holds a number (digits typed in the box are taken), and then nothing on the form is saved.'
                : `The server refuses ${REFUSED[refused]}, and then nothing on the form is saved.`
              : `Whether the server takes ${draws} for a concept that holds ${holds} has not been tried. It may refuse the answer, or keep it in a way a report cannot read.`,
            mend:
              held === 'n/a'
                ? `Point the question at a concept that holds ${draws}.${mayBeOlder}`
                : `Draw the question as ${holds}; or point it at a concept that holds ${draws}.${mayBeOlder}`,
            facts: { concept: question.concept, formDraws: draws, conceptHolds: holds },
          },
        });
      }
      if (onYesNo.length > 0)
        notes.push({
          kind: 'not judged',
          what: `A list is drawn on a concept that holds yes or no, ${plural(onYesNo.length, 'time', 'times')}. This pair has not been tried against a server, so it is called neither a fit nor a fault.`,
          where: onYesNo,
        });
      if (unknownKinds > 0)
        notes.push({
          kind: 'not judged',
          what: `${String(unknownKinds)} question${unknownKinds === 1 ? ' has a concept' : 's have concepts'} whose kind of answer ${dictionaryName} does not give in a way this tool knows, so the kind of answer was not judged there.`,
        });
    } else {
      notes.push({
        kind: 'not judged',
        what: `No dictionary was given, so what rests on one was not judged: the kind of answer each concept holds (answer-kind)${notJudgedForDictionary > 0 ? `, and ${String(notJudgedForDictionary)} finding${notJudgedForDictionary === 1 ? '' : 's'} of the reader that rest${notJudgedForDictionary === 1 ? 's' : ''} on a dictionary` : ''}.`,
      });
    }
  }

  const grade = (fault: Fault): number => CERTAINTIES.indexOf(fault.certainty);
  const faults = found
    .map((each, at) => ({ ...each, at }))
    .sort(
      (a, b) =>
        grade(a.fault) - grade(b.fault) ||
        Number(a.fault.probablyMeant === true) - Number(b.fault.probablyMeant === true) ||
        MEETS.indexOf(a.fault.meets) - MEETS.indexOf(b.fault.meets) ||
        a.order - b.order ||
        FAULT_KINDS.indexOf(a.fault.kind) - FAULT_KINDS.indexOf(b.fault.kind) ||
        a.at - b.at,
    )
    .map(({ fault }) => fault);

  const result: CheckResult =
    model === null
      ? 'not a form'
      : faults.some((fault) => fault.certainty === 'certain')
        ? 'certain faults'
        : faults.some((fault) => fault.certainty === 'against the dictionary')
          ? 'faults against the dictionary'
          : faults.length > 0
            ? 'warnings only'
            : 'no faults found';
  if (notAsked > 0) {
    notes.push({
      kind: 'not judged',
      what: `${String(notAsked)} finding${notAsked === 1 ? '' : 's'} of the reader on a concept in a rule that could not be read out to ask the server for, so whether it has the concept was not judged.`,
    });
  }
  if (serverName !== undefined && beside && Object.keys(beside.concepts).length > 0) {
    const note = differences(beside, dictionary, places.questions, fileName, serverName);
    if (note) notes.push(note);
  }
  return { form, against, result, faults, notes };
}
