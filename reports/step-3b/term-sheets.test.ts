// Line 3.2's 22 sentences, each held to a pair of made-up patients one recorded fact apart, run
// through the calculator of step 3 UNCHANGED. No backend is asked.
//
// A pair the calculator does not follow is a finding, and neither the calculator nor the sentence is
// bent to it: its test is marked `todo`, node's own word for a test expected to fail, with the
// reason. Since a `todo` that passes is not noticed, another test holds the list of them exact.
//   node --test reports/step-3b/
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { READS } from "../step-3/currently-on-art.ts";
import { fromRoot, json } from "../step-3/handed.ts";
import * as shared from "../step-3/shared-rules.ts";
import {
  FACTS,
  MONTH,
  PAIRS,
  ask,
  differences,
  judge,
  removals,
} from "./pairs.ts";
import {
  ALL,
  ETL,
  SHEETS,
  inWords,
  misplaced,
  pageOf,
  programsFetched,
} from "./sheets.ts";

const SENTENCES = ALL.flatMap((sheet) =>
  sheet.sentences.map((s) => ({ ...s, sheet })),
);
const UNSAID = ALL.flatMap((sheet) => sheet.unsaid);

// ---- The pairs, one test for each.

for (const pair of PAIRS) {
  const sentence = SENTENCES.find((s) => s.id === pair.sentence);
  const says = sentence
    ? inWords(sentence.sheet, sentence.says)
    : (UNSAID.find((u) => u.id === pair.pair)?.does ?? "");
  test(
    `${pair.pair}${pair.unsaid ? " (no sentence says it)" : ""}: ${says} [${pair.one_fact}]`,
    pair.expected_to_fail
      ? {
          todo: `${pair.expected_to_fail.patient}: ${pair.expected_to_fail.why}`,
        }
      : {},
    () => {
      for (const p of pair.patients) {
        const { answer, sameCount, sameReason } = judge(p);
        assert.ok(
          sameCount,
          `${p.patient}: the sentence says ${p.counted ? "counted" : "not counted"}; the calculator: ${answer.why}`,
        );
        assert.ok(
          sameReason,
          `${p.patient}: the calculator's reason is not the sentence's (${p.reason}): ${answer.why}`,
        );
      }
    },
  );
}
test("the pairs the calculator does not follow are exactly those marked, each in the one patient named", () => {
  const differing = PAIRS.flatMap((pair) =>
    pair.patients
      .filter((p) => {
        const j = judge(p);
        return !j.sameCount || !j.sameReason;
      })
      .map((p) => p.patient),
  );
  assert.deepEqual(
    differing,
    PAIRS.flatMap((p) =>
      p.expected_to_fail ? [p.expected_to_fail.patient] : [],
    ),
  );
});

// ---- The pairs as pairs.

test("the two of a pair are one recorded fact apart", () => {
  for (const { pair, patients } of PAIRS) {
    const found = differences(...patients);
    assert.equal(found.length, 1, `${pair}: ${found.join(" // ")}`);
  }
});
test("the sentence puts the two on opposite sides, but where only the reason can differ", () => {
  for (const { pair, patients, reason_only } of PAIRS) {
    const [a, b] = patients;
    if (reason_only) {
      assert.ok(!a.counted && !b.counted && a.status !== b.status, pair);
    } else assert.ok(a.counted && !b.counted, pair);
  }
});
test("a fact said to make no difference makes none", () => {
  const pairs = PAIRS.filter((p) => p.makes_no_difference);
  assert.ok(pairs.length > 0);
  for (const { patients, makes_no_difference } of pairs)
    for (const p of patients) {
      const without = removals(p).filter((r) => r.fact === makes_no_difference);
      assert.equal(without.length, 1);
      for (const r of without)
        assert.deepEqual(
          [ask(r.patient).counted, ask(r.patient).why],
          [ask(p).counted, ask(p).why],
        );
    }
});

// ---- The sheets.

test("22 sentences, as the design counts them: 4, 10 and 8; each has a pair, and each pair a sentence", () => {
  assert.deepEqual(
    ALL.map((s) => s.sentences.length),
    [4, 10, 8],
  );
  for (const s of SENTENCES)
    assert.ok(
      PAIRS.some((p) => p.pair === s.id && !p.unsaid),
      s.id,
    );
  for (const p of PAIRS)
    assert.ok(
      p.unsaid
        ? UNSAID.some((u) => u.pair === p.pair)
        : SENTENCES.some((s) => s.id === p.sentence),
      p.pair,
    );
});
test("the sentences are the design's own words, but where the sheet gives the design's beside its own", () => {
  const design = readFileSync(
    fromRoot("docs/design/semantic-layer.md"),
    "utf8",
  ).replaceAll("’", "'");
  for (const s of SENTENCES) {
    const words = s.design_says ?? inWords(s.sheet, s.says);
    // Begins with them, no more: after R6 the design's cell goes on with a remark on the code.
    assert.ok(
      design.includes(`| ${s.id} | ${words.replaceAll("’", "'")}`),
      s.id,
    );
  }
});
test("no sheet claims to be confirmed, and one that is our reading says so and asks the owner", () => {
  for (const sheet of ALL) assert.equal(sheet.confirmed, false);
  for (const s of SENTENCES) {
    assert.ok(s.said_by.length > 0, s.id);
    if (s.said_by.includes("reading")) assert.ok(s.for_the_owner, s.id);
    assert.equal(
      s.said_by.includes("ministry"),
      s.ministry.says === "the same",
    );
  }
});
test("a number on a sheet is the calculator's own, and is written nowhere else", () => {
  const constants = shared as unknown as Readonly<Record<string, unknown>>;
  for (const sheet of ALL)
    for (const { constant, stated_by_line_3_2 } of Object.values(sheet.numbers))
      assert.equal(constants[constant], stated_by_line_3_2);
  for (const s of SENTENCES) assert.doesNotMatch(s.says, /\d/, s.id);
});
test("every line of the calculator that a sheet cites is where it says", () => {
  for (const { rule } of [...SENTENCES, ...UNSAID]) {
    assert.ok(rule.length > 0);
    for (const l of rule) assert.equal(misplaced(l.file, l.line, l.has), null);
  }
});
test(
  "every line of AMPATH's programs that a sheet cites is where it says",
  {
    skip: programsFetched()
      ? false
      : "AMPATH's programs are not fetched here: reports/2b.sh or reports/3b.sh --replica fetches them",
  },
  () => {
    for (const { programs } of [...SENTENCES, ...UNSAID])
      for (const l of programs)
        assert.equal(misplaced(`${ETL}${l.file}`, l.line, l.has), null);
  },
);
test("the facts are the dictionary's and the forms' own", () => {
  const { concepts } = json<{
    concepts: Record<
      string,
      { exportConceptId?: number; names: { fullySpecified?: string } }
    >;
  }>("engine/harness/forms-dictionary/ampath-dictionary.json");
  for (const q of FACTS.questions) {
    assert.equal(concepts[q.concept]?.exportConceptId, q.number, q.fact);
    assert.equal(
      concepts[q.concept]?.names.fullySpecified,
      q.dictionary_name,
      q.fact,
    );
    if (!q.form_question) continue;
    const { form, id, label } = q.form_question;
    const asked: unknown[] = [];
    const walk = (node: unknown): void => {
      if (Array.isArray(node)) return node.forEach(walk);
      if (node === null || typeof node !== "object") return;
      const o = node as {
        id?: string;
        label?: string;
        questionOptions?: { concept?: string };
      };
      if (o.id === id && o.questionOptions?.concept === q.concept)
        asked.push(o.label);
      Object.values(node).forEach(walk);
    };
    walk(json<unknown>(`forms/files/${form}.json`));
    assert.ok(asked.includes(label), `${q.fact}: ${form} [${id}]`);
  }
  for (const a of FACTS.answers)
    assert.equal(concepts[a.concept]?.exportConceptId, a.number, a.answer);
});
test("the sheets' facts and the calculator's list of what it reads are the same, transfers and the dispensing record apart", () => {
  const read = new Set(SENTENCES.flatMap((s) => s.reads));
  const named = FACTS.questions
    .filter((q) => read.has(q.fact))
    .map((q) => q.number);
  const calculator = READS.map((r) => r.number);
  const only = (a: number[], b: number[]): number[] =>
    a.filter((x) => !b.includes(x)).sort((x, y) => x - y);
  // 1285 and 1596 say "transferred", which the calculator does not judge.
  assert.deepEqual(only(named, calculator), [1285, 1596]);
  assert.deepEqual(only(calculator, named), []);
});
test("each recorded fact taken away in turn: every one that moves the calculator's answer is one its sheets name", () => {
  const read = new Set([
    ...SENTENCES.flatMap((s) => s.reads),
    "marked dead", // U3
  ]);
  let tried = 0;
  for (const p of PAIRS.flatMap((x) => x.patients))
    for (const r of removals(p)) {
      tried += 1;
      if (ask(r.patient).counted !== ask(p).counted)
        assert.ok(read.has(r.fact), `${r.patient.patient}`);
    }
  assert.ok(tried > 200, String(tried));
});
for (const name of SHEETS)
  test(`the page of ${name} is the sheet's own: reports/3b.sh --pages writes it`, () => {
    assert.equal(
      readFileSync(fromRoot(`docs/reports/moh-731/terms/${name}.md`), "utf8"),
      pageOf(name),
    );
  });
test("the month is the patients file's", () =>
  assert.deepEqual(MONTH, { year: 2030, month: 3 }));
