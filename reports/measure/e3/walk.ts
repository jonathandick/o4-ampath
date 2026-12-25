// Sitting E3 of docs/design/extraction.md: the walk ("fold"). For one patient, the visit records
// oldest first; each visit's state is made from the state before it and that visit's own answers,
// and nothing earlier is looked at again. Pure: no backend, no database, no clock, no screen.
// An EXPERIMENT: nothing in the product reads it.
//
// The rules are those of reports/step-3/shared-rules.ts, reports/step-3/currently-on-art.ts and
// reports/step-4/start-date.ts, which are not changed. Those are written to answer "what holds at
// this visit?" by reading every record up to it again; here each is written as one step, and
// walk.test.ts and replay.ts show the steps give what the originals give at every visit. What is
// taken from them unchanged: every number, every concept, `answersTo`, `dayOf`, the day
// arithmetic, `Kinds` and `Regimens`. What had to be written again, and why:
//   - the four rules themselves (return date kept, death known from a visit, regimen on record,
//     start date), each as a step from the state before, because the originals take a whole history;
//   - which answers leave a record out whole: the original keeps that list to itself
//     (shared-rules.ts does not export it), so it is copied here, and the test holds it to the
//     original's answer.
// Words for a person (the originals' "why" and their lists of evidence) are not made here: a row
// keeps the number of the answer a value came from instead.
import {
  ANSWER_NO,
  ART_PLAN,
  CURRENT_REGIMEN,
  PLAN_NOT_ON_ARVS,
  PLAN_STOP_ALL,
  REGIMEN_STARTED,
  REPORTED_CURRENT,
  REPORTED_PAST,
  type Regimens,
} from "../../step-3/currently-on-art.ts";
import type {
  Answer,
  CalendarDate,
  Moment,
  Month,
  PatientFacts,
  VisitRecord,
} from "../../step-3/facts.ts";
import {
  ACTIVE_DAYS_LATE,
  CARE_STATUS,
  CAUSE_OF_DEATH,
  CHILD_HIV_STATUS,
  DATE_OF_DEATH,
  DAYS_IN_PLACE_OF_A_RETURN_DATE,
  DEATH_REPORTED_BY,
  DECEASED,
  RETURN_DATE,
  TB_OUTCOME,
  answersTo,
  dayOf,
  daysAfter,
  firstDay,
  lastDay,
  startOf,
  wholeDays,
  type Kinds,
} from "../../step-3/shared-rules.ts";
import {
  DAYS_AFTER_THE_RETURN_DATE,
  DAYS_IN_PLACE_OF_THE_PREVIOUS_RETURN_DATE,
  PLAN_START,
  START_DATE,
  START_NOT_KNOWN,
  TRANSFER_IN,
} from "../../step-4/start-date.ts";

/** Every question the walk reads, by AMPATH's number: all a reader need fetch. */
export const WALK_READS: readonly { concept: string; number: number }[] = [
  RETURN_DATE,
  DATE_OF_DEATH,
  DEATH_REPORTED_BY,
  CAUSE_OF_DEATH,
  CARE_STATUS,
  TB_OUTCOME,
  CHILD_HIV_STATUS,
  ART_PLAN,
  REGIMEN_STARTED,
  CURRENT_REGIMEN,
  REPORTED_CURRENT,
  REPORTED_PAST,
  START_DATE,
  TRANSFER_IN,
];

// Copied from reports/step-3/shared-rules.ts (LEAVES_A_RECORD_OUT), which does not export it.
const LEAVES_A_RECORD_OUT: readonly {
  question: string;
  answers: readonly string[];
}[] = [
  {
    question: CHILD_HIV_STATUS.concept,
    answers: [
      "a897ff62-1350-11df-a1f1-0026b9348838", // 822, exposure to HIV
      "a896d2cc-1350-11df-a1f1-0026b9348838", // 664, negative
      "a899b50a-1350-11df-a1f1-0026b9348838", // 1067, unknown
    ],
  },
  {
    question: CARE_STATUS.concept,
    answers: ["636b7246-51f7-4985-9430-431b09d39bea"], // 9036, HIV negative, no longer at risk
  },
];
const leftOut = (record: VisitRecord): boolean =>
  LEAVES_A_RECORD_OUT.some(({ question, answers }) =>
    answersTo(record, question).some((a) => answers.includes(String(a.value))),
  );

/** What is carried from one visit to the next. */
export interface Carried {
  /** The return date in force: from the last clinical visit that recorded one. */
  readonly returnDate: { date: CalendarDate; obs: string } | null;
  /** The last clinical visit, and the return date it had. */
  readonly lastClinical: {
    at: Moment;
    returnDate: CalendarDate | null;
  } | null;
  /** A death known from a visit. */
  readonly death: CalendarDate | null;
  /** The last record that settled whether there is a regimen. Null: none has. */
  readonly regimen: boolean | null;
  readonly start: {
    date: CalendarDate;
    by: 1 | 2 | 3 | 4 | 5 | 6 | "replaced";
    place: string | null;
  } | null;
}
export const NOTHING_YET: Carried = {
  returnDate: null,
  lastClinical: null,
  death: null,
  regimen: null,
  start: null,
};

/** One row of the wide table: a visit record and the patient's state at it. */
export interface VisitState {
  readonly record: string;
  readonly at: Moment;
  readonly kind: string | null;
  readonly place: string | null;
  /** The record is of a clinical kind and is read: it can be "the month's visit". */
  readonly clinical: boolean;
  /** Not read at all: left out for an answer, or of a kind that is not read. Its state is the one before. */
  readonly notRead: boolean;
  /** The return date in force at this visit, and the answer it came from. */
  readonly returnDate: CalendarDate | null;
  readonly returnDateObs: string | null;
  /** The date of death as known at this visit: the person's record first, then the visits'. */
  readonly death: CalendarDate | null;
  readonly regimenOnRecord: boolean;
  readonly startDate: CalendarDate | null;
  readonly startBy: 1 | 2 | 3 | 4 | 5 | 6 | "replaced" | null;
  readonly startPlace: string | null;
}

const sameDay = (a: CalendarDate, b: CalendarDate): boolean =>
  a.year === b.year && a.month === b.month && a.day === b.day;
const firstDate = (
  record: VisitRecord,
  concept: string,
): { date: CalendarDate; answer: Answer } | null => {
  for (const answer of answersTo(record, concept)) {
    const date = dayOf(answer.value);
    if (date) return { date, answer };
  }
  return null;
};

/** Whether the visit says there is a regimen, there is none, or nothing either way (null). */
function regimenStep(record: VisitRecord, regimens?: Regimens): boolean | null {
  if (
    answersTo(record, ART_PLAN.concept).some(
      (a) =>
        a.value === PLAN_NOT_ON_ARVS.concept ||
        a.value === PLAN_STOP_ALL.concept,
    )
  )
    return false;
  for (const q of [
    REGIMEN_STARTED,
    CURRENT_REGIMEN,
    REPORTED_CURRENT,
    REPORTED_PAST,
  ]) {
    const answers = answersTo(record, q.concept);
    if (
      answers.length === 0 ||
      (q.concept === REPORTED_PAST.concept &&
        answers.some((a) => a.value === ANSWER_NO.concept))
    )
      continue;
    return answers.some(
      (a) =>
        a.value !== PLAN_NOT_ON_ARVS.concept &&
        regimens?.notKnown.has(String(a.value)) !== true,
    );
  }
  return null;
}

/** The start date after this visit, from the one before it (the page's six rules, in order). */
function startStep(
  before: Carried,
  record: VisitRecord,
  regimenNow: boolean,
): Carried["start"] {
  const held = before.start;
  if (held && !sameDay(held.date, START_NOT_KNOWN)) return held;
  const typed = firstDate(record, START_DATE.concept);
  if (typed)
    return { date: typed.date, by: held ? "replaced" : 1, place: null };
  if (held) return held;
  const notKnown = (by: 2 | 4 | 5 | 6): Carried["start"] => ({
    date: START_NOT_KNOWN,
    by,
    place: null,
  });
  const past = answersTo(record, REPORTED_PAST.concept);
  if (past.length > 0 && !past.some((a) => a.value === ANSWER_NO.concept))
    return notKnown(2);
  if (
    answersTo(record, ART_PLAN.concept).some(
      (a) => a.value === PLAN_START.concept,
    ) ||
    answersTo(record, REGIMEN_STARTED.concept).length > 0
  )
    return { date: record.at.date, by: 3, place: record.place };
  const previous = before.lastClinical;
  const soonEnough =
    previous === null ||
    wholeDays(
      previous.returnDate
        ? startOf(previous.returnDate)
        : daysAfter(previous.at, DAYS_IN_PLACE_OF_THE_PREVIOUS_RETURN_DATE),
      record.at,
    ) < DAYS_AFTER_THE_RETURN_DATE;
  const transfer = answersTo(record, TRANSFER_IN.concept).length > 0;
  for (const [by, question, not] of [
    [4, CURRENT_REGIMEN, PLAN_NOT_ON_ARVS],
    [5, REPORTED_CURRENT, ANSWER_NO],
  ] as const) {
    const answers = answersTo(record, question.concept);
    if (
      answers.length > 0 &&
      !answers.some((a) => a.value === not.concept) &&
      !transfer &&
      soonEnough
    )
      return notKnown(by);
  }
  return regimenNow ? notKnown(6) : null;
}

/** A death known from this visit, given what was known before it. */
function deathStep(
  before: CalendarDate | null,
  record: VisitRecord,
): CalendarDate | null {
  const typed = firstDate(record, DATE_OF_DEATH.concept);
  if (typed) return typed.date;
  if (before) return before;
  const says =
    answersTo(record, DEATH_REPORTED_BY.concept).length > 0 ||
    answersTo(record, CAUSE_OF_DEATH.concept).length > 0 ||
    [CARE_STATUS, TB_OUTCOME].some((q) =>
      answersTo(record, q.concept).some((a) => a.value === DECEASED.concept),
    );
  return says ? record.at.date : null;
}

/** One step: the state after a visit record, and that record's row. */
export function step(
  before: Carried,
  record: VisitRecord,
  person: PatientFacts["person"],
  kinds: Kinds,
  regimens?: Regimens,
): { after: Carried; row: VisitState } {
  const read =
    record.kind !== null &&
    (kinds.read === null || kinds.read.has(record.kind)) &&
    !leftOut(record);
  const clinical =
    read && record.kind !== null && kinds.clinical.has(record.kind);
  let after = before;
  if (read) {
    const said = regimenStep(record, regimens);
    const regimen = said ?? before.regimen;
    const start = startStep(before, record, regimen === true);
    const death = deathStep(before.death, record);
    let { returnDate, lastClinical } = before;
    if (clinical) {
      const own = firstDate(record, RETURN_DATE.concept);
      if (own) returnDate = { date: own.date, obs: own.answer.obs };
      lastClinical = { at: record.at, returnDate: returnDate?.date ?? null };
    }
    after = { returnDate, lastClinical, death, regimen, start };
  }
  return {
    after,
    row: {
      record: record.record,
      at: record.at,
      kind: record.kind,
      place: record.place,
      clinical,
      notRead: !read,
      returnDate: after.returnDate?.date ?? null,
      returnDateObs: after.returnDate?.obs ?? null,
      death: person.died ?? (person.dead === true ? null : after.death),
      regimenOnRecord: after.regimen === true,
      startDate: after.start?.date ?? null,
      startBy: after.start?.by ?? null,
      startPlace: after.start?.place ?? null,
    },
  };
}

const minutesOf = (m: Moment): number =>
  Date.UTC(m.date.year, m.date.month - 1, m.date.day) / 60_000 + m.minutes;

/**
 * The walk: one patient's visit records, oldest first, each from the one before. Two records of
 * the same minute are taken in the order of their identifiers, so that the order is always stated.
 */
export function walk(
  facts: PatientFacts,
  kinds: Kinds,
  regimens?: Regimens,
): VisitState[] {
  const inOrder = [...facts.records].sort(
    (a, b) =>
      minutesOf(a.at) - minutesOf(b.at) ||
      (a.record < b.record ? -1 : a.record > b.record ? 1 : 0),
  );
  const rows: VisitState[] = [];
  let carried = NOTHING_YET;
  for (const record of inOrder) {
    const { after, row } = step(carried, record, facts.person, kinds, regimens);
    carried = after;
    rows.push(row);
  }
  return rows;
}

// ---- What is true only as of a day asked about, worked out from the rows and stored nowhere.

/** The month's visit among the rows: the last clinical one on or before the month's last day. */
export function monthsRow(
  rows: readonly VisitState[],
  month: Month,
): VisitState | null {
  const end = minutesOf(startOf(lastDay(month))) + 1440;
  return rows.findLast((r) => r.clinical && minutesOf(r.at) < end) ?? null;
}

/** Active at the month's end, by the index page's rule, from the month's row alone. */
export function activeAt(row: VisitState, month: Month): boolean {
  if (row.death && wholeDays(startOf(row.death), startOf(firstDay(month))) > 0)
    return false;
  const due = row.returnDate
    ? startOf(row.returnDate)
    : daysAfter(row.at, DAYS_IN_PLACE_OF_A_RETURN_DATE);
  return wholeDays(due, startOf(lastDay(month))) <= ACTIVE_DAYS_LATE;
}
