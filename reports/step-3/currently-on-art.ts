// MOH 731 line 3.2, "Currently on ART": the rule for one patient and one month, written from
// docs/reports/moh-731/currently-on-art.md and the index page it points to, and from nothing
// else. Pure: the patient's facts and a month go in; the answer, the cell, the reason and the
// facts read come out. No backend, no clock, no screen.
//
// The page is read from code by an agent and is confirmed by no one who knows the report.
import type {
  Evidence,
  LineAnswer,
  Month,
  PatientFacts,
  VisitRecord,
} from "./facts.ts";
import {
  DATE_OF_DEATH,
  RETURN_DATE,
  answersTo,
  artCell,
  evidenceOf,
  monthsVisit,
  sayMoment,
  statusAt,
  type Kinds,
  type MonthsVisit,
} from "./shared-rules.ts";

export const LINE = "moh731.3.2";
/** The page's set of definitions, and this writing of the rule. */
export const RULE_VERSION = "2023-07/1";
export const PAGE = "docs/reports/moh-731/currently-on-art.md";
export const MARK =
  "Read from the code by an agent. Not confirmed by anyone who knows the report. It may only warn.";

/** The concepts the regimen rule reads, by long identifier; AMPATH's number beside each. */
export const ART_PLAN = {
  concept: "a89b75d4-1350-11df-a1f1-0026b9348838",
  number: 1255,
};
export const PLAN_NOT_ON_ARVS = {
  concept: "a899e0ac-1350-11df-a1f1-0026b9348838",
  number: 1107,
};
export const PLAN_STOP_ALL = {
  concept: "a89b7d36-1350-11df-a1f1-0026b9348838",
  number: 1260,
};
export const REGIMEN_STARTED = {
  concept: "a89b6a62-1350-11df-a1f1-0026b9348838",
  number: 1250,
};
export const CURRENT_REGIMEN = {
  concept: "a899cf5e-1350-11df-a1f1-0026b9348838",
  number: 1088,
};
export const REPORTED_CURRENT = {
  concept: "a8a3084e-1350-11df-a1f1-0026b9348838",
  number: 2154,
};
export const REPORTED_PAST = {
  concept: "a8a318e8-1350-11df-a1f1-0026b9348838",
  number: 2157,
};
export const ANSWER_NO = {
  concept: "a899b42e-1350-11df-a1f1-0026b9348838",
  number: 1066,
};

/** Every concept the rule reads; with the person's sex, births and deaths, all it reads. */
export const READS = [
  RETURN_DATE,
  DATE_OF_DEATH,
  ART_PLAN,
  REGIMEN_STARTED,
  CURRENT_REGIMEN,
  REPORTED_CURRENT,
  REPORTED_PAST,
] as const;

/** Parts of the page's rule this function does not judge, and why. Printed with every run. */
export const NOT_JUDGED = [
  "Transferred out: the page could not read the two transfer-out rules, so no patient is ever found transferred out.",
  'A death known only from "a visit that records a death": the page does not say what such a visit is.',
] as const;

const named = (a: { value: unknown; valueName?: string }): string =>
  a.valueName ?? String(a.value);

interface Regimen {
  readonly has: boolean;
  /** One sentence for a records clerk. */
  readonly why: string;
  readonly evidence: readonly Evidence[];
}

/** The regimen questions of the page's steps 2 to 5, in its order. */
const REGIMEN_QUESTIONS = [
  { ...REGIMEN_STARTED, said: "ART regimen started" },
  { ...CURRENT_REGIMEN, said: "current regimen" },
  { ...REPORTED_CURRENT, said: "patient-reported current treatment" },
  { ...REPORTED_PAST, said: "patient-reported past treatment" },
] as const;

/**
 * A regimen on record, worked out visit record by visit record, oldest first; at each, the first
 * of the page's six steps that fits.
 */
export function regimenOnRecord(mv: MonthsVisit): Regimen {
  let held: {
    has: boolean;
    record: VisitRecord;
    why: string;
    evidence: Evidence[];
  } | null = null;
  const when = (r: VisitRecord): string =>
    r.record === mv.visit.record
      ? "this visit"
      : `the visit of ${sayMoment(r.at)}`;
  for (const record of mv.upTo) {
    // 1. The ART plan says "Not on ARVs" or "Stop all": no regimen, whatever else the visit says.
    const stop = answersTo(record, ART_PLAN.concept).find(
      (a) =>
        a.value === PLAN_NOT_ON_ARVS.concept ||
        a.value === PLAN_STOP_ALL.concept,
    );
    if (stop) {
      const ignored = REGIMEN_QUESTIONS.flatMap((q) =>
        answersTo(record, q.concept).map((a) =>
          evidenceOf(
            `"${q.said}" (set aside: the plan decides)`,
            named(a),
            record,
            mv.visit,
            a,
          ),
        ),
      );
      held = {
        has: false,
        record,
        why: `the ART plan at ${when(record)} is "${named(stop)}", which means no regimen, whatever else the visit says`,
        evidence: [
          evidenceOf("ART plan", named(stop), record, mv.visit, stop),
          ...ignored,
        ],
      };
      continue;
    }
    // 2 to 5. The first regimen question answered: that regimen.
    let found = false;
    for (const q of REGIMEN_QUESTIONS) {
      const answers = answersTo(record, q.concept).filter(
        (a) =>
          q.concept !== REPORTED_PAST.concept || a.value !== ANSWER_NO.concept,
      );
      if (answers.length === 0) continue;
      held = {
        has: true,
        record,
        why: `"${q.said}" was answered at ${when(record)} (${answers.map(named).join(", ")})`,
        evidence: answers.map((a) =>
          evidenceOf(`"${q.said}"`, named(a), record, mv.visit, a),
        ),
      };
      found = true;
      break;
    }
    if (found) continue;
    // 6. Otherwise whatever the patient's previous record had: `held` stays.
  }
  const plan = answersTo(mv.visit, ART_PLAN.concept).map((a) =>
    evidenceOf("ART plan", named(a), mv.visit, mv.visit, a),
  );
  if (!held)
    return {
      has: false,
      why: "No regimen on record: no visit record up to this visit answers a regimen question.",
      evidence: plan,
    };
  const carried = held.record.record !== mv.visit.record;
  const evidence = [...(carried ? plan : []), ...held.evidence];
  if (held.has)
    return {
      has: true,
      why: `A regimen is on record: ${held.why}${carried ? "; this visit answers no regimen question, so the earlier answer stands" : ""}.`,
      evidence,
    };
  return {
    has: false,
    why: carried
      ? `No regimen on record: this visit answers no regimen question, and before it ${held.why}.`
      : `No regimen on record: ${held.why}.`,
    evidence,
  };
}

/**
 * Line 3.2 for one patient and one month. Counted when, at the month's visit, the patient is
 * active and has a regimen on record; in the cell for their sex and their age at the month's end;
 * at the place of the month's visit.
 */
export function currentlyOnArt(
  facts: PatientFacts,
  month: Month,
  kinds: Kinds,
): LineAnswer {
  const answer = (
    counted: boolean,
    why: string,
    evidence: readonly Evidence[],
    mv?: MonthsVisit,
  ): LineAnswer => {
    const cell = counted ? artCell(facts.person, month) : null;
    return {
      line: LINE,
      ruleVersion: RULE_VERSION,
      patient: facts.patient,
      month,
      counted,
      cell,
      place: counted && mv ? mv.visit.place : null,
      why:
        counted && !cell
          ? `${why} Counted, but in no cell: the sex on the person's record is neither F nor M, or there is no usable date of birth.`
          : why,
      evidence,
    };
  };
  if (facts.person.voided)
    return answer(false, "The person's record has been voided.", []);
  const mv = monthsVisit(facts, month, kinds);
  if (!mv)
    return answer(false, "No clinical visit on or before the month's end.", []);
  const seen = evidenceOf(
    "The month's visit: the last clinical visit on or before the month's end",
    `${sayMoment(mv.visit.at)}, ${mv.visit.kindName ?? "kind not named"}${mv.visit.formName ? `, entered on "${mv.visit.formName}"` : ", no form named"}`,
    mv.visit,
    mv.visit,
  );
  const status = statusAt(facts, mv, month);
  // The regimen is read even for a patient who is not active, so that the list shows it.
  const regimen = status.status === "dead" ? null : regimenOnRecord(mv);
  return answer(
    status.active && regimen !== null && regimen.has,
    [`Last seen ${sayMoment(mv.visit.at)}.`, status.why, regimen?.why]
      .filter(Boolean)
      .join(" "),
    [seen, ...status.evidence, ...(regimen?.evidence ?? [])],
    mv,
  );
}
