// The form checker: reads a form's file through the reader and lists its faults for the form's
// author. specs/form-checker.md and specs/form-checker-how.md. Pure: no file, no network, no clock.
// It is a second caller of `readForm`; nothing of the entry engine imports it, and it shuts no form.
import type { Dictionary, Finding, FormModel, NotBuilt, Place, Question } from '../model/model.js';
import { readForm } from '../reader/read.js';
import { findConcept } from '../rules/type.js';
import { cannotTake, type CannotTake } from '../save/edit.js';
import type { PlannedKind, PlannedObservation, SavePlan } from '../save/plan.js';

/** The 16 names of the spec's part 2, a closed list. This slice gives four of them. */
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

/** The kinds this slice looks for. The rest are named in a note when a form is checked. */
export const KINDS_BUILT: readonly FaultKind[] = [
  'answer-kind',
  'visit-field-kind',
  'no-id',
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
  facts?: {
    concept?: string;
    formDraws?: string;
    conceptHolds?: string;
    names?: string[];
    setting?: string;
  };
  /** The reader's own cause (H1 to H11, P1 to P11), where the fault came from the reader. */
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
  serverName?: string;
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
}

interface Places {
  questions: Placed[];
  pages: Map<string, { place: FaultPlace; order: number }>;
  sections: Map<string, { place: FaultPlace; order: number }>;
}

const token = (index: number): string => String(index);

/**
 * Where each question of the reader's model is in the file. The model keeps the file's order, so
 * the two are walked together; where they do not line up the place falls back to the part above.
 */
function placesOf(file: Json, model: FormModel): Places {
  const out: Places = { questions: [], pages: new Map(), sections: new Map() };
  let order = 0;
  const objects = (value: Json | undefined): { item: { [key: string]: Json }; index: number }[] =>
    Array.isArray(value)
      ? value.flatMap((item, index) => (isObject(item) ? [{ item, index }] : []))
      : [];
  const walk = (
    raws: Json | undefined,
    questions: Question[],
    base: FaultPlace,
    pointer: string,
  ): void => {
    const found = objects(raws);
    const aligned = found.length === questions.length;
    questions.forEach((question, at) => {
      const raw = aligned ? found[at] : undefined;
      const own = raw ? `${pointer}/${token(raw.index)}` : base.pointer;
      const place: FaultPlace = {
        ...(base.page !== undefined ? { page: base.page } : {}),
        ...(base.section !== undefined ? { section: base.section } : {}),
        ...(question.id !== '' ? { id: question.id } : {}),
        label: question.label,
        pointer: own,
      };
      out.questions.push({ question, place, order: order++ });
      walk(
        raw?.item['questions'],
        question.questions,
        { ...base, pointer: own },
        `${own}/questions`,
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
      walk(
        rawSection?.item['questions'],
        section.questions,
        sectionPlace,
        `${sectionPointer}/questions`,
      );
    });
  });
  return out;
}

/** The place a finding of the reader names, as nearly as the file can be pointed at. */
function placeOfFinding(where: Place, places: Places): { place: FaultPlace; order: number } {
  if (where.question !== undefined) {
    const found = places.questions.find(
      ({ question, place }) =>
        question.id === where.question &&
        (where.page === undefined || place.page === where.page) &&
        (where.section === undefined || place.section === where.section),
    );
    if (found) return found;
  }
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

// ---------------------------------------------------------------------------------------------
// Kind 16: everything the reader reports, carried with its cause.

const NO_ID_ALONE = /^A question has no id: /;
const NO_ID_SEVERAL = /^The id "" is on /;
const AUTHOR = /^For the form's author: /;

/** What a user meets for each of the reader's "reported" causes. A held finding: the form does not open. */
const REPORTED_MEETS: Readonly<Record<string, Meets>> = {
  P1: 'wrong or lost record',
  P2: 'nothing a user sees',
  P3: 'nothing a user sees',
  P4: 'wrong or lost record',
  P5: 'wrong or lost record',
  P6: 'nothing a user sees',
  P7: 'shown badly',
  P8: 'nothing a user sees',
  P9: 'wrong or lost record',
  P10: 'wrong or lost record',
  P11: 'nothing a user sees',
};

const sameFinding = (finding: Finding): string =>
  JSON.stringify([finding.cause, finding.where, finding.what, finding.ruleText ?? null]);

/**
 * A finding of the reader rests on the dictionary when its words name the dictionary, when it is
 * the one kind of question the reader tells by the dictionary, or when the reader does not make it,
 * word for word, on reading the same file with an empty dictionary.
 */
function restsOnDictionary(finding: Finding, withoutDictionary: ReadonlySet<string>): boolean {
  return (
    /dictionary|its concept holds/i.test(finding.what) ||
    (finding.cause === 'H2' && finding.what.includes('"encounterLocation"')) ||
    !withoutDictionary.has(sameFinding(finding))
  );
}

// ---------------------------------------------------------------------------------------------
// Kind 1: the kind of answer the form draws against the kind its concept holds.

const DRAWS: Readonly<Record<Exclude<PlannedKind, 'group'>, string>> = {
  number: 'a number',
  date: 'a date',
  time: 'a time of day',
  text: 'text',
  coded: 'a list',
};
/** A probe answer of each kind, never sent anywhere: what `cannotTake` is asked about. */
const PROBE: Readonly<Record<Exclude<PlannedKind, 'group'>, number | string>> = {
  number: 0,
  date: '2000-01-01',
  time: '00:00',
  text: 'a',
  coded: '',
};
/** The kinds of concept each drawn kind is known to fit. Any other pair is a fault of kind 1. */
const FITS: Readonly<Record<Exclude<PlannedKind, 'group'>, readonly string[]>> = {
  number: ['numeric'],
  date: ['date', 'datetime'],
  time: ['time'],
  text: ['text'],
  coded: ['coded', 'boolean'],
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
function sentKind(question: Question, held: string): Exclude<PlannedKind, 'group'> | null {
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

/** Checks one form file. The same text, dictionary and statements always give the same list. */
export function checkForm(
  fileText: string,
  dictionary: Dictionary,
  given: CheckGiven = {},
): FormCheck {
  const ownersOwn = given.ownersOwn === true;
  const hasDictionary = Object.keys(dictionary.concepts).length > 0;
  const dictionaryName = given.dictionaryName ?? 'the dictionary given';
  const against: FormCheck['against'] = {
    ...(hasDictionary ? { dictionary: dictionaryName } : {}),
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
    : { questions: [], pages: new Map(), sections: new Map() };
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

  // Kind 16: the reader's findings, each with its cause.
  const bare = hasDictionary ? readForm(fileText, { concepts: {} }).report : report;
  const withoutDictionary = new Set([...bare.held, ...bare.reported].map(sameFinding));
  let notJudgedForDictionary = 0;
  const carry = (finding: Finding, held: boolean): void => {
    if (finding === readerNoId) return;
    const { place, order } = placeOfFinding(finding.where, places);
    if (finding.cause === 'P11') {
      notes.push({
        kind: 'stand-in concepts',
        what: `${finding.what.replace(/\.$/, '')}: concepts made in this repository's test dictionary (${dictionaryName}) because no source held here has them. That is a gap in the test data, not a fault of the form.`,
        readerCause: finding.cause,
      });
      return;
    }
    const dictionaryRead = restsOnDictionary(finding, withoutDictionary);
    if (dictionaryRead && !hasDictionary) {
      notJudgedForDictionary += 1;
      return;
    }
    const rule = finding.ruleText !== undefined ? ` The rule: ${finding.ruleText}` : '';
    const named = dictionaryRead ? ` (Found by reading the form against ${dictionaryName}.)` : '';
    const toDo = finding.toDo?.replace(AUTHOR, '');
    found.push({
      order,
      fault: {
        kind: 'reader',
        certainty: !held ? 'warning' : dictionaryRead ? onDictionary : 'certain',
        against: dictionaryRead ? 'the dictionary given' : 'the file itself',
        meets: held ? 'does not open' : (REPORTED_MEETS[finding.cause] ?? 'nothing a user sees'),
        where: [place],
        what: `${finding.what}${rule}${named}`,
        why: held
          ? 'The engine holds a form that has this in it: the form does not open until it is mended.'
          : 'The engine opens the form and reports this. It may not be what the form means.',
        mend:
          toDo !== undefined
            ? toDo.charAt(0).toUpperCase() + toDo.slice(1)
            : 'Nothing, if it is meant. A person who knows the form must say.',
        ...(finding.where.key !== undefined ? { facts: { setting: finding.where.key } } : {}),
        readerCause: finding.cause,
      },
    });
  };
  for (const finding of report.held) carry(finding, true);
  for (const finding of report.reported) carry(finding, false);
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

    // Kind 1, with a dictionary only. A stand-in concept's kind was made from how the form draws
    // it, so it proves nothing and is not judged.
    if (hasDictionary) {
      let unknownKinds = 0;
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
        if (refused === undefined && FITS[sent].includes(held)) continue;
        const draws = DRAWS[sent];
        const proven = refused !== undefined;
        found.push({
          order,
          fault: {
            kind: 'answer-kind',
            certainty: proven ? onDictionary : 'warning',
            against: 'the dictionary given',
            meets: 'cannot be saved',
            where: [place],
            what: `The form asks for ${draws}. Read against ${dictionaryName}, the concept (${question.concept}) holds ${holds}.`,
            why: proven
              ? `The server refuses ${REFUSED[refused]}, and then nothing on the form is saved.`
              : `Whether the server takes ${draws} for a concept that holds ${holds} has not been tried. It may refuse the answer, or keep it in a way a report cannot read.`,
            mend:
              held === 'n/a'
                ? `Point the question at a concept that holds ${draws}. If the concept has changed since the dictionary was made, the form may be right.`
                : `Draw the question as ${holds}; or point it at a concept that holds ${draws}. If the concept has changed since the dictionary was made, the form may be right.`,
            facts: { concept: question.concept, formDraws: draws, conceptHolds: holds },
          },
        });
      }
      if (unknownKinds > 0)
        notes.push({
          kind: 'not judged',
          what: `${String(unknownKinds)} question${unknownKinds === 1 ? ' has a concept' : 's have concepts'} whose kind of answer ${dictionaryName} does not give in a way this tool knows, so the kind of answer was not judged there.`,
        });
    } else {
      notes.push({
        kind: 'not judged',
        what: `No dictionary was given, so what rests on one was not judged: the kind of answer each concept holds (answer-kind)${notJudgedForDictionary > 0 ? `, and ${String(notJudgedForDictionary)} finding${notJudgedForDictionary === 1 ? '' : 's'} of the reader that only say the dictionary lacks a concept` : ''}.`,
      });
    }
  }

  const grade = (fault: Fault): number => CERTAINTIES.indexOf(fault.certainty);
  const faults = found
    .map((each, at) => ({ ...each, at }))
    .sort(
      (a, b) =>
        grade(a.fault) - grade(b.fault) ||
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
  return { form, against, result, faults, notes };
}
