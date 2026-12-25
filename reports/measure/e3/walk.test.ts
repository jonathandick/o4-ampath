// Sitting E3: the walk's steps, each tried alone on a made-up patient of a few visits, and the
// whole held to the calculators' own rules (unchanged) asked about each visit in turn.
// No backend, no database. MADE-UP PATIENTS ONLY.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ANSWER_NO,
  ART_PLAN,
  CURRENT_REGIMEN,
  PLAN_STOP_ALL,
  REGIMEN_STARTED,
  REPORTED_PAST,
  regimenOnRecord,
} from "../../step-3/currently-on-art.ts";
import type { Answer, PatientFacts, VisitRecord } from "../../step-3/facts.ts";
import {
  CARE_STATUS,
  CHILD_HIV_STATUS,
  DATE_OF_DEATH,
  DECEASED,
  RETURN_DATE,
  asAt,
  deathDate,
  monthsVisit,
  returnDateAt,
  statusAt,
  type Kinds,
} from "../../step-3/shared-rules.ts";
import { START_DATE, startDateAt } from "../../step-4/start-date.ts";
import { activeAt, monthsRow, walk } from "./walk.ts";

const KINDS: Kinds = { clinical: new Set(["return"]), read: null };
const A_REGIMEN = "a-made-up-regimen";
let made = 0;
const answer = (q: { concept: string }, value: string): Answer => ({
  concept: q.concept,
  value,
  obs: String((made += 1)),
});
const visit = (
  on: string,
  answers: Answer[],
  kind = "return",
): VisitRecord => ({
  record: `r-${on}`,
  visit: null,
  kind,
  at: {
    date: {
      year: Number(on.slice(0, 4)),
      month: Number(on.slice(5, 7)),
      day: Number(on.slice(8, 10)),
    },
    minutes: 600,
  },
  place: "the clinic",
  answers,
});
const patient = (
  records: VisitRecord[],
  person: Partial<PatientFacts["person"]> = {},
): PatientFacts => ({
  patient: "made-up",
  person: { sex: "F", born: null, died: null, voided: false, ...person },
  records,
});
const said = (
  d: { year: number; month: number; day: number } | null,
): string =>
  d
    ? `${String(d.year)}-${String(d.month).padStart(2, "0")}-${String(d.day).padStart(2, "0")}`
    : "none";

/** Every row of the walk beside the unchanged rules asked about that visit. */
function heldToTheRules(facts: PatientFacts): void {
  const rows = walk(facts, KINDS);
  const whole = monthsVisit(facts, { year: 9999, month: 12 }, KINDS);
  for (const record of whole?.upTo ?? []) {
    if (!whole) continue;
    const at = asAt(whole, record);
    const row = rows.find((r) => r.record === record.record);
    assert.ok(row);
    assert.equal(said(row.returnDate), said(returnDateAt(at).date));
    assert.equal(said(row.death), said(deathDate(facts, at)?.date ?? null));
    assert.equal(row.regimenOnRecord, regimenOnRecord(at).has);
    const start = startDateAt(at);
    assert.equal(said(row.startDate), said(start.date));
    assert.equal(row.startBy, start.by);
    assert.equal(row.startPlace, start.place);
  }
}

test("a visit with no return date keeps the last clinical visit's, and says which answer", () => {
  const facts = patient([
    visit("2030-01-05", [answer(RETURN_DATE, "2030-02-05")]),
    visit("2030-02-05", []),
    visit("2030-03-05", [answer(RETURN_DATE, "2030-04-02")]),
  ]);
  const rows = walk(facts, KINDS);
  assert.deepEqual(
    rows.map((r) => said(r.returnDate)),
    ["2030-02-05", "2030-02-05", "2030-04-02"],
  );
  assert.equal(rows[1]?.returnDateObs, rows[0]?.returnDateObs);
  heldToTheRules(facts);
});

test("a visit of a kind that is not clinical gives no return date and cannot be the month's visit", () => {
  const facts = patient([
    visit("2030-01-05", [answer(RETURN_DATE, "2030-02-05")]),
    visit("2030-01-20", [answer(RETURN_DATE, "2030-06-01")], "other"),
  ]);
  const rows = walk(facts, KINDS);
  assert.equal(said(rows[1]?.returnDate ?? null), "2030-02-05");
  assert.equal(rows[1]?.clinical, false);
  assert.equal(
    monthsRow(rows, { year: 2030, month: 1 })?.record,
    "r-2030-01-05",
  );
});

test("the regimen: set by one visit, kept by the next, ended by a plan to stop", () => {
  const facts = patient([
    visit("2030-01-05", [answer(CURRENT_REGIMEN, A_REGIMEN)]),
    visit("2030-02-05", []),
    visit("2030-03-05", [
      answer(ART_PLAN, PLAN_STOP_ALL.concept),
      answer(CURRENT_REGIMEN, A_REGIMEN),
    ]),
    visit("2030-04-05", []),
  ]);
  assert.deepEqual(
    walk(facts, KINDS).map((r) => r.regimenOnRecord),
    [true, true, false, false],
  );
  heldToTheRules(facts);
});

test("past treatment answered 'no' settles nothing about the regimen", () => {
  const facts = patient([
    visit("2030-01-05", [answer(REPORTED_PAST, ANSWER_NO.concept)]),
  ]);
  assert.equal(walk(facts, KINDS)[0]?.regimenOnRecord, false);
  assert.equal(walk(facts, KINDS)[0]?.startDate, null);
  heldToTheRules(facts);
});

test("the start date: the visit a regimen was started, and it is not changed afterwards", () => {
  const facts = patient([
    visit("2030-01-05", []),
    visit("2030-02-05", [answer(REGIMEN_STARTED, A_REGIMEN)]),
    visit("2030-03-05", [answer(START_DATE, "2029-12-01")]),
  ]);
  const rows = walk(facts, KINDS);
  assert.deepEqual(
    rows.map((r) => [said(r.startDate), r.startBy]),
    [
      ["none", null],
      ["2030-02-05", 3],
      ["2030-02-05", 3],
    ],
  );
  assert.equal(rows[1]?.startPlace, "the clinic");
  heldToTheRules(facts);
});

test("the start date: not known (1900) until a later visit types one", () => {
  const facts = patient([
    visit("2030-01-05", [answer(CURRENT_REGIMEN, A_REGIMEN)]),
    visit("2030-02-05", [answer(START_DATE, "2028-06-01")]),
    visit("2030-03-05", [answer(START_DATE, "2027-01-01")]),
  ]);
  assert.deepEqual(
    walk(facts, KINDS).map((r) => [said(r.startDate), r.startBy]),
    [
      ["1900-01-01", 4],
      ["2028-06-01", "replaced"],
      ["2028-06-01", "replaced"],
    ],
  );
  heldToTheRules(facts);
});

test("a current regimen first seen long after the last return date gives a start only by rule 6", () => {
  const facts = patient([
    visit("2030-01-05", [answer(RETURN_DATE, "2030-02-05")]),
    visit("2030-09-05", [answer(CURRENT_REGIMEN, A_REGIMEN)]),
  ]);
  assert.equal(walk(facts, KINDS)[1]?.startBy, 6);
  heldToTheRules(facts);
});

test("a death: typed, or the day of a visit that records one; the person's record comes first", () => {
  const records = [
    visit("2030-01-05", []),
    visit("2030-02-05", [answer(CARE_STATUS, DECEASED.concept)]),
    visit("2030-03-05", [answer(DATE_OF_DEATH, "2030-01-30")]),
  ];
  const facts = patient(records);
  assert.deepEqual(
    walk(facts, KINDS).map((r) => said(r.death)),
    ["none", "2030-02-05", "2030-01-30"],
  );
  heldToTheRules(facts);
  const onRecord = patient(records, {
    died: { year: 2030, month: 1, day: 2 },
    dead: true,
  });
  assert.equal(said(walk(onRecord, KINDS)[0]?.death ?? null), "2030-01-02");
  heldToTheRules(onRecord);
  const noDay = patient(records, { dead: true });
  assert.equal(walk(noDay, KINDS)[2]?.death, null);
  heldToTheRules(noDay);
});

test("a record left out whole has a row, carries the state before, and gives nothing on", () => {
  const facts = patient([
    visit("2030-01-05", [answer(CURRENT_REGIMEN, A_REGIMEN)]),
    visit("2030-02-05", [
      answer(CHILD_HIV_STATUS, "a896d2cc-1350-11df-a1f1-0026b9348838"),
      answer(ART_PLAN, PLAN_STOP_ALL.concept),
      answer(RETURN_DATE, "2030-05-05"),
    ]),
    visit("2030-03-05", []),
  ]);
  const rows = walk(facts, KINDS);
  assert.equal(rows[1]?.notRead, true);
  assert.equal(rows[1]?.clinical, false);
  assert.deepEqual(
    rows.map((r) => r.regimenOnRecord),
    [true, true, true],
  );
  assert.equal(rows[2]?.returnDate, null);
  heldToTheRules(facts);
});

test("records are walked oldest first whatever order they are given in", () => {
  const one = visit("2030-01-05", [answer(CURRENT_REGIMEN, A_REGIMEN)]);
  const two = visit("2030-02-05", [answer(ART_PLAN, PLAN_STOP_ALL.concept)]);
  assert.deepEqual(
    walk(patient([two, one]), KINDS).map((r) => r.regimenOnRecord),
    [true, false],
  );
});

test("active at a month's end, from the month's row alone, is the index page's rule", () => {
  const facts = patient([
    visit("2030-01-05", [answer(RETURN_DATE, "2030-02-05")]),
    visit("2030-04-05", []),
    visit("2030-08-05", [answer(DATE_OF_DEATH, "2030-08-20")], "other"),
  ]);
  const rows = walk(facts, KINDS);
  for (let month = 1; month <= 12; month += 1) {
    const m = { year: 2030, month };
    const mv = monthsVisit(facts, m, KINDS);
    const row = monthsRow(rows, m);
    assert.equal(row?.record, mv?.visit.record);
    if (mv && row)
      assert.equal(activeAt(row, m), statusAt(facts, mv, m).active);
  }
});
