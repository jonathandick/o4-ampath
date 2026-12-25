// The page's own made-up patients (docs/reports/moh-731/starting-art.md, part 5), in the page's own
// month, March 2030, and the page's other sentences. Facts are written here by hand from the page's
// words; no backend is asked. The page is the authority: where the rule as built says otherwise the
// test is red until the rule is mended. Written by the builder of the rule, from the page.
//   node --test reports/step-4/
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  ANSWER_NO,
  ART_PLAN,
  CURRENT_REGIMEN,
  PLAN_NOT_ON_ARVS,
  REGIMEN_STARTED,
  REPORTED_CURRENT,
  REPORTED_PAST,
} from "../step-3/currently-on-art.ts";
import type {
  Answer,
  CalendarDate,
  PatientFacts,
  VisitRecord,
} from "../step-3/facts.ts";
import { RETURN_DATE, sayDay, type Kinds } from "../step-3/shared-rules.ts";
import { PLAN_START, START_DATE, TRANSFER_IN } from "./start-date.ts";
import { READS, startingArt } from "./starting-art.ts";

const CLINICAL = "a-clinical-kind";
const OTHER = "a-kind-that-is-not-clinical";
const KINDS: Kinds = { clinical: new Set([CLINICAL]), read: null };
const REGIMEN = "some-regimen";
const NONE = PLAN_NOT_ON_ARVS.concept;
const CHANGE = "plan-change-regimen";
const CONTINUE = "plan-continue";

const day = (iso: string): CalendarDate => {
  const [year, month, d] = iso.split("-").map(Number) as [
    number,
    number,
    number,
  ];
  return { year, month, day: d };
};
let made = 0;
const answer = (concept: string, value: string): Answer => ({
  concept,
  value,
  obs: `obs-${String(++made)}`,
});
const record = (
  on: string,
  answers: Answer[],
  more: { kind?: string; place?: string; at?: number } = {},
): VisitRecord => ({
  record: `record-${String(++made)}`,
  visit: `visit-${String(made)}`,
  kind: more.kind ?? CLINICAL,
  at: { date: day(on), minutes: more.at ?? 0 },
  place: more.place ?? "a-place",
  answers,
});
const patient = (
  records: VisitRecord[],
  sex = "F",
  born = "1990-07-04",
): PatientFacts => ({
  patient: "made-up",
  person: { sex, born: day(born), died: null, voided: false },
  records,
});
const plan = (value: string) => answer(ART_PLAN.concept, value);
const start = () => plan(PLAN_START.concept);
const started = () => answer(REGIMEN_STARTED.concept, REGIMEN);
const current = (value = REGIMEN) => answer(CURRENT_REGIMEN.concept, value);
const past = (value = REGIMEN) => answer(REPORTED_PAST.concept, value);
const typed = (on: string) => answer(START_DATE.concept, on);
const returns = (on: string) => answer(RETURN_DATE.concept, on);
const march = (facts: PatientFacts) =>
  startingArt(facts, { year: 2030, month: 3 }, KINDS);
const heldDate = (...records: VisitRecord[]) => {
  const { startDate } = march(patient(records));
  return startDate && sayDay(startDate);
};
const UNKNOWN = "1 Jan 1900";

// ---- The page's ten, as its part 5 words them.
const PAGE_PATIENTS: Record<string, PatientFacts> = {
  A: patient(
    [record("2030-03-03", [start(), started(), returns("2030-03-17")])],
    "F",
    "1996-05-09",
  ),
  B: patient(
    [record("2030-03-31", [start(), started(), returns("2030-04-14")])],
    "M",
    "2006-10-17",
  ),
  C: patient(
    [record("2030-04-01", [start(), started(), returns("2030-04-29")])],
    "F",
    "1991-08-02",
  ),
  D: patient(
    [record("2030-03-03", [start(), started(), returns("2030-02-28")])],
    "M",
    "1988-01-21",
  ),
  E: patient(
    [record("2030-03-05", [past(), start(), started(), returns("2030-03-19")])],
    "F",
    "2021-12-06",
  ),
  F: patient(
    [record("2030-03-12", [plan(CONTINUE), current(), returns("2030-04-09")])],
    "M",
    "1980-09-14",
  ),
  G: patient(
    [
      record("2030-02-20", [plan(NONE), returns("2030-04-02")]),
      record("2030-04-02", [
        plan(CONTINUE),
        current(),
        typed("2030-03-28"),
        returns("2030-04-30"),
      ]),
    ],
    "F",
    "1997-11-03",
  ),
  H: patient(
    [
      record("2030-03-03", [start(), started(), returns("2030-03-20")]),
      record("2030-03-20", [
        plan(CONTINUE),
        current(),
        typed("2030-02-01"),
        returns("2030-04-17"),
      ]),
    ],
    "M",
    "2011-12-01",
  ),
  I: patient(
    [
      record("2030-03-02", [plan(CONTINUE), current(), returns("2030-03-16")]),
      record("2030-03-16", [
        plan(CONTINUE),
        current(),
        typed("2030-03-01"),
        returns("2030-04-13"),
      ]),
    ],
    "F",
    "2000-01-30",
  ),
  J: patient(
    [
      record("2030-03-08", [
        plan(CHANGE),
        current(),
        started(),
        returns("2030-04-05"),
      ]),
    ],
    "F",
    "2018-08-08",
  ),
};
const file = JSON.parse(
  readFileSync(
    new URL(
      "../../docs/reports/moh-731/starting-art.patients.json",
      import.meta.url,
    ),
    "utf8",
  ),
) as {
  patients: {
    patient: string;
    counted: boolean;
    why: string;
    sex: string;
    born: string;
    cells: string | null;
  }[];
};

test("the patients file has the ten this test words, each of the same sex and birthday", () => {
  assert.deepEqual(
    file.patients.map((p) => p.patient).sort(),
    Object.keys(PAGE_PATIENTS).sort(),
  );
  for (const stated of file.patients) {
    const person = PAGE_PATIENTS[stated.patient]?.person;
    assert.equal(person?.sex, stated.sex);
    assert.equal(person?.born && sayDay(person.born), stated.born);
  }
});
for (const stated of file.patients)
  test(`the page's patient ${stated.patient}: ${stated.counted ? "counted" : "not counted"} (${stated.why})`, () => {
    const facts = PAGE_PATIENTS[stated.patient];
    assert.ok(facts);
    const got = march(facts);
    assert.equal(got.counted, stated.counted, got.why);
    assert.equal(
      got.cell && `${got.cell.sex}, ${got.cell.ageBand}`,
      stated.cells,
    );
  });
test("the reasons say what the page says", () => {
  const why = (p: string) => march(PAGE_PATIENTS[p] as PatientFacts).why;
  assert.match(why("A"), /14 whole days after the return date.*3 Mar 2030, in/);
  assert.match(why("C"), /No clinical visit on or before the month's end/);
  assert.match(why("D"), /31 whole days after the return date \(28 Feb 2030\)/);
  assert.match(why("E"), /1 Jan 1900.*past treatment.*with no date for it/);
  assert.match(why("F"), /1 Jan 1900.*"current regimen" was answered/);
  assert.match(why("G"), /No start date: no record up to this visit/);
  assert.match(why("H"), /The start date is 3 Mar 2030, in the month/);
  assert.match(why("I"), /1 Mar 2030, took the place of 1 Jan 1900/);
  assert.match(why("J"), /"ART regimen started" was answered at this visit/);
});
test("G is a new start in no month", () => {
  const april = startingArt(
    PAGE_PATIENTS["G"] as PatientFacts,
    { year: 2030, month: 4 },
    KINDS,
  );
  assert.equal(april.counted, false);
  assert.match(april.why, /28 Mar 2030, not in the month/);
});
test("C is a new start in April", () =>
  assert.equal(
    startingArt(
      PAGE_PATIENTS["C"] as PatientFacts,
      { year: 2030, month: 4 },
      KINDS,
    ).counted,
    true,
  ));

// ---- The six rules, in their order (part 2).
test("rule 1: a date typed is tried before past treatment and before a start", () =>
  assert.equal(
    heldDate(record("2030-03-05", [typed("2029-06-02"), past(), start()])),
    "2 Jun 2029",
  ));
test('rule 2: past treatment with a "No" among its answers is set aside', () =>
  assert.equal(
    heldDate(
      record("2030-03-05", [past(), past(ANSWER_NO.concept), started()]),
    ),
    "5 Mar 2030",
  ));
test("rule 3: the plan alone, or a regimen started alone, gives the visit's day", () => {
  assert.equal(heldDate(record("2030-03-05", [start()])), "5 Mar 2030");
  assert.equal(heldDate(record("2030-03-05", [started()])), "5 Mar 2030");
});
test('rule 4: "current regimen" gives 1900; answered "None" it gives nothing', () => {
  assert.equal(heldDate(record("2030-03-05", [current()])), UNKNOWN);
  assert.equal(heldDate(record("2030-03-05", [current(NONE)])), null);
});
test('rule 5: "patient-reported current treatment" gives 1900; "No" is its exception', () => {
  const said = (value: string) =>
    heldDate(
      record("2030-03-05", [
        answer(REPORTED_CURRENT.concept, value),
        plan(NONE),
      ]),
    );
  assert.equal(said(REGIMEN), UNKNOWN);
  assert.equal(said(ANSWER_NO.concept), null);
});
test("rule 4 against rule 6: a transfer in fails 4, and 6 gives 1900 only while a regimen is on record", () => {
  const transfer = () => answer(TRANSFER_IN.concept, "non-ampath");
  assert.equal(
    heldDate(record("2030-03-05", [current(), transfer()])),
    UNKNOWN,
  );
  // "Not on ARVs" beside the answer: rule 4 reads the answer, rule 6 finds no regimen.
  assert.equal(
    heldDate(record("2030-03-05", [current(), plan(NONE)])),
    UNKNOWN,
  );
  assert.equal(
    heldDate(record("2030-03-05", [current(), plan(NONE), transfer()])),
    null,
  );
});
test("rule 4: under 90 days after the previous return date; or, with none, after the visit plus 90", () => {
  const later = (on: string, answers: Answer[] = []) => [
    record("2029-10-01", answers),
    record(on, [current(), plan(NONE)]),
  ];
  const held = (records: VisitRecord[]) => heldDate(...records);
  // Return date 1 Dec 2029: 89 days after it is 28 Feb 2030, 90 is 1 Mar.
  assert.equal(held(later("2030-02-28", [returns("2029-12-01")])), UNKNOWN);
  assert.equal(held(later("2030-03-01", [returns("2029-12-01")])), null);
  // None: 1 Oct plus 90 days is 30 Dec 2029; 89 days after that is 29 Mar 2030.
  assert.equal(held(later("2030-03-29")), UNKNOWN);
  assert.equal(held(later("2030-03-30")), null);
});
test("the earliest record that gives a date sets it, and any date but 1900 is never changed", () => {
  const first = record("2030-01-05", [start(), started()]);
  assert.equal(
    heldDate(first, record("2030-03-05", [typed("2030-03-01"), started()])),
    "5 Jan 2030",
  );
});
test("1900 stays when a later visit starts or changes a regimen and types no date", () =>
  assert.equal(
    heldDate(
      record("2030-01-05", [current()]),
      record("2030-03-05", [start(), started()]),
    ),
    UNKNOWN,
  ));
test("a record that is not clinical can set the date; a later one than the month's visit cannot", () => {
  const visit = record("2030-03-10", [returns("2030-04-10")]);
  assert.equal(
    heldDate(
      record("2030-03-05", [typed("2030-03-04")], { kind: OTHER }),
      visit,
    ),
    "4 Mar 2030",
  );
  assert.equal(
    heldDate(
      visit,
      record("2030-03-12", [typed("2030-03-04")], { kind: OTHER }),
    ),
    null,
  );
});
test("the place: where the start was recorded for rule 3, the month's visit's for a date typed in", () => {
  const seenAgain = record(
    "2030-03-20",
    [current(), typed("2030-03-02"), returns("2030-04-17")],
    { place: "second" },
  );
  assert.equal(
    march(
      patient([record("2030-03-03", [start()], { place: "first" }), seenAgain]),
    ).place,
    "first",
  );
  assert.equal(
    march(
      patient([
        record("2030-03-03", [current()], { place: "first" }),
        seenAgain,
      ]),
    ).place,
    "second",
  );
});
test("a new start who is late is not counted, and the list still shows the start", () => {
  const got = march(PAGE_PATIENTS["D"] as PatientFacts);
  assert.ok(got.evidence.some((e) => e.what === '"ART plan"'));
  assert.equal(got.startDate && sayDay(got.startDate), "3 Mar 2030");
});
test("a voided person is left out", () => {
  const facts = PAGE_PATIENTS["A"] as PatientFacts;
  const got = march({ ...facts, person: { ...facts.person, voided: true } });
  assert.equal(got.counted, false);
});
test("every fact names its record and its question, and none is of an undeclared concept", () => {
  const declared = new Set<string>(READS.map((r) => r.concept));
  for (const facts of Object.values(PAGE_PATIENTS)) {
    for (const e of march(facts).evidence) {
      assert.ok(e.record !== null);
      assert.ok(e.concept === null || declared.has(e.concept));
    }
    const noisy = {
      ...facts,
      records: facts.records.map((r) => ({
        ...r,
        answers: [...r.answers, answer("undeclared", "x")],
      })),
    };
    assert.equal(march(noisy).counted, march(facts).counted);
  }
});
