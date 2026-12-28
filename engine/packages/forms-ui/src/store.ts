// The small store around the core (decision 9): it holds the answers, asks the core to work the
// form out after every change, and tells only the questions whose state changed.
import {
  dropHidden,
  workOut,
  questionKeys,
  type FormInput,
  type FormModel,
  type FormState,
  type HeldEncounter,
  type LastVisitGiven,
  type NoteGiven,
  type Question,
  type QuestionState,
  type RangesGiven,
  type Value,
} from '@o4/forms';

type HeldObservation = HeldEncounter['observations'][number];
type Fetched = NonNullable<FormInput['fetched']>;

export interface CalendarDay {
  year: number;
  month: number;
  day: number;
}

export interface StoreStart {
  model: FormModel;
  patient: { sex: 'M' | 'F' | null; birthDate: CalendarDay | null };
  /** Today, `YYYY-MM-DD`: the encounter's date wherever the form's own date question is empty. */
  today: string;
  /** The question that saves as the encounter's date, if the form has one. */
  dateQuestion?: string;
  /** Answers to start from: defaults for a new form, the saved answers for an edit. */
  answers?: Record<string, Value>;
  /** What the backend gave: the patient's ranges, and the earlier encounter. */
  ranges?: RangesGiven;
  lastVisit?: LastVisitGiven | null;
  /** The notes of this same visit that the form's lookups found, by question (sprint 9). */
  notes?: Readonly<Record<string, NoteGiven | 'failed'>>;
  /** The saved encounter being edited: nothing is filled, its answers keep their own ranges. */
  saved?: { observations: readonly HeldObservation[] } | null;
  /** When the visit the encounter is saved under began, as the backend writes it. */
  visitStart?: string | null;
  /** The server's own id for each concept the form writes under another. */
  conceptIds?: Readonly<Record<string, string>>;
  /** The visit's type, for rules that ask it. */
  visitTypeUuid?: string | null;
  /** Sprint 7: what was asked of the server for this form. */
  fetched?: Fetched;
  /** The login's own place and provider, for what a new form does not ask (S10-Fa to Fc). */
  login?: NonNullable<FormInput['login']>;
}

/** An answer the store emptied by itself, and why. `answer` is the tick's concept when one tick went. */
export interface Cleared {
  address: string;
  answer?: string;
  why: 'hidden' | 'excluded';
  /** For an excluded tick: the ticks just made that excluded it. */
  by?: string[];
}

export interface FormStore {
  /** The answers held, by address; hidden ones already dropped. */
  answers(): Record<string, Value>;
  /** The core's state for those answers. */
  state(): FormState;
  /** One question's state, the same object until that question's state changes. */
  question(address: string): QuestionState | undefined;
  /** Sets one answer (`null` clears it), works the form out, tells the questions that changed. */
  set(address: string, value: Value): void;
  /** Called when the state of the question at this address changes. Gives the way to stop. */
  subscribe(address: string, listener: () => void): () => void;
  /** Called after every `set`. Gives the way to stop. */
  subscribeAll(listener: () => void): () => void;
  /** The addresses whose state changed in the last `set`, in the form's order. */
  lastChanged(): string[];
  /** How many times `set` has been called. */
  sets(): number;
  /** What the last `set` emptied by itself: answers hidden with their question, ticks excluded. */
  lastCleared(): Cleared[];
  /** The answers still as the last visit filled them at the start, in the form's order. */
  filled(): { address: string; date: string }[];
  /** True while this question's answer has been emptied because a rule disabled it. */
  wasEmptied(address: string): boolean;
  /**
   * The rows a repeating group has now, in the order shown (numbers need not run on). For a group
   * inside a row, `outerRows` says which: each outer row has its own.
   */
  rows(group: string, outerRows?: readonly number[]): number[];
  /** A new empty row at the end of the group; its number. */
  addRow(group: string, outerRows?: readonly number[]): number;
  /** The row and every answer in it, in its inner rows too, are gone. */
  removeRow(group: string, row: number, outerRows?: readonly number[]): void;
  /** More was fetched: the form is worked out again with it. */
  fetchedMore(more: Fetched): void;
}

/** `YYYY-MM-DD` as a calendar day, or null when it is not one. */
export function dayOf(text: unknown): CalendarDay | null {
  if (typeof text !== 'string') return null;
  const found = /^(\d{4})-(\d{2})-(\d{2})/.exec(text);
  return found ? { year: Number(found[1]), month: Number(found[2]), day: Number(found[3]) } : null;
}

const SEPARATOR = '#';

/** Every question, with the repeating groups it is inside, outermost first. */
function insideRows(model: FormModel): [Question, string[]][] {
  const found: [Question, string[]][] = [];
  const visit = (question: Question, groups: string[]): void => {
    found.push([question, groups]);
    const within = question.kind === 'repeating' ? [...groups, question.id] : groups;
    for (const child of question.questions) visit(child, within);
  };
  for (const page of model.pages)
    for (const section of page.sections)
      for (const question of section.questions) visit(question, []);
  return found;
}

/** A group's rows are held under its id, with `#<outer row>` for one inside a row. */
const rowsKey = (group: string, outerRows: readonly number[] = []): string =>
  [group, ...outerRows.map(String)].join(SEPARATOR);

/** An address as the question's key and its rows, outermost first. */
function parted(address: string): { key: string; rows: number[] } {
  const [key = '', ...rows] = address.split(SEPARATOR);
  return { key, rows: rows.map(Number) };
}

export function createFormStore(start: StoreStart): FormStore {
  const fallback = dayOf(start.today);
  if (!fallback) throw new Error(`"${start.today}" is not a day`);
  let answers: Record<string, Value> = {};
  let state: FormState;
  let byAddress = new Map<string, QuestionState>();
  let texts = new Map<string, string>();
  let changed: string[] = [];
  let cleared: Cleared[] = [];
  let sets = 0;
  // What the last visit put in and is still there as put; an entry never comes back.
  const filled = new Map<string, { value: string; date: string }>();
  const emptied = new Set<string>();
  const listeners = new Map<string, Set<() => void>>();
  const all = new Set<() => void>();

  // Each repeating group's rows: those the start answers hold; a new form has none until Add. A
  // group inside a row has its own for each outer row, and no entry until a row is there.
  const rowsOfGroup = new Map<string, number[]>();
  const questions = insideRows(start.model);
  const keys = questionKeys(start.model);
  const keyOf = (question: Question): string => keys.get(question) ?? question.id;
  const above = new Map(questions.map(([question, groups]) => [keyOf(question), groups]));
  for (const [question, groups] of questions)
    if (question.kind === 'repeating' && groups.length === 0) rowsOfGroup.set(question.id, []);
  for (const address of Object.keys(start.answers ?? {})) {
    const { key, rows } = parted(address);
    const groups = above.get(key);
    if (groups?.length !== rows.length || !rows.every((row) => Number.isInteger(row) && row >= 0))
      continue;
    groups.forEach((group, depth) => {
      const at = rowsKey(group, rows.slice(0, depth));
      const held = new Set(rowsOfGroup.get(at)).add(rows[depth] as number);
      rowsOfGroup.set(
        at,
        [...held].sort((a, b) => a - b),
      );
    });
  }
  const nextRow = new Map<string, number>(
    [...rowsOfGroup].map(([group, rows]) => [group, rows.length === 0 ? 0 : Math.max(...rows) + 1]),
  );

  let fetched: Fetched = start.fetched ?? {};

  const work = (next: Record<string, Value>): FormState =>
    workOut(start.model, {
      patient: start.patient,
      encounterDate:
        (start.dateQuestion === undefined ? null : dayOf(next[start.dateQuestion])) ?? fallback,
      answers: { ...next },
      rows: Object.fromEntries(rowsOfGroup),
      ...(start.ranges === undefined ? {} : { ranges: start.ranges }),
      ...(start.lastVisit === undefined ? {} : { lastVisit: start.lastVisit }),
      ...(start.notes === undefined ? {} : { notes: start.notes }),
      ...(start.saved == null ? {} : { saved: start.saved }),
      ...(start.visitStart == null ? {} : { visitStart: start.visitStart }),
      ...(start.conceptIds === undefined ? {} : { conceptIds: start.conceptIds }),
      ...(start.visitTypeUuid == null ? {} : { visitTypeUuid: start.visitTypeUuid }),
      ...(start.login === undefined ? {} : { login: start.login }),
      fetched,
    });

  // `ticked` names the tick list just changed and the ticks just added to it: a tick that one of
  // those excludes is unticked; nothing is unticked for any other reason.
  const take = (
    next: Record<string, Value>,
    ticked?: { address: string; added: string[] },
  ): void => {
    let given = Object.fromEntries(Object.entries(next).filter(([, value]) => value !== null));
    let first = work(given);
    cleared = [];
    const list = ticked === undefined ? undefined : given[ticked.address];
    const greyed =
      ticked === undefined
        ? []
        : (first.questions.find((each) => each.address === ticked.address)?.greyed ?? []);
    if (ticked !== undefined && Array.isArray(list) && ticked.added.length > 0) {
      const gone = list.filter((each) => greyed.includes(each) && !ticked.added.includes(each));
      if (gone.length > 0) {
        const kept = list.filter((each) => !gone.includes(each));
        given = { ...given, [ticked.address]: kept };
        for (const answer of gone)
          cleared.push({ address: ticked.address, answer, why: 'excluded', by: [...ticked.added] });
        first = work(given);
      }
    }
    // Where a calculation gives a value it is the answer, and hers is forgotten (section 21a, A8).
    const calculated = new Set(
      first.questions.flatMap((each) =>
        each.calculation?.outcome === 'value' ? [each.address] : [],
      ),
    );
    if (Object.keys(given).some((address) => calculated.has(address))) {
      given = Object.fromEntries(
        Object.entries(given).filter(([address]) => !calculated.has(address)),
      );
      first = work(given);
    }
    answers = dropHidden(given, first);
    for (const address of Object.keys(given))
      if (!(address in answers)) cleared.push({ address, why: 'hidden' });
    state = Object.keys(answers).length === Object.keys(given).length ? first : work(answers);
    const nextByAddress = new Map<string, QuestionState>();
    const nextTexts = new Map<string, string>();
    changed = [];
    for (const each of state.questions) {
      const text = JSON.stringify(each);
      nextTexts.set(each.address, text);
      const before = byAddress.get(each.address);
      // The same object is kept while the question's state is the same, so nothing redraws it.
      if (before !== undefined && texts.get(each.address) === text)
        nextByAddress.set(each.address, before);
      else {
        nextByAddress.set(each.address, each);
        changed.push(each.address);
      }
    }
    for (const address of byAddress.keys()) if (!nextByAddress.has(address)) changed.push(address);
    byAddress = nextByAddress;
    texts = nextTexts;
    for (const [address, put] of filled)
      if (JSON.stringify(answers[address]) !== put.value) filled.delete(address);
    for (const address of Object.keys(given))
      if (!(address in answers) && byAddress.get(address)?.emptied) emptied.add(address);
    for (const address of emptied) if (!byAddress.get(address)?.emptied) emptied.delete(address);
  };

  // `state` is assigned by `take` before anything can read it.
  state = work({});
  take(start.answers ?? {});
  // The fill, once, here and never again: one pass, so no fill follows from a fill.
  const fills = state.questions.filter(
    (each) => each.fill !== undefined && answers[each.address] === undefined,
  );
  if (fills.length > 0) {
    take({
      ...answers,
      ...Object.fromEntries(fills.map((each) => [each.address, each.fill?.value ?? null])),
    });
    for (const each of fills)
      if (each.fill && answers[each.address] !== undefined)
        filled.set(each.address, {
          value: JSON.stringify(answers[each.address]),
          date: each.fill.date,
        });
  }
  changed = [];
  cleared = [];

  const tell = (): void => {
    for (const each of changed) for (const listener of listeners.get(each) ?? []) listener();
    for (const listener of all) listener();
  };

  return {
    answers: () => ({ ...answers }),
    state: () => state,
    question: (address) => byAddress.get(address),
    set(address, value) {
      sets += 1;
      // A tick on an answer that was greyed is not taken: it could not have been chosen.
      const held = answers[address];
      const old = Array.isArray(held) ? held : [];
      const greyedBefore = byAddress.get(address)?.greyed ?? [];
      const wanted = Array.isArray(value)
        ? value.filter((each) => old.includes(each) || !greyedBefore.includes(each))
        : value;
      const added = Array.isArray(wanted) ? wanted.filter((each) => !old.includes(each)) : [];
      take(
        { ...answers, [address]: Array.isArray(wanted) && wanted.length === 0 ? null : wanted },
        { address, added },
      );
      tell();
    },
    filled: () =>
      state.questions.flatMap((each) => {
        const put = filled.get(each.address);
        return put ? [{ address: each.address, date: put.date }] : [];
      }),
    wasEmptied: (address) => emptied.has(address),
    rows: (group, outerRows) => [...(rowsOfGroup.get(rowsKey(group, outerRows)) ?? [])],
    addRow(group, outerRows) {
      const at = rowsKey(group, outerRows);
      const row = nextRow.get(at) ?? 0;
      nextRow.set(at, row + 1);
      rowsOfGroup.set(at, [...(rowsOfGroup.get(at) ?? []), row]);
      sets += 1;
      take({ ...answers });
      tell();
      return row;
    },
    removeRow(group, row, outerRows = []) {
      const at = rowsKey(group, outerRows);
      rowsOfGroup.set(
        at,
        (rowsOfGroup.get(at) ?? []).filter((each) => each !== row),
      );
      // Every question under the group, at any depth, in this row of it.
      const removed = [...outerRows, row];
      const under = questions.filter(([, groups]) => groups[outerRows.length] === group);
      const members = new Set(under.map(([question]) => keyOf(question)));
      for (const [question] of under)
        if (question.kind === 'repeating') rowsOfGroup.delete(rowsKey(question.id, removed));
      const kept = Object.fromEntries(
        Object.entries(answers).filter(([address]) => {
          const { key, rows } = parted(address.replace(/^date_/, ''));
          return !(members.has(key) && removed.every((each, depth) => rows[depth] === each));
        }),
      );
      sets += 1;
      take(kept);
      tell();
    },
    fetchedMore(more) {
      fetched = { ...fetched, ...more };
      sets += 1;
      take({ ...answers });
      tell();
    },
    subscribe(address, listener) {
      const set = listeners.get(address) ?? new Set<() => void>();
      listeners.set(address, set);
      set.add(listener);
      return () => {
        set.delete(listener);
      };
    },
    subscribeAll(listener) {
      all.add(listener);
      return () => {
        all.delete(listener);
      };
    },
    lastChanged: () => [...changed],
    lastCleared: () =>
      cleared.map((each) => ({ ...each, ...(each.by ? { by: [...each.by] } : {}) })),
    sets: () => sets,
  };
}
