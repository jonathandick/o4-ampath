// The two rules every line of MOH 731 section 3 rests on, written once from
// docs/reports/moh-731/index.md ("Two rules every one of these lines rests on"), and the age
// bands. Pure: no backend, no clock, no screen. Written from the page alone.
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
 * Which kinds of visit record count. NOT ON THE PAGE: the page says "thirty clinical kinds" and
 * "forty kinds the summary reads" and lists neither (question 1 of docs/reports/steps/3.md).
 * So the lists are plain data handed to the rule, not part of it.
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
}

export function monthsVisit(
  facts: PatientFacts,
  month: Month,
  kinds: Kinds,
): MonthsVisit | null {
  const end = ms(midnight(lastDay(month))) + DAY; // the whole last day is "on the month's end"
  const read = facts.records
    .filter((r) => ms(r.at) < end)
    .filter(
      (r) => r.kind !== null && (kinds.read === null || kinds.read.has(r.kind)),
    )
    .sort((a, b) => ms(a.at) - ms(b.at));
  const at = read.findLastIndex(
    (r) => r.kind !== null && kinds.clinical.has(r.kind),
  );
  const visit = read[at];
  return visit ? { visit, upTo: read.slice(0, at + 1) } : null;
}

// ---- The return date a visit has.

export interface ReturnDate {
  readonly date: CalendarDate | null;
  readonly evidence: Evidence;
}

/**
 * The visit's own "return to clinic date"; a visit that recorded none keeps the earlier record's
 * only if that date is still after this visit, and otherwise has none.
 */
export function returnDateAt(mv: MonthsVisit): ReturnDate {
  let held: { date: CalendarDate; record: VisitRecord; answer: Answer } | null =
    null;
  for (const record of mv.upTo) {
    const own = answersTo(record, RETURN_DATE.concept)
      .map((answer) => ({ answer, date: dayOf(answer.value) }))
      .find((x) => x.date !== null);
    if (own?.date) held = { date: own.date, record, answer: own.answer };
    else if (held && ms(midnight(held.date)) <= ms(record.at)) held = null;
  }
  if (!held)
    return {
      date: null,
      evidence: evidenceOf(
        "Return to clinic date",
        `none recorded at this visit and none kept from an earlier one; the visit's date plus ${String(DAYS_IN_PLACE_OF_A_RETURN_DATE)} days stands in its place`,
        mv.visit,
        mv.visit,
      ),
    };
  return {
    date: held.date,
    evidence: evidenceOf(
      held.record.record === mv.visit.record
        ? "Return to clinic date"
        : "Return to clinic date, kept from an earlier visit record because it is still after this visit",
      sayDay(held.date),
      held.record,
      mv.visit,
      held.answer,
    ),
  };
}

// ---- The date of death.

/**
 * The person's recorded death date, else a "date of death" answer in a record up to the month's
 * visit. The page's third source, "the date of a visit that records a death", is NOT here: the
 * page does not say what such a visit is (question 2 of docs/reports/steps/3.md).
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
  for (const record of [...mv.upTo].reverse())
    for (const answer of answersTo(record, DATE_OF_DEATH.concept)) {
      const date = dayOf(answer.value);
      if (date)
        return {
          date,
          evidence: evidenceOf(
            "Date of death",
            sayDay(date),
            record,
            mv.visit,
            answer,
          ),
        };
    }
  return null;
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
 * JUDGED: the page could not read those rules); active; defaulter; lost to follow-up.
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
    : fromMs(ms(mv.visit.at) + DAYS_IN_PLACE_OF_A_RETURN_DATE * DAY);
  const late = Math.floor((ms(midnight(end)) - ms(due)) / DAY);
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
