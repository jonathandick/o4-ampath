// The one term line 3.1 adds: the first-regimen start date a patient has at a visit. Written from
// docs/reports/moh-731/starting-art.md, part 2, and the index page it points to. Pure: no backend,
// no clock, no screen. It calls two terms it does not hold: the return date a visit has, and
// whether a regimen is on record.
//
// The page is read from code by an agent and is confirmed by no one who knows the report.
import {
  ANSWER_NO,
  ART_PLAN,
  CURRENT_REGIMEN,
  PLAN_NOT_ON_ARVS,
  REGIMEN_STARTED,
  REPORTED_CURRENT,
  REPORTED_PAST,
  regimenOnRecord,
  type Regimens,
} from "../step-3/currently-on-art.ts";
import type {
  Answer,
  CalendarDate,
  Evidence,
  Moment,
  VisitRecord,
} from "../step-3/facts.ts";
import {
  answersTo,
  asAt,
  dayOf,
  daysAfter,
  evidenceOf,
  returnDateAt,
  sayDay,
  startOf,
  wholeDays,
  type MonthsVisit,
} from "../step-3/shared-rules.ts";

export const START_DATE = {
  concept: "a89d200a-1350-11df-a1f1-0026b9348838",
  number: 1499,
};
export const TRANSFER_IN = {
  concept: "35ed8aad-d6fa-429e-961a-c877e1ad4953",
  number: 7015,
};
export const PLAN_START = {
  concept: "a89b77aa-1350-11df-a1f1-0026b9348838",
  number: 1256,
};
/** "None" (1107), the plan's "Not on ARVs", as an answer to "current regimen". */
const ANSWER_NONE = PLAN_NOT_ON_ARVS;

/** The program's stand-in for "on treatment, start not known". */
export const START_NOT_KNOWN: CalendarDate = { year: 1900, month: 1, day: 1 };
/** Rules 4 and 5: under this many days after the previous return date. */
export const DAYS_AFTER_THE_RETURN_DATE = 90;
/** Rules 4 and 5: a previous clinical visit with no return date has its date plus this many. */
export const DAYS_IN_PLACE_OF_THE_PREVIOUS_RETURN_DATE = 90;

export interface StartDate {
  /** Null when nothing on record up to the visit gives one. */
  readonly date: CalendarDate | null;
  /** The page's rule that set it, 1 to 6; "replaced" when a date typed later took the place of 1900. */
  readonly by: 1 | 2 | 3 | 4 | 5 | 6 | "replaced" | null;
  /** The place the start was recorded at, for a start made by rule 3; otherwise null. */
  readonly place: string | null;
  /** One sentence for a records clerk. */
  readonly why: string;
  readonly evidence: readonly Evidence[];
}

const isNotKnown = (d: CalendarDate): boolean =>
  d.year === START_NOT_KNOWN.year &&
  d.month === START_NOT_KNOWN.month &&
  d.day === START_NOT_KNOWN.day;
const named = (a: Answer): string => a.valueName ?? String(a.value);

/**
 * Rules 4 and 5's condition: no earlier clinical visit, or this record under 90 whole days after
 * the return date the previous clinical visit had.
 */
function soonEnough(at: MonthsVisit): boolean {
  const previous = at.clinical.filter((r) => r !== at.visit).at(-1);
  if (!previous) return true;
  const returns = returnDateAt(asAt(at, previous)).date;
  const due: Moment = returns
    ? startOf(returns)
    : daysAfter(previous.at, DAYS_IN_PLACE_OF_THE_PREVIOUS_RETURN_DATE);
  return wholeDays(due, at.visit.at) < DAYS_AFTER_THE_RETURN_DATE;
}

/**
 * The start date a patient has at the month's visit: set at their earliest record where one of the
 * page's six rules fits, tried in its order. Once set it is not changed, but for 1 January 1900,
 * which the first later record with a date typed replaces (AMPATH's newer program; the older also
 * wants "taken HIV medicine in the past" answered at that record).
 */
export function startDateAt(mv: MonthsVisit, regimens?: Regimens): StartDate {
  let held: (StartDate & { date: CalendarDate }) | null = null;
  const seen = (record: VisitRecord): string =>
    record === mv.visit
      ? "this visit"
      : `the visit of ${sayDay(record.at.date)}`;
  for (const record of mv.upTo) {
    if (held && !isNotKnown(held.date)) break;
    const facts = (what: string, answers: readonly Answer[]): Evidence[] =>
      answers.map((a) =>
        evidenceOf(`"${what}"`, named(a), record, mv.visit, a),
      );
    const typed = answersTo(record, START_DATE.concept)
      .map((answer) => ({ answer, date: dayOf(answer.value) }))
      .find((x) => x.date !== null);

    // 1, and what replaces 1 January 1900: "ART start date" is answered.
    if (typed?.date) {
      const evidence = evidenceOf(
        '"ART start date"',
        sayDay(typed.date),
        record,
        mv.visit,
        typed.answer,
      );
      held = held
        ? {
            date: typed.date,
            by: "replaced",
            place: null,
            why: `the start date typed at ${seen(record)}, ${sayDay(typed.date)}, took the place of 1 Jan 1900 (${held.why})`,
            evidence: [evidence, ...held.evidence],
          }
        : {
            date: typed.date,
            by: 1,
            place: null,
            why: `"ART start date" was answered ${sayDay(typed.date)} at ${seen(record)}`,
            evidence: [evidence],
          };
      continue;
    }
    if (held) continue;

    const notKnown = (
      by: 2 | 4 | 5 | 6,
      why: string,
      evidence: readonly Evidence[],
    ): StartDate & { date: CalendarDate } => ({
      date: START_NOT_KNOWN,
      by,
      place: null,
      why,
      evidence,
    });
    // 2. Past treatment is reported, and no answer to it is "No".
    const past = answersTo(record, REPORTED_PAST.concept);
    if (past.length > 0 && !past.some((a) => a.value === ANSWER_NO.concept)) {
      const setAside = [
        ...facts(
          "ART plan",
          answersTo(record, ART_PLAN.concept).filter(
            (a) => a.value === PLAN_START.concept,
          ),
        ),
        ...facts(
          "ART regimen started",
          answersTo(record, REGIMEN_STARTED.concept),
        ),
      ].map((e) => ({
        ...e,
        what: `${e.what} (past treatment is tried first)`,
      }));
      held = notKnown(
        2,
        `"patient-reported past treatment" was answered at ${seen(record)} with no date for it`,
        [...facts("patient-reported past treatment", past), ...setAside],
      );
      continue;
    }
    // 3. The plan is "Start ARVs", or "ART regimen started" is answered: the visit's own day.
    const plan = answersTo(record, ART_PLAN.concept).filter(
      (a) => a.value === PLAN_START.concept,
    );
    const started = answersTo(record, REGIMEN_STARTED.concept);
    if (plan.length > 0 || started.length > 0) {
      held = {
        date: record.at.date,
        by: 3,
        place: record.place,
        why: `${plan.length > 0 ? `the ART plan at ${seen(record)} is "${plan.map(named).join(", ")}"` : `"ART regimen started" was answered at ${seen(record)}`}, so ART began that day, ${sayDay(record.at.date)}`,
        evidence: [
          ...facts("ART plan", plan),
          ...facts("ART regimen started", started),
          // An answer that says the patient was on treatment already, which this rule goes before.
          ...facts(
            "current regimen",
            answersTo(record, CURRENT_REGIMEN.concept),
          ).map((e) => ({
            ...e,
            what: `${e.what} (a start or a regimen started is tried first)`,
          })),
        ],
      };
      continue;
    }
    // 4 and 5. On treatment, with nothing to say since when.
    const at = asAt(mv, record);
    const transfer = answersTo(record, TRANSFER_IN.concept);
    let found = false;
    for (const [by, question, said, not] of [
      [4, CURRENT_REGIMEN, "current regimen", ANSWER_NONE],
      [5, REPORTED_CURRENT, "patient-reported current treatment", ANSWER_NO],
    ] as const) {
      const answers = answersTo(record, question.concept);
      if (
        answers.length === 0 ||
        answers.some((a) => a.value === not.concept) ||
        transfer.length > 0 ||
        !soonEnough(at)
      )
        continue;
      held = notKnown(
        by,
        `"${said}" was answered at ${seen(record)} and no start date was`,
        facts(said, answers),
      );
      found = true;
      break;
    }
    if (found) continue;
    // 6. A regimen is on record by any route.
    const regimen = regimenOnRecord(at, regimens);
    if (regimen.has)
      held = notKnown(
        6,
        `a regimen was on record at ${seen(record)} and no start date was`,
        [
          // Its evidence is told from that record's side; here, from the month's visit's.
          ...regimen.evidence.map((e) => ({
            ...e,
            from:
              e.record === mv.visit.record
                ? ("the month's visit" as const)
                : ("an earlier visit record" as const),
          })),
          ...facts("Transfer in from other centre", transfer),
        ],
      );
  }
  return (
    held ?? {
      date: null,
      by: null,
      place: null,
      why: "no record up to this visit gives a start date, a start of treatment or a regimen",
      evidence: [
        ...answersTo(mv.visit, ART_PLAN.concept).map((a) =>
          evidenceOf('"ART plan"', named(a), mv.visit, mv.visit, a),
        ),
        evidenceOf(
          '"ART start date"',
          "none recorded up to this visit",
          mv.visit,
          mv.visit,
        ),
      ],
    }
  );
}
export const startNotKnown = (s: StartDate): boolean =>
  s.date !== null && isNotKnown(s.date);
