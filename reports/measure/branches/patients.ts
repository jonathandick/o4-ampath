// Step 3 of the plan in docs/design/extraction.md ("Revision after the measurements"): made-up
// patients for the branches of the walk and of the summary that the 10,000 never met. Each is a
// plain patient with ONE thing changed. What must be true of each was written here from the
// definition pages (docs/reports/moh-731/) BEFORE anything was run; `page` names the sentence.
// Where the pages do not say, the answer is left out and `silent` says so: no rule is made up here.
// MADE-UP PATIENTS ONLY: no name, and no birthday of anyone. docs/reports/steps/extraction-step-3.md.
//
// The month is the pages' own, March 2030, unless a patient says more. The kinds of visit are
// AMPATH's numbers (kinds-of-visit.json): 2 adult return, 21 read and not clinical, 31 not read,
// 34 clinical by one list and not read by the other, 186 by the kind of whole visit.
import {
  ANSWER_NO,
  ART_PLAN,
  CURRENT_REGIMEN,
  PLAN_NOT_ON_ARVS,
  PLAN_STOP_ALL,
  REGIMEN_STARTED,
  REPORTED_CURRENT,
  REPORTED_PAST,
} from "../../step-3/currently-on-art.ts";
import {
  CARE_STATUS,
  CAUSE_OF_DEATH,
  CHILD_HIV_STATUS,
  DATE_OF_DEATH,
  DEATH_REPORTED_BY,
  DECEASED,
  RETURN_DATE,
  TB_OUTCOME,
} from "../../step-3/shared-rules.ts";
import {
  PLAN_START,
  START_DATE,
  TRANSFER_IN,
} from "../../step-4/start-date.ts";

/** A question or a coded answer: its long identifier and AMPATH's number. */
export interface Named {
  readonly concept: string;
  readonly number: number;
}
/** An answer: a coded one by its concept, a date as YYYY-MM-DD. */
export type Said = readonly [question: Named, value: Named | string];
export interface Seen {
  /** "2030-03-05 10:00", on the database's clock. */
  readonly at: string;
  /** AMPATH's number for the kind of visit record. */
  readonly kind: number;
  /** AMPATH's number for the kind of whole visit; 1, which no rule names, if not given. */
  readonly whole?: number;
  readonly said: readonly Said[];
  /** Typed in after all the others: the patient is judged without it first, then with it. */
  readonly late?: true;
}
/** What the pages say must be true at a month's end. A question left out: the pages do not say. */
export interface Expected {
  /** The day of the month's visit; null for none. */
  readonly visit?: string | null;
  /** Counted on line 3.2. */
  readonly onArt?: boolean;
  /** Line 3.1's start date as held at the month's visit; null for none. */
  readonly start?: string | null;
}
export interface MadeUp {
  readonly id: string;
  readonly branch: string;
  /** The plain patient, and the one thing that is different. */
  readonly differs: string;
  /** The page's sentence it turns on. */
  readonly page: string;
  readonly records: readonly Seen[];
  /** The person's record says dead and gives no day. */
  readonly deadNoDay?: true;
  readonly expected: Readonly<Record<string, Expected>>;
  /** Without the late visit: March 2030. */
  readonly before?: Expected;
  readonly silent?: string;
}

const CONTINUE: Named = {
  concept: "a89b7908-1350-11df-a1f1-0026b9348838",
  number: 1257,
};
const A_REGIMEN: Named = {
  concept: "1c4a75d0-cc91-4752-b0a5-4b833326ff7a", // the regimen steps 1a to 4 use
  number: 6964,
};
const NEGATIVE: Named = {
  concept: "a896d2cc-1350-11df-a1f1-0026b9348838",
  number: 664,
};
const EXPOSURE: Named = {
  concept: "a897ff62-1350-11df-a1f1-0026b9348838",
  number: 822,
};
const UNKNOWN: Named = {
  concept: "a899b50a-1350-11df-a1f1-0026b9348838",
  number: 1067,
};
const NO_LONGER_AT_RISK: Named = {
  concept: "636b7246-51f7-4985-9430-431b09d39bea",
  number: 9036,
};
/** The index names 1733 by number only: no public dictionary gives its identifier. */
const QUESTION_1733: Named = {
  concept: "no public identifier (1733)",
  number: 1733,
};
/** For the two death questions any answer will do; for "transfer in" too. */
const ANY: Named = { concept: "any answer", number: 5622 };

const plan = (value: Named): Said => [ART_PLAN, value];
const current: Said = [CURRENT_REGIMEN, A_REGIMEN];
const started: Said = [REGIMEN_STARTED, A_REGIMEN];
const returns = (day: string): Said => [RETURN_DATE, day];
const typed = (day: string): Said => [START_DATE, day];
const deceased: Said = [CARE_STATUS, DECEASED];
const seen = (
  day: string,
  said: readonly Said[],
  more: { time?: string; kind?: number; whole?: number; late?: true } = {},
): Seen => ({
  at: `${day} ${more.time ?? "10:00"}`,
  kind: more.kind ?? 2,
  said,
  ...(more.whole === undefined ? {} : { whole: more.whole }),
  ...(more.late ? { late: true } : {}),
});

const NOT_KNOWN = "1900-01-01";
const FEB = "2030-02-05";
const MAR = "2030-03-05";
/** Seen on 5 Feb, on a regimen, due back on `due`. */
const february = (due: string, ...more: Said[]): Seen =>
  seen(FEB, [plan(CONTINUE), current, returns(due), ...more]);
/** Seen on 5 Mar, on a regimen, due back on 2 Apr. */
const march = (...more: Said[]): Seen =>
  seen(MAR, [plan(CONTINUE), current, returns("2030-04-02"), ...more]);
/** The same day, with no regimen question answered. */
const marchNoRegimen = seen(MAR, [plan(CONTINUE), returns("2030-04-02")]);

const only = (expected: Expected): Record<string, Expected> => ({
  "2030-03": expected,
});

const PLAIN: MadeUp[] = [
  {
    id: "plain-steady",
    branch: "plain",
    differs: "nothing: seen 5 Feb and 5 Mar, on a regimen, due back 2 Apr",
    page: "currently-on-art.md part 2; starting-art.md rule 4",
    records: [february(MAR), march()],
    expected: only({ visit: MAR, onArt: true, start: NOT_KNOWN }),
  },
  {
    id: "plain-late",
    branch: "plain",
    differs:
      "nothing: seen 5 Feb only, due back 28 Feb, 31 days before the end",
    page: "index.md, active, 4: from 31 days a defaulter",
    records: [february("2030-02-28")],
    expected: only({ visit: FEB, onArt: false, start: NOT_KNOWN }),
  },
  {
    id: "plain-february",
    branch: "plain",
    differs: "nothing: seen 5 Feb only, due back 5 Mar, 26 days before the end",
    page: "index.md, active, 3: no more than 30 days",
    records: [february(MAR)],
    expected: only({ visit: FEB, onArt: true, start: NOT_KNOWN }),
  },
];

const KIND = "a kind of visit that is not clinical";
const KINDS_OF_VISIT: MadeUp[] = [
  {
    id: "kind-1",
    branch: KIND,
    differs:
      "plain-late, and a record of kind 21 (read, not clinical) on 12 Mar with a return date of 1 Apr",
    page: "index.md: the month's visit is the last CLINICAL visit; its return date is its own",
    records: [
      february("2030-02-28"),
      seen("2030-03-12", [returns("2030-04-01")], { kind: 21 }),
    ],
    expected: only({ visit: FEB, onArt: false, start: NOT_KNOWN }),
  },
  {
    id: "kind-2",
    branch: KIND,
    differs:
      "seen 5 Mar with no regimen question answered; the only regimen is on a record of kind 21 on 20 Feb",
    page: 'currently-on-art.md: "the previous record" is of any kind the program reads, clinical or not',
    records: [seen("2030-02-20", [current], { kind: 21 }), marchNoRegimen],
    expected: only({ visit: MAR, onArt: true, start: NOT_KNOWN }),
  },
  {
    id: "kind-3",
    branch: KIND,
    differs:
      "plain-late, seen again 5 Mar with no return date; between them a record of kind 21 gave 1 Apr",
    page: "index.md, the return date, newer: that of the most recent earlier CLINICAL visit that recorded one",
    records: [
      february("2030-02-28"),
      seen("2030-02-12", [returns("2030-04-01")], { kind: 21 }),
      seen(MAR, [plan(CONTINUE), current]),
    ],
    expected: only({ visit: MAR, onArt: false, start: NOT_KNOWN }),
  },
  {
    id: "kind-4",
    branch: KIND,
    differs:
      "seen 5 Mar with no regimen; a record of kind 21 on 12 Mar has one; seen again 2 Apr",
    page: "currently-on-art.md part 6: a regimen at a non-clinical record after the month's visit is not seen until the next clinical visit",
    records: [
      marchNoRegimen,
      seen("2030-03-12", [current], { kind: 21 }),
      seen("2030-04-02", [plan(CONTINUE), returns("2030-04-30")]),
    ],
    expected: {
      "2030-03": { visit: MAR, onArt: false, start: null },
      "2030-04": { visit: "2030-04-02", onArt: true, start: NOT_KNOWN },
    },
  },
  {
    id: "kind-5",
    branch: KIND,
    differs:
      'plain-steady, and on 20 Feb a record of kind 31 (on no list of kinds read) with the care status "deceased"',
    page: "index.md, date of death: kind 31 is on neither program's list of kinds read, so it never counts",
    records: [
      february(MAR),
      seen("2030-02-20", [deceased], { kind: 31 }),
      march(),
    ],
    expected: only({ visit: MAR, onArt: true, start: NOT_KNOWN }),
  },
  {
    id: "kind-6",
    branch: KIND,
    differs:
      'seen first on 5 Mar on a regimen; on 3 Mar a record of kind 31 says "Start ARVs"',
    page: "index.md: the summary reads only visit records whose kind is on a list",
    records: [
      seen("2030-03-03", [plan(PLAN_START), started], { kind: 31 }),
      march(),
    ],
    expected: only({ visit: MAR, onArt: true, start: NOT_KNOWN }),
  },
  {
    id: "kind-7",
    branch: KIND,
    differs:
      "plain-late, and a whole visit's answers on 12 Mar under kind 34, due back 1 Apr",
    page: "index.md: kind 34 is on the clinical list and not on the list of kinds read, so it can never be a clinical visit",
    records: [
      february("2030-02-28"),
      seen("2030-03-12", [plan(CONTINUE), current, returns("2030-04-01")], {
        kind: 34,
      }),
    ],
    expected: only({ visit: FEB, onArt: false, start: NOT_KNOWN }),
  },
  {
    id: "kind-8",
    branch: KIND,
    differs:
      "as kind-7, but kind 186 in a whole visit whose kind is recorded and is none of 24, 25, 80, 104",
    page: "index.md: kind 186 is clinical when the kind of whole visit is recorded and is not 24, 25, 80 or 104",
    records: [
      february("2030-02-28"),
      seen("2030-03-12", [plan(CONTINUE), current, returns("2030-04-01")], {
        kind: 186,
        whole: 1,
      }),
    ],
    expected: only({ visit: "2030-03-12", onArt: true, start: NOT_KNOWN }),
  },
  {
    id: "kind-9",
    branch: KIND,
    differs:
      "as kind-8, but the kind of whole visit is 24: read, and not clinical",
    page: "index.md: as kind-8",
    records: [
      february("2030-02-28"),
      seen("2030-03-12", [plan(CONTINUE), current, returns("2030-04-01")], {
        kind: 186,
        whole: 24,
      }),
    ],
    expected: only({ visit: FEB, onArt: false, start: NOT_KNOWN }),
  },
  {
    id: "kind-10",
    branch: KIND,
    differs:
      'plain-steady with no regimen question answered on 5 Mar; on 4 Mar a record of kind 186 in a whole visit of kind 80 says "Stop all"',
    page: "index.md: kind 186 is read unless the kind of whole visit is 80 or 104",
    records: [
      february(MAR),
      seen("2030-03-04", [plan(PLAN_STOP_ALL)], { kind: 186, whole: 80 }),
      marchNoRegimen,
    ],
    expected: only({ visit: MAR, onArt: true, start: NOT_KNOWN }),
  },
];

const LEFT_OUT = "a visit record left out whole";
const LEFT = "index.md: some records are left out whatever their kind";
const RECORDS_LEFT_OUT: MadeUp[] = [
  {
    id: "left-out-1",
    branch: LEFT_OUT,
    differs:
      "plain-late, and a whole visit on 5 Mar that says the child's HIV status is negative (664)",
    page: LEFT,
    records: [february("2030-02-28"), march([CHILD_HIV_STATUS, NEGATIVE])],
    expected: only({ visit: FEB, onArt: false, start: NOT_KNOWN }),
  },
  {
    id: "left-out-2",
    branch: LEFT_OUT,
    differs:
      'plain-steady with no regimen question answered on 5 Mar; on 20 Feb "Stop all" at a visit whose care status is "HIV negative, no longer at risk" (9036)',
    page: LEFT,
    records: [
      february(MAR),
      seen("2030-02-20", [
        plan(PLAN_STOP_ALL),
        [CARE_STATUS, NO_LONGER_AT_RISK],
      ]),
      marchNoRegimen,
    ],
    expected: only({ visit: MAR, onArt: true, start: NOT_KNOWN }),
  },
  {
    id: "left-out-3",
    branch: LEFT_OUT,
    differs:
      'seen first on 5 Mar on a regimen; on 3 Mar "Start ARVs" at a visit that says exposure to HIV (822)',
    page: LEFT,
    records: [
      seen("2030-03-03", [
        plan(PLAN_START),
        started,
        [CHILD_HIV_STATUS, EXPOSURE],
      ]),
      march(),
    ],
    expected: only({ visit: MAR, onArt: true, start: NOT_KNOWN }),
  },
  {
    id: "left-out-4",
    branch: LEFT_OUT,
    differs:
      'plain-steady, and on 20 Feb a visit with a cause of death and the child\'s HIV status "unknown" (1067)',
    page: LEFT,
    records: [
      february(MAR),
      seen("2030-02-20", [
        [CAUSE_OF_DEATH, ANY],
        [CHILD_HIV_STATUS, UNKNOWN],
      ]),
      march(),
    ],
    expected: only({ visit: MAR, onArt: true, start: NOT_KNOWN }),
  },
  {
    id: "left-out-5",
    branch: LEFT_OUT,
    differs: "one visit in all, on 5 Mar, and it is left out (9036)",
    page: `${LEFT}; so there is no clinical visit`,
    records: [march([CARE_STATUS, NO_LONGER_AT_RISK])],
    expected: only({ visit: null, onArt: false, start: null }),
  },
];

const DEATH = "a death known from a visit";
const died = (id: string, differs: string, page: string, said: Said) => ({
  id,
  branch: DEATH,
  differs: `plain-february, whose visit ${differs}`,
  page: `index.md, the date of death, ${page}`,
  records: [february(MAR, said)],
  expected: only({ visit: FEB, onArt: false, start: NOT_KNOWN }),
});
const DEATHS: MadeUp[] = [
  died("death-1", "gives a date of death, 21 Feb (1570)", "2", [
    DATE_OF_DEATH,
    "2030-02-21",
  ]),
  died("death-2", 'has the care status "deceased" (9082)', "3", deceased),
  died("death-3", 'answers "death reported by" (1734)', "3", [
    DEATH_REPORTED_BY,
    ANY,
  ]),
  died("death-4", 'answers "cause for death" (1573)', "3", [
    CAUSE_OF_DEATH,
    ANY,
  ]),
  died("death-5", 'has the tuberculosis outcome "deceased" (6206)', "3", [
    TB_OUTCOME,
    DECEASED,
  ]),
  died("death-6", 'answers question 1733 with "deceased"', "3", [
    QUESTION_1733,
    DECEASED,
  ]),
  {
    id: "death-7",
    branch: DEATH,
    differs:
      'plain-february, and AFTER the month\'s visit, on 20 Feb, a record of kind 21 says "deceased"',
    page: "index.md: it counts only if that record is no later than the month's visit",
    records: [february(MAR), seen("2030-02-20", [deceased], { kind: 21 })],
    expected: only({ visit: FEB, onArt: true, start: NOT_KNOWN }),
  },
  {
    id: "death-8",
    branch: DEATH,
    differs:
      'plain-february, and BEFORE the month\'s visit, on 3 Feb, a record of kind 21 says "deceased"',
    page: "index.md: that record need not be clinical",
    records: [seen("2030-02-03", [deceased], { kind: 21 }), february(MAR)],
    expected: only({ visit: FEB, onArt: false, start: NOT_KNOWN }),
  },
  {
    id: "death-9",
    branch: DEATH,
    differs:
      "as death-8, and the visit of 5 Feb gives a date of death of 2 Mar: not before the month",
    page: 'index.md, the date of death: 2, an answer to "date of death", is tried before 3',
    records: [
      seen("2030-02-03", [deceased], { kind: 21 }),
      february(MAR, [DATE_OF_DEATH, "2030-03-02"]),
    ],
    expected: only({ visit: FEB, onArt: true, start: NOT_KNOWN }),
  },
  {
    id: "death-10",
    branch: DEATH,
    differs: "as death-1, and the person's record says dead and gives no day",
    page: "index.md, the date of death, 1: then there is no date of death, and the rest is not looked at",
    records: [february(MAR, [DATE_OF_DEATH, "2030-02-21"])],
    deadNoDay: true,
    expected: only({ visit: FEB, onArt: true, start: NOT_KNOWN }),
  },
  {
    id: "death-11",
    branch: DEATH,
    differs:
      'plain-steady, whose visit of 5 Mar has the care status "deceased"',
    page: "index.md: death counts only from the following month",
    records: [february(MAR), march(deceased)],
    expected: {
      "2030-03": { visit: MAR, onArt: true, start: NOT_KNOWN },
      "2030-04": { visit: MAR, onArt: false, start: NOT_KNOWN },
    },
  },
];

const START = "how the start date is set";
const first = (...said: Said[]): Seen =>
  seen(MAR, [...said, returns("2030-04-02")]);
const STARTS: MadeUp[] = [
  {
    id: "start-rule-2",
    branch: START,
    differs:
      "first visit 5 Mar; past treatment (2157) is the only treatment answer",
    page: "starting-art.md rule 2",
    records: [first([REPORTED_PAST, A_REGIMEN])],
    expected: only({ visit: MAR, onArt: true, start: NOT_KNOWN }),
  },
  {
    id: "start-rule-2-no",
    branch: START,
    differs: 'as start-rule-2 with "No" also answered, and "Start ARVs"',
    page: 'starting-art.md rule 2: none of its answers is "No"; then rule 3',
    records: [
      first(
        [REPORTED_PAST, A_REGIMEN],
        [REPORTED_PAST, ANSWER_NO],
        plan(PLAN_START),
        started,
      ),
    ],
    expected: only({ visit: MAR, onArt: true, start: MAR }),
  },
  {
    id: "start-rule-5",
    branch: START,
    differs:
      "first visit 5 Mar; current treatment as the patient reports it (2154) is the only treatment answer",
    page: "starting-art.md rule 5; currently-on-art.md step 4",
    records: [first([REPORTED_CURRENT, A_REGIMEN])],
    expected: only({ visit: MAR, onArt: true, start: NOT_KNOWN }),
  },
  {
    id: "start-rule-5-no",
    branch: START,
    differs: 'as start-rule-5, answered "No"',
    page: 'starting-art.md rule 5, its excepted answer being "No"; currently-on-art.md: any other number is no regimen',
    records: [first([REPORTED_CURRENT, ANSWER_NO])],
    expected: only({ visit: MAR, onArt: false, start: null }),
  },
  {
    id: "start-rule-6",
    branch: START,
    differs: "first visit 5 Mar on a regimen, a transfer in (7015)",
    page: "starting-art.md rules 4 and 6: a transfer in fails 4; a regimen is on record",
    records: [first(plan(CONTINUE), current, [TRANSFER_IN, ANY])],
    expected: only({ visit: MAR, onArt: true, start: NOT_KNOWN }),
  },
  {
    id: "start-rule-6-none",
    branch: START,
    differs: 'as start-rule-6, but the plan is "Not on ARVs"',
    page: "starting-art.md rules 4 and 6; currently-on-art.md step 1: none, whatever else is said",
    records: [first(plan(PLAN_NOT_ON_ARVS), current, [TRANSFER_IN, ANY])],
    expected: only({ visit: MAR, onArt: false, start: null }),
  },
  {
    id: "start-94-days",
    branch: START,
    differs:
      'was due 1 Dec 2029, seen 5 Mar 2030, 94 days after: current regimen, and the plan "Stop all"',
    page: "starting-art.md rule 4: under 90 days after the previous return date; rule 6: no regimen on record",
    records: [
      seen("2029-10-01", [returns("2029-12-01")]),
      first(plan(PLAN_STOP_ALL), current),
    ],
    expected: only({ visit: MAR, onArt: false, start: null }),
  },
  {
    id: "start-89-days",
    branch: START,
    differs: "as start-94-days, but was due 6 Dec 2029: 89 days",
    page: "starting-art.md rule 4",
    records: [
      seen("2029-10-01", [returns("2029-12-06")]),
      first(plan(PLAN_STOP_ALL), current),
    ],
    expected: only({ visit: MAR, onArt: false, start: NOT_KNOWN }),
  },
  {
    id: "start-replaced",
    branch: START,
    differs: "plain-steady, whose visit of 5 Mar types a start date of 1 Mar",
    page: "starting-art.md: newer, any later visit that answers 1499 replaces 1 January 1900",
    records: [february(MAR), march(typed("2030-03-01"))],
    expected: only({ visit: MAR, onArt: true, start: "2030-03-01" }),
  },
  {
    id: "start-replaced-once",
    branch: START,
    differs:
      "plain-steady, whose visit of 5 Feb types 1 Jun 2029 and of 5 Mar 1 Mar 2030, after a first visit on 5 Jan with none",
    page: "starting-art.md: any other date, once set, is never changed",
    records: [
      seen("2030-01-05", [plan(CONTINUE), current, returns(FEB)]),
      february(MAR, typed("2029-06-01")),
      march(typed("2030-03-01")),
    ],
    expected: only({ visit: MAR, onArt: true, start: "2029-06-01" }),
  },
];

const ONE_DAY = "two visit records in one day or one minute";
const NO_ORDER =
  "currently-on-art.md part 2: two clinical records of one day are in no stated order";
const SAME_DAY: MadeUp[] = [
  {
    id: "day-1",
    branch: ONE_DAY,
    differs:
      "plain-february, and on 5 Mar two clinical visits: 09:00 on a regimen; 15:00 with no regimen question. In either order the answer is the same",
    page: `${NO_ORDER}; whichever is last, a regimen is on record and the return date is 2 Apr`,
    records: [
      february(MAR),
      seen(MAR, [plan(CONTINUE), current, returns("2030-04-02")], {
        time: "09:00",
      }),
      seen(MAR, [plan(CONTINUE), returns("2030-04-02")], { time: "15:00" }),
    ],
    expected: only({ visit: MAR, onArt: true, start: NOT_KNOWN }),
  },
  {
    id: "day-2",
    branch: ONE_DAY,
    differs:
      'plain-february, and on 5 Mar two clinical visits: 09:00 "Stop all"; 15:00 on a regimen again',
    page: NO_ORDER,
    records: [
      february(MAR),
      seen(MAR, [plan(PLAN_STOP_ALL), returns("2030-04-02")], {
        time: "09:00",
      }),
      seen(MAR, [plan(CONTINUE), current, returns("2030-04-02")], {
        time: "15:00",
      }),
    ],
    expected: only({ visit: MAR, start: NOT_KNOWN }),
    silent: "which of two clinical visits of one day decides the regimen",
  },
  {
    id: "day-3",
    branch: ONE_DAY,
    differs:
      "seen first on 5 Mar at 10:00 with no regimen question; the same day at 14:00 a record of kind 21 has the regimen",
    page: "currently-on-art.md part 2: two records of one day are ordered by their kind",
    records: [
      marchNoRegimen,
      seen(MAR, [current], { kind: 21, time: "14:00" }),
    ],
    expected: only({ visit: MAR }),
    silent: "which kind comes first in a day",
  },
  {
    id: "day-4",
    branch: ONE_DAY,
    differs: "as day-3, but the record of kind 21 is at 08:00",
    page: "as day-3: so the time of day decides nothing, and day-3 and day-4 must have the same answer",
    records: [
      seen(MAR, [current], { kind: 21, time: "08:00" }),
      marchNoRegimen,
    ],
    expected: only({ visit: MAR }),
    silent: "which kind comes first in a day",
  },
  {
    id: "day-5",
    branch: ONE_DAY,
    differs:
      "as day-2, but the visit of 15:00 was typed in before that of 09:00",
    page: NO_ORDER,
    records: [
      february(MAR),
      seen(MAR, [plan(CONTINUE), current, returns("2030-04-02")], {
        time: "15:00",
      }),
      seen(MAR, [plan(PLAN_STOP_ALL), returns("2030-04-02")], {
        time: "09:00",
      }),
    ],
    expected: only({ visit: MAR, start: NOT_KNOWN }),
    silent: "as day-2",
  },
  {
    id: "minute-1",
    branch: ONE_DAY,
    differs: "as day-1, both at 10:00",
    page: `${NO_ORDER}; whichever is last, the answer is the same`,
    records: [february(MAR), march(), marchNoRegimen],
    expected: only({ visit: MAR, onArt: true, start: NOT_KNOWN }),
  },
  {
    id: "minute-2",
    branch: ONE_DAY,
    differs: "as day-2, both at 10:00",
    page: NO_ORDER,
    records: [
      february(MAR),
      seen(MAR, [plan(PLAN_STOP_ALL), returns("2030-04-02")]),
      march(),
    ],
    expected: only({ visit: MAR, start: NOT_KNOWN }),
    silent: "which of two clinical visits of one minute decides the regimen",
  },
];

const LATE = "a late-entered visit that changes later rows";
const WHOLE =
  "starting-art.md part 6: the program builds each patient whole, visit by visit, from what is on record that day";
const LATE_ENTRIES: MadeUp[] = [
  {
    id: "late-1",
    branch: LATE,
    differs:
      'seen 5 Jan on a regimen and 5 Mar with no regimen question; the visit of 5 Feb, "Stop all", is typed in last',
    page: `${WHOLE}; currently-on-art.md step 6`,
    records: [
      seen("2030-01-05", [plan(CONTINUE), current, returns(FEB)]),
      marchNoRegimen,
      seen(FEB, [plan(PLAN_STOP_ALL), returns(MAR)], { late: true }),
    ],
    before: { visit: MAR, onArt: true, start: NOT_KNOWN },
    expected: only({ visit: MAR, onArt: false, start: NOT_KNOWN }),
  },
  {
    id: "late-2",
    branch: LATE,
    differs:
      "seen 5 Jan, due 5 Feb, and 5 Mar with no return date; the visit of 6 Feb, due 10 Mar, is typed in last",
    page: `${WHOLE}; index.md, the return date`,
    records: [
      seen("2030-01-05", [plan(CONTINUE), current, returns(FEB)]),
      seen(MAR, [plan(CONTINUE), current]),
      seen("2030-02-06", [plan(CONTINUE), returns("2030-03-10")], {
        late: true,
      }),
    ],
    before: { visit: MAR, onArt: false, start: NOT_KNOWN },
    expected: only({ visit: MAR, onArt: true, start: NOT_KNOWN }),
  },
  {
    id: "late-3",
    branch: LATE,
    differs:
      'seen first on 5 Mar on a regimen; the visit of 2 Mar, "Start ARVs", is typed in last',
    page: `${WHOLE}; starting-art.md: set at the patient's earliest record where a rule fits`,
    records: [
      march(),
      seen("2030-03-02", [plan(PLAN_START), started, returns(MAR)], {
        late: true,
      }),
    ],
    before: { visit: MAR, onArt: true, start: NOT_KNOWN },
    expected: only({ visit: MAR, onArt: true, start: "2030-03-02" }),
  },
];

export const PATIENTS: readonly MadeUp[] = [
  ...PLAIN,
  ...KINDS_OF_VISIT,
  ...RECORDS_LEFT_OUT,
  ...DEATHS,
  ...STARTS,
  ...SAME_DAY,
  ...LATE_ENTRIES,
];
