// The sentences of the index page (docs/reports/moh-731/index.md) and of line 3.2's page that no
// made-up patient of either page turns on, brought into the rules in step 4: a death known from a
// visit, the records left out whatever their kind, and the regimens the program does not know.
// Written by the builder of the rules, from the pages' words. No backend is asked.
//   node --test reports/step-3/
import assert from "node:assert/strict";
import { test } from "node:test";
import { CURRENT_REGIMEN, currentlyOnArt } from "./currently-on-art.ts";
import type { Answer, PatientFacts, VisitRecord } from "./facts.ts";
import {
  CARE_STATUS,
  CAUSE_OF_DEATH,
  CHILD_HIV_STATUS,
  DATE_OF_DEATH,
  DEATH_REPORTED_BY,
  DECEASED,
  RETURN_DATE,
  TB_OUTCOME,
  type Kinds,
} from "./shared-rules.ts";

const KINDS: Kinds = { clinical: new Set(["clinical"]), read: null };
let made = 0;
const answer = (concept: string, value: string): Answer => ({
  concept,
  value,
  obs: `obs-${String(++made)}`,
});
const seen = (
  month: number,
  day: number,
  answers: Answer[],
  kind = "clinical",
): VisitRecord => ({
  record: `record-${String(++made)}`,
  visit: null,
  kind,
  at: { date: { year: 2030, month, day }, minutes: 0 },
  place: null,
  answers,
});
const march = (
  records: VisitRecord[],
  person: Partial<PatientFacts["person"]> = {},
  regimens?: Parameters<typeof currentlyOnArt>[3],
) =>
  currentlyOnArt(
    {
      patient: "made-up",
      person: {
        sex: "F",
        born: { year: 1990, month: 7, day: 4 },
        died: null,
        voided: false,
        ...person,
      },
      records,
    },
    { year: 2030, month: 3 },
    KINDS,
    regimens,
  );
/** On treatment and not late at the end of March, so that only the rule tried can take them out. */
const well = () => [
  answer(CURRENT_REGIMEN.concept, "some-regimen"),
  answer(RETURN_DATE.concept, "2030-04-10"),
];

test("the date of a visit that records a death stands where nothing else gives one", () => {
  const death = [
    answer(DEATH_REPORTED_BY.concept, "a relative"),
    answer(CAUSE_OF_DEATH.concept, "any cause"),
    answer(CARE_STATUS.concept, DECEASED.concept),
    answer(TB_OUTCOME.concept, DECEASED.concept),
  ];
  for (const said of death) {
    // The record that gives it need not be clinical; it must not be after the month's visit.
    const got = march([seen(2, 10, [said], "other"), seen(2, 11, well())]);
    assert.equal(got.counted, false, got.why);
    assert.match(got.why, /Died on 10 Feb 2030/);
    assert.equal(
      march([seen(2, 10, well()), seen(2, 11, [said], "other")]).counted,
      true,
    );
  }
  assert.equal(
    march([
      seen(2, 10, [answer(CARE_STATUS.concept, "in care")], "other"),
      seen(2, 11, well()),
    ]).counted,
    true,
  );
});
test("a visit records a death only where no earlier record has given a date", () => {
  const got = march([
    seen(2, 1, [answer(DATE_OF_DEATH.concept, "2030-03-02")], "other"),
    seen(2, 10, [...well(), answer(CARE_STATUS.concept, DECEASED.concept)]),
  ]);
  assert.equal(got.counted, true, got.why);
  assert.match(got.why, /death recorded on 2 Mar 2030/);
});
test("a person's record that says dead and gives no day: no date of death, and the rest is not looked at", () => {
  const records = [
    seen(2, 10, [...well(), answer(DATE_OF_DEATH.concept, "2030-02-10")]),
  ];
  assert.equal(march(records).counted, false);
  assert.equal(march(records, { dead: true }).counted, true);
});
test("a record is left out whole for a child's HIV status, or a care status, on the page's list", () => {
  const before = seen(2, 10, well());
  for (const [question, value] of [
    [CHILD_HIV_STATUS.concept, "a896d2cc-1350-11df-a1f1-0026b9348838"],
    [CARE_STATUS.concept, "636b7246-51f7-4985-9430-431b09d39bea"],
  ] as const) {
    const got = march([
      before,
      seen(3, 10, [...well(), answer(question, value)]),
    ]);
    assert.match(got.why, /^Last seen 10 Feb 2030/);
    assert.ok(got.evidence.some((e) => /left out whole/.test(e.what)));
  }
  const positive = answer(CHILD_HIV_STATUS.concept, "positive");
  assert.match(
    march([before, seen(3, 10, [...well(), positive])]).why,
    /^Last seen 10 Mar 2030/,
  );
});
test("a regimen the program does not know is none; one with no public number is taken as one, and says so", () => {
  const regimens = {
    known: new Set(["known"]),
    notKnown: new Set(["not-known"]),
  };
  const got = (value: string) =>
    march(
      [
        seen(3, 10, [
          answer(CURRENT_REGIMEN.concept, value),
          answer(RETURN_DATE.concept, "2030-04-10"),
        ]),
      ],
      {},
      regimens,
    );
  assert.equal(got("known").counted, true);
  assert.equal(got("not-known").counted, false);
  assert.match(got("not-known").why, /not a regimen AMPATH's program knows/);
  assert.equal(got("no-number").counted, true);
  assert.ok(
    got("no-number").evidence.some((e) => /no public number/.test(e.value)),
  );
});
