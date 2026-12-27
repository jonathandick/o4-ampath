// What the definition pages say must be true of each made-up patient of patients.ts, held to the
// calculators and to the walk, both as built. A red check is a finding: it is marked `todo` with the
// reason (red.ts) and never loosened. No backend, no database. MADE-UP PATIENTS ONLY.
//   reports/measure/branches.sh
import assert from "node:assert/strict";
import { test } from "node:test";
import { WAYS, ask, checksOf, factsOf, type Answers } from "./ask.ts";
import { PATIENTS, type MadeUp } from "./patients.ts";
import { BY_LISTING, DAY_BY_TIME, knownRed } from "./red.ts";

const WORDS = {
  visit: "the month's visit",
  onArt: "counted on line 3.2",
  start: "line 3.1's start date",
};
const checks = PATIENTS.flatMap(checksOf);
for (const c of checks) {
  const why = knownRed(c);
  test(
    `${c.patient}, ${c.when}: ${WORDS[c.question]} is ${c.page}, by ${c.way} (${c.page === c.got ? "" : `got ${c.got}; `}${PATIENTS.find((p) => p.id === c.patient)?.page ?? ""})`,
    why === undefined ? {} : { todo: why },
    () => {
      assert.equal(c.got, c.page);
    },
  );
}

const patient = (id: string): MadeUp => {
  const one = PATIENTS.find((p) => p.id === id);
  assert.ok(one);
  return one;
};
const pair = (way: (typeof WAYS)[number]): [Answers, Answers] => [
  ask(factsOf(patient("day-3"), way), way, "2030-03"),
  ask(factsOf(patient("day-4"), way), way, "2030-03"),
];
for (const way of WAYS)
  test(
    `day-3 and day-4 have the same answer by ${way}: two records of one day are ordered by their kind, so the time of day decides nothing`,
    { todo: DAY_BY_TIME },
    () => {
      const [afternoon, morning] = pair(way);
      assert.deepEqual(afternoon, morning);
    },
  );

// Not a page's sentence but the calculators' own word: reports/step-3/facts.ts says a patient's
// records are given "in any order".
const listed = (way: (typeof WAYS)[number]): [Answers, Answers] => {
  const { records } = patient("minute-2");
  return [
    ask(factsOf(patient("minute-2"), way), way, "2030-03"),
    ask(
      factsOf(patient("minute-2"), way, records.toReversed()),
      way,
      "2030-03",
    ),
  ];
};
for (const way of WAYS)
  test(
    `minute-2 has the same answer by ${way} in whatever order its records are handed over`,
    way === "the calculators" ? { todo: BY_LISTING } : {},
    () => {
      const [one, other] = listed(way);
      assert.deepEqual(one, other);
    },
  );

test("every check marked red is still red: a mark on a green one must be taken off", () => {
  assert.deepEqual(
    checks
      .filter((c) => knownRed(c) !== undefined && c.got === c.page)
      .map((c) => `${c.patient}, ${c.question}, ${c.way}`),
    [],
  );
  for (const way of WAYS) assert.notDeepEqual(...pair(way));
  assert.notDeepEqual(...listed("the calculators"));
});
test("every patient has a name of its own, a branch, and something the pages say of it", () => {
  assert.equal(new Set(PATIENTS.map((p) => p.id)).size, PATIENTS.length);
  for (const p of PATIENTS)
    assert.ok(checksOf(p).length > 0 && p.page && p.differs);
});
