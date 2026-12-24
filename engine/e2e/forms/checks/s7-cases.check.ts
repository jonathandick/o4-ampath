// v2.1's six cases at the core, and the time it takes (specs/o4-forms-s7-amendment.md, part 4,
// S7-H1 to S7-H6, and S7-Za; the design note, section 21, item 4). Written by
// session 7D from those alone; the engine's code was not read. The cases on the screen are session
// 7E's. Six made-up adults. Every case is in a visit of a kind the form does not name, except where
// it says so. A case asks for one thing at a time; the rest of the form is filled by the support's
// `fillWhatRefuses`, from the form file's labels.
//
// Two steps are not held as part 4 writes them, since the form file says otherwise (README, "For the
// rulings sitting"): H3 step 4 (the reason for starting is hidden, not refused) and H6 step 2 ("how
// she collects her medicines" is asked in one kind of visit only, and not in one the form does not name).
import { describe, expect, test } from 'vitest';
import { marks } from '../support/forms.js';
import { api, date, type Patient } from '../support/state.js';
import {
  ENC_21,
  HEALTH_CENTER,
  KIND_ASKS_DELIVERY,
  KIND_UNNAMED,
  NO,
  YES,
  answer21,
  at7,
  comorbid,
  differences7,
  edit7,
  elevenChanges,
  fill7,
  fillWhatRefuses,
  fillWhole,
  flat7,
  held6,
  from21,
  open21,
  opened,
  openedAgain,
  plan7,
  planned7,
  question,
  refusals,
  seven,
  stillRefusing,
  type Answers,
  type With,
} from '../support/s7.js';
import {
  DAY,
  MALARIA,
  OTHER_PLACE,
  PLACE,
  edited,
  type Work,
  ENC,
  OTHER_PROVIDER,
} from '../support/s6.js';

const person = (sex: 'M' | 'F', birthDate: string): Patient => ({
  sex,
  birthDate: date(birthDate),
});
const A = person('M', '1985-03-14');
const B = person('F', '1997-06-02');
const C = person('M', '1974-05-03');
const D = person('F', '1993-02-11');
const E = person('M', '1988-09-20');
const F = person('F', '1980-01-30');
const how = (patient: Patient, visitTypeUuid = KIND_UNNAMED): With => ({
  patient,
  facts: { visitTypeUuid },
});
const on = (patient: Patient, ...sets: Answers[]): Work =>
  fill7(open21().model, [ENC_21, ...sets], how(patient));
const shown = (w: Work, id: string): boolean => at7(w, id).shown;
const alertOf = (w: Work, id: string): string => JSON.stringify(at7(w, id));

describe('S7-H1: a late return', () => {
  const LATE = { scheduledVisit: answer21('scheduledVisit', 'Unscheduled visit late') };
  test(
    's7-H1: late: the date is shown and required in the form’s words; scheduled after all: hidden, and not sent; no woman’s question is asked of a man',
    marks('s7-H1'),
    () => {
      const w = on(A, LATE);
      expect(shown(w, 'actualDate')).toBe(true);
      expect(refusals(w, 'actualDate')).toContain(
        'Patient visit marked as unscheduled. Please provide the scheduled date.',
      );
      const back = on(
        A,
        LATE,
        { actualDate: '2026-12-01' },
        {
          scheduledVisit: answer21('scheduledVisit', 'Scheduled visit'),
        },
      );
      expect(shown(back, 'actualDate')).toBe(false);
      expect(Object.keys(back.answers)).not.toContain('actualDate');
      for (const id of [
        'menStatus',
        'lmpDate1',
        'pregnant',
        'delDate',
        'fpMethod',
        'famPlanningPlan',
      ])
        expect(shown(w, id), id).toBe(false);
    },
  );
});

describe('S7-H2: a positive TB screen', () => {
  const COUGH = answer21('tbSymptoms', 'Cough of any duration');
  const SWEATS = answer21('tbSymptoms', 'Drenching night sweats');
  test(
    's7-H2-symptoms: two symptoms: the X-ray question is shown and required, and "Yes" warns; "None" with them is refused',
    marks('s7-H2-symptoms'),
    () => {
      const NOT_TREATED = { onTbTreatment: NO };
      const w = on(B, NOT_TREATED, { tbSymptoms: [COUGH, SWEATS] });
      expect(refusals(w, 'xrayService')).toHaveLength(1);
      const WARNS = 'Please order chest xray imaging for the client under the test orders section.';
      expect(alertOf(w, 'xrayService')).not.toContain(WARNS);
      const yes = on(B, NOT_TREATED, { tbSymptoms: [COUGH, SWEATS] }, { xrayService: YES });
      expect(alertOf(yes, 'xrayService')).toContain(WARNS);
      expect(refusals(yes, 'xrayService')).toEqual([]);
      const none = on(B, NOT_TREATED, {
        tbSymptoms: [COUGH, SWEATS, answer21('tbSymptoms', 'None')],
      });
      expect(refusals(none, 'tbSymptoms')).toContain(
        "'None' cannot be selected together with other symptoms.",
      );
      const treated = on(B, { onTbTreatment: YES });
      expect([shown(treated, 'tbSymptoms'), shown(treated, 'xrayService')]).toEqual([false, false]);
      expect(at7(treated, 'tbstatus').value).toBe(answer21('tbstatus', 'On TB treatment'));
    },
  );
});

// ---- Case 3, filled whole: what the timing is taken on, and what is saved.

const DTG = answer21('artStartedAdult', 'Dolutegravir 50mg');
const VIRAL_LOAD = answer21('order1', 'Viral load');
const CHANGE = answer21('arvPlan', 'Change regimen');
const ADHERENCE = { forget: 1, notKeen: 1, feelWorse: 1, feelBetter: 0 };
const CASE_3: Answers[] = [
  ENC_21,
  { onArt: YES },
  ADHERENCE,
  { arvPlan: CHANGE },
  {
    arvChangeReason: [answer21('arvChangeReason', 'Virologic failure')],
    artStartedAdult: [DTG],
    order1: [VIRAL_LOAD],
    finalDiagnosisId: [MALARIA],
  },
  {
    dtgIndication: answer21('dtgIndication', 'Substitution for NVP'),
    vljust: answer21('vljust', 'Follow up VL'),
  },
  { followupCategory: answer21('followupCategory', 'Confirmation of treatment failure') },
  { rtc: '2027-01-06', tbstatus: answer21('tbstatus', 'Not TB presumptive') },
];
const case3 = (): Work => fillWhatRefuses(open21().model, CASE_3, how(C));

describe('S7-H3: a change of regimen after treatment failure', () => {
  test(
    's7-H3-adherence: on ART, four questions are required; answered 1, 1, 1, 0 four further ones are',
    marks('s7-H3-adherence'),
    () => {
      const w = on(C, { onArt: YES });
      const four = Object.keys(ADHERENCE);
      for (const id of four) expect(refusals(w, id), id).toHaveLength(1);
      const further = [
        'medicineYesterday',
        'symptomControl',
        'underPressure',
        'difficultyRemembering',
      ];
      for (const id of further) expect(shown(w, id), id).toBe(false);
      const scored = on(C, { onArt: YES }, ADHERENCE);
      expect(at7(scored, 'moriskyScore4').value).toBe(3);
      for (const id of further) expect(refusals(scored, id), id).toHaveLength(1);
    },
  );
  test(
    's7-H3-plan: "Start ARVs" is refused; "Change regimen" asks why and to what; dolutegravir asks its indication',
    marks('s7-H3-plan'),
    () => {
      const start = on(C, { onArt: YES }, { arvPlan: answer21('arvPlan', 'Start ARVs') });
      expect(refusals(start, 'arvPlan')).toHaveLength(1);
      const w = on(C, { onArt: YES }, { arvPlan: CHANGE });
      expect(refusals(w, 'arvPlan')).toEqual([]);
      for (const id of ['arvChangeReason', 'artStartedAdult'])
        expect(refusals(w, id), id).not.toEqual([]);
      expect(shown(w, 'dtgIndication')).toBe(false);
      const dtg = on(C, { onArt: YES }, { arvPlan: CHANGE }, { artStartedAdult: [DTG] });
      expect(refusals(dtg, 'dtgIndication')).toHaveLength(1);
    },
  );
  test(
    's7-H3-viral-load: ordered, its justification is required in the form’s words, then the category of a follow-up; nothing else asks for one',
    marks('s7-H3-viral-load'),
    () => {
      expect(shown(on(C, { onArt: YES }), 'vljust')).toBe(false);
      const ordered = on(C, { order1: [VIRAL_LOAD] });
      expect(refusals(ordered, 'vljust')).toEqual(['Viral load required.']);
      const follow = on(
        C,
        { order1: [VIRAL_LOAD] },
        { vljust: answer21('vljust', 'Follow up VL') },
      );
      expect(refusals(follow, 'followupCategory')).toHaveLength(1);
      expect(shown(follow, 'firstvlCategory')).toBe(false);
    },
  );
  test(
    's7-H3-saved: filled whole, nothing refuses; the plan has every answer once, the order once, and no rating',
    marks('s7-H3-saved'),
    () => {
      const w = case3();
      expect(stillRefusing(w)).toEqual({});
      const plan = planned7(w);
      expect(plan.orders?.map((o) => o.concept)).toEqual([VIRAL_LOAD]);
      expect(plan.diagnoses?.map((d) => d.concept)).toEqual([MALARIA]);
      const questions = flat7(plan).map((o) => o.question);
      expect(questions).not.toContain('scoreMo4');
      for (const id of [
        'dtgIndication',
        'artStartedAdult',
        'arvChangeReason',
        'moriskyScore4',
        'rtc',
      ])
        expect(
          questions.filter((x) => x === id),
          id,
        ).toHaveLength(1);
      expect(differences7(plan, held6(plan))).toEqual([]);
    },
  );
  test(
    's7-H3-edit: the indication changed: that answer alone, and the order is not made again',
    marks('s7-H3-edit'),
    () => {
      const w = case3();
      const held = held6(planned7(w));
      const enc = ENC_21;
      expect(edit7(w.model, held, [], { ...how(C), enc }).result).toEqual({ nothingChanged: true });
      const other = answer21('dtgIndication', 'Constructive regimen');
      const edit = edited(edit7(w.model, held, [{ dtgIndication: other }], { ...how(C), enc }));
      expect(edit.replace).toHaveLength(1);
      expect(JSON.stringify(edit.replace)).toContain(other);
      expect([edit.void, edit.add]).toEqual([[], []]);
      for (const more of [edit.orders, edit.diagnoses])
        expect([more?.void ?? [], more?.add ?? []]).toEqual([[], []]);
    },
  );
});

describe('S7-H4: a pregnancy', () => {
  const at = (...sets: Answers[]): Work => on(D, ...sets);
  const MENSTRUATING = { menStatus: answer21('menStatus', 'Menstruating') };
  const LMP = { lmpDate1: '2026-10-13' };
  const PREGNANT = { pregnant: answer21('pregnant', 'Pregnant') };
  test(
    's7-H4: the last period is required; over 35 days, pregnancy must be said; pregnant, the due date is 20 July 2027; not pregnant, the reason is asked instead',
    marks('s7-H4'),
    () => {
      expect(refusals(at(MENSTRUATING), 'lmpDate1')).toContain(
        'Patient is menstruating. Please provide LMP.',
      );
      expect(refusals(at(MENSTRUATING, LMP), 'pregnant')).toContain(
        "Last LMP is greater than 35 days. Please indicate patient's pregnancy status.",
      );
      expect(at7(at(MENSTRUATING, LMP, PREGNANT), 'delDate')).toMatchObject({
        shown: true,
        value: '2027-07-20',
      });
      const not = at(MENSTRUATING, LMP, PREGNANT, {
        pregnant: answer21('pregnant', 'Not pregnant'),
      });
      expect(refusals(not, 'reasonNotPreg')).toHaveLength(1);
      expect(shown(not, 'delDate')).toBe(false);
      expect(Object.keys(not.answers)).not.toContain('delDate');
      const past = at({ menStatus: answer21('menStatus', 'Postmenopausal') });
      expect([shown(past, 'lmpDate1'), shown(past, 'pregnant')]).toEqual([false, false]);
    },
  );
});

describe('S7-H5: a cryptococcal antigen result', () => {
  test(
    's7-H5: as AMPATH wrote it (waiting on the project owner, (b)): negative blood warns and positive does not; positive CSF warns',
    marks('s7-H5'),
    () => {
      // The form's own spelling; part 4 mends it in the quoting.
      const FLUCONAZOLE = 'Please consider intiating patient on fluconazole prophylaxis';
      const blood = (label: string): string =>
        alertOf(on(E, { cragTest: answer21('cragTest', label) }), 'cragTest');
      expect(blood('Negative')).toContain(FLUCONAZOLE);
      expect(blood('Positive')).not.toContain(FLUCONAZOLE);
      expect(alertOf(on(E, { csfTest: answer21('csfTest', 'Positive') }), 'csfTest')).toContain(
        'Please initiate the patient on crypto meningitis treatment',
      );
    },
  );
});

describe('S7-H6: a transfer out', () => {
  const TO = (label: string): Answers => ({ transferOut: answer21('transferOut', label) });
  const PLACE_ASKED = 'transfered_out_to_ampath';
  const TEXT_ASKED = 'transfered_out_to_non_ampath';
  test(
    's7-H6-where: AMPATH asks a place, non-AMPATH a text, MCH neither; the return date is still required (as AMPATH wrote it, (c))',
    marks('s7-H6-where'),
    () => {
      const asks = (label: string): boolean[] => {
        const w = on(F, TO(label));
        return [shown(w, PLACE_ASKED), shown(w, TEXT_ASKED)];
      };
      expect(['AMPATH', 'Non-AMPATH', 'MCH'].map(asks)).toEqual([
        [true, false],
        [false, true],
        [false, false],
      ]);
      const w = on(F, TO('AMPATH'));
      expect(refusals(w, 'rtc')).not.toEqual([]);
      expect(refusals(w, 'establishCategory')).not.toEqual([]);
    },
  );
  const filled = (kind: string, ...more: Answers[]): Work =>
    fillWhatRefuses(
      open21().model,
      [
        ENC_21,
        TO('AMPATH'),
        {
          [PLACE_ASKED]: PLACE,
          finalDiagnosisId: [MALARIA],
          rtc: '2027-01-21',
          tbstatus: answer21('tbstatus', 'Not TB presumptive'),
          establishCategory: answer21('establishCategory', 'Established'),
        },
        ...more,
      ],
      how(F, kind),
    );
  test(
    's7-H6-saved: filled whole: the person’s clinic is one detail, once, and no observation; nothing changed in an edit sends none',
    marks('s7-H6-saved'),
    () => {
      const w = filled(KIND_UNNAMED);
      expect(stillRefusing(w)).toEqual({});
      const plan = planned7(w);
      expect((plan.details ?? []).map((d) => [d.attributeType, d.value])).toEqual([
        [HEALTH_CENTER, PLACE],
      ]);
      expect(flat7(plan).map((o) => o.question)).not.toContain(PLACE_ASKED);
      const details = { [HEALTH_CENTER]: PLACE };
      const opened = edit7(w.model, held6(plan), [{ [PLACE_ASKED]: PLACE }], {
        ...how(F),
        enc: ENC_21,
        details,
      });
      expect(opened.result).toEqual({ nothingChanged: true });
    },
  );
  test(
    's7-H6-two-clinics: the pharmacy pick-up point also shown, with another place: the save stops and names both',
    marks('s7-H6-two-clinics'),
    () => {
      const REFERRED = { referrals: ['7c6f0599-3e3e-4f42-87a2-2ce66f1e96d0'] };
      const w = filled(
        KIND_ASKS_DELIVERY,
        REFERRED,
        { deliveryModel: answer21('deliveryModel', 'Community') },
        { communityModel: answer21('communityModel', 'CPM-Community pharmacy model') },
        { pickUpPoint: OTHER_PLACE },
      );
      expect(shown(w, 'pickUpPoint')).toBe(true);
      expect(stillRefusing(w)).toEqual({});
      const r = plan7(w);
      expect(r.planned).toBe(false);
      for (const words of ['twoPlacesOneDetail', 'pickUpPoint', PLACE_ASKED])
        expect(JSON.stringify(r)).toContain(words);
    },
  );
});

describe('S7-H7: the whole form', () => {
  const REAL = {
    place: PLACE,
    diagnosis: MALARIA,
    searched: MALARIA,
    conceptAnswers: {
      'a8ae88a4-1350-11df-a1f1-0026b9348838': [{ concept: MALARIA, label: 'Synthetic criterion' }],
    },
  };
  const whole = (): Work => {
    const facts = { visitTypeUuid: KIND_UNNAMED, conceptAnswers: REAL.conceptAnswers };
    const enc = { ...ENC_21, ...comorbid() };
    return fillWhole(open21().model, enc, REAL, { patient: D, facts }).work;
  };
  test(
    's7-H7-required-group: a group that repeats and is required ("Hypertenstion drugs started") is satisfied by a row, and not by none',
    marks('s7-H7-required-group'),
    () => {
      const HYPERTENSION = { comorbidIllness: [answer21('comorbidIllness', 'Hypertension')] };
      expect(refusals(on(F, HYPERTENSION), 'hyperdetailed')).toHaveLength(1);
      const drug = question(open21().model, 'antiHypertensive').answers[0]?.concept ?? '';
      const row = on(F, HYPERTENSION, { 'antiHypertensive#0': [drug] });
      expect(refusals(row, 'hyperdetailed')).toEqual([]);
    },
  );
  test(
    's7-H7-calculated-date: the date beside a calculated result (APRI) comes back when the form is opened to edit, and nothing changed is nothing',
    marks('s7-H7-calculated-date'),
    () => {
      const { model } = opened(
        seven(['ast_test', 'platelets_test', 'apri_score'].map((id) => from21(id))),
      );
      const day = '2026-12-20';
      const w = fill7(model, [
        { ...ENC, ast_test: 89, date_ast_test: day, platelets_test: 100, date_platelets_test: day },
        { date_apri_score: day },
      ]);
      expect(at7(w, 'apri_score').value).toBe(1);
      const held = held6(planned7(w));
      expect(openedAgain(model, held)).toMatchObject({ date_ast_test: day, date_apri_score: day });
      expect(edit7(model, held, []).result).toEqual({ nothingChanged: true });
    },
  );
  test(
    's7-H7-plan: every question that takes an answer and is not hidden has one: nothing refuses, all of it is planned, and held so it is the same',
    marks('s7-H7-plan'),
    () => {
      const w = whole();
      expect(stillRefusing(w)).toEqual({});
      const plan = planned7(w);
      expect(flat7(plan).length).toBeGreaterThan(180);
      expect(new Set(plan.observations.map((o) => o.path)).size).toBe(plan.observations.length);
      expect(differences7(plan, held6(plan))).toEqual([]);
    },
  );
  test(
    's7-H7-edit: opened to edit, nothing changed is nothing; one answer changed on each page is eleven changes and nothing else',
    marks('s7-H7-edit'),
    () => {
      const w = whole();
      const held = held6(planned7(w));
      const facts = { visitTypeUuid: KIND_UNNAMED, conceptAnswers: REAL.conceptAnswers };
      const details = { [HEALTH_CENTER]: PLACE };
      const more = {
        patient: D,
        facts,
        enc: { ...ENC_21, transfered_out_to_ampath: PLACE },
        details,
      };
      expect(edit7(w.model, held, [], more).result).toEqual({ nothingChanged: true });
      const edit = edited(edit7(w.model, held, [elevenChanges(w, OTHER_PROVIDER)], more));
      expect(edit.replace).toHaveLength(10);
      expect([edit.void, edit.add]).toEqual([[], []]);
      expect(JSON.stringify(edit.encounter)).toContain(OTHER_PROVIDER);
      for (const kind of [edit.orders, edit.diagnoses])
        expect([kind?.void ?? [], kind?.add ?? []]).toEqual([[], []]);
      expect(edit.details ?? []).toEqual([]);
    },
  );
});

test(
  's7-Za: v2.1 filled as case 3: one answer changed, 200 times over different questions: 50 ms at the middle, 100 ms at the slowest',
  marks('s7-Za'),
  () => {
    const w = case3();
    const input = (answers: Answers): Parameters<typeof api.workOut>[1] => ({
      ...{ visitTypeUuid: KIND_UNNAMED, fetched: { visitTypeUuid: KIND_UNNAMED } },
      patient: C,
      encounterDate: date(DAY),
      answers,
    });
    // Each change empties one answer or puts it back, going round every answer the case holds.
    const ids = Object.keys(w.answers).filter((id) => !Object.keys(ENC_21).includes(id));
    expect(ids.length).toBeGreaterThanOrEqual(50);
    api.workOut(w.model, input(w.answers));
    const answers = { ...w.answers };
    const took: number[] = [];
    for (let i = 0; i < 200; i += 1) {
      const id = ids[i % ids.length] ?? '';
      if (id in answers) Reflect.deleteProperty(answers, id);
      else answers[id] = w.answers[id] ?? null;
      const changed = { ...answers };
      const from = performance.now();
      const state = api.workOut(w.model, input(changed));
      took.push(performance.now() - from);
      expect(state.questions.length).toBeGreaterThan(300);
    }
    took.sort((a, b) => a - b);
    const middle = ((took[99] ?? NaN) + (took[100] ?? NaN)) / 2;
    const slowest = took[199] ?? NaN;
    console.log(
      `s7-Za: work out v2.1 again, 200 changes: middle ${middle.toFixed(1)} ms, slowest ${slowest.toFixed(1)} ms`,
    );
    expect(middle, 'the middle').toBeLessThanOrEqual(50);
    expect(slowest, 'the slowest').toBeLessThanOrEqual(100);
  },
);
