// The two rules every line of MOH 731 section 3 rests on, written once from
// docs/reports/moh-731/index.md ("Two rules every one of these lines rests on"), and the age
// bands. Pure: no backend, no clock, no screen. Written from the page alone.
//
// Brought to the index page as put right on 25 Dec 2026 (docs/reports/steps/pages-mended.md): the
// return date a visit keeps, a death known from a visit, and the records left out whatever their
// kind. docs/reports/steps/4.md says what changed and why.
//
// The page is read from code by an agent and is confirmed by no one who knows the report.
import {
  compareDates,
  daysInMonth,
  formatDate,
  parseOpenmrsDate,
} from "../../engine/packages/clinical/src/calendar-date.ts";
import type {
  Answer,
  CalendarDate,
  Cell,
  Evidence,
  Moment,
  Month,
  PatientFacts,
  VisitRecord,
} from "./facts.ts";

// ---- The page's numbers, each written once.

/** Active: the month's end is no more than this many days after the return date. */
export const ACTIVE_DAYS_LATE = 30;
/** A defaulter up to this many days after it; lost to follow-up beyond. */
export const DEFAULTER_DAYS_LATE = 90;
/** Where a visit has no return date, the visit's date plus this many days stands in its place. */
export const DAYS_IN_PLACE_OF_A_RETURN_DATE = 30;

/** The concepts the two shared rules read, by long identifier; AMPATH's number beside each. */
export const RETURN_DATE = {
  concept: "a8a666ba-1350-11df-a1f1-0026b9348838",
  number: 5096,
};
export const DATE_OF_DEATH = {
  concept: "a89df3d6-1350-11df-a1f1-0026b9348838",
  number: 1570,
};

/**
 * What makes a visit "a visit that records a death" (index page, "The date of death", 3). The page
 * names 1733 beside 9082 and 6206; no public dictionary gives its long identifier, so an answer to
 * it cannot be known here.
 */
export const DEATH_REPORTED_BY = {
  concept: "a89ef1f0-1350-11df-a1f1-0026b9348838",
  number: 1734,
};
export const CAUSE_OF_DEATH = {
  concept: "a89df750-1350-11df-a1f1-0026b9348838",
  number: 1573,
};
export const CARE_STATUS = {
  concept: "7c579743-5ef7-4e2c-839f-5b95597cb01c",
  number: 9082,
};
export const TB_OUTCOME = {
  concept: "a8afe316-1350-11df-a1f1-0026b9348838",
  number: 6206,
};
export const DECEASED = {
  concept: "a89335d6-1350-11df-a1f1-0026b9348838",
  number: 159,
};

/** The records left out whatever their kind (index page, "Which visit stands for the month"). */
export const CHILD_HIV_STATUS = {
  concept: "a8a76cae-1350-11df-a1f1-0026b9348838",
  number: 5303,
};
const LEAVES_A_RECORD_OUT: readonly {
  question: string;
  said: string;
  answers: readonly string[];
}[] = [
  {
    question: CHILD_HIV_STATUS.concept,
    said: "child's current HIV status",
    answers: [
      "a897ff62-1350-11df-a1f1-0026b9348838", // 822, exposure to HIV
      "a896d2cc-1350-11df-a1f1-0026b9348838", // 664, negative
      "a899b50a-1350-11df-a1f1-0026b9348838", // 1067, unknown
    ],
  },
  {
    question: CARE_STATUS.concept,
    said: "patient care status",
    answers: ["636b7246-51f7-4985-9430-431b09d39bea"], // 9036, HIV negative, no longer at risk
  },
];

/** Every concept the shared rules read; a line's own list begins with these. */
export const SHARED_READS = [
  RETURN_DATE,
  DATE_OF_DEATH,
  DEATH_REPORTED_BY,
  CAUSE_OF_DEATH,
  CARE_STATUS,
  TB_OUTCOME,
  CHILD_HIV_STATUS,
] as const;

/** Parts of the index page's rules that no line here judges, and why. Printed with every run. */
export const SHARED_NOT_JUDGED = [
  "Transferred out: the index page gives the rules, and each needs a record of AMPATH's kind 116, whose long identifier is not known, so no patient is ever found transferred out.",
  "A death known only from an answer to AMPATH's 1733: no public dictionary gives its long identifier. The page's other ways of knowing a death from a visit are judged.",
  "Persons carrying AMPATH's mark 28: its long identifier is not known and the page cannot say what it means, so nobody is left out for it.",
] as const;

/** The age bands of lines 3.1 and 3.2, by completed years at the month's end. */
export const ART_AGE_BANDS: readonly {
  band: string;
  from: number;
  to: number;
}[] = [
  { band: "under 1", from: 0, to: 0 },
  { band: "1-4", from: 1, to: 4 },
  { band: "5-9", from: 5, to: 9 },
  { band: "10-14", from: 10, to: 14 },
  { band: "15-19", from: 15, to: 19 },
  { band: "20-24", from: 20, to: 24 },
  { band: "25 and over", from: 25, to: Infinity },
];

/**
 * Which kinds of visit record count. The lists are plain data handed to the rule, not part of it
 * (docs/reports/moh-731/kinds-of-visit.json).
 */
export interface Kinds {
  /** Kinds that can be "the month's visit". */
  readonly clinical: ReadonlySet<string>;
  /** Kinds whose answers are read at all; null means every kind is read. */
  readonly read: ReadonlySet<string> | null;
}

// ---- Days and times.

const DAY = 86_400_000;
const ms = (m: Moment): number =>
  Date.UTC(m.date.year, m.date.month - 1, m.date.day) + m.minutes * 60_000;
const midnight = (date: CalendarDate): Moment => ({ date, minutes: 0 });
const fromMs = (t: number): Moment => {
  const d = new Date(t);
  return {
    date: {
      year: d.getUTCFullYear(),
      month: d.getUTCMonth() + 1,
      day: d.getUTCDate(),
    },
    minutes: d.getUTCHours() * 60 + d.getUTCMinutes(),
  };
};
/** Whole days from one moment to another, rounded down; negative when the second is earlier. */
export const wholeDays = (from: Moment, to: Moment): number =>
  Math.floor((ms(to) - ms(from)) / DAY);
export const daysAfter = (m: Moment, days: number): Moment =>
  fromMs(ms(m) + days * DAY);
export const startOf = midnight;
export const firstDay = (m: Month): CalendarDate => ({
  year: m.year,
  month: m.month,
  day: 1,
});
export const lastDay = (m: Month): CalendarDate => ({
  year: m.year,
  month: m.month,
  day: daysInMonth(m.year, m.month),
});
export const sayDay = formatDate;
export const sayMoment = (m: Moment): string =>
  m.minutes === 0
    ? formatDate(m.date)
    : `${formatDate(m.date)} at ${String(Math.floor(m.minutes / 60)).padStart(2, "0")}:${String(m.minutes % 60).padStart(2, "0")}`;
/** A date answer ("2026-03-01", or with a time after it) as a calendar date. */
export const dayOf = (value: Answer["value"]): CalendarDate | null =>
  typeof value === "string" ? parseOpenmrsDate(value) : null;

/** Completed years of age on a day; null when the date of birth is missing or later. */
export function completedYears(
  born: CalendarDate | null,
  on: CalendarDate,
): number | null {
  if (!born || compareDates(born, on) > 0) return null;
  const had =
    on.month > born.month || (on.month === born.month && on.day >= born.day);
  return on.year - born.year - (had ? 0 : 1);
}

/** The cell for a sex and an age at the month's end; null when the patient is in no cell. */
export function artCell(
  person: PatientFacts["person"],
  month: Month,
): Cell | null {
  const years = completedYears(person.born, lastDay(month));
  const band =
    years === null ? undefined : ART_AGE_BANDS.find((b) => years <= b.to);
  if (!band || (person.sex !== "F" && person.sex !== "M")) return null;
  return { ageBand: band.band, sex: person.sex };
}

// ---- Evidence.

export const answersTo = (record: VisitRecord, concept: string): Answer[] =>
  record.answers.filter(
    (a) => a.concept === concept && a.value !== null && a.value !== "",
  );

export function evidenceOf(
  what: string,
  value: string,
  record: VisitRecord,
  monthsVisit: VisitRecord,
  answer?: Answer,
): Evidence {
  return {
    what,
    value,
    date: record.at.date,
    from:
      record.record === monthsVisit.record
        ? "the month's visit"
        : "an earlier visit record",
    record: record.record,
    visit: record.visit,
    obs: answer?.obs ?? null,
    concept: answer?.concept ?? null,
  };
}

// ---- Which visit stands for the month.

export interface MonthsVisit {
  /** The patient's last clinical visit record on or before the month's last day. */
  readonly visit: VisitRecord;
  /** That record and every read record before it, oldest first. */
  readonly upTo: readonly VisitRecord[];
  /** Those of `upTo` that are clinical, in the same order; the last is `visit`. */
  readonly clinical: readonly VisitRecord[];
}

/** The answer that leaves a whole visit record out, if it has one. */
const leftOutBy = (
  record: VisitRecord,
): { answer: Answer; said: string } | null => {
  for (const { question, said, answers } of LEAVES_A_RECORD_OUT) {
    const answer = answersTo(record, question).find((a) =>
      answers.includes(String(a.value)),
    );
    if (answer) return { answer, said };
  }
  return null;
};

export function monthsVisit(
  facts: PatientFacts,
  month: Month,
  kinds: Kinds,
): MonthsVisit | null {
  const end = ms(midnight(lastDay(month))) + DAY; // the whole last day is "on the month's end"
  const read = facts.records
    .filter((r) => ms(r.at) < end && leftOutBy(r) === null)
    .filter(
      (r) => r.kind !== null && (kinds.read === null || kinds.read.has(r.kind)),
    )
    .sort(inOrder(kinds));
  const at = read.findLastIndex(
    (r) => r.kind !== null && kinds.clinical.has(r.kind),
  );
  const visit = read[at];
  if (!visit) return null;
  const upTo = read.slice(0, at + 1);
  return {
    visit,
    upTo,
    clinical: upTo.filter((r) => r.kind !== null && kinds.clinical.has(r.kind)),
  };
}

/** The same patient as at an earlier record: what was on record up to and including it. */
export function asAt(mv: MonthsVisit, record: VisitRecord): MonthsVisit {
  const upTo = mv.upTo.slice(0, mv.upTo.indexOf(record) + 1);
  return {
    visit: record,
    upTo,
    clinical: mv.clinical.filter((r) => upTo.includes(r)),
  };
}

/** The month's visit as a fact, and any record up to the month's end that was left out whole. */
export function visitEvidence(
  facts: PatientFacts,
  month: Month,
  mv: MonthsVisit | null,
): Evidence[] {
  const end = ms(midnight(lastDay(month))) + DAY;
  const leftOut = facts.records
    .filter((r) => ms(r.at) < end)
    .flatMap((r): Evidence[] => {
      const by = leftOutBy(r);
      return by
        ? [
            {
              what: `A visit record left out whole, for its answer to "${by.said}"`,
              value: by.answer.valueName ?? String(by.answer.value),
              date: r.at.date,
              from: "an earlier visit record",
              record: r.record,
              visit: r.visit,
              obs: by.answer.obs,
              concept: by.answer.concept,
            },
          ]
        : [];
    });
  if (!mv) return leftOut;
  const { visit } = mv;
  return [
    evidenceOf(
      "The month's visit: the last clinical visit on or before the month's end",
      `${sayMoment(visit.at)}, ${visit.kindName ?? "kind not named"}${visit.formName ? `, entered on "${visit.formName}"` : ", no form named"}`,
      visit,
      visit,
    ),
    ...leftOut,
  ];
}

// ---- The return date a visit has.

export interface ReturnDate {
  readonly date: CalendarDate | null;
  readonly evidence: Evidence;
}

/**
 * The visit's own "return to clinic date"; a visit that recorded none takes the one given by the
 * patient's most recent earlier CLINICAL visit that recorded one, even if that day has passed.
 */
export function returnDateAt(mv: MonthsVisit): ReturnDate {
  for (const record of [...mv.clinical].reverse())
    for (const answer of answersTo(record, RETURN_DATE.concept)) {
      const date = dayOf(answer.value);
      if (date)
        return {
          date,
          evidence: evidenceOf(
            record.record === mv.visit.record
              ? "Return to clinic date"
              : "Return to clinic date, kept from the last earlier clinical visit that recorded one, because this visit recorded none",
            sayDay(date),
            record,
            mv.visit,
            answer,
          ),
        };
    }
  return {
    date: null,
    evidence: evidenceOf(
      "Return to clinic date",
      `none recorded at this visit or at any clinical visit before it; the visit's date plus ${String(DAYS_IN_PLACE_OF_A_RETURN_DATE)} days stands in its place`,
      mv.visit,
      mv.visit,
    ),
  };
}

// ---- The date of death.

/** The answer by which a visit records a death, if it does. */
function deathAnswer(record: VisitRecord): Answer | null {
  const said =
    answersTo(record, DEATH_REPORTED_BY.concept)[0] ??
    answersTo(record, CAUSE_OF_DEATH.concept)[0];
  if (said) return said;
  return (
    [CARE_STATUS, TB_OUTCOME]
      .flatMap((q) => answersTo(record, q.concept))
      .find((a) => a.value === DECEASED.concept) ?? null
  );
}

/**
 * The first of these that is there (the index page's order): the death date on the person's record;
 * a "date of death" answer in a record up to the month's visit; the day of a visit up to then that
 * records a death, where no earlier record has given a date. A person's record that says dead and
 * gives no day has no date of death, and the rest is not looked at.
 */
export function deathDate(
  facts: PatientFacts,
  mv: MonthsVisit,
): { date: CalendarDate; evidence: Evidence } | null {
  if (facts.person.died)
    return {
      date: facts.person.died,
      evidence: {
        what: "Date of death",
        value: sayDay(facts.person.died),
        date: facts.person.died,
        from: "the person's record",
        record: null,
        visit: null,
        obs: null,
        concept: null,
      },
    };
  if (facts.person.dead) return null;
  let held: { date: CalendarDate; evidence: Evidence } | null = null;
  for (const record of mv.upTo) {
    const typed = answersTo(record, DATE_OF_DEATH.concept)
      .map((answer) => ({ answer, date: dayOf(answer.value) }))
      .find((x) => x.date !== null);
    if (typed?.date) {
      held = {
        date: typed.date,
        evidence: evidenceOf(
          "Date of death",
          sayDay(typed.date),
          record,
          mv.visit,
          typed.answer,
        ),
      };
      continue;
    }
    const answer: Answer | null = held ? null : deathAnswer(record);
    if (answer)
      held = {
        date: record.at.date,
        evidence: evidenceOf(
          "Date of death: the day of a visit that records a death",
          `${sayDay(record.at.date)} (${answer.valueName ?? String(answer.value)})`,
          record,
          mv.visit,
          answer,
        ),
      };
  }
  return held;
}

// ---- Who is active at the month's end.

export type StatusName = "dead" | "active" | "defaulter" | "lost to follow-up";
export interface Status {
  readonly status: StatusName;
  readonly active: boolean;
  /** One sentence for a records clerk. */
  readonly why: string;
  readonly evidence: readonly Evidence[];
}

/**
 * Tried in the page's order: dead (died before the month's first day); transferred out (NOT
 * JUDGED: see SHARED_NOT_JUDGED); active; defaulter; lost to follow-up.
 * Days are counted whole, from the due moment to the start of the month's last day; a return
 * date counts from midnight and a visit's date plus thirty days from the visit's time of day.
 */
export function statusAt(
  facts: PatientFacts,
  mv: MonthsVisit,
  month: Month,
): Status {
  const end = lastDay(month);
  const evidence: Evidence[] = [];
  const death = deathDate(facts, mv);
  let deathNote = "";
  if (death) {
    evidence.push(death.evidence);
    if (compareDates(death.date, firstDay(month)) < 0)
      return {
        status: "dead",
        active: false,
        why: `Died on ${sayDay(death.date)}, before the month began.`,
        evidence,
      };
    deathNote = ` The death recorded on ${sayDay(death.date)} is not before the month's first day, so it counts only from the next month.`;
  }
  const returns = returnDateAt(mv);
  evidence.push(returns.evidence);
  const due: Moment = returns.date
    ? midnight(returns.date)
    : daysAfter(mv.visit.at, DAYS_IN_PLACE_OF_A_RETURN_DATE);
  const late = wholeDays(due, midnight(end));
  const dueSaid = returns.date
    ? `the return date (${sayDay(returns.date)})`
    : `the visit's date plus ${String(DAYS_IN_PLACE_OF_A_RETURN_DATE)} days (${sayMoment(due)}; no return date was recorded)`;
  const gap =
    late >= 0
      ? `the month's end (${sayDay(end)}) is ${String(late)} whole day${late === 1 ? "" : "s"} after ${dueSaid}`
      : `the month's end (${sayDay(end)}) is before ${dueSaid}`;
  const status: StatusName =
    late <= ACTIVE_DAYS_LATE
      ? "active"
      : late <= DEFAULTER_DAYS_LATE
        ? "defaulter"
        : "lost to follow-up";
  const rule =
    late < 0
      ? "the patient is not yet due back"
      : status === "active"
        ? `${String(ACTIVE_DAYS_LATE)} or fewer is active`
        : status === "defaulter"
          ? `more than ${String(ACTIVE_DAYS_LATE)} is a defaulter`
          : `more than ${String(DEFAULTER_DAYS_LATE)} is lost to follow-up`;
  return {
    status,
    active: status === "active",
    why: `${status === "active" ? "Active" : "Not active"}: ${gap}; ${rule}.${deathNote}`,
    evidence,
  };
}

// ---- The order of a patient's records.

const byNumber = new Intl.Collator("en", { numeric: true });

/**
 * Which of two records comes first: the earlier day; within a day a record that is not clinical
 * before a clinical one, whatever the hour; then the earlier by the clock, to the minute; at the
 * same clock time the one saved earlier, which is the one with the lower record number. So a record
 * of another kind counts towards a clinical visit of its day, and of two clinical visits of one day
 * the last here stands. The project owner's two rules of 27 Dec 2026 (currently-on-art.md, "The
 * order of records within a day"). Records known only by a long identifier have no number: at the
 * same clock time their order is a fixed one and says nothing of which was saved later.
 */
export function inOrder(
  kinds: Pick<Kinds, "clinical">,
): (a: VisitRecord, b: VisitRecord) => number {
  const last = (r: VisitRecord): number =>
    r.kind !== null && kinds.clinical.has(r.kind) ? 1 : 0;
  return (a, b) =>
    compareDates(a.at.date, b.at.date) ||
    last(a) - last(b) ||
    a.at.minutes - b.at.minutes ||
    byNumber.compare(a.record, b.record);
}
