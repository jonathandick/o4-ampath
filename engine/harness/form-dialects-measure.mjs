#!/usr/bin/env node
/* global process */
// Prints the measure of the experiment in docs/design/one-engine-many-schemas.md, part 5, from the
// files. From engine/:   npm run --silent forms:dialects
// It asks the reader for the O3 dialect by the caller's mark. A reader that knows no mark reads as it
// always did, and the page says so. It ends 0 whenever it could measure: the checks judge, not this.
import { forms } from '../packages/forms/bin/_load.mjs';
import * as d from '../e2e/form-dialects/support/dialects.mjs';
import * as m from '../e2e/form-dialects/support/measure.ts';

const out = [];
const print = (line = '') => out.push(line);
const count = (list) => list.reduce((sum, one) => sum + one.held.length, 0);
const causes = (list) =>
  Object.entries(m.heldByCause(list))
    .map(([cause, n]) => `${cause} ${String(n)}`)
    .join(', ') || 'none';
const unmarked = d.readDemo(forms);
const marked = d.readDemo(forms, 'o3');
const drawing = d.drawings();

print("The five O3 demo forms, read with the caller's mark for the O3 dialect");
print();
const told = marked.filter((one) => one.dialect === 'o3').length;
if (told < marked.length)
  print(`  ${String(told)} of 5 reports say "o3": this reader does not know the mark yet.\n`);
for (const one of marked) print(`  ${one.file}: ${one.state}, ${String(one.held.length)} held`);
print();
print('Every entry held');
for (const one of marked)
  for (const f of one.held) {
    const named = m.saysNotCarried(f) ? 'not carried' : 'NOT NAMED "not carried"';
    print(`  [${named}; ${m.featureOf(f, drawing) ?? 'none of the six'}] ${m.say(one.file, f)}`);
  }
const ampath = d.readAmpath(forms);
const moved = m.judgeUnmoved(d.readJson('../ampath-findings.json'), d.keep(ampath));
print();
print("AMPATH's findings that moved");
for (const one of moved) print(`  ${one}`);
if (moved.length === 0) print('  none');

const met = (wrong) => (wrong.length === 0 ? 'met' : 'NOT met');
const open = marked.filter(m.isOpen).length;
const states = d.statesOf(ampath);
print();
print('The measure');
print(
  `  With no mark, the same dictionary: ${String(unmarked.filter(m.isOpen).length)} of 5 would open whole; ${String(count(unmarked))} entries held (${causes(unmarked)})`,
);
print(`  Would open whole: ${String(open)} of 5. Predicted 3: ${met(m.judgeOpen(marked))}`);
print(
  `  Entries held: ${String(count(marked))} (${causes(marked)}). Predicted 12 or fewer in the cookbook, 2 in the mental health form, none elsewhere: ${met(m.judgeHeld(marked))}`,
);
print(`  Each named "not carried": ${met(m.judgeNamed(marked))}`);
print(
  `  Each the widget, the content switcher or intents: ${met(m.judgeFeatures(marked, drawing))}`,
);
print(
  `  AMPATH's census: ${states.join(', ')}. Predicted ${m.PREDICTED.ampath.join(', ')}: ${states.join() === m.PREDICTED.ampath.join() ? 'met' : 'NOT met'}`,
);
print(`  AMPATH's findings that moved: ${String(moved.length)}. Predicted 0: ${met(moved)}`);
process.stdout.write(`${out.join('\n')}\n`);
