// The kinds of thing v2.1 uses that sprint 6 did not build, at the core
// (specs/o4-forms-s7-amendment.md, S7-Kc to S7-Kl, S7-Fk and S7-H2 step 3, with the rulings on Q10 to
// Q17; the design note, section 21, item 4, and section 20d, item 6, for the
// return-date lists). Written by session 7D from those alone; the engine's code was not read.
import { describe, expect, test } from 'vitest';
import {
  allQuestions,
  formFiles,
  formText,
  marks,
  numberQuestion,
  readFile,
} from '../support/forms.js';
import { date } from '../support/state.js';
import {
  CONSULTATION,
  HEALTH_CENTER,
  NO,
  YES,
  answer21,
  at7,
  edit7,
  fill7,
  findingsWith,
  flat7,
  from21,
  held6,
  lifted,
  open21,
  opened,
  openedAgain,
  plan7,
  planned7,
  question,
  returnDate,
  seven,
  without,
  type Json,
} from '../support/s7.js';
import { writtenQuestions } from '../support/s5.js';
import { DAY, ENC, OTHER_PLACE, PLACE, edited } from '../support/s6.js';

const Q1 = numberQuestion('q1');

describe('Q14: a calculation that gives nothing leaves the nurse’s answer alone', () => {
  const PRESUMED = answer21('tbstatus', 'Presumed TB');
  const ON_TREATMENT = answer21('tbstatus', 'On TB treatment');
  const model = (): ReturnType<typeof opened>['model'] =>
    opened(
      seven([without(from21('onTbTreatment'), 'validators'), from21('tbstatus'), from21('weight')]),
    ).model;
  test(
    's7-H2-nurse: while it gives nothing, "TB status" takes her answer, and a change elsewhere leaves it',
    marks('s7-H2-nurse'),
    () => {
      const start = { ...ENC, onTbTreatment: NO };
      const empty = at7(fill7(model(), [start]), 'tbstatus');
      expect([empty.enterable, empty.value]).toEqual([true, null]);
      expect(empty.calculation?.outcome).toBe('notCalculated');
      expect(empty.refused.map((r) => r.kind)).toEqual(['required']);
      const w = fill7(model(), [start, { tbstatus: PRESUMED }, { weight: 61 }]);
      const chosen = at7(w, 'tbstatus');
      expect([chosen.enterable, chosen.value, chosen.refused]).toEqual([true, PRESUMED, []]);
      expect(chosen.calculation?.outcome).toBe('notCalculated');
      expect(planned7(w).observations).toContainEqual(
        expect.objectContaining({ question: 'tbstatus', value: PRESUMED }),
      );
    },
  );
  test(
    's7-H2-calculated: when it gives a value, that is the answer, marked calculated, whatever she had chosen',
    marks('s7-H2-calculated'),
    () => {
      const w = fill7(model(), [
        { ...ENC, onTbTreatment: NO },
        { tbstatus: PRESUMED },
        { onTbTreatment: YES },
      ]);
      const s = at7(w, 'tbstatus');
      // Whether her earlier choice, still in the input, is refused there or dropped before is not
      // stated (section 21); so `refused` is not looked at.
      expect([s.enterable, s.value, s.calculation?.outcome]).toEqual([
        false,
        ON_TREATMENT,
        'value',
      ]);
    },
  );
  test(
    's7-H2-emptied: when it stops giving one, the calculated value is not kept as hers: empty, required, and hers to answer',
    marks('s7-H2-emptied'),
    () => {
      const w = fill7(model(), [{ ...ENC, onTbTreatment: YES }, { onTbTreatment: NO }]);
      const s = at7(w, 'tbstatus');
      expect([s.enterable, s.value, s.refused.map((r) => r.kind)]).toEqual([
        true,
        null,
        ['required'],
      ]);
    },
  );
});

describe('drugs and problems searched for', () => {
  const DRUG = '__pDyGDsLwx';
  const PROBLEM = '__MrtpzMLLq';
  // Two concepts of the test dictionary stand for what a search found; the search is the screen's.
  const [ONE, TWO] = [
    answer21('pcpProphylaxisCurrent', 'Septrin'),
    answer21('pcpProphylaxisCurrent', 'Dapsone 100mg'),
  ];
  test(
    's7-Kc-plan: each is saved as a coded answer on the question’s own concept',
    marks('s7-Kc-plan'),
    () => {
      const { model } = opened(seven([from21(DRUG), from21(PROBLEM)]));
      const plan = planned7(fill7(model, [{ ...ENC, [DRUG]: ONE, [PROBLEM]: TWO }]));
      expect(plan.observations.map((o) => [o.question, o.kind, o.concept, o.value])).toEqual([
        [DRUG, 'coded', conceptOf(from21(DRUG)), ONE],
        [PROBLEM, 'coded', conceptOf(from21(PROBLEM)), TWO],
      ]);
    },
  );
  test(
    's7-Kc-edit: opened to edit, neither is sent again; the one replaced is struck out and replaced alone',
    marks('s7-Kc-edit'),
    () => {
      const { model } = opened(seven([from21(DRUG), from21(PROBLEM)]));
      const held = held6(planned7(fill7(model, [{ ...ENC, [DRUG]: ONE, [PROBLEM]: TWO }])));
      expect(openedAgain(model, held)).toMatchObject({ [DRUG]: ONE, [PROBLEM]: TWO });
      expect(edit7(model, held, []).result).toEqual({ nothingChanged: true });
      const edit = edited(edit7(model, held, [{ [DRUG]: TWO }]));
      expect(edit.replace).toHaveLength(1);
      expect(JSON.stringify(edit.replace)).toContain(held.observations[0]?.uuid);
      expect([edit.add, edit.void]).toEqual([[], []]);
    },
  );
});

describe('answers taken from the concept', () => {
  const ID = '__supxnzJwL';
  const asked = without(from21(ID), 'required');
  const concept = conceptOf(asked);
  const five = ['Thrush', 'Wasting', 'Fever', 'Anaemia', 'Other'].map((name, i) => ({
    concept: `7d000000-0000-4000-8000-0000000005${String(i).padStart(2, '0')}`,
    label: `Synthetic ${name}`,
  }));
  const fetched = (answers: unknown): { facts: Json } => ({
    facts: { conceptAnswers: { [concept]: answers } },
  });
  test(
    's7-Kd: the question says its answers are the server’s, and one of the five is taken and saved',
    marks('s7-Kd'),
    () => {
      const { model } = opened(seven([asked]));
      const w = fill7(model, [{ ...ENC, [ID]: five[2]?.concept ?? '' }], fetched(five));
      const s = at7(w, ID);
      expect([s.answersFrom, s.noAnswers, s.refused]).toEqual(['server', undefined, []]);
      expect(planned7(w).observations).toMatchObject([{ concept, value: five[2]?.concept }]);
    },
  );
  test(
    's7-Ke-none: the server lists none: the question says so, and the form opens',
    marks('s7-Ke-none'),
    () => {
      const w = fill7(opened(seven([asked, Q1])).model, [{ ...ENC, q1: 104 }], fetched([]));
      expect([at7(w, ID).answersFrom, at7(w, ID).noAnswers]).toEqual(['server', true]);
      expect(planned7(w).observations).toHaveLength(1);
    },
  );
  test(
    's7-Ke-failed: a list that could not be read is not said to be empty',
    marks('s7-Ke-failed'),
    () => {
      const w = fill7(opened(seven([asked, Q1])).model, [{ ...ENC, q1: 104 }], fetched('failed'));
      expect(at7(w, ID).answersFrom).toBe('server');
      expect(at7(w, ID).noAnswers).not.toBe(true);
    },
  );
});

describe('the return-date buttons: days or weeks by the list, never by the key’s name', () => {
  const REASON = 'fits neither days nor weeks; it was not guessed';
  const dated = (weeksList: unknown): Json => {
    const rtc = without(from21('rtc'), 'validators', 'required');
    return { ...rtc, questionOptions: { ...(rtc['questionOptions'] as Json), weeksList } };
  };
  const unitOf = (list: unknown): unknown =>
    question(opened(seven([dated(list)])).model, 'rtc').settings['returnDates'];
  test(
    's7-Kf-days: every number a multiple of 15 and the smallest 15 or more: days; v2.1’s three',
    marks('s7-Kf-days'),
    () => {
      for (const id of ['rtc', 'medDate', 'medDelivery']) {
        const { weeksList } = from21(id)['questionOptions'] as { weeksList: number[] };
        expect(question(open21().model, id).settings['returnDates'], id).toEqual({
          unit: 'days',
          numbers: weeksList,
        });
      }
      expect(unitOf([15])).toEqual({ unit: 'days', numbers: [15] });
      expect(unitOf([30, 60, 720])).toEqual({ unit: 'days', numbers: [30, 60, 720] });
    },
  );
  test(
    's7-Kf-weeks: the smallest 4 or less and the largest 60 or less: weeks, and the report says whose word that is',
    marks('s7-Kf-weeks'),
    () => {
      for (const numbers of [
        [2, 4, 8, 12],
        [4, 60],
      ]) {
        expect(unitOf(numbers)).toEqual({ unit: 'weeks', numbers });
        const { report } = opened(seven([dated(numbers)]));
        const found = findingsWith(report.reported, 'P10', 'rtc');
        expect(
          found.filter((f) => f.what.includes("by the project owner's recollection")),
        ).toHaveLength(1);
        expect(JSON.stringify(report.reported)).not.toContain(REASON);
      }
      const { report } = opened(seven([dated([15, 30])]));
      expect(JSON.stringify(report.reported)).not.toContain('recollection');
    },
  );
  test(
    's7-Kf-neither: any other list: no unit is guessed, the form opens, and the report says so',
    marks('s7-Kf-neither'),
    () => {
      for (const list of [
        [4, 7, 61],
        [5, 7, 10],
        [15, 30, 50],
        [10, 15, 30],
        [4, 90],
      ]) {
        expect(unitOf(list), String(list)).toEqual({ unit: 'neither' });
        const { model, report } = opened(seven([dated(list)]));
        const found = findingsWith(report.reported, 'P4', 'rtc');
        expect(
          found.filter((f) => f.what.includes(REASON)),
          String(list),
        ).toHaveLength(1);
        // Entered by hand.
        const w = fill7(model, [{ ...ENC, rtc: '2027-01-21' }]);
        expect(at7(w, 'rtc')).toMatchObject({ enterable: true, value: '2027-01-21', refused: [] });
      }
    },
  );
  test(
    's7-Kf-empty: a list written as an empty text is no list: no buttons, and nothing in the report, as if the key were absent',
    marks('s7-Kf-empty'),
    () => {
      const absent = dated([]);
      Reflect.deleteProperty(absent['questionOptions'] as Json, 'weeksList');
      const [empty, none] = [opened(seven([dated('')])), opened(seven([absent]))];
      expect('returnDates' in question(empty.model, 'rtc').settings).toBe(false);
      expect(empty.report.reported).toEqual(none.report.reported);
      expect(at7(fill7(empty.model, [{ ...ENC, rtc: '2027-01-21' }]), 'rtc')).toMatchObject({
        enterable: true,
        value: '2027-01-21',
        refused: [],
      });
    },
  );
  test(
    's7-Kf-forms: over the 125 forms: 41 lists are days, 12 are weeks, and none that has numbers fits neither',
    marks('s7-Kf-forms'),
    () => {
      // Counted from the files: 53 questions carry a list of numbers. The 61 whose list is the empty
      // text have none (section 21, item 9).
      const units: Record<string, number> = {};
      for (const file of formFiles()) {
        const written = new Set(
          writtenQuestions(JSON.parse(formText(file)))
            .filter((x) => Array.isArray((x['questionOptions'] as Json)['weeksList']))
            .map((x) => x['id'] as string),
        );
        const { model } = readFile(file);
        if (!model) continue;
        for (const x of allQuestions(model)) {
          if (!written.has(x.id)) {
            expect(x.settings['returnDates'], `${file}: ${x.id}`).toBeUndefined();
            continue;
          }
          const unit =
            (x.settings['returnDates'] as { unit?: string } | undefined)?.unit ?? 'nothing';
          units[unit] = (units[unit] ?? 0) + 1;
        }
      }
      expect(units).toEqual({ days: 41, weeks: 12 });
    },
  );
  test(
    's7-Kf-date: the number is added to the visit’s date, in its unit, over a month’s, a year’s and a leap day’s end',
    marks('s7-Kf-date'),
    () => {
      expect(returnDate(DAY, 30, 'days')).toEqual(date('2027-01-21'));
      expect(returnDate(DAY, 15, 'days')).toEqual(date('2027-01-06'));
      expect(returnDate(DAY, 8, 'weeks')).toEqual(date('2027-02-16'));
      expect(returnDate(DAY, 360, 'days')).toEqual(date('2027-12-17'));
      expect(returnDate('2028-02-15', 15, 'days')).toEqual(date('2028-03-01'));
      expect(returnDate('2027-02-15', 15, 'days')).toEqual(date('2027-03-02'));
    },
  );
});

test(
  's7-Kg: help text: the model carries the form’s words for each of v2.1’s two, and for no other question',
  marks('s7-Kg'),
  () => {
    const helped = allQuestions(open21().model).filter((x) => x.settings['help'] !== undefined);
    expect(helped.map((x) => [x.id, x.settings['help']])).toEqual(
      ['nhifStatus', 'healthInsurance'].map((id) => [id, from21(id)['questionInfo']]),
    );
  },
);

describe('shown and not saved', () => {
  const MORISKY = ['forget', 'notKeen', 'feelWorse', 'feelBetter', 'moriskyScore4', 'scoreMo4'];
  const model = (): ReturnType<typeof opened>['model'] =>
    opened(seven([from21('onArt'), ...MORISKY.map(from21)])).model;
  const SCORED = { ...ENC, onArt: YES, forget: 1, notKeen: 1, feelWorse: 1, feelBetter: 0 };
  test(
    's7-Kh-value: 1, 1, 1, 0: the total is 3 and the rating "Poor", both calculated',
    marks('s7-Kh-value'),
    () => {
      const w = fill7(model(), [SCORED]);
      const [total, rating] = [at7(w, 'moriskyScore4'), at7(w, 'scoreMo4')];
      expect([total.value, total.calculation?.outcome]).toEqual([3, 'value']);
      expect([rating.value, rating.calculation?.outcome]).toEqual(['Poor', 'value']);
      expect([total.enterable, rating.enterable]).toEqual([false, false]);
    },
  );
  test(
    's7-Kh-marked: the rating is marked as shown and not saved; the total is not',
    marks('s7-Kh-marked'),
    () => {
      const w = fill7(model(), [SCORED]);
      expect(at7(w, 'scoreMo4').shownNotSaved).toBe(true);
      expect(at7(w, 'moriskyScore4').shownNotSaved).not.toBe(true);
    },
  );
  test(
    's7-Kh-plan: the total is in the save and the rating is not, in a new form or an edit',
    marks('s7-Kh-plan'),
    () => {
      expect(question(model(), 'scoreMo4').save).toBe('notSaved');
      const plan = planned7(fill7(model(), [SCORED]));
      expect(flat7(plan).map((o) => o.question)).toEqual(['onArt', ...MORISKY.slice(0, 5)]);
      expect(JSON.stringify(plan)).not.toContain('Poor');
      const edit = edited(
        edit7(model(), held6(plan), [{ feelBetter: 1, feelWorse: 0, forget: 0 }]),
      );
      expect(JSON.stringify(edit)).not.toMatch(/scoreMo4|Poor|Inadequate/);
    },
  );
  const LAUNCHER = 'drugsWorkspaceLauncher';
  // Changed for sprint 8 with the project owner's yes (the decisions record, 23 Dec 2026): the button opens
  // the prescribing panel, so the report no longer says that it is not acted on.
  test(
    's7-Ki: "Prescribe drug": read, takes no answer, sends nothing, and the report does not say it is not acted on',
    marks('s7-Ki'),
    () => {
      const { model: m, report } = opened(seven([without(from21(LAUNCHER), 'hide'), Q1]));
      const w = fill7(m, [{ ...ENC, q1: 104 }]);
      expect(question(m, LAUNCHER)).toMatchObject({ kind: 'workspace-launcher', save: 'notSaved' });
      expect(at7(w, LAUNCHER)).toMatchObject({ shown: true, enterable: false });
      expect(planned7(w).observations.map((o) => o.question)).toEqual(['q1']);
      expect(JSON.stringify(report)).not.toContain('not acted on');
    },
  );
});

describe('sections that fold', () => {
  const folded = (isExpanded?: unknown): Json => {
    const form = seven([Q1]);
    const [page] = form['pages'] as { sections: Json[] }[];
    page?.sections.push({
      label: 'Section 2',
      ...(isExpanded === undefined ? {} : { isExpanded }),
      questions: [numberQuestion('q2')],
    });
    return form;
  };
  const opensAt = (form: Json): unknown =>
    (opened(form).model.pages[0]?.sections[1] as unknown as Json | undefined)?.['startsOpen'];
  test(
    's7-Kj: a section opens as the form says; one that does not say opens unfolded; v2.1’s sixty all start open',
    marks('s7-Kj'),
    () => {
      expect(['true', true, undefined].map((x) => opensAt(folded(x)))).toEqual([true, true, true]);
      expect(['false', false].map((x) => opensAt(folded(x)))).toEqual([false, false]);
      const sections = open21().model.pages.flatMap((p) => p.sections) as unknown as Json[];
      expect(sections).toHaveLength(60);
      expect(sections.filter((s) => s['startsOpen'] !== true)).toEqual([]);
    },
  );
  test(
    's7-Kk: folding hides nothing from the save: a folded section’s answers are sent',
    marks('s7-Kk'),
    () => {
      for (const written of ['false', 'true']) {
        const { model } = opened(folded(written));
        const w = fill7(model, [{ ...ENC, q1: 104, q2: 110 }]);
        expect(planned7(w).observations.map((o) => [o.question, o.value])).toEqual([
          ['q1', 104],
          ['q2', 110],
        ]);
      }
    },
  );
});

describe('two questions on one detail of the person (Q10)', () => {
  const PICK_UP = 'pickUpPoint';
  const REFERRED = 'transfered_out_to_ampath';
  const model = (): ReturnType<typeof opened>['model'] =>
    opened(
      seven([
        without(from21('communityModel'), 'hide', 'validators'),
        from21(PICK_UP),
        from21('transferOut'),
        from21(REFERRED),
      ]),
    ).model;
  const PHARMACY = answer21('communityModel', 'CPM-Community pharmacy model');
  const both = (pickUp: string, referred: string): Json => ({
    ...ENC,
    communityModel: PHARMACY,
    transferOut: answer21('transferOut', 'AMPATH'),
    [PICK_UP]: pickUp,
    [REFERRED]: referred,
  });
  const fillBoth = (...places: [string, string]): ReturnType<typeof fill7> =>
    fill7(model(), [both(...places) as never]);
  test(
    's7-Kl-different: both shown with different places: the save stops, naming both, and plans nothing',
    marks('s7-Kl-different'),
    () => {
      const r = plan7(fillBoth(PLACE, OTHER_PLACE));
      expect(r.planned).toBe(false);
      expect('plan' in r).toBe(false);
      // Section 21 gives the stop's fields and not whether it stands in `stops`: either is taken.
      const text = JSON.stringify(r);
      expect(text).toContain('twoPlacesOneDetail');
      for (const named of [PICK_UP, REFERRED, HEALTH_CENTER]) expect(text).toContain(named);
    },
  );
  test('s7-Kl-same: the same place in both is one detail, sent once', marks('s7-Kl-same'), () => {
    const { details } = planned7(fillBoth(PLACE, PLACE));
    expect((details ?? []).map((d) => [d.attributeType, d.value])).toEqual([
      [HEALTH_CENTER, PLACE],
    ]);
  });
  test(
    's7-Kl-hidden: one of the two hidden: only the shown one counts, and nothing stops',
    marks('s7-Kl-hidden'),
    () => {
      const w = fill7(model(), [both(PLACE, OTHER_PLACE) as never, { communityModel: null }]);
      expect(at7(w, PICK_UP).shown).toBe(false);
      expect((planned7(w).details ?? []).map((d) => [d.attributeType, d.value])).toEqual([
        [HEALTH_CENTER, OTHER_PLACE],
      ]);
    },
  );
});

test(
  's7-Fk: "Admit to location", whose list is at another address: it takes no answer, sends nothing, and is reported',
  marks('s7-Fk'),
  () => {
    for (const file of [CONSULTATION, 'poc physical wellness check form v1.0.json']) {
      const admit = without(lifted(file, 'admitToLocation'), 'hide', 'required');
      const { model, report } = opened(seven([admit, Q1]));
      const w = fill7(model, [{ ...ENC, q1: 104 }]);
      expect(at7(w, 'admitToLocation')).toMatchObject({
        shown: true,
        enterable: false,
        value: null,
      });
      expect(planned7(w).observations.map((o) => o.question)).toEqual(['q1']);
      const found = findingsWith(report.reported, 'P3', 'admitToLocation');
      expect(
        found.filter((f) => f.what.includes('its list is not kept on this server')),
      ).toHaveLength(1);
    }
  },
);

function conceptOf(x: Json): string {
  return (x['questionOptions'] as { concept: string }).concept;
}
