// MOH 731 line 3.1, "Starting ART": the rule for one patient and one month, written from
// docs/reports/moh-731/starting-art.md and the index page it points to. The line only combines
// terms: the month's visit, active, and the start date (start-date.ts). Pure: the patient's facts
// and a month go in; the answer, the cell, the reason and the facts read come out. No backend, no
// clock, no screen.
//
// The page is read from code by an agent and is confirmed by no one who knows the report.
import { compareDates } from "../../engine/packages/clinical/src/calendar-date.ts";
import {
  MARK,
  READS as READS_OF_3_2,
  type Regimens,
} from "../step-3/currently-on-art.ts";
import type {
  CalendarDate,
  Evidence,
  LineAnswer,
  Month,
  PatientFacts,
} from "../step-3/facts.ts";
import {
  SHARED_NOT_JUDGED,
  artCell,
  firstDay,
  lastDay,
  monthsVisit,
  sayDay,
  sayMoment,
  statusAt,
  visitEvidence,
  type Kinds,
} from "../step-3/shared-rules.ts";
import {
  START_DATE,
  TRANSFER_IN,
  startDateAt,
  startNotKnown,
  type StartDate,
} from "./start-date.ts";

export { MARK };
export const LINE = "moh731.3.1";
/** The page's set of definitions, and this writing of the rule. */
export const RULE_VERSION = "2023-07/1";
export const PAGE = "docs/reports/moh-731/starting-art.md";

/** Every concept the rule reads: line 3.2's, for rule 6 asks its question, and two more. */
export const READS = [...READS_OF_3_2, START_DATE, TRANSFER_IN] as const;

/** Parts of the page's rule this function does not judge, and why. Printed with every run. */
export const NOT_JUDGED = [
  ...SHARED_NOT_JUDGED,
  "The exception to the place for eleven kinds of whole visit.",
  "A regimen that has no number in the public dictionary: whether AMPATH's program knows it cannot be told, so it is taken as a regimen.",
  "Two different start dates typed at one visit: the page could not say what the program makes of them; the first is taken.",
] as const;

/** Line 3.1's answer: a line's, and the day treatment is held to have begun. */
export interface StartingAnswer extends LineAnswer {
  /** 1 January 1900 stands for "on treatment, start not known"; null when there is none. */
  readonly startDate: CalendarDate | null;
}

const whyOfStart = (
  start: StartDate,
  month: Month,
): { inMonth: boolean; why: string } => {
  if (start.date === null)
    return { inMonth: false, why: `No start date: ${start.why}.` };
  if (startNotKnown(start))
    return {
      inMonth: false,
      why: `The start date is held as 1 Jan 1900, which stands for "on treatment, start not known", so the patient is a new start in no month: ${start.why}.`,
    };
  const inMonth =
    compareDates(start.date, firstDay(month)) >= 0 &&
    compareDates(start.date, lastDay(month)) <= 0;
  return {
    inMonth,
    why: `The start date is ${sayDay(start.date)}, ${inMonth ? "in the month" : "not in the month"}: ${start.why}.`,
  };
};

/**
 * Line 3.1 for one patient and one month. Counted when, at the month's visit, the patient is active
 * and the start date they have there falls from the month's first day to its last; in the cell for
 * their sex and their age at the month's end; at the place where the start was recorded, or for a
 * date typed in at the place of the month's visit.
 */
export function startingArt(
  facts: PatientFacts,
  month: Month,
  kinds: Kinds,
  regimens?: Regimens,
): StartingAnswer {
  const answer = (
    counted: boolean,
    why: string,
    evidence: readonly Evidence[],
    startDate: CalendarDate | null,
    place: string | null,
  ): StartingAnswer => {
    const cell = counted ? artCell(facts.person, month) : null;
    return {
      line: LINE,
      ruleVersion: RULE_VERSION,
      patient: facts.patient,
      month,
      counted,
      cell,
      place: counted ? place : null,
      why:
        counted && !cell
          ? `${why} Counted, but in no cell: the sex on the person's record is neither F nor M, or there is no usable date of birth.`
          : why,
      evidence,
      startDate,
    };
  };
  if (facts.person.voided)
    return answer(
      false,
      "The person's record has been voided.",
      [],
      null,
      null,
    );
  const mv = monthsVisit(facts, month, kinds);
  if (!mv)
    return answer(
      false,
      "No clinical visit on or before the month's end.",
      visitEvidence(facts, month, null),
      null,
      null,
    );
  const status = statusAt(facts, mv, month);
  // The start is read even for a patient who is not active, so that the list shows it.
  const start = startDateAt(mv, regimens);
  const said = whyOfStart(start, month);
  return answer(
    status.active && said.inMonth,
    `Last seen ${sayMoment(mv.visit.at)}. ${status.why} ${said.why}`,
    [...visitEvidence(facts, month, mv), ...status.evidence, ...start.evidence],
    start.date,
    start.place ?? mv.visit.place,
  );
}
