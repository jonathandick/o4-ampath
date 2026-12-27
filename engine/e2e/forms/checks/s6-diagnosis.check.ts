// Diagnoses at the core (specs/o4-forms-s6-amendment.md, S6-Da to S6-Dn, K1 to K5, as mended in
// part 0a; the design note, section 20, items 1 and 2). Written by session 6D
// from those two alone; the engine's code was not read. No backend here.
//
// The first two groups are item 1's, which is built, on `s6-slice`: they must pass as written.
// The rest is item 2's, on e2e/forms/pending.json. Not checked: item 1's refusal of an edit
// (DIAGNOSIS_EDIT_NOT_BUILT), since item 2 takes it away.
import { describe, expect, test } from 'vitest';
import { formFiles, marks, readFile, read } from '../support/forms.js';
import { allQuestions } from '../support/forms.js';
import { wronglyHeld } from '../support/holds.js';
import { BOY_OF_5, triage } from '../support/state.js';
import { CASE_DAY, afterSave, heldFrom, hold, planned, save } from '../support/save.js';
import {
  ANAEMIA,
  ENC,
  HYPERTENSION,
  MALARIA,
  PULSE,
  SEVERE_MALARIA,
  changed,
  differencesOf,
  editOf,
  edited,
  engine,
  fill,
  fourJson,
  fourModel,
  held6,
  heldDiagnosis,
  inShort,
  openForm,
  planOf,
  planned6,
  rawIn,
  sliceJson,
  sliceModel,
  stopsOf,
  type Answers,
  type Edit6,
  type Held6,
  type Json,
  type Plan6,
} from '../support/s6.js';

const FILLED: Answers = { ...ENC, pulse: 80, primaryDiagnosis: MALARIA };
const PATH = 'o4-forms-primaryDiagnosis';
const slicePlan = (): Plan6 => planned6(fill(sliceModel(), [FILLED]));

describe('item 1, built: one diagnosis read and planned', () => {
  test(
    's6-1-model: a diagnosis question, its rank and its kind of answer',
    marks('s6-1-model'),
    () => {
      const x = allQuestions(sliceModel()).find((one) => one.id === 'primaryDiagnosis');
      expect([x?.save, x?.settings['rank'], x?.valueType]).toEqual(['diagnosis', 2, 'coded']);
      const searched = openForm(
        'the slice drawn as ui-select-extended',
        changed(sliceJson, (f) => {
          const o = rawIn(f, 'primaryDiagnosis').questionOptions as Json;
          o['rendering'] = 'ui-select-extended';
        }),
      );
      const y = allQuestions(searched).find((one) => one.id === 'primaryDiagnosis');
      expect([y?.save, y?.valueType]).toEqual(['diagnosis', 'coded']);
    },
  );

  test(
    's6-1-plan: the worked example, exactly, and not among the observations',
    marks('s6-1-plan'),
    () => {
      const plan = slicePlan();
      expect(plan.diagnoses).toEqual([
        {
          question: 'primaryDiagnosis',
          path: PATH,
          concept: MALARIA,
          rank: 2,
          certainty: 'CONFIRMED',
        },
      ]);
      expect(engine.DIAGNOSIS_CERTAINTY).toBe('CONFIRMED');
      expect(plan.observations.map((o) => [o.path, o.concept, o.value])).toEqual([
        ['o4-forms-pulse', PULSE, 80],
      ]);
    },
  );

  test(
    's6-1-rank-as-written: the rank is the form’s, whatever it is (Q7)',
    marks('s6-1-rank-as-written'),
    () => {
      for (const rank of [1, 2, 3]) {
        const model = openForm(
          `rank ${String(rank)}`,
          changed(sliceJson, (f) => {
            (rawIn(f, 'primaryDiagnosis').questionOptions as Json)['rank'] = rank;
          }),
        );
        const plan = planned6(fill(model, [FILLED]));
        expect(plan.diagnoses?.map((d) => d.rank)).toEqual([rank]);
      }
    },
  );

  const optional = (extra: Json = {}): ReturnType<typeof openForm> =>
    openForm(
      'the slice, its diagnosis not required',
      changed(sliceJson, (f) => {
        const x = rawIn(f, 'primaryDiagnosis') as Json;
        delete x['required'];
        Object.assign(x, extra);
      }),
    );

  test(
    's6-1-empty: an empty one that is not required plans nothing, and the plan has no such key',
    marks('s6-1-empty'),
    () => {
      const plan = planned6(fill(optional(), [{ ...ENC, pulse: 80 }]));
      expect('diagnoses' in plan).toBe(false);
    },
  );

  test('s6-Dl-new: one hidden by its rule after an answer is not sent', marks('s6-Dl-new'), () => {
    const model = optional({ hide: { hideWhenExpression: 'pulse > 100' } });
    const shown = planned6(fill(model, [FILLED]));
    expect(shown.diagnoses?.map((d) => d.concept)).toEqual([MALARIA]);
    const hidden = planned6(fill(model, [FILLED, { pulse: 120 }]));
    expect('diagnoses' in hidden).toBe(false);
    expect(hidden.observations).toHaveLength(1);
  });

  test(
    's6-1-no-rank: a diagnosis with no rank stops the save, in these words',
    marks('s6-1-no-rank'),
    () => {
      const model = openForm(
        'the slice with no rank',
        changed(sliceJson, (f) => {
          delete (rawIn(f, 'primaryDiagnosis').questionOptions as Json)['rank'];
        }),
      );
      expect(stopsOf(planOf(fill(model, [FILLED])))).toContainEqual(
        expect.objectContaining({
          kind: 'notBuilt',
          message: 'primaryDiagnosis: the diagnosis has no rank, and the server takes none without',
        }),
      );
    },
  );

  test(
    's6-De-core: a required one left empty is refused at the question',
    marks('s6-De-core'),
    () => {
      const w = fill(sliceModel(), [{ ...ENC, pulse: 80 }]);
      const x = w.state.questions.find((one) => one.id === 'primaryDiagnosis');
      expect(x?.refused.map((r) => r.kind)).toEqual(['required']);
      const stops = stopsOf(planOf(w));
      expect(stops.map((s) => s.question)).toEqual(['primaryDiagnosis']);
    },
  );

  test(
    's6-1-absent: triage, with no diagnosis, plans and compares as before',
    marks('s6-1-absent'),
    () => {
      const enc = { encDate: CASE_DAY, encLocation: 'loc', encProvider: 'prov' };
      const held = hold('1', afterSave('1', []), enc);
      const plan = planned(
        save.planSave(
          triage,
          held.state,
          held.answers,
          { patient: 'p', form: 'f', providerRole: 'r' },
          { day: CASE_DAY, instant: `${CASE_DAY}T09:00:00.000Z` },
        ),
      );
      for (const key of ['diagnoses', 'orders', 'orderTests', 'details'])
        expect(key in plan, key).toBe(false);
      expect(save.compareSaved(plan, heldFrom(plan))).toEqual({ same: true });
      expect(BOY_OF_5.sex).toBe('M');
    },
  );
});

describe('item 1, built: what is held compared with what was planned', () => {
  const compared = (
    change: (held: Held6) => void,
  ): { plan: Plan6; found: string[]; held: Held6 } => {
    const plan = slicePlan();
    const held = held6(plan);
    change(held);
    return { plan, held, found: differencesOf(plan, held).map(inShort).sort() };
  };
  const first = (held: Held6): NonNullable<Held6['diagnoses']>[number] => {
    const d = held.diagnoses?.[0];
    if (!d) throw new Error('nothing held');
    return d;
  };

  test('s6-1-compare-same: the one held as planned is the same', marks('s6-1-compare-same'), () => {
    expect(compared(() => undefined).found).toEqual([]);
  });

  test('s6-Dg-no-concept: a diagnosis of nothing is not "saved"', marks('s6-Dg-no-concept'), () => {
    const { found } = compared((held) => {
      first(held).concept = null;
    });
    expect(found).toEqual(['diagnosis:noConcept', 'diagnosis:plannedNotHeld']);
  });

  test('s6-Dg-too-few: one too few is not "saved"', marks('s6-Dg-too-few'), () => {
    const gone = compared((held) => {
      delete held.diagnoses;
    });
    expect(gone.found).toEqual(['diagnosis:plannedNotHeld']);
    expect(differencesOf(gone.plan, gone.held)[0]).toMatchObject({ path: PATH, concept: MALARIA });
    expect(
      compared((held) => {
        held.diagnoses = [];
      }).found,
    ).toEqual(['diagnosis:plannedNotHeld']);
  });

  test(
    's6-Dg-rank: a wrong rank, or another certainty, is not "saved"',
    marks('s6-Dg-rank'),
    () => {
      const rank = compared((held) => {
        first(held).rank = 1;
      });
      expect(rank.found).toEqual(['diagnosis:otherRank']);
      expect(differencesOf(rank.plan, rank.held)[0]).toMatchObject({ planned: '2', held: '1' });
      expect(
        compared((held) => {
          first(held).certainty = 'PROVISIONAL';
        }).found,
      ).toEqual(['diagnosis:otherCertainty']);
    },
  );

  test(
    's6-1-compare-other: another diagnosis, a second one, and the same one twice',
    marks('s6-1-compare-other'),
    () => {
      expect(
        compared((held) => {
          first(held).concept = ANAEMIA;
        }).found,
      ).toEqual(['diagnosis:heldNotPlanned', 'diagnosis:plannedNotHeld']);
      const second = compared((held) => {
        held.diagnoses?.push({ ...first(held), uuid: 'second', concept: ANAEMIA });
      });
      expect(second.found).toEqual(['diagnosis:heldNotPlanned']);
      expect(differencesOf(second.plan, second.held)[0]).toMatchObject({ uuid: 'second' });
      expect(
        compared((held) => {
          held.diagnoses?.push({ ...first(held), uuid: 'twice' });
        }).found,
      ).toEqual(['diagnosis:heldNotPlanned']);
    },
  );

  test(
    's6-1-compare-path: the same diagnosis at another path is not this question’s',
    marks('s6-1-compare-path'),
    () => {
      expect(
        compared((held) => {
          first(held).path = 'o4-forms-another';
        }).found,
      ).toEqual(['diagnosis:heldNotPlanned', 'diagnosis:plannedNotHeld']);
    },
  );

  test('s6-Dk-compare: one made elsewhere is no difference, ever', marks('s6-Dk-compare'), () => {
    for (const namespace of [null, 'another-form'])
      for (const concept of [HYPERTENSION, MALARIA, null])
        expect(
          compared((held) => {
            held.diagnoses?.unshift({
              ...first(held),
              uuid: 'elsewhere',
              namespace,
              concept,
              rank: 1,
            });
          }).found,
          `${String(namespace)}, ${String(concept)}`,
        ).toEqual([]);
    // And it does not stand in for the form's own.
    expect(
      compared((held) => {
        first(held).namespace = null;
      }).found,
    ).toEqual(['diagnosis:plannedNotHeld']);
  });

  test(
    's6-1-describe: each difference has a sentence that begins "a diagnosis"',
    marks('s6-1-describe'),
    () => {
      const changes: ((held: Held6) => void)[] = [
        (held) => (first(held).concept = null),
        (held) => (first(held).rank = 1),
        (held) => (first(held).certainty = 'PROVISIONAL'),
        (held) => (first(held).concept = ANAEMIA),
      ];
      let seen = 0;
      for (const change of changes) {
        const { plan, held } = compared(change);
        for (const d of differencesOf(plan, held)) {
          expect(engine.describeDifference(d)).toMatch(/^a diagnosis /);
          seen += 1;
        }
      }
      expect(seen).toBe(6);
    },
  );

  test(
    's6-Wc-diagnosis: the look after no answer compares the diagnosis too',
    marks('s6-Wc-diagnosis'),
    () => {
      const plan = slicePlan();
      const held = held6(plan);
      expect(engine.lookFor(plan, [held]).outcome).toBe('foundSame');
      const without = held6(plan);
      delete without.diagnoses;
      expect(engine.lookFor(plan, [without]).outcome).toBe('foundOther');
    },
  );
});

// ---- Item 2, named.

/** The slice with one more diagnosis question, a list (as v1.4's second is: no `dataSource`). */
const listForm = (extra: Json = {}, more: Json[] = []): ReturnType<typeof openForm> =>
  openForm(
    'the slice with a list of diagnoses',
    changed(sliceJson, (f) => {
      const page = (f['pages'] as { sections: { questions: Json[] }[] }[])[0];
      const list = structuredClone(rawIn(fourJson, 'secondaryDiagnosisId')) as Json;
      page?.sections[1]?.questions.push({ ...list, ...extra }, ...more);
    }),
  );
const LIST = 'secondaryDiagnosisId';

describe('item 2: K1 to K5, how a list of diagnoses is read', () => {
  test(
    's6-K1-same: the list named twice is read and not held; FOUR opens',
    marks('s6-K1-same'),
    () => {
      expect(read(fourJson).report.held).toEqual([]);
    },
  );

  test(
    's6-K1-different: two different lists: held under H9 with both names',
    marks('s6-K1-different'),
    () => {
      const { report } = read(
        changed(fourJson, (f) => {
          const o = rawIn(f, 'finalDiagnosisId').questionOptions as { datasource: Json };
          o.datasource['name'] = 'problems';
        }),
      );
      const found = report.held.filter((f) => f.where.question === 'finalDiagnosisId');
      expect(found.map((f) => f.cause)).toEqual(['H9']);
      expect(found[0]?.what).toMatch(/diagnoses/);
      expect(found[0]?.what).toMatch(/problems/);
    },
  );

  test(
    's6-K3-model: a repeating diagnosis is a list of concepts, with no questions inside',
    marks('s6-K3-model'),
    () => {
      const x = allQuestions(listForm()).find((one) => one.id === LIST);
      expect([x?.kind, x?.save, x?.valueType, x?.questions, x?.settings['rank']]).toEqual([
        'repeating',
        'diagnosis',
        'codedList',
        [],
        3,
      ]);
    },
  );

  test(
    's6-K2-diagnosis: in a rule it is the list of what was chosen; empty is the empty list',
    marks('s6-K2-diagnosis'),
    () => {
      const model = listForm({}, [
        {
          label: 'Malaria test done (made up)',
          type: 'obs',
          id: 'follow',
          questionOptions: { rendering: 'number', concept: PULSE },
          hide: { hideWhenExpression: `!arrayContains(${LIST}, '${MALARIA}')` },
        },
        {
          label: 'No other diagnosis (made up)',
          type: 'obs',
          id: 'none',
          questionOptions: { rendering: 'number', concept: PULSE },
          hide: { hideWhenExpression: `!isEmpty(${LIST})` },
        },
      ]);
      const shown = (list: string[] | null): string[] =>
        fill(model, [{ ...FILLED, [LIST]: list }])
          .state.questions.filter((x) => x.shown && ['follow', 'none'].includes(x.id))
          .map((x) => x.id);
      expect(shown(null)).toEqual(['none']);
      expect(shown([])).toEqual(['none']);
      expect(shown([ANAEMIA])).toEqual([]);
      expect(shown([ANAEMIA, MALARIA])).toEqual(['follow']);
      const said = fill(model, [FILLED]).state.rules.map((r) => r.outcome);
      expect(said).not.toContain('cannotBeSaid');
    },
  );

  test(
    's6-K5-min: `min` adds nothing; `required` refuses an empty list',
    marks('s6-K5-min'),
    () => {
      const refusals = (extra: Json, list: string[] | null): string[] =>
        fill(listForm(extra), [{ ...FILLED, [LIST]: list }])
          .state.questions.filter((x) => x.id === LIST)
          .flatMap((x) => x.refused.map((r) => r.kind));
      const o = rawIn(fourJson, LIST).questionOptions;
      const min = { questionOptions: { ...o, min: '1' } };
      expect(refusals(min, null)).toEqual([]);
      expect(refusals(min, [])).toEqual([]);
      expect(refusals({ required: 'true' }, null)).toEqual(['required']);
      expect(refusals({ required: 'true' }, [])).toEqual(['required']);
      expect(refusals({ required: 'true' }, [MALARIA])).toEqual([]);
    },
  );
});

const TWO: Answers = {
  ...ENC,
  pulse: 80,
  finalDiagnosisId: [MALARIA],
  secondaryDiagnosisId: [ANAEMIA],
};
const FIRST = 'o4-forms-finalDiagnosisId';
const SECOND = 'o4-forms-secondaryDiagnosisId';

describe('item 2: a new form', () => {
  test('s6-Df-plan: FOUR’s two questions, ranks 2 and 3', marks('s6-Df-plan'), () => {
    const plan = planned6(fill(fourModel(), [TWO]));
    expect(plan.diagnoses).toEqual([
      {
        question: 'finalDiagnosisId',
        path: FIRST,
        concept: MALARIA,
        rank: 2,
        certainty: 'CONFIRMED',
      },
      { question: LIST, path: SECOND, concept: ANAEMIA, rank: 3, certainty: 'CONFIRMED' },
    ]);
    expect(plan.observations.map((o) => o.question)).toEqual(['pulse']);
    expect(engine.compareSaved(plan, held6(plan))).toEqual({ same: true });
  });

  test(
    's6-Db-order: several in one question: one path, in the order chosen',
    marks('s6-Db-order'),
    () => {
      const chosen = [HYPERTENSION, MALARIA, ANAEMIA];
      const plan = planned6(fill(listForm(), [{ ...FILLED, [LIST]: chosen }]));
      const list = plan.diagnoses?.filter((d) => d.question === LIST) ?? [];
      expect(list.map((d) => d.concept)).toEqual(chosen);
      expect(new Set(list.map((d) => d.path))).toEqual(new Set([SECOND]));
      expect(engine.compareSaved(plan, held6(plan))).toEqual({ same: true });
    },
  );

  test(
    's6-Dm: the same diagnosis in two questions gives two, each with its own path',
    marks('s6-Dm'),
    () => {
      const plan = planned6(fill(fourModel(), [{ ...TWO, secondaryDiagnosisId: [MALARIA] }]));
      expect(plan.diagnoses?.map((d) => [d.path, d.concept, d.rank])).toEqual([
        [FIRST, MALARIA, 2],
        [SECOND, MALARIA, 3],
      ]);
      const held = held6(plan);
      expect(engine.compareSaved(plan, held)).toEqual({ same: true });
      held.diagnoses?.pop();
      expect(differencesOf(plan, held).map(inShort)).toEqual(['diagnosis:plannedNotHeld']);
    },
  );
});

describe('item 2: an edit', () => {
  const saved = (): Held6 => held6(planned6(fill(fourModel(), [TWO])));
  const uuidAt = (held: Held6, path: string): string =>
    held.diagnoses?.find((d) => d.path === path)?.uuid ?? 'none held';
  const editOfFour = (held: Held6, set: Answers): Edit6 => edited(editOf(fourModel(), held, [set]));

  test(
    's6-2-read-answers: each question is given its own diagnoses back',
    marks('s6-2-read-answers'),
    () => {
      const held = saved();
      expect(engine.readAnswers(fourModel(), held)).toMatchObject({
        finalDiagnosisId: [MALARIA],
        secondaryDiagnosisId: [ANAEMIA],
      });
      const one = held6(slicePlan());
      expect(engine.readAnswers(sliceModel(), one)).toMatchObject({ primaryDiagnosis: MALARIA });
    },
  );

  test(
    's6-Dh-plan: the pulse changed: neither diagnosis is in the plan, rank 3 included (K4)',
    marks('s6-Dh-plan'),
    () => {
      const edit = editOfFour(saved(), { pulse: 90 });
      expect('diagnoses' in edit).toBe(false);
      expect(edit.replace).toHaveLength(1);
    },
  );

  test(
    's6-Dh-nothing: opened and saved with no change: nothing changed',
    marks('s6-Dh-nothing'),
    () => {
      expect(editOf(fourModel(), saved(), []).result).toEqual({ nothingChanged: true });
    },
  );

  test(
    's6-Di-plan: Malaria replaced: one struck out by its identity and one added',
    marks('s6-Di-plan'),
    () => {
      const held = saved();
      const edit = editOfFour(held, { finalDiagnosisId: [SEVERE_MALARIA] });
      expect(edit.diagnoses).toEqual({
        void: [{ uuid: uuidAt(held, FIRST), path: FIRST, concept: MALARIA }],
        add: [
          {
            question: 'finalDiagnosisId',
            path: FIRST,
            concept: SEVERE_MALARIA,
            rank: 2,
            certainty: 'CONFIRMED',
          },
        ],
      });
      expect([edit.void, edit.replace, edit.add]).toEqual([[], [], []]);
    },
  );

  test(
    's6-Di-single: the same where the question takes one diagnosis',
    marks('s6-Di-single'),
    () => {
      const held = held6(slicePlan());
      const edit = edited(editOf(sliceModel(), held, [{ primaryDiagnosis: SEVERE_MALARIA }]));
      expect(edit.diagnoses?.void).toEqual([
        { uuid: uuidAt(held, PATH), path: PATH, concept: MALARIA },
      ]);
      expect(edit.diagnoses?.add.map((d) => [d.concept, d.rank])).toEqual([[SEVERE_MALARIA, 2]]);
    },
  );

  test('s6-Dj-plan: Anaemia removed: struck out; Malaria in no list', marks('s6-Dj-plan'), () => {
    const held = saved();
    const edit = editOfFour(held, { secondaryDiagnosisId: null });
    expect(edit.diagnoses).toEqual({
      void: [{ uuid: uuidAt(held, SECOND), path: SECOND, concept: ANAEMIA }],
      add: [],
    });
  });

  test(
    's6-Dk-plan: one made elsewhere is in no question and in no list, whatever is edited',
    marks('s6-Dk-plan'),
    () => {
      const held = saved();
      for (const [n, concept] of [HYPERTENSION, MALARIA].entries())
        held.diagnoses?.push({
          ...heldDiagnosis({ question: '', path: '', concept, rank: 1, certainty: 'CONFIRMED' }),
          uuid: `elsewhere-${String(n)}`,
          namespace: null,
          path: null,
        });
      expect(engine.readAnswers(fourModel(), held)).toMatchObject({
        finalDiagnosisId: [MALARIA],
        secondaryDiagnosisId: [ANAEMIA],
      });
      for (const set of [
        { pulse: 90 },
        { finalDiagnosisId: [SEVERE_MALARIA], secondaryDiagnosisId: null },
        { secondaryDiagnosisId: [ANAEMIA, HYPERTENSION] },
      ]) {
        const edit = editOfFour(held, set);
        expect(JSON.stringify(edit)).not.toContain('elsewhere');
      }
      // The form's own Hypertension is still added: the one made elsewhere is not the form's.
      const more = editOfFour(held, { secondaryDiagnosisId: [ANAEMIA, HYPERTENSION] });
      expect(more.diagnoses?.add.map((d) => d.concept)).toEqual([HYPERTENSION]);
      expect(more.diagnoses?.void).toEqual([]);
    },
  );

  test(
    's6-Dl-edit: a question hidden by its rule in an edit: its diagnosis is struck out',
    marks('s6-Dl-edit'),
    () => {
      const model = openForm(
        'the slice, its diagnosis hidden above a pulse of 100',
        changed(sliceJson, (f) => {
          const x = rawIn(f, 'primaryDiagnosis') as Json;
          x['hide'] = { hideWhenExpression: 'pulse > 100' };
        }),
      );
      const held = held6(planned6(fill(model, [FILLED])));
      const edit = edited(editOf(model, held, [{ pulse: 120 }]));
      expect(edit.diagnoses).toEqual({
        void: [{ uuid: uuidAt(held, PATH), path: PATH, concept: MALARIA }],
        add: [],
      });
    },
  );
});

// ---- S6-Dn, the census. The forms open on `main` at d4f9f87, before K1, by file.

const OPEN_BEFORE = [
  'poc breast and cervical cancer screening form v1.0.json',
  'poc cancer screening form v1.1.json',
  'poc cardex form v1.0.json',
  'poc consent form v1.2.json',
  'poc continuation form v1.0.json',
  'poc critical assessment form v1.0.json',
  'poc death reporting form v1.0.json',
  'poc enhanced adherence encounter form v1.1.json',
  'poc home visit form v1.2.json',
  'poc interfacility referral form v1.1.json',
  'poc lab order encounter form v1.3.json',
  'poc maternal and perinatal death notification form v1.0.json',
  'poc maternity admission form 1.1.json',
  'poc maternity admission form v1.0.json',
  'poc maternity admission form v1.2.json',
  'poc maternity delivery form v1.0.json',
  'poc maternity labour and delivery form v1.0.json',
  'poc mental health review form v1.1.json',
  'poc mental health screening form v1.4.json',
  'poc mental health screening form v1.5.json',
  'poc moh 733 nutrition encounter form v1.0.json',
  'poc mortuary discharge form v1.1.json',
  'poc newborn admission form v1.0.json',
  'poc newborn and infant review form v1.0.json',
  'poc nutrition assessment form v1.0.json',
  'poc opd death reporting form v1.0.json',
  'poc otz activity form v1.1.json',
  'poc otz discontinuation form v1.1.json',
  'poc otz enrollment form v1.1.json',
  'poc outreach pre follow up form v1.1.json',
  'poc post moterm form v1.0.json',
  'poc pre anaesthesia checklist v1.0.json',
  'poc pre operation checklist clinical form v1.0.json',
  'poc psychosocial counselling form v1.1.json',
  'poc sgbv encounter form v1.0.json',
  'poc surgical safety checklist (sign in) form v1.0.json',
  'poc surgical safety checklist (sign out) form v1.0.json',
  'poc tb screening form v1.0.json',
  'poc triage encounter form v1.0.json',
  'poc triage encounter form v1.1.json',
  'poc triage encounter form v1.2.json',
  'poc ward admission form v1.0.json',
  'poc ward admission test form v10.0.json',
];
/** Part 6's 14 names, by file. */
const ADDED = [
  'poc clinical addendum encounter form v1.0.json',
  'poc death reporting form v1.1.json',
  'poc family planning encounter form v1.1.json',
  'poc filter clinic attendance card.json',
  'poc maternity discharge form v1.0.json',
  'poc mortality admission form v1.1.json',
  'poc ncd enrollment form v1.0.json',
  'poc ncd follow up form v1.0.json',
  'poc neonate 0-48hrs clinical form v1.0.json',
  'poc ophthamology clinical form v1.0.json',
  'poc periodontics clinical form v1.0.json',
  'poc pre authorization form v1.0.json',
  'poc pre exposure prophylaxis initial encounter form v1.4.json',
  'poc theatre notes form v1.0.json',
];
const opens = (file: string): boolean => readFile(file).report.held.length === 0;

describe('S6-Dn: the census', () => {
  test(
    's6-Dn-before: no form open before is held, but for those on the closed list, each for its one hold alone, and the counselling form v1.0, refused for its question with no id',
    marks('s6-Dn-before'),
    () => {
      expect(OPEN_BEFORE).toHaveLength(43);
      expect(wronglyHeld(OPEN_BEFORE)).toEqual([]);
      const refused = readFile('poc counselling form v1.0.json').report.held;
      expect(refused.map((f) => f.cause)).toEqual(['H8']);
    },
  );

  test('s6-Dn-added: the 14 forms of part 6 open', marks('s6-Dn-added'), () => {
    expect(ADDED).toHaveLength(14);
    expect(ADDED.filter((file) => !formFiles().includes(file))).toEqual([]);
    expect(ADDED.filter((file) => !opens(file))).toEqual([]);
  });
});
