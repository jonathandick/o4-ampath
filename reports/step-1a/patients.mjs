// The fourteen invented patients of MOH 731 line 3.2, "Currently on ART", as answers and dates.
//
// What each patient is comes from docs/reports/moh-731/currently-on-art.patients.json, which is not
// this file's to change. Every date there is of 2030; here it is the same day of 2026 (the design,
// docs/design/reports-and-etl.md, part 7: "The month is moved"). make-records.mjs reads the dates
// out of that file's own words and stops if a date below is not among them.
//
// The people are invented: no name, birthday or number below belongs to anyone.

export const YEARS_BACK = 4;
export const PATIENTS_FILE = 'docs/reports/moh-731/currently-on-art.patients.json';

/** The questions line 3.2 reads, by AMPATH's identifier; its number is looked up in the 2020 export. */
export const QUESTIONS = {
  returnDate: 'a8a666ba-1350-11df-a1f1-0026b9348838',
  plan: 'a89b75d4-1350-11df-a1f1-0026b9348838',
  regimenStarted: 'a89b6a62-1350-11df-a1f1-0026b9348838',
  regimenCurrent: 'a899cf5e-1350-11df-a1f1-0026b9348838',
  reportedCurrent: 'a8a3084e-1350-11df-a1f1-0026b9348838',
  reportedPast: 'a8a318e8-1350-11df-a1f1-0026b9348838',
};

const YES = 'a899b35c-1350-11df-a1f1-0026b9348838';
const NO = 'a899b42e-1350-11df-a1f1-0026b9348838';
const NONE = 'a899e0ac-1350-11df-a1f1-0026b9348838';
const NOT_APPLICABLE = 'a89ad3a4-1350-11df-a1f1-0026b9348838';

export const PLANS = {
  Continue: 'a89b7908-1350-11df-a1f1-0026b9348838',
  'Stop all': 'a89b7d36-1350-11df-a1f1-0026b9348838',
  Restart: 'a8a00220-1350-11df-a1f1-0026b9348838',
  'Start ARVs': 'a89b77aa-1350-11df-a1f1-0026b9348838',
};
/**
 * TDF 300 mg, 3TC 300 mg, EFV 600 mg. The page names no regimen. This is the first in the forms' own
 * lists to which the public 2020 export gives a number (6964), and AMPATH's programs read numbers;
 * the lists' first, with dolutegravir, is a stand-in in our dictionary and has none.
 */
export const REGIMEN = '1c4a75d0-cc91-4752-b0a5-4b833326ff7a';
/**
 * Emtricitabine and tenofovir (6180), for J and K. The paediatric return form does not offer 6964
 * under its number: of its 37 answers only this one and atazanavir alone (6159) have one. It is
 * chosen for its number, not as a treatment a child would be given.
 */
export const REGIMEN_PED = 'a8afcf84-1350-11df-a1f1-0026b9348838';

/** AMPATH's three forms used, each with its record's id on the test backend. */
export const FORMS = {
  adultReturn: {
    file: 'poc adult return encounter form v2.1',
    record: 'b7a1f2e0-03a3-4c1e-9d0f-0f4a5e3c2a07', // RETURN_FORM_RECORD of the engine's fixtures
    fields: { date: 'encDate', provider: 'provider', place: 'location' },
    returnDate: 'rtc',
    /**
     * What the form will not be saved without and line 3.2 does not read: the plainest answer,
     * "none" or "no" wherever there is one.
     */
    rest: {
      nhif: NO,
      __oLrvrLMn8: NOT_APPLICABLE,
      __twDvp9zpt: NOT_APPLICABLE,
      pwpServices: NOT_APPLICABLE,
      menStatus: 'a8a18514-1350-11df-a1f1-0026b9348838', // amenorrhea: the one that asks for no date
      cervCanScreen: NO,
      physical: NO,
      emmotional: NO,
      sexual: NO,
      financial: NO,
      arvChangeReason: ['a89d25fa-1350-11df-a1f1-0026b9348838'], // other patient decision; asked at "Stop all"
      current_arv_line: '034047bd-3fa1-4b2a-b0f0-2787e9b9f7b3', // initial regimen
      forget: 0,
      notKeen: 0,
      feelWorse: 0,
      feelBetter: 0,
      pcpProphylaxisCurrent: NONE,
      onTbProphylaxis: NO,
      onTbTreatment: NO,
      flucoProphy: NONE,
      cryptCurrent: [NONE],
      pcpCurrent: NONE,
      toxoCurrent: [NONE],
      kaposiCurrent: [NONE],
      currSideEffect: NO,
      tbSymptoms: [NONE],
      tbstatus: NONE,
      stiScreening: [NONE],
      finalDiagnosisId: ['138405AAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'], // HIV disease, of the backend's own
      pcpProphylaxisPlan: NONE,
      tbpropplan: NONE,
      tbTreatmentPlan: NONE,
      flucoProphyPlan: NONE,
      cryptoPlan: NONE,
      pcpPlan: NONE,
      toxoPlan: NONE,
      kaposiPlan: NONE,
      comorbidIllness: [NONE],
      establishCategory: 'dc8eb4d5-8e3c-4c48-bec9-340cf125ff55', // not established
    },
  },
  ancEncounter: {
    file: 'poc anc encounter form v1.1',
    record: 'b7a1f2e0-03a3-4c1e-9d0f-0f4a5e3c2c01',
    fields: { date: 'encDate', provider: 'provider', place: 'location' },
    returnDate: 'tca',
    rest: {
      flucoProphy: NONE,
      cryptPreemptive: NONE,
      cryptCurrent: [NONE],
      physical: NO,
      emmotional: NO,
      sexual: NO,
      financial: NO,
      onTbTreatment: NO,
      tbSymptoms: [NONE],
      tbstatus: NONE,
      flucoProphyPlan: NONE,
      cryptoPlan: NONE,
    },
  },
  pedsReturn: {
    file: 'poc pediatric return encounter form v2.1',
    record: 'b7a1f2e0-03a3-4c1e-9d0f-0f4a5e3c2c02',
    fields: { date: 'encDate', provider: 'provider', place: 'location' },
    returnDate: 'rtc',
    rest: {
      nhif: NO,
      hivStatus: 'a896f3a6-1350-11df-a1f1-0026b9348838', // positive: the only answer the form takes
      motherDeceased: NO,
      fatherDeceased: NO,
      hpvVaccine: NO,
      physical: NO,
      emotional: NO,
      sexual: NO,
      current_arv_line: '034047bd-3fa1-4b2a-b0f0-2787e9b9f7b3', // initial regimen
      caregiverProb: 0,
      doseMissed: 0,
      doseRecieve: 0,
      caregiverBarrier: 0,
      adhereAss: '5b1bf823-da30-4e23-a777-0d8ef93a6211', // perfect
      pcpProphylaxisCurrent: NONE,
      onTbProphylaxis: NO,
      flucoProphy: NONE,
      cryptPreemptive: NONE,
      cryptCurrent: [NONE],
      pcpCurrent: NONE,
      toxoCurrent: [NONE],
      kaposiCurrent: [NONE],
      onTbTreatment: NO,
      tbSymptoms: [NONE],
      tbstatus: NONE,
      currSideEffect: NO,
      __uH0yMwJD6: NO, // no new WHO stage
      finalDiagnosisId: ['138405AAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'], // HIV disease, of the backend's own
      pcpProphylaxisPlan: NONE,
      tbpropplan: NONE,
      flucoProphyPlan: NONE,
      cryptoPlan: NONE,
      pcpPlan: NONE,
      toxoPlan: NONE,
      kaposiPlan: NONE,
      tbTreatmentPlan: NONE,
      comorbidIllness: [NONE],
      establishCategory: 'dc8eb4d5-8e3c-4c48-bec9-340cf125ff55', // not established
    },
  },
};

/** On treatment already, with a plan: how the adult return form takes "current regimen answered". */
const onArt = (plan) => ({
  onArt: YES,
  current_art_regimen_adult: [REGIMEN],
  arvPlan: PLANS[plan],
});

/** The same on the paediatric return form, whose regimen question is another. */
const childOnArt = (plan) => ({
  onArt: YES,
  current_art_regimen_ped: [REGIMEN_PED],
  arvPlan: PLANS[plan],
});

/** A restart with its reason ("CD4 less than 500") and no regimen: what is left is F's own fact. */
const RESTART = {
  onArt: NO,
  arvPlan: PLANS.Restart,
  arvStartReason: ['c9778159-958b-4f59-9053-a6171074726f'],
};

/**
 * Each patient's visits, in order. `form`: entered through that form. `direct`: written through the
 * backend's ordinary interface, with the reason; `tried` is what the form is offered first, so that
 * its refusal is seen each time and not taken on trust. `facts` is what line 3.2 must find, by
 * QUESTIONS' names; a question left out must not be on record. `added` says what the patients file
 * does not say and had to be chosen.
 */
export const PATIENTS = [
  {
    patient: 'A',
    sex: 'F',
    birthdate: '1986-07-04',
    visits: [
      {
        day: '2026-02-10',
        form: 'adultReturn',
        answers: onArt('Continue'),
        facts: { plan: PLANS.Continue, regimenCurrent: REGIMEN, returnDate: '2026-03-01' },
      },
    ],
  },
  {
    patient: 'B',
    sex: 'F',
    birthdate: '1986-07-04',
    as: 'A',
    visits: [
      {
        day: '2026-02-10',
        form: 'adultReturn',
        answers: onArt('Continue'),
        facts: { plan: PLANS.Continue, regimenCurrent: REGIMEN, returnDate: '2026-02-28' },
      },
    ],
  },
  {
    patient: 'C',
    sex: 'M',
    birthdate: '1981-03-19',
    visits: [
      {
        day: '2026-01-30',
        time: '10:00',
        tried: { form: 'adultReturn', answers: onArt('Continue') },
        direct:
          'no form for an adult that opens here takes a regimen without a return date, and a form saves a past visit with its day alone, not 10:00',
        facts: { regimenCurrent: REGIMEN },
      },
    ],
  },
  {
    patient: 'D',
    sex: 'M',
    birthdate: '1981-03-19',
    visits: [
      {
        day: '2026-01-28',
        time: '10:00',
        tried: { form: 'adultReturn', answers: onArt('Continue') },
        direct:
          'no form for an adult that opens here takes a regimen without a return date, and a form saves a past visit with its day alone, not 10:00',
        facts: { regimenCurrent: REGIMEN },
      },
    ],
  },
  {
    patient: 'E',
    sex: 'F',
    birthdate: '1990-11-23',
    visits: [
      {
        day: '2026-03-10',
        form: 'adultReturn',
        answers: onArt('Stop all'),
        facts: { plan: PLANS['Stop all'], regimenCurrent: REGIMEN, returnDate: '2026-04-10' },
      },
    ],
  },
  {
    patient: 'F',
    sex: 'M',
    birthdate: '1978-05-12',
    visits: [
      {
        day: '2026-01-15',
        form: 'adultReturn',
        answers: onArt('Stop all'),
        added:
          'the day in January; a current regimen and a return date, which the form will not save "Stop all" without. The return date given is the day of the next visit',
        chosenDates: ['2026-01-15', '2026-03-12'],
        facts: { plan: PLANS['Stop all'], regimenCurrent: REGIMEN, returnDate: '2026-03-12' },
      },
      {
        day: '2026-03-12',
        tried: { form: 'adultReturn', answers: RESTART },
        direct: 'every form that offers "Restart" then insists on the regimen started',
        facts: { plan: PLANS.Restart, returnDate: '2026-04-12' },
      },
    ],
  },
  {
    patient: 'G',
    sex: 'M',
    birthdate: '1969-09-30',
    died: '2026-03-15',
    visits: [
      {
        day: '2026-03-01',
        form: 'adultReturn',
        answers: onArt('Continue'),
        facts: { plan: PLANS.Continue, regimenCurrent: REGIMEN, returnDate: '2026-03-29' },
      },
    ],
  },
  {
    patient: 'H',
    sex: 'F',
    birthdate: '1995-02-08',
    visits: [
      {
        day: '2026-03-05',
        form: 'ancEncounter',
        answers: {
          visitType: 'ab202fa8-ad2b-487d-83f8-991f8fa109a1', // new patient
          popType: '79ab66e0-4248-491e-be7c-cddaa89bb0d7', // general population
          delDate: '2026-09-15',
          currHivStatus: '76ab49de-c5f4-43dc-a368-0274ee834ad3', // initial test
          riskAssessment: 'd9a3eac7-7f3f-4a00-b7ed-76400bae1cdb', // low risk
          pastArtUse: YES,
          pastArvDrugsAdult: [REGIMEN],
          pastArtDate: '2025-06-02',
          pastCate: '034047bd-3fa1-4b2a-b0f0-2787e9b9f7b3', // initial regimen
        },
        added:
          'the form: the antenatal encounter form v1.1, at a first visit with an HIV test under way. So H is a pregnant woman; and the day past treatment began, 2 June 2025, which the form insists on',
        facts: { reportedPast: REGIMEN, returnDate: '2026-04-02' },
      },
    ],
  },
  {
    patient: 'I',
    sex: 'F',
    birthdate: '1984-06-14',
    visits: [
      {
        day: '2026-01-08',
        form: 'adultReturn',
        answers: onArt('Continue'),
        facts: { plan: PLANS.Continue, regimenCurrent: REGIMEN, returnDate: '2026-02-05' },
      },
      {
        day: '2026-03-10',
        tried: { form: 'adultReturn', answers: onArt('Continue') },
        direct: 'no form for an adult that opens here takes a regimen without a return date',
        facts: { plan: PLANS.Continue, regimenCurrent: REGIMEN },
      },
    ],
  },
  {
    patient: 'J',
    sex: 'F',
    birthdate: '2016-04-01',
    visits: [
      {
        day: '2026-03-04',
        form: 'pedsReturn',
        answers: childOnArt('Continue'),
        facts: { plan: PLANS.Continue, regimenCurrent: REGIMEN_PED, returnDate: '2026-04-01' },
      },
    ],
  },
  {
    patient: 'K',
    sex: 'M',
    birthdate: '2021-03-31',
    visits: [
      {
        day: '2026-03-06',
        form: 'pedsReturn',
        answers: childOnArt('Continue'),
        facts: { plan: PLANS.Continue, regimenCurrent: REGIMEN_PED, returnDate: '2026-04-03' },
      },
    ],
  },
  {
    patient: 'L',
    sex: 'F',
    birthdate: '2011-03-31',
    visits: [
      {
        day: '2026-03-12',
        form: 'adultReturn',
        answers: {
          onArt: NO,
          arvPlan: PLANS['Start ARVs'],
          arvStartReason: ['7fa72118-ef2a-4694-993a-014440024bbc'],
          artStartedAdult: [REGIMEN],
        },
        added: 'the reason to start, "Test and treat", which the form insists on',
        facts: {
          plan: PLANS['Start ARVs'],
          regimenStarted: REGIMEN,
          returnDate: '2026-03-26',
        },
      },
    ],
  },
  {
    patient: 'M',
    sex: 'M',
    birthdate: '2006-04-01',
    visits: [
      {
        day: '2026-03-18',
        form: 'adultReturn',
        answers: onArt('Continue'),
        facts: { plan: PLANS.Continue, regimenCurrent: REGIMEN, returnDate: '2026-04-15' },
      },
    ],
  },
  {
    patient: 'N',
    sex: 'M',
    birthdate: '2002-11-05',
    visits: [
      {
        day: '2026-01-29',
        time: '10:00',
        tried: { form: 'adultReturn', answers: onArt('Continue') },
        direct:
          'no form for an adult that opens here takes a regimen without a return date, and a form saves a past visit with its day alone, not 10:00',
        facts: { regimenCurrent: REGIMEN },
      },
    ],
  },
];
