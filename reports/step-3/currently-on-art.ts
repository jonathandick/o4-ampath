// MOH 731 line 3.2, "Currently on ART": the rule for one patient and one month, written from
// docs/reports/moh-731/currently-on-art.md and the index page it points to. Version 1 followed the
// page as first written; version 2 follows it as put right on 25 Dec 2026 against AMPATH's newer
// summary program (docs/reports/steps/4.md lists the changes). Pure: the patient's facts and a month go in; the answer, the cell, the reason and the
// facts read come out. No backend, no clock, no screen.
//
// The page is read from code by an agent and is confirmed by no one who knows the report.
import type {
  Answer,
  Evidence,
  LineAnswer,
  Month,
  PatientFacts,
  VisitRecord,
} from "./facts.ts";
import {
  SHARED_NOT_JUDGED,
  SHARED_READS,
  answersTo,
  artCell,
  evidenceOf,
  monthsVisit,
  sayMoment,
  statusAt,
  visitEvidence,
  type Kinds,
  type MonthsVisit,
} from "./shared-rules.ts";

export const LINE = "moh731.3.2";
/** The page's set of definitions, and this writing of the rule. */
export const RULE_VERSION = "2023-07/2";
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
  ...SHARED_READS,
  ART_PLAN,
  REGIMEN_STARTED,
  CURRENT_REGIMEN,
  REPORTED_CURRENT,
  REPORTED_PAST,
] as const;

/** Parts of the page's rule this function does not judge, and why. Printed with every run. */
export const NOT_JUDGED = [
  ...SHARED_NOT_JUDGED,
  "The two exceptions to the place: every patient is placed where the month's visit was.",
  "A regimen that has no number in the public dictionary: whether AMPATH's program knows it cannot be told, so it is taken as a regimen, and the list of facts says so.",
] as const;

/** An answer to a regimen question that is no regimen: "None" (1107), the plan's "Not on ARVs". */
const ANSWER_NONE = PLAN_NOT_ON_ARVS;

/**
 * Which regimens AMPATH's program knows: DATA handed to the rule. The page lists 46 of AMPATH's
 * numbers; whoever calls ties them to long identifiers. Without it, only "None" is no regimen.
 */
export interface Regimens {
  /** Answers whose number is one of the 46. */
  readonly known: ReadonlySet<string>;
  /** Answers with a number that is not one of them. An answer in neither has no public number. */
  readonly notKnown: ReadonlySet<string>;
}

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
export function regimenOnRecord(mv: MonthsVisit, regimens?: Regimens): Regimen {
  const isRegimen = (a: Answer): boolean =>
    a.value !== ANSWER_NONE.concept &&
    regimens?.notKnown.has(String(a.value)) !== true;
  const unsure = (a: Answer): string =>
    regimens && isRegimen(a) && !regimens.known.has(String(a.value))
      ? " (it has no public number, so whether AMPATH's program knows it cannot be told; taken as a regimen)"
      : "";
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
    // 2 to 5. The first regimen question answered: that regimen, or none from this visit on if no
    // answer to it is a regimen the program knows. One "No" sets past treatment aside.
    let found = false;
    for (const q of REGIMEN_QUESTIONS) {
      const answers = answersTo(record, q.concept);
      if (
        answers.length === 0 ||
        (q.concept === REPORTED_PAST.concept &&
          answers.some((a) => a.value === ANSWER_NO.concept))
      )
        continue;
      const has = answers.some(isRegimen);
      held = {
        has,
        record,
        why:
          `"${q.said}" was answered at ${when(record)} (${answers.map(named).join(", ")})` +
          (has
            ? ""
            : ", which is not a regimen AMPATH's program knows, so there is none from that visit on"),
        evidence: answers.map((a) =>
          evidenceOf(
            `"${q.said}"`,
            `${named(a)}${unsure(a)}`,
            record,
            mv.visit,
            a,
          ),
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
  regimens?: Regimens,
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
    return answer(
      false,
      "No clinical visit on or before the month's end.",
      visitEvidence(facts, month, null),
    );
  const status = statusAt(facts, mv, month);
  // The regimen is read even for a patient who is not active, so that the list shows it.
  const regimen =
    status.status === "dead" ? null : regimenOnRecord(mv, regimens);
  return answer(
    status.active && regimen !== null && regimen.has,
    [`Last seen ${sayMoment(mv.visit.at)}.`, status.why, regimen?.why]
      .filter(Boolean)
      .join(" "),
    [
      ...visitEvidence(facts, month, mv),
      ...status.evidence,
      ...(regimen?.evidence ?? []),
    ],
    mv,
  );
}
