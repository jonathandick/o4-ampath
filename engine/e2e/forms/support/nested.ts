// What the checks of answers left out of a save need (docs/forms/nested-groups-finding.md, at the
// top of the repository, sections 1 to 3 and 5). Written from that page and from the names the core
// exports; the engine's code was not read. Every person and every answer is made up.
//
// The rule the page sets: an answer that is shown and given is in what is sent, or the save is
// refused and names it; and a form with a shape whose saving is not built does not open.
import {
  byKey,
  isEmpty,
  oneRowEach,
  questionAt,
  seen,
  takesAnAnswer,
  triesFor,
  type AskedState,
  type Core,
  type Days,
  type Listed,
} from '../../forms-count/support/answer.js';
import {
  allQuestions,
  dictionary,
  formText,
  forms,
  type Finding,
  type FormModel,
  type FormReport,
  type Question,
  type Rule,
} from './forms.js';
import type { PlannedObservation, SaveStop } from './save.js';
import { FIELDS, NOW, type Answers, type Json, type Plan6 } from './s6.js';
import { date, type FormState, type Patient, type Value } from './state.js';

export const PAEDIATRIC_RETURN = 'poc pediatric return encounter form v2.1.json';
export const TELECARE = 'poc telecare form v1.4.json';
/** The words of the hold, as the page gives them to its builder (section 5). */
export const HOLD_WORDS = 'a group inside a group is not built: its answers would not be saved';

interface Engine extends Core {
  pathOf(question: string, row?: number | number[]): string;
  planSave(
    model: FormModel,
    state: FormState,
    answers: Answers,
    fields: Record<string, unknown>,
    now: typeof NOW,
  ): { planned: true; plan: Plan6 } | { planned: false; stops: SaveStop[] };
}
const engine = forms as unknown as Engine;
export interface ReadResult {
  model: FormModel | null;
  report: FormReport;
}

// ---- The shape, read from a form's file and not by the engine.

/** One of a file's questions: its label and id, and how many questions it sits inside. */
export interface Written {
  id: string;
  label: string;
  inside: Json[];
}
const heldIn = (x: Json): Json[] => (x['questions'] as Json[] | undefined) ?? [];
/** Every question of a file that holds no questions itself, and what it sits inside. */
export function writtenIn(file: string): Written[] {
  const out: Written[] = [];
  const walk = (list: Json[], inside: Json[]): void => {
    for (const x of list) {
      if (heldIn(x).length > 0) walk(heldIn(x), [...inside, x]);
      else out.push({ id: String(x['id'] ?? ''), label: String(x['label'] ?? ''), inside });
    }
  };
  const { pages } = JSON.parse(formText(file)) as { pages: { sections?: Json[] }[] };
  for (const page of pages) for (const section of page.sections ?? []) walk(heldIn(section), []);
  return out;
}
/** The page's shape (section 1, "The count"): inside two or more questions that hold questions. */
export const nestedIn = (file: string): Written[] =>
  writtenIn(file).filter((x) => x.inside.length >= 2);

/** What each question of a model sits inside, the outermost first. */
export function insideOf(model: FormModel): Map<Question, Question[]> {
  const out = new Map<Question, Question[]>();
  const walk = (list: Question[], inside: Question[]): void => {
    for (const q of list) {
      out.set(q, inside);
      walk(q.questions, [...inside, q]);
    }
  };
  for (const page of model.pages) for (const s of page.sections) walk(s.questions, []);
  return out;
}

// ---- A plan, asked where each answer went.

/** Whether a planned value is the answer given; one of a list's, where several may be ticked. */
const isAnswer = (given: Value, planned: unknown): boolean =>
  Array.isArray(given)
    ? given.includes(String(planned))
    : given === planned || String(given) === String(planned);

/** Where a plan holds a path: what it sits inside there, the outermost first, by their paths. */
export function placesOf(
  list: PlannedObservation[],
  path: string,
  inside: PlannedObservation[] = [],
): { observation: PlannedObservation; inside: PlannedObservation[] }[] {
  return list.flatMap((o) => [
    ...(o.path === path ? [{ observation: o, inside }] : []),
    ...placesOf(o.members ?? [], path, [...inside, o]),
  ]);
}
export const parted = (address: string): [key: string, rows: number[]] => {
  const [, key = address, after = ''] = /^(.*?)((?:#\d+)*)$/.exec(address) ?? [];
  return [key, after.split('#').slice(1).map(Number)];
};
export const pathAt = (address: string): string => {
  const [key, rows] = parted(address);
  return engine.pathOf(key, rows);
};

/**
 * Why an answer is lost, or null: it is in the plan with its value and inside as many groups, of the
 * same concepts and in the same order, as the form writes it in; or a stop names its question.
 */
export function lostOf(
  model: FormModel,
  result: ReturnType<Engine['planSave']>,
  address: string,
  value: Value,
): string | null {
  const q = questionAt(byKey(model, engine), address);
  if (!q) return `no question stands at ${address}`;
  const groups = (insideOf(model).get(q) ?? []).filter((g) => g.save === 'obsGroup');
  if (!result.planned)
    return isNamed(model, result.stops, address)
      ? null
      : `Save is held, and no stop names it: ${JSON.stringify(result.stops).slice(0, 300)}`;
  const places = placesOf(result.plan.observations, pathAt(address));
  if (places.length === 0) return 'the plan is made without it, and nothing says so';
  const right = places.some(
    (p) =>
      isAnswer(value, p.observation.value) &&
      JSON.stringify(p.inside.map((g) => g.concept)) ===
        JSON.stringify(groups.map((g) => g.concept)),
  );
  return right
    ? null
    : `the plan holds it elsewhere, or as another value: ${JSON.stringify(places).slice(0, 300)}`;
}
/**
 * A stop names an answer: by its question, or by a group inside a group that the question is in (the
 * page, section 5: the stop of the kind `notBuilt` names the inner group).
 */
function names(stop: SaveStop, address: string, q: Question, groups: Question[]): boolean {
  if (stop.address === address || (q.id !== '' && stop.question === q.id)) return true;
  return stop.kind === 'notBuilt' && groups.slice(1).some((g) => namesGroup(stop, g));
}
/** Whether any of the stops names the answer at an address. */
export function isNamed(model: FormModel, stops: SaveStop[], address: string): boolean {
  const q = questionAt(byKey(model, engine), address);
  const groups = q ? (insideOf(model).get(q) ?? []).filter((g) => g.save === 'obsGroup') : [];
  return q !== undefined && stops.some((s) => names(s, address, q, groups));
}
/** Whether a stop or a finding speaks of a group: by its id or, in its words, by its label. */
const namesGroup = (said: SaveStop | Finding, g: { id: string; label: string }): boolean =>
  [g.id, g.label.trim()].some((name) => name !== '' && JSON.stringify(said).includes(name));

/** The groups inside a group of a model, as the reader gives it. */
export const innerGroups = (model: FormModel): Question[] =>
  [...insideOf(model)]
    .filter(([q, inside]) => q.save === 'obsGroup' && inside.some((g) => g.save === 'obsGroup'))
    .map(([q]) => q);
/** Null where a form is held for a group inside a group, each named, in the page's words; else why not. */
export function notHeldFor(r: ReadResult): string | null {
  const held = r.report.held.filter((f) => f.what.includes(HOLD_WORDS));
  if (held.length === 0) return `not held for a group inside a group: ${JSON.stringify(r.report.held).slice(0, 300)}`; // prettier-ignore
  if (!r.model) return null;
  const groups = innerGroups(r.model);
  const unnamed = groups.filter((g) => !held.some((f) => namesGroup(f, g)));
  return unnamed.length === 0 ? null : `held, and does not name ${unnamed.map((g) => g.label || g.id).join(', ')}`; // prettier-ignore
}

// ---- One question at a time: shown, answered, and looked for.

const DAYS: Days = { today: NOW.day, yesterday: '2026-12-21', visitBegan: '2026-12-20' };
/** What only a server lists, made up. */
const MADE_UP = (n: number): string => `5e6d0000-0000-4000-8000-000000000d0${String(n)}`;
const LISTED: Listed = {
  providers: [MADE_UP(1)],
  places: [MADE_UP(2)],
  drug: [MADE_UP(3)],
  problem: [MADE_UP(4)],
  diagnosis: [MADE_UP(5)],
  conceptAnswers: {},
  datatypes: Object.fromEntries(
    Object.entries(
      (dictionary as { concepts: Record<string, { datatype?: string }> }).concepts,
    ).map(([id, c]) => [id, c.datatype === 'Number' ? 'Numeric' : (c.datatype ?? '')]),
  ),
  holds: () => true,
};
/** The made-up people a question is tried for, in this order: some rules ask for an age or a sex. */
const PEOPLE: Patient[] = [
  { sex: 'F', birthDate: date('1992-04-01') },
  { sex: 'M', birthDate: date('1992-04-01') },
  { sex: 'F', birthDate: date('2014-12-20') },
  { sex: 'M', birthDate: date('2022-06-21') },
  { sex: 'F', birthDate: date('2026-03-01') },
];

/** Whom a form is filled for, in which kind of visit, and with what answers. */
interface Seen {
  person: Patient;
  visit: string | null;
  answers: Answers;
}
export interface Walked {
  /** The addresses of the questions gone through: shown, answered, and in the plan or named. */
  through: string[];
  /** Those named by a stop, of the ones above: no answer tried is taken. */
  stopped: string[];
  /** Shown and answered, and lost. */
  lost: { address: string; label: string; nested: boolean; why: string }[];
  /** Never shown by answers alone, or shown and taking none: not gone through, and not passed. */
  notShown: { address: string; label: string; nested: boolean; why: string }[];
  /** The sweep's: what each question was given, and whether it was the fullest and was taken. */
  given: { address: string; kind: string; value: Value; full: boolean; taken: boolean; dated: boolean }[]; // prettier-ignore
}

/** What the sweep asks beyond presence (e2e/forms/support/sweep.ts). */
export interface Fullest {
  /** The ways of saving gone through beside observations. */
  saves: string[];
  /** The fullest answers a question's kind allows, the fullest first; the plain ones come after. */
  tries: (q: Question, asked: AskedState) => Value[];
  /** Null where what is planned is what was given, whole, or a stop names the question; else why not. */
  differs: (at: {
    model: FormModel;
    q: Question;
    state: FormState;
    answers: Answers;
    result: ReturnType<Engine['planSave']>;
    address: string;
    value: Value;
  }) => string | null;
}
/**
 * Every question of a form that is saved as an observation, one at a time. `known` are those not
 * looked for again: known not to be shown by answers alone. Met by the way, they are gone through as
 * the others are. `most` is how many workings-out are spent on one question before it is given up.
 */
export function walk(model: FormModel, known: string[] = [], most = 2000, full?: Fullest): Walked {
  const keys = byKey(model, engine);
  const keyOf = new Map([...keys].map(([key, q]) => [q, key]));
  const inside = insideOf(model);
  const rows = oneRowEach(model, engine);
  const nestedAt = (q: Question): boolean =>
    (inside.get(q) ?? []).filter((g) => g.save === 'obsGroup').length >= 2;
  const conceptAnswers = Object.fromEntries(
    allQuestions(model).flatMap((q) =>
      q.concept && q.answers.length === 0
        ? [[q.concept, [{ concept: MADE_UP(6), label: 'Made up' }]]]
        : [],
    ),
  );
  const listed: Listed = {
    ...LISTED,
    conceptAnswers: Object.fromEntries(
      Object.keys(conceptAnswers).map((concept) => [concept, [MADE_UP(6)]]),
    ),
  };
  const start: Answers = {};
  // One day, one provider and one place: an encounter keeps one of each, the first question's.
  const own = { encounterDatetime: NOW.day, encounterProvider: MADE_UP(1), encounterLocation: MADE_UP(2) }; // prettier-ignore
  for (const [save, value] of Object.entries(own)) {
    const first = [...keys].find(([, q]) => q.save === save);
    if (first) start[first[0]] = value;
  }
  /** Where each question was first seen, by its address. */
  const shownIn = new Map<string, Seen & Worked>();
  /** Where a question that takes no typing first held a value of the form's own. */
  const workedIn = new Map<string, Seen & Worked>();
  const work = ({ person, visit, answers: given }: Seen): Worked => {
    const answers = Object.fromEntries(Object.entries(given).filter(([, v]) => !isEmpty(v)));
    const facts = {
      conceptAnswers,
      lastVisit: null,
      visitTypeUuid: visit,
      ...(full ? { conceptDatatypes: LISTED.datatypes } : {}),
    };
    const state = engine.workOut(model, {
      ...facts,
      fetched: facts,
      patient: person,
      encounterDate: date(NOW.day),
      login: LOGIN,
      rows,
      answers: { ...answers },
    });
    const kept = engine.dropHidden(answers, state);
    const inSight = seen(state, keys);
    const met = { person, visit, state, answers: kept, inSight };
    for (const address of inSight) if (!shownIn.has(address)) shownIn.set(address, met);
    for (const x of state.questions)
      if (!x.enterable && !isEmpty(x.value) && inSight.has(x.address) && !workedIn.has(x.address))
        workedIn.set(x.address, met);
    return met;
  };

  // ---- What the rules that hide a question ask, and answers to it.
  const hiding = new Map<Question, string>();
  for (const page of model.pages)
    for (const section of page.sections) {
      const above = [...page.rules, ...section.rules].map(wordsOfRule);
      const down = (list: Question[], over: string[]): void => {
        for (const q of list) {
          const texts = [...over, ...q.rules.filter((r) => r.site === HIDES).map(wordsOfRule)];
          hiding.set(q, texts.join('\n'));
          down(q.questions, texts);
        }
      };
      down(section.questions, above);
    }
  const byId = new Map<string, Question[]>();
  for (const q of keys.values()) if (q.id) byId.set(q.id, [...(byId.get(q.id) ?? []), q]);
  const addressOf = (q: Question): string => {
    const key = keyOf.get(q) ?? q.id;
    const repeats = (inside.get(q) ?? []).filter((g) => g.kind === 'repeating').length;
    return `${key}${'#0'.repeat(repeats)}`;
  };
  const quoted = (text: string): string[] =>
    [...text.matchAll(/'([^']*)'|"([^"]*)"/g)].map((m) => m[1] ?? m[2] ?? '');
  /** A question's answers, those that a rule's text names apart from the others. */
  const answersBy = (q: Question, text: string): { named: Value[]; others: Value[] } => {
    const several = q.valueType === 'codedList' || q.kind === 'multiCheckbox';
    const offered = [...new Set(q.answers.map((a) => a.concept))];
    if (offered.length > 0) {
      const said = quoted(text);
      const named = offered.filter((c) => said.includes(c));
      const others = offered.filter((c) => !said.includes(c));
      const each = (list: string[]): Value[] => (several ? list.map((c) => [c]) : list);
      return { named: [...(several && named.length > 1 ? [named] : []), ...each(named)], others: each(others) }; // prettier-ignore
    }
    const numbers = [...text.matchAll(/(?<![\w-])\d+(?:\.\d+)?(?![\w-])/g)].map((m) =>
      Number(m[0]),
    );
    const plain = triesFor(q, { ...BLANK, address: addressOf(q) }, listed, DAYS);
    return ['number', 'decimal'].includes(q.kind)
      ? { named: numbers.map((n) => n + 1), others: [...numbers, ...numbers.map((n) => n - 1), ...plain] } // prettier-ignore
      : { named: plain, others: [] };
  };
  /** The questions that hide one, and those that hide them, the nearest first. */
  const hidersOf = (q: Question): { q: Question; text: string }[] => {
    const out = new Map<Question, string>();
    let level = [q];
    for (let depth = 0; depth < 5 && level.length > 0; depth += 1) {
      const next: Question[] = [];
      for (const hidden of level) {
        // What a form works out is set by what it is worked out from.
        const from = hidden.rules.filter((r) => r.site === WORKS_OUT).map(wordsOfRule);
        const text = [hiding.get(hidden) ?? '', ...(hidden === q ? [] : from)].join('\n');
        for (const word of new Set(text.match(/[A-Za-z_]\w*/g) ?? []))
          for (const by of byId.get(word) ?? [])
            if (by !== q && !out.has(by)) {
              out.set(by, text);
              next.push(by);
            }
      }
      level = next;
    }
    return [...out].map(([by, text]) => ({ q: by, text }));
  };
  /** Looks for answers that show a question; what is found is kept in `shownIn`. */
  const reveal = (q: Question): void => {
    const address = addressOf(q);
    const hiders = hidersOf(q);
    const texts = [hiding.get(q) ?? '', ...hiders.map((h) => h.text)].join('\n');
    const visits = /visitType/.test(texts) ? kindsOfVisit(texts) : [null];
    const people = /\b(age|sex|gender)\b/i.test(texts) ? PEOPLE : PEOPLE.slice(0, 1);
    const values = hiders.map((h) => ({ at: addressOf(h.q), ...answersBy(h.q, h.text) }));
    const all = (pick: (v: (typeof values)[number]) => Value | undefined): Answers =>
      Object.fromEntries([...values].reverse().map((v) => [v.at, pick(v) ?? null]));
    const bases = [
      all((v) => v.named[0] ?? v.others[0]),
      all((v) => v.others[0] ?? v.named[0]),
      {},
    ];
    const near = values.slice(0, 6);
    const oneOther = bases.flatMap((base) =>
      near.flatMap((v) => [...v.named, ...v.others, null].map((x) => ({ ...base, [v.at]: x }))),
    );
    let left = most;
    // From where a question that hides this one was itself seen: one answer more, then two.
    for (const pair of [false, true])
      for (const by of near) {
        const from = shownIn.get(by.at);
        if (!from) continue;
        for (const x of [...by.named, ...by.others, null])
          for (const other of pair ? near.filter((v) => v !== by) : [null])
            for (const y of other ? [...other.named, ...other.others, null] : [null]) {
              if (shownIn.has(address) || (left -= 1) < most / 2) break;
              const set = { [by.at]: x, ...(other ? { [other.at]: y } : {}) };
              work({
                person: from.person,
                visit: from.visit,
                answers: { ...from.answers, ...set },
              });
            }
      }
    for (const set of [...bases, ...oneOther])
      for (const person of people)
        for (const visit of visits) {
          if (shownIn.has(address) || (left -= 1) < 0) return;
          work({ person, visit, answers: { ...start, ...set } });
        }
  };

  // ---- The questions, one by one.
  const out: Walked = { through: [], stopped: [], lost: [], notShown: [], given: [] };
  const everyVisit = kindsOfVisit(model.pages.map((p) => JSON.stringify(p)).join('\n'));
  for (const person of PEOPLE)
    for (const visit of everyVisit) work({ person, visit, answers: start });
  for (const [key, q] of keys) {
    if (!(q.save === 'obs' || full?.saves.includes(q.save)) || !takesAnAnswer(q)) continue;
    const address = addressOf(q);
    const about = { address, label: q.label.trim() || key, nested: nestedAt(q) };
    if (!shownIn.has(address) && !known.includes(address)) reveal(q);
    const at = workedIn.get(address) ?? shownIn.get(address);
    if (!at) {
      out.notShown.push({ ...about, why: NOT_SHOWN });
      continue;
    }
    // The first answer that the question itself takes; else the first of all, to be named by a stop.
    const asked = at.state.questions.find((s) => s.address === address) as AskedState;
    let given: Worked | null = null;
    const plain = asked.enterable ? triesFor(q, asked, listed, DAYS) : [];
    const fullest = asked.enterable && full ? full.tries(q, asked) : [];
    let typed: Value | undefined;
    for (const value of [...fullest, ...plain]) {
      let got = work({ ...at, answers: { ...at.answers, [address]: value } });
      // The sweep: the answer's own date with it, where it has one.
      const own = `date_${address}`;
      if (full && got.state.questions.some((s) => s.address === own && s.shown))
        got = work({ ...at, answers: { ...got.answers, [own]: DAYS.yesterday } });
      if (!got.inSight.has(address) || isEmpty(got.answers[address])) continue;
      if (!given) [given, typed] = [got, value];
      if (got.state.questions.find((s) => s.address === address)?.refused.length !== 0) continue;
      [given, typed] = [got, value];
      break;
    }
    if (!given && isEmpty(asked.value)) {
      const why = asked.enterable ? 'it takes no answer tried' : WORKED_OUT;
      out.notShown.push({ ...about, why });
      continue;
    }
    const { state, answers } = given ?? at;
    const held = state.questions.find((s) => s.address === address);
    const value = held?.value ?? null;
    if (typed !== undefined && full) {
      const taken = held?.refused.length === 0;
      const dated = !isEmpty(answers[`date_${address}`]);
      out.given.push({ address, kind: q.kind, value: typed, full: fullest.includes(typed), taken, dated }); // prettier-ignore
    }
    // What the other questions still ask for would stand in the way of a plan: it is not asked here.
    const alone = {
      ...state,
      canSave: true,
      questions: state.questions.map((s) => (s.address === address ? s : { ...s, refused: [] })),
    };
    const fields = full ? { ...FIELDS, encounterType: MADE_UP(7) } : FIELDS;
    const result = engine.planSave(model, alone, answers, fields, NOW);
    const why = full
      ? full.differs({ model, q, state: alone, answers, result, address, value: typed ?? value })
      : lostOf(model, result, address, value);
    if (why !== null) out.lost.push({ ...about, why });
    else {
      out.through.push(address);
      if (!result.planned) out.stopped.push(address);
    }
  }
  return out;
}
/** The rule site of a question's own hiding (RULE_SITES; a page's and a section's are on those). */
const HIDES = 'R1';
const WORKS_OUT = 'R6';
/** A rule as written and as read: one written as a field and its values names them only as read. */
const wordsOfRule = (r: Rule): string => `${r.text}\n${JSON.stringify(r.tree)}`;
const NOT_SHOWN = 'no answers tried show it';
const WORKED_OUT = 'the form works it out, or locks it, and no answers tried give it a value';
/** No kind of visit, and each kind that a rule's text asks for. */
const kindsOfVisit = (text: string): (string | null)[] => [
  null,
  ...new Set(
    [
      ...text.matchAll(
        /\[([^\]]*)\]\s*,\s*visitType|visitType\w*(?:\.uuid)?\s*[!=]==?\s*('[^']*')/g,
      ),
    ].flatMap((m) => [...(m[1] ?? m[2] ?? '').matchAll(/'([^']*)'/g)].map((x) => x[1] ?? '')),
  ),
];
/** The one who has logged in, and where: a form that does not ask takes them from the login. */
const LOGIN = {
  provider: { uuid: MADE_UP(1), name: 'Made-up provider' },
  place: { uuid: MADE_UP(2), name: 'Made-up place' },
};
interface Worked {
  state: FormState;
  answers: Answers;
  inSight: Set<string>;
}
const BLANK: AskedState = {
  address: '',
  id: '',
  shown: true,
  enterable: true,
  value: null,
  refused: [],
};
