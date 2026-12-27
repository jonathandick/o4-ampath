// The project owner's two rules of 27 Dec 2026 on several records in one day
// (docs/reports/moh-731/currently-on-art.md, "The order of records within a day"), asked of the
// calculators and of the walk. branches.test.ts holds that two runs agree; here, WHICH answer they
// give. No backend, no database. MADE-UP PATIENTS ONLY.
import assert from "node:assert/strict";
import { test } from "node:test";
import { WAYS, ask, factsOf, type Answers, type Way } from "./ask.ts";
import { PATIENTS, type MadeUp } from "./patients.ts";

const MARCH = "2030-03";
const patient = (id: string): MadeUp => {
  const one = PATIENTS.find((p) => p.id === id);
  assert.ok(one);
  return one;
};
const answers = (one: MadeUp, way: Way): Answers =>
  ask(factsOf(one, way), way, MARCH);

for (const way of WAYS) {
  test(`rule 1, by ${way}: a record that is not clinical counts towards the clinic visit of its day, whatever the hour`, () => {
    for (const id of ["day-3", "day-4"])
      assert.deepEqual(
        answers(patient(id), way),
        { visit: "2030-03-05", onArt: "true", start: "1900-01-01" },
        id,
      );
  });

  test(`rule 1, by ${way}: it does not count towards a visit of the day before`, () => {
    const one = patient("day-3");
    const [visit, other] = one.records;
    assert.ok(visit && other);
    const nextDay = { ...other, at: "2030-03-06 08:00" };
    const got = answers({ ...one, records: [visit, nextDay] }, way);
    assert.equal(got.onArt, "false");
  });

  test(`rule 2, by ${way}: of two clinic visits of one day the later by the clock stands, whichever was saved first`, () => {
    // day-2 and day-5: "Stop all" at 09:00, a regimen at 15:00; day-5 saved the later one first.
    for (const id of ["day-2", "day-5"])
      assert.equal(answers(patient(id), way).onArt, "true", id);
  });

  test(`rule 2, by ${way}: at the same clock time the higher record number stands`, () => {
    const one = patient("minute-2");
    const [before, stop, regimen] = one.records;
    assert.ok(before && stop && regimen);
    assert.equal(answers(one, way).onArt, "true"); // the regimen saved later
    const swapped = { ...one, records: [before, regimen, stop] };
    assert.equal(answers(swapped, way).onArt, "false"); // "Stop all" saved later
  });

  test(`rule 2, by ${way}: record 10 was saved later than record 9`, () => {
    const facts = factsOf(patient("minute-2"), way);
    const numbered = (numbers: readonly string[]) => ({
      ...facts,
      records: facts.records.map((r, n) => ({
        ...r,
        record: numbers[n] ?? "",
      })),
    });
    assert.equal(ask(numbered(["1", "9", "10"]), way, MARCH).onArt, "true");
    assert.equal(ask(numbered(["1", "10", "9"]), way, MARCH).onArt, "false");
  });
}
