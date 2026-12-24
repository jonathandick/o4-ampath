// "Prescribe drug" and the other buttons that open a panel of the chart, at the core
// (specs/o4-forms-s8-amendment.md, S8-Pa and S8-Pe; the design note, section 22,
// Q15: the closed list). What the button does is the screen's. Written from those alone; the engine's
// code was not read.
import { describe, expect, test } from 'vitest';
import { marks, numberQuestion } from '../support/forms.js';
import { findingsWith, from21, opened, question, seven, without } from '../support/s7.js';

const LAUNCHER = 'drugsWorkspaceLauncher';
describe('S8-Pa, S8-Pe: what the report says of a button', () => {
  /** v2.1's own button, but for the panel it names. */
  const naming = (workspaceName: string): ReturnType<typeof opened> => {
    const q = without(from21(LAUNCHER), 'hide');
    const questionOptions = { ...(q['questionOptions'] as object), workspaceName };
    return opened(seven([{ ...q, questionOptions }, numberQuestion('q1')]));
  };
  test(
    's8-Pa-report: a button for the order basket, a drug or a test is not reported as not acted on; one for any other panel is, once, and its form opens',
    marks('s8-Pa-report'),
    () => {
      for (const name of ['appointments-form-workspace', 'patient-attachments', 'no-such-panel']) {
        const { model, report } = naming(name);
        expect(question(model, LAUNCHER), name).toMatchObject({ save: 'notSaved' });
        const found = findingsWith(report.reported, 'P3', LAUNCHER);
        expect(
          found.filter((f) => f.what.includes('read and not acted on')),
          name,
        ).toHaveLength(1);
      }
      for (const name of ['order-basket', 'add-drug-order', 'add-lab-order']) {
        const { model, report } = naming(name);
        expect(question(model, LAUNCHER), name).toMatchObject({ save: 'notSaved' });
        expect(JSON.stringify(report), name).not.toContain('not acted on');
      }
    },
  );
});
