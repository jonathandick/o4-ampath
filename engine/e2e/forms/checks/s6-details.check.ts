// A person's detail at the core (specs/o4-forms-s6-amendment.md, S6-Pa to S6-Pg, K8, as mended in
// part 0a: a cleared detail removes nothing; the design note, section 20, item
// 4). Written by session 6D from those two alone; the engine's code was not read. Pending until
// item 4 is built. The form is `s6-slice` with FOUR's three questions of the person added.
//
// Not here: what the panel does with the server (S6-Ph, S6-Pi, S6-Pk, S6-Pl), which is the
// screen's; the data layer's half is in e2e/forms-backend/checks/s6-details.check.ts.
import { describe, expect, test } from 'vitest';
import { allQuestions, marks, type FormModel } from '../support/forms.js';
import {
  CLINIC_TYPE,
  ENC,
  MALARIA,
  MOTHER,
  NAME_TYPE,
  OTHER_PLACE,
  PLACE,
  RELATIONSHIP_TYPE,
  choice,
  editOf,
  edited,
  engine,
  fill,
  fourJson,
  held6,
  openForm,
  planned6,
  rawIn,
  sliceWith,
  type Answers,
  type Details,
  type Held6,
  type Json,
  type PlannedDetail,
} from '../support/s6.js';

const IDS = ['healthCenter', 'supporterName', 'supporterRela'];
const form = (change?: (copy: Json) => void): FormModel =>
  openForm('the slice with the person’s details', sliceWith(IDS, change));
const FATHER = choice(fourJson, 'supporterRela', 'Father');

/** What the person's record held when the form was opened, and the answers it starts with. */
const SHOWN: Details = {
  [NAME_TYPE]: 'Synthetic Supporter',
  [RELATIONSHIP_TYPE]: MOTHER,
  [CLINIC_TYPE]: PLACE,
};
const START: Answers = {
  ...ENC,
  pulse: 80,
  primaryDiagnosis: MALARIA,
  supporterName: 'Synthetic Supporter',
  supporterRela: MOTHER,
  healthCenter: PLACE,
};
const details = (sets: Answers[], shown = SHOWN, model = form()): PlannedDetail[] | undefined =>
  planned6(fill(model, sets), { details: shown }).details;

describe('a person’s detail, on a new form', () => {
  test('s6-K8-model: a text, one of the form’s answers, and a place', marks('s6-K8-model'), () => {
    const byId = new Map(allQuestions(form()).map((x) => [x.id, x]));
    const said = IDS.map((id) => {
      const x = byId.get(id);
      return [x?.save, x?.valueType, x?.settings['attributeType']];
    });
    expect(said).toEqual([
      ['personAttribute', 'coded', CLINIC_TYPE],
      ['personAttribute', 'text', NAME_TYPE],
      ['personAttribute', 'coded', RELATIONSHIP_TYPE],
    ]);
  });

  test(
    's6-Pb-plan: none touched: none planned, and none among the observations',
    marks('s6-Pb-plan'),
    () => {
      const plan = planned6(fill(form(), [START]), { details: SHOWN });
      expect('details' in plan).toBe(false);
      expect(plan.observations.map((o) => o.question)).toEqual(['pulse']);
    },
  );

  test(
    's6-Pc-plan: the name changed and a place where there was none: those two only',
    marks('s6-Pc-plan'),
    () => {
      const shown = { [NAME_TYPE]: 'Synthetic Supporter', [RELATIONSHIP_TYPE]: MOTHER };
      const sets = [
        { ...START, healthCenter: null },
        { supporterName: 'Another Name', healthCenter: OTHER_PLACE },
      ];
      const found = details(sets, shown);
      expect(found).toHaveLength(2);
      expect(found).toEqual(
        expect.arrayContaining([
          { question: 'supporterName', attributeType: NAME_TYPE, value: 'Another Name' },
          { question: 'healthCenter', attributeType: CLINIC_TYPE, value: OTHER_PLACE },
        ]),
      );
      expect(details([START, { supporterRela: FATHER }])).toEqual([
        { question: 'supporterRela', attributeType: RELATIONSHIP_TYPE, value: FATHER },
      ]);
    },
  );

  test('s6-Pc-back: changed and put back as it was: none planned', marks('s6-Pc-back'), () => {
    const plan = details([
      START,
      { supporterName: 'Another Name' },
      { supporterName: 'Synthetic Supporter' },
    ]);
    expect(plan).toBeUndefined();
    // The same sets, stopped before the last, do plan it: the check can tell.
    expect(details([START, { supporterName: 'Another Name' }])).toHaveLength(1);
  });

  test(
    's6-Pf-plan: a cleared detail plans nothing: it is not removed, and not sent empty',
    marks('s6-Pf-plan'),
    () => {
      expect(details([START, { supporterName: null }])).toBeUndefined();
      expect(details([START, { supporterName: '' }])).toBeUndefined();
      const both = details([START, { supporterName: null, healthCenter: OTHER_PLACE }]);
      expect(both).toEqual([
        { question: 'healthCenter', attributeType: CLINIC_TYPE, value: OTHER_PLACE },
      ]);
    },
  );

  test(
    's6-Pg: hidden by its rule, or on a page that does not apply: left as it is',
    marks('s6-Pg'),
    () => {
      const byRule = form((f) => {
        (rawIn(f, 'supporterName') as Json)['hide'] = { hideWhenExpression: 'pulse > 100' };
      });
      const onPage = openForm(
        'the details on a page of their own',
        sliceWith([], (f) => {
          (f['pages'] as Json[]).push({
            label: 'The patient (made up)',
            hide: { hideWhenExpression: 'pulse > 100' },
            sections: [
              {
                label: 'Details',
                questions: IDS.map((id) => structuredClone(rawIn(fourJson, id))),
              },
            ],
          });
        }),
      );
      for (const model of [byRule, onPage]) {
        const named = [START, { supporterName: 'Another Name' }];
        expect(details(named, SHOWN, model)).toHaveLength(1);
        expect(details([...named, { pulse: 120 }], SHOWN, model)).toBeUndefined();
        expect(details([START, { pulse: 120 }], SHOWN, model)).toBeUndefined();
      }
    },
  );
});

describe('a person’s detail, in an edit', () => {
  const saved = (): Held6 => held6(planned6(fill(form(), [START]), { details: SHOWN }));
  /** The panel lays the record's values of today over the visit's answers. */
  const TODAY: Answers = {
    supporterName: 'Synthetic Supporter',
    supporterRela: MOTHER,
    healthCenter: PLACE,
  };
  const open = (...sets: Answers[]): ReturnType<typeof editOf> =>
    editOf(form(), saved(), [TODAY, ...sets], { details: SHOWN });

  test(
    's6-Pd: nothing changed: nothing planned, though the record has details',
    marks('s6-Pd'),
    () => {
      expect(open().result).toEqual({ nothingChanged: true });
    },
  );

  test(
    's6-Pe-plan: the name alone: the detail, and nothing of the encounter',
    marks('s6-Pe-plan'),
    () => {
      const edit = edited(open({ supporterName: 'Another Name' }));
      expect(edit.details).toEqual([
        { question: 'supporterName', attributeType: NAME_TYPE, value: 'Another Name' },
      ]);
      expect([edit.void, edit.replace, edit.add]).toEqual([[], [], []]);
      expect(edit.encounter ?? {}).toEqual({});
      expect('diagnoses' in edit || 'orders' in edit).toBe(false);
    },
  );

  test(
    's6-Pf-edit: the name cleared, and nothing else: nothing changed',
    marks('s6-Pf-edit'),
    () => {
      expect(open({ supporterName: null }).result).toEqual({ nothingChanged: true });
    },
  );

  test(
    's6-4-answer-alone: an answer changed and no detail: the plan has no details',
    marks('s6-4-answer-alone'),
    () => {
      const edit = edited(open({ pulse: 90 }));
      expect(edit.replace).toHaveLength(1);
      expect('details' in edit).toBe(false);
    },
  );

  test(
    's6-4-read-answers: a detail is not read from the encounter',
    marks('s6-4-read-answers'),
    () => {
      const answers = engine.readAnswers(form(), saved());
      for (const id of IDS) expect(answers[id] ?? null, id).toBeNull();
      expect(answers['pulse']).toBe(80);
    },
  );
});
