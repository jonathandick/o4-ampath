// What sprint 8 left owed, on the Docker backend (the design note, section 22c;
// fault s8 F011a of harness/planted-bugs.md): the answers the server lists for a concept, as the data
// layer gives them (section 21, S7-Kd: "in the server's order, by their names"). Written from those
// and from the test data; the expected answers are read by the check's own requests. The concepts it
// makes, to have one answer retired, are made up and removed.
import { expect, test } from 'vitest';
import { conceptAnswers, listOf, withRetiredAnswer } from '../../forms/support/s9-backend.js';
import { marks } from '../../forms/support/forms.js';
import { recorded } from '../../forms/support/requests.js';
import { okOf } from '../../forms/support/s6-backend.js';

/** "CURRENT VISIT TYPE", "CIVIL STATUS": coded, of the test data for v2.1, with five answers and more. */
const VISIT_TYPE = 'a89ff9a6-1350-11df-a1f1-0026b9348838';
const CIVIL_STATUS = 'a899a9f2-1350-11df-a1f1-0026b9348838';
/** Pulse: a number, so the server lists no answers for it. */
const PULSE = 'a8a65f12-1350-11df-a1f1-0026b9348838';

test(
  's8-Kd-answers: the answers the server lists for a concept are given each by id and name, in the server’s order; two concepts asked for together each have their own; a number has none; nothing is written',
  marks('s8-Kd-answers'),
  async () => {
    const r = await recorded(() => conceptAnswers([VISIT_TYPE, CIVIL_STATUS, PULSE]));
    const { answers } = okOf(r.value);
    for (const [concept, atLeast] of [
      [VISIT_TYPE, 5],
      [CIVIL_STATUS, 8],
    ] as const) {
      const listed = await listOf(concept);
      expect(listed.length, concept).toBeGreaterThanOrEqual(atLeast);
      expect(listed.every((a) => a.label !== '')).toBe(true);
      expect(answers[concept], concept).toEqual(listed);
    }
    expect(answers[PULSE]).toEqual([]);
    expect(r.writes).toEqual([]);
  },
);

// The server leaves a retired answer out of its own list, so this holds what the nurse is offered,
// whichever of the two leaves it out.
test(
  's8-Kd-retired: an answer whose concept has been retired is not given; it was before, and the others still are',
  marks('s8-Kd-retired'),
  () =>
    withRetiredAnswer(async ({ concept, before, kept, retired }) => {
      expect([...before].sort()).toEqual([...kept, retired].sort());
      const { answers } = okOf(await conceptAnswers([concept]));
      expect(answers[concept]?.map((a) => a.concept)).toEqual(before.filter((a) => a !== retired));
    }),
);
