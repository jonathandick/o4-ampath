// The checks that are RED on the code as built, each with the reason. The page is the authority: no
// check was loosened and no code changed. branches.test.ts marks each of these as expected to fail
// (the test runner's `todo`), and fails for a red that is not here and for one here that has turned
// green. docs/reports/steps/extraction-step-3.md says what each shows.
import type { Check, Question, Way } from "./ask.ts";

const EVERY_KIND_READ =
  "the kinds of visit handed over say every kind is read (`read: null`), so a record of a kind the summary never reads is read";
const NO_WHOLE_VISIT =
  "the facts of a visit record hold no kind of whole visit, so kind 186 cannot be judged: it is always read and never clinical";
const KIND_34 =
  "kind 34 is on the clinical list the walk is handed, and no list says it is never read";
const NO_1733 =
  "question 1733 has no public identifier and is not read (written down in SHARED_NOT_JUDGED)";
/** These two are about a pair: branches.test.ts. */
export const DAY_BY_TIME =
  "records of one day are taken by the time of day, and not by their kind";
export const BY_LISTING =
  "two records of one minute are left in the order they were handed over, so the same patient can have two answers";

const BOTH: readonly Way[] = ["the calculators", "the walk"];
const RED: readonly {
  patient: string;
  questions: readonly Question[];
  ways: readonly Way[];
  why: string;
}[] = [
  { patient: "kind-5", questions: ["onArt"], ways: BOTH, why: EVERY_KIND_READ },
  { patient: "kind-6", questions: ["start"], ways: BOTH, why: EVERY_KIND_READ },
  {
    patient: "kind-7",
    questions: ["visit", "onArt"],
    ways: ["the walk"],
    why: KIND_34,
  },
  {
    patient: "kind-8",
    questions: ["visit", "onArt"],
    ways: BOTH,
    why: NO_WHOLE_VISIT,
  },
  { patient: "kind-10", questions: ["onArt"], ways: BOTH, why: NO_WHOLE_VISIT },
  { patient: "death-6", questions: ["onArt"], ways: BOTH, why: NO_1733 },
];
export const knownRed = (c: Check): string | undefined =>
  RED.find(
    (r) =>
      r.patient === c.patient &&
      r.questions.includes(c.question) &&
      r.ways.includes(c.way),
  )?.why;
