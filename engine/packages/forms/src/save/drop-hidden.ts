// The dropping of hidden answers, in one place (the design note, section 14,
// point 2). `workOut` does not remember: whoever holds the answers between changes passes them
// through this after every change, so that a hidden question's answer is emptied and does not
// come back when the question shows again. The plan uses it too: a hidden answer is never saved.
import type { Value } from '../rules/evaluate.js';
import type { FormState } from '../state/work-out.js';

/** The answers, without any at an address the state shows hidden. Neither argument is changed. */
export function dropHidden(
  answers: Readonly<Record<string, Value>>,
  state: FormState,
): Record<string, Value> {
  // A question a rule has disabled and emptied is dropped as a hidden one is (table of part 2, Q7).
  const hidden = new Set(
    state.questions.filter((each) => !each.shown || each.emptied).map((each) => each.address),
  );
  return Object.fromEntries(Object.entries(answers).filter(([address]) => !hidden.has(address)));
}
