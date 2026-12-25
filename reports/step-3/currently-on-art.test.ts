// The page's own made-up patients (docs/reports/moh-731/currently-on-art.md, part 5), in the
// page's own month, March 2030, and the page's and the index's other stated cases. Facts are
// written here by hand from the page's words; no backend is asked. The page is the authority:
// where the rule as built says otherwise the test is RED and stays red until the rule is mended
// (checks/README.md: "a check that is red is red"). docs/reports/steps/patients-i-to-n.md names
// each red test and its cause.
//   node --test reports/step-3/
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  ANSWER_NO,
  ART_PLAN,
  CURRENT_REGIMEN,
  PLAN_NOT_ON_ARVS,
  PLAN_STOP_ALL,
  READS,
  REGIMEN_STARTED,
  REPORTED_CURRENT,
  REPORTED_PAST,
  currentlyOnArt,
} from "./currently-on-art.ts";
import type {
  Answer,
  CalendarDate,
  Cell,
  PatientFacts,
  VisitRecord,
} from "./facts.ts";
import {
  ACTIVE_DAYS_LATE,
  DATE_OF_DEATH,
  RETURN_DATE,
  sayDay,
  type Kinds,
} from "./shared-rules.ts";

const MARCH_2030 = { year: 2030, month: 3 };
const CLINICAL = "a-clinical-kind";
const OTHER = "a-kind-that-is-not-clinical";
const KINDS: Kinds = { clinical: new Set([CLINICAL]), read: null };
const REGIMEN = "some-regimen";
const CONTINUE = "plan-continue";
const RESTART = "plan-restart";
const START = "plan-start";
/** "None" as an answer: the concept the ART plan calls "Not on ARVs" (1107). */
const NONE = PLAN_NOT_ON_ARVS.concept;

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
  more: { at?: string; kind?: string } = {},
) => {
  const [h, m] = (more.at ?? "00:00").split(":").map(Number) as [
    number,
    number,
  ];
  return {
    record: `record-${String(++made)}`,
    visit: `visit-${String(made)}`,
    kind: more.kind ?? CLINICAL,
    at: { date: day(on), minutes: h * 60 + m },
    place: "a-place",
    answers,
  } satisfies VisitRecord;
};
const patient = (
  records: VisitRecord[],
  person: Partial<PatientFacts["person"]> = {},
): PatientFacts => ({
  patient: "made-up",
  person: {
    sex: "F",
    born: day("1990-07-04"),
    died: null,
    voided: false,
    ...person,
  },
  records,
});
const plan = (value: string) => answer(ART_PLAN.concept, value);
const current = () => answer(CURRENT_REGIMEN.concept, REGIMEN);
const returns = (on: string) => answer(RETURN_DATE.concept, on);
const march = (facts: PatientFacts) => currentlyOnArt(facts, MARCH_2030, KINDS);

// ---- The page's fourteen, as its part 5 words them.
const PAGE_PATIENTS: Record<string, PatientFacts> = {
  A: patient([
    record("2030-02-10", [plan(CONTINUE), current(), returns("2030-03-01")]),
  ]),
  B: patient([
    record("2030-02-10", [plan(CONTINUE), current(), returns("2030-02-28")]),
  ]),
  C: patient([record("2030-01-30", [current()], { at: "10:00" })], {
    sex: "M",
    born: day("1985-03-19"),
  }),
  D: patient([record("2030-01-28", [current()], { at: "10:00" })], {
    sex: "M",
    born: day("1985-03-19"),
  }),
  E: patient(
    [
      record("2030-03-10", [
        plan(PLAN_STOP_ALL.concept),
        current(),
        returns("2030-04-10"),
      ]),
    ],
    { born: day("1994-11-23") },
  ),
  F: patient(
    [
      record("2030-01-15", [
        plan(PLAN_STOP_ALL.concept),
        current(),
        returns("2030-03-12"),
      ]),
      record("2030-03-12", [plan(RESTART), returns("2030-04-12")]),
    ],
    { sex: "M", born: day("1982-05-12") },
  ),
  G: patient(
    [record("2030-03-01", [plan(CONTINUE), current(), returns("2030-03-29")])],
    { sex: "M", born: day("1973-09-30"), died: day("2030-03-15") },
  ),
  H: patient(
    [
      record("2030-03-05", [
        answer(REPORTED_PAST.concept, REGIMEN),
        returns("2030-04-02"),
      ]),
    ],
    { born: day("1999-02-08") },
  ),
  I: patient(
    [
      record("2030-01-08", [plan(CONTINUE), current(), returns("2030-02-05")]),
      record("2030-03-10", [plan(CONTINUE), current()]),
    ],
    { born: day("1988-06-14") },
  ),
  J: patient(
    [record("2030-03-04", [plan(CONTINUE), current(), returns("2030-04-01")])],
    { born: day("2020-04-01") },
  ),
  K: patient(
    [record("2030-03-06", [plan(CONTINUE), current(), returns("2030-04-03")])],
    { sex: "M", born: day("2025-03-31") },
  ),
  L: patient(
    [
      record("2030-03-12", [
        plan(START),
        answer(REGIMEN_STARTED.concept, REGIMEN),
        returns("2030-03-26"),
      ]),
    ],
    { born: day("2015-03-31") },
  ),
  M: patient(
    [record("2030-03-18", [plan(CONTINUE), current(), returns("2030-04-15")])],
    { sex: "M", born: day("2010-04-01") },
  ),
  N: patient([record("2030-01-29", [current()], { at: "10:00" })], {
    sex: "M",
    born: day("2006-11-05"),
  }),
};

const file = JSON.parse(
  readFileSync(
    new URL(
      "../../docs/reports/moh-731/currently-on-art.patients.json",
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

test("the patients file has the fourteen this test words, each of the same sex and birthday", () => {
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
/** "F, 5-9", as the patients file words a cell. */
const cellOf = (words: string | null): Cell | null => {
  const [sex, ageBand] = (words ?? "").split(", ");
  return ageBand && (sex === "F" || sex === "M") ? { ageBand, sex } : null;
};
for (const stated of file.patients)
  test(`the page's patient ${stated.patient}: ${stated.counted ? "counted" : "not counted"} (${stated.why})`, () => {
    const facts = PAGE_PATIENTS[stated.patient];
    assert.ok(facts);
    const got = march(facts);
    assert.equal(got.counted, stated.counted, got.why);
    assert.deepEqual(got.cell, cellOf(stated.cells));
    assert.ok(got.evidence.length > 0 && got.why.length > 0);
  });

test("the reasons say what the page says", () => {
  const why = (p: string) => march(PAGE_PATIENTS[p] as PatientFacts).why;
  assert.match(
    why("A"),
    /is 30 whole days after the return date \(1 Mar 2030\); 30 or fewer is active/,
  );
  assert.match(
    why("B"),
    /is 31 whole days after the return date \(28 Feb 2030\); more than 30 is a defaulter/,
  );
  assert.match(
    why("C"),
    /29 whole days after the visit's date plus 30 days \(1 Mar 2030 at 10:00/,
  );
  assert.match(
    why("D"),
    /31 whole days after the visit's date plus 30 days \(27 Feb 2030 at 10:00/,
  );
  assert.match(
    why("E"),
    /^Last seen 10 Mar 2030\. Active: the month's end \(31 Mar 2030\) is before the return date \(10 Apr 2030\); the patient is not yet due back\. No regimen on record: the ART plan at this visit is/,
  );
  assert.match(
    why("F"),
    /Active.*this visit answers no regimen question, and before it the ART plan at the visit of 15 Jan 2030/,
  );
  assert.match(
    why("G"),
    /Active.*death recorded on 15 Mar 2030.*counts only from the next month/,
  );
  assert.match(
    why("H"),
    /"patient-reported past treatment" was answered at this visit/,
  );
});

test("every fact in the evidence names its visit record, or the person record", () => {
  for (const facts of Object.values(PAGE_PATIENTS))
    for (const e of march(facts).evidence)
      assert.ok(
        e.from === "the person's record"
          ? e.record === null
          : e.record !== null,
      );
  const e = march(PAGE_PATIENTS["E"] as PatientFacts).evidence;
  assert.ok(e.some((x) => x.what === "ART plan" && x.obs !== null));
  assert.ok(
    e.some((x) => /set aside/.test(x.what)),
    "the regimen answer the plan overrides is shown",
  );
});

// ---- The index page's own cases, and the page's other sentences.
test("the index: seen at 10:00 on 29 Jan with no return date is 30 whole days late, and active", () => {
  const got = march(
    patient([record("2030-01-29", [current()], { at: "10:00" })]),
  );
  assert.equal(got.counted, true);
  assert.match(got.why, /30 whole days after/);
});
test("the days late are written once", () =>
  assert.equal(ACTIVE_DAYS_LATE, 30));
test("died before the first day of the month: not counted; on the first day: still counted", () => {
  const one = [record("2030-02-20", [current(), returns("2030-03-20")])];
  assert.equal(march(patient(one, { died: day("2030-02-28") })).counted, false);
  assert.match(
    march(patient(one, { died: day("2030-02-28") })).why,
    /Died on 28 Feb 2030, before the month/,
  );
  assert.equal(march(patient(one, { died: day("2030-03-01") })).counted, true);
});
test('a "date of death" answer stands where the person record has none', () => {
  const got = march(
    patient([
      record("2030-02-20", [
        current(),
        returns("2030-03-20"),
        answer(DATE_OF_DEATH.concept, "2030-02-21"),
      ]),
    ]),
  );
  assert.equal(got.counted, false);
});
test("over 90 days late is lost to follow-up", () => {
  const got = march(
    patient([record("2029-11-01", [current(), returns("2029-12-01")])]),
  );
  assert.equal(got.counted, false);
  assert.match(got.why, /lost to follow-up/);
});
test('"Not on ARVs" means no regimen; a later regimen answer puts one back', () => {
  const off = record("2030-02-01", [
    plan(PLAN_NOT_ON_ARVS.concept),
    current(),
    returns("2030-03-01"),
  ]);
  assert.equal(march(patient([off])).counted, false);
  const back = record("2030-03-02", [
    plan(RESTART),
    answer(REGIMEN_STARTED.concept, REGIMEN),
    returns("2030-04-02"),
  ]);
  assert.equal(march(patient([off, back])).counted, true);
});
test("a regimen once recorded stays until a visit stops it", () => {
  const first = record("2029-12-01", [
    answer(REPORTED_CURRENT.concept, REGIMEN),
    returns("2030-01-01"),
  ]);
  const later = record("2030-03-03", [plan(CONTINUE), returns("2030-04-03")]);
  const got = march(patient([first, later]));
  assert.equal(got.counted, true);
  assert.ok(got.evidence.some((e) => e.from === "an earlier visit record"));
});
test('past treatment answered "No" is no regimen', () => {
  const got = march(
    patient([
      record("2030-03-05", [
        answer(REPORTED_PAST.concept, ANSWER_NO.concept),
        returns("2030-04-02"),
      ]),
    ]),
  );
  assert.equal(got.counted, false);
});
test('the page, step 5: past treatment with "No" among several answers is set aside', () => {
  const got = march(
    patient([
      record("2030-03-05", [
        answer(REPORTED_PAST.concept, REGIMEN),
        answer(REPORTED_PAST.concept, ANSWER_NO.concept),
        returns("2030-04-02"),
      ]),
    ]),
  );
  assert.equal(got.counted, false, got.why);
});
test('the page: a regimen question answered "None" leaves no regimen from that visit on', () => {
  const had = record("2030-02-01", [current(), returns("2030-03-01")]);
  const none = record("2030-03-05", [
    answer(CURRENT_REGIMEN.concept, NONE),
    returns("2030-04-02"),
  ]);
  const got = march(patient([had, none]));
  assert.equal(got.counted, false, got.why);
});
test("the month's visit is the last CLINICAL one; a later record of another kind is not seen", () => {
  const clinical = record("2030-03-01", [
    plan(PLAN_STOP_ALL.concept),
    returns("2030-04-01"),
  ]);
  const other = record("2030-03-20", [current()], { kind: OTHER });
  assert.equal(march(patient([clinical, other])).counted, false);
  assert.equal(
    march(patient([other])).why,
    "No clinical visit on or before the month's end.",
  );
});
test("a visit after the month is not the month's visit", () => {
  const feb = record("2030-02-10", [current(), returns("2030-03-10")]);
  const april = record("2030-04-01", [
    plan(PLAN_STOP_ALL.concept),
    returns("2030-05-01"),
  ]);
  assert.equal(march(patient([feb, april])).counted, true);
});
test("the index: a visit with no return date keeps the last one a clinical visit gave, passed or not", () => {
  const early = record("2030-01-05", [current(), returns("2030-03-15")]);
  const kept = march(patient([early, record("2030-02-01", [])]));
  assert.match(kept.why, /the return date \(15 Mar 2030\)/);
  const passed = march(
    patient([
      record("2029-12-05", [current(), returns("2030-01-15")]),
      record("2030-03-10", []),
    ]),
  );
  assert.equal(passed.counted, false, passed.why);
  assert.match(passed.why, /the return date \(15 Jan 2030\)/);
});
test("the fourteen cells: seven bands by age at the month end, for F and for M", () => {
  const one = (born: string, sex: string) =>
    march(
      patient([record("2030-03-01", [current(), returns("2030-04-01")])], {
        born: day(born),
        sex,
      }),
    ).cell;
  assert.deepEqual(one("2029-04-01", "M"), { ageBand: "under 1", sex: "M" });
  assert.deepEqual(one("2029-03-31", "M"), { ageBand: "1-4", sex: "M" });
  assert.deepEqual(one("2025-04-01", "F"), { ageBand: "1-4", sex: "F" });
  assert.deepEqual(one("2025-03-31", "F"), { ageBand: "5-9", sex: "F" });
  assert.deepEqual(one("2020-03-31", "F"), { ageBand: "10-14", sex: "F" });
  assert.deepEqual(one("2015-03-31", "F"), { ageBand: "15-19", sex: "F" });
  assert.deepEqual(one("2010-03-31", "M"), { ageBand: "20-24", sex: "M" });
  assert.deepEqual(one("2005-04-01", "M"), { ageBand: "20-24", sex: "M" });
  assert.deepEqual(one("2005-03-31", "M"), {
    ageBand: "25 and over",
    sex: "M",
  });
});
test("sex neither F nor M: counted, in no cell, and the reason says so", () => {
  const got = march(
    patient([record("2030-03-01", [current(), returns("2030-04-01")])], {
      sex: "O",
    }),
  );
  assert.equal(got.counted, true);
  assert.equal(got.cell, null);
  assert.match(got.why, /in no cell/);
});
test("a voided person is left out", () => {
  const got = march(
    patient([record("2030-03-01", [current(), returns("2030-04-01")])], {
      voided: true,
    }),
  );
  assert.equal(got.counted, false);
});
test("the rule reads no concept it does not declare: an undeclared answer moves nothing", () => {
  const declared = new Set<string>(READS.map((r) => r.concept));
  for (const facts of Object.values(PAGE_PATIENTS)) {
    const noisy: PatientFacts = {
      ...facts,
      records: facts.records.map((r) => ({
        ...r,
        answers: [...r.answers, answer("undeclared", "x")],
      })),
    };
    assert.equal(march(noisy).counted, march(facts).counted);
    for (const e of march(facts).evidence)
      assert.ok(e.concept === null || declared.has(e.concept));
  }
});
