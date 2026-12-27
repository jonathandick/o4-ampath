// A holder: an entry that has a label and questions and nothing else (docs/forms/nested-groups-
// finding.md, at the top of the repository, section 3, and section 5, the checks sitting, item 4).
// The page's ruling: its questions are asked in the place it stands in and are saved with no group
// above them, it saves nothing and takes no answer, and the form's report says that it was read.
// Written from that page; the engine's code was not read. Everyone and every answer is made up.
//
// Whether the screen draws a holder's label as a heading is the project owner's to say (section 6,
// question 2). Nothing here asks either way.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import {
  dictionary,
  formText,
  forms,
  marks,
  numberQuestion,
  read,
  repoRoot,
  type Finding,
  type FormModel,
  type FormReport,
} from '../support/forms.js';
import { ENC } from '../support/s6.js';
import {
  FP_GROUP,
  TB_PROPHY_GROUP,
  fill7,
  groupOf,
  planned7,
  seven,
  statesOf,
  wordsOf,
  type Json,
} from '../support/s7.js';
import { TELECARE, writtenIn } from '../support/nested.js';

const LABEL = 'Made-up heading';
const INSIDE: Json[] = [
  numberQuestion('b'),
  groupOf('plain', 'Made-up group', FP_GROUP, [numberQuestion('c')]),
  groupOf('rows', 'Made-up rows', TB_PROPHY_GROUP, [numberQuestion('d')], 'repeating'),
];
/** The three inside a holder, between two questions of the section. */
const HOLDER = seven([
  numberQuestion('a'),
  { label: LABEL, questions: INSIDE },
  numberQuestion('e'),
]);
/** The same questions written directly in the section: how a holder must be read. */
const DIRECT = seven([numberQuestion('a'), ...INSIDE, numberQuestion('e')]);
const GIVEN = { a: 20, b: 30, c: 40, 'd#0': 50, 'd#1': 51, e: 60 };

function openedHolder(): { model: FormModel; report: FormReport } {
  const { model, report } = read(HOLDER);
  expect(report.held, 'the form does not open').toEqual([]);
  if (!model) throw new Error('the reader gives no model');
  return { model, report };
}
/** The findings of a report that say a holder was read, and name it by its label. */
const saysHolder = (report: FormReport, label: string): Finding[] =>
  report.reported.filter((f) => /holder/i.test(f.what) && wordsOf(f).includes(label));

describe('an entry that has only a label and questions', () => {
  test(
    'holder-asked: the form opens, and the questions inside are asked in the place it stands in, a group and rows among them',
    marks('holder-asked'),
    () => {
      const w = fill7(openedHolder().model, [ENC, GIVEN]);
      const asked = w.state.questions.filter((x) => x.address in GIVEN);
      expect(asked.map((x) => [x.address, x.shown, x.enterable, x.value])).toEqual(
        Object.entries(GIVEN).map(([address, value]) => [address, true, true, value]),
      );
      expect(statesOf(w, '').filter((x) => x.value !== null || x.refused.length > 0)).toEqual([]);
    },
  );
  test(
    'holder-saved: the plan is the one of the same questions written directly in the section: no group above them, and nothing for the holder',
    marks('holder-saved'),
    () => {
      const direct = read(DIRECT).model;
      if (!direct) throw new Error('the form without a holder has no model');
      const plan = planned7(fill7(openedHolder().model, [ENC, GIVEN]));
      expect(plan.observations).toEqual(planned7(fill7(direct, [ENC, GIVEN])).observations);
      expect(plan.observations.map((o) => o.question)).toEqual(['a', 'b', 'plain', 'rows', 'rows', 'e']); // prettier-ignore
    },
  );
  test(
    'holder-required: a required question inside it holds Save while it is empty, as any other does',
    marks('holder-required'),
    () => {
      const must = { ...numberQuestion('b'), required: 'true' };
      const { model, report } = read(seven([{ label: LABEL, questions: [must] }]));
      expect(report.held).toEqual([]);
      if (!model) throw new Error('the reader gives no model');
      const refused = statesOf(fill7(model, [ENC]), 'b').map((x) => x.refused.map((r) => r.kind));
      expect(refused).toEqual([['required']]);
    },
  );
  test(
    'holder-report: the report says that a holder was read, and names it; a form with none says nothing of one',
    marks('holder-report'),
    () => {
      expect(saysHolder(openedHolder().report, LABEL)).toHaveLength(1);
      expect(read(DIRECT).report.reported.filter((f) => /holder/i.test(f.what))).toEqual([]);
    },
  );
  test(
    'holder-telecare: telecare v1.4, corrected: each of its three holders is read and said, none of them holds the form, and the questions in them are asked in the form’s order',
    marks('holder-telecare'),
    () => {
      const engine = forms as unknown as {
        readCorrected(
          text: string,
          dictionary: unknown,
          list: unknown,
        ): { model: FormModel | null; report: FormReport };
      };
      const list = JSON.parse(
        readFileSync(path.join(repoRoot, 'harness/forms/site-corrections.json'), 'utf8'),
      ) as unknown;
      const { model, report } = engine.readCorrected(formText(TELECARE), dictionary, list);
      const holders = [
        'Reproductive and Breastfeeding History',
        'Child Breastfeeding History',
        'Next appointment',
      ];
      for (const label of holders) expect(saysHolder(report, label), label).toHaveLength(1);
      // Of an entry with no id the reader says H2 today: a kind that is not on its list.
      expect(report.held.filter((f) => f.where.question === '')).toEqual([]);
      if (!model) throw new Error('the reader gives no model');
      const asked = fill7(model, [{}]).state.questions.map((x) => x.id);
      const written = writtenIn(TELECARE).map((x) => x.id);
      expect(asked.filter((id) => written.includes(id))).toEqual(written);
    },
  );
});
