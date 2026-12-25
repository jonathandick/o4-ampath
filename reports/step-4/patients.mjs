// The ten invented patients of MOH 731 line 3.1, "Starting ART", as answers and dates, for
// reports/step-1a/make-records.mjs, which makes records of them as it does of line 3.2's fourteen.
//
// What each patient is comes from docs/reports/moh-731/starting-art.patients.json, which is not this
// file's to change. Every date there is of 2030; here it is the same day of 2026. make-records.mjs
// reads the dates out of that file's own words and stops if a date below is not among them.
//
// The people are invented: no name, birthday or number below belongs to anyone. Their letters are
// also line 3.2's, for other people: here they are "patient A of line 3.1".
import {
  FORMS as RETURN_FORMS,
  PLANS as PLANS_OF_3_2,
  QUESTIONS as QUESTIONS_OF_3_2,
  REGIMEN,
  REGIMEN_PED,
  YEARS_BACK,
} from '../step-1a/patients.mjs';

export { YEARS_BACK };
export const PATIENTS_FILE = 'docs/reports/moh-731/starting-art.patients.json';

/** What this list has of its own: see reports/step-1a/make-records.mjs. */
export const LIST = {
  step: 'step 4',
  idOf: (what) => `line 3.1, ${what}`,
  familyName: 'Startline',
  recordsFile: 'reports/step-4/records.json',
  what: 'Step 4: the ten invented patients of MOH 731 line 3.1 as records on the Docker test backend, beside line 3.2’s fourteen. Made-up data. Written by reports/4.sh --records; not edited by hand.',
};

/** Line 3.2's questions, and the two line 3.1 adds; "taken before" only the older program reads. */
export const QUESTIONS = {
  ...QUESTIONS_OF_3_2,
  startDate: 'a89d200a-1350-11df-a1f1-0026b9348838', // 1499
  transferIn: '35ed8aad-d6fa-429e-961a-c877e1ad4953', // 7015
  takenBefore: 'a89e831e-1350-11df-a1f1-0026b9348838', // 1633
};

const YES = 'a899b35c-1350-11df-a1f1-0026b9348838';
const NO = 'a899b42e-1350-11df-a1f1-0026b9348838';
const NONE = 'a899e0ac-1350-11df-a1f1-0026b9348838';
export const PLANS = {
  ...PLANS_OF_3_2,
  'Not on ARVs': NONE,
  'Change regimen': 'a89b7c50-1350-11df-a1f1-0026b9348838',
};
/** Atazanavir (6159): the paediatric forms' only other regimen with a public number; what J changes to. */
const REGIMEN_PED_NEW = 'a8afbf9e-1350-11df-a1f1-0026b9348838';
const TEST_AND_TREAT = '7fa72118-ef2a-4694-993a-014440024bbc';

/** What both initial forms insist on and line 3.1 does not read; the dates only for a transfer in. */
const FIRST_VISIT = {
  ampathCatchment: 'a899b50a-1350-11df-a1f1-0026b9348838', // unknown
  pointTesting: '1219f85c-31dd-4212-92ac-77926fa5ba03', // HTS
  dateConfHivPos: '2025-01-15',
  enrolDate: '2025-02-03',
  transferCounty: 'An invented county',
  htsname: 'Not known: an invented clinic',
  patientCategorization: '81033c9e-80d4-445a-9899-3a6a9c9520ee', // well
};

/** AMPATH's two initial forms, not opened or saved from here before, and the adult return form. */
export const FORMS = {
  adultInitial: {
    file: 'poc adult initial encounter form v1.8',
    record: 'b7a1f2e0-03a3-4c1e-9d0f-0f4a5e3c2c03',
    fields: { date: 'encDate', provider: 'provider', place: 'location' },
    returnDate: 'tca',
    rest: {
      ...RETURN_FORMS.adultReturn.rest,
      ...FIRST_VISIT,
      popType: '79ab66e0-4248-491e-be7c-cddaa89bb0d7', // general population
      whoStageEnrol: 'a89b33d0-1350-11df-a1f1-0026b9348838', // 1
      fpMethod: NONE,
      artAdherence: 'a8b0f882-1350-11df-a1f1-0026b9348838', // good
      cryptPreemptive: NONE,
    },
  },
  pedsInitial: {
    file: 'poc pediatric initial encounter form v2.0',
    record: 'b7a1f2e0-03a3-4c1e-9d0f-0f4a5e3c2c04',
    fields: { date: 'encDate', provider: 'provider', place: 'location' },
    returnDate: '__LHntKJvqG',
    rest: {
      ...RETURN_FORMS.pedsReturn.rest,
      ...FIRST_VISIT,
      everAttendedSchool: YES,
      __st1wJH68r: NO, // no new WHO stage
      arvChangeReason: 'a8a07b10-1350-11df-a1f1-0026b9348838', // new drug available; asked at "Change regimen"
    },
  },
  adultReturn: RETURN_FORMS.adultReturn,
};

/** Not on treatment, and started at this visit: an adult's initial form. */
const starting = {
  transferInControl: NO,
  onArt: NO,
  arvPlan: PLANS['Start ARVs'],
  arvStartReason: [TEST_AND_TREAT],
  artStartedAdult: [REGIMEN],
};

/**
 * Arriving on treatment. Both initial forms refuse "on ART" for a patient not marked as a transfer
 * in, and then insist on where from (7015) and on "ever taken ART in the past?" (1633).
 */
const arriving = {
  transferInControl: YES,
  transferIn: 'a89c301e-1350-11df-a1f1-0026b9348838', // non-AMPATH
  nonAmpathSpecify: 'An invented clinic',
  pastArtUse: NO,
  onArt: YES,
};
const TRANSFER =
  'the form refuses "on ART" for a patient it is not told is a transfer in: so a transfer from an invented clinic outside AMPATH (7015), and "ever taken ART in the past?" (1633) answered "No", which the form then insists on';
/** Seen again on the adult return form, on treatment, with a start date typed. */
const onArtSince = (startDate) => ({
  onArt: YES,
  current_art_regimen_adult: [REGIMEN],
  arvPlan: PLANS.Continue,
  startDate,
});
const started = {
  plan: PLANS['Start ARVs'],
  regimenStarted: REGIMEN,
};
const REASON = 'the reason to start, "Test and treat", which the form insists on';

/** Each patient's visits, in the shape reports/step-1a/patients.mjs explains. */
export const PATIENTS = [
  {
    patient: 'A',
    sex: 'F',
    birthdate: '1992-05-09',
    visits: [
      {
        day: '2026-03-03',
        form: 'adultInitial',
        answers: starting,
        added: REASON,
        facts: { ...started, returnDate: '2026-03-17' },
      },
    ],
  },
  {
    patient: 'B',
    sex: 'M',
    birthdate: '2002-10-17',
    visits: [
      {
        day: '2026-03-31',
        form: 'adultInitial',
        answers: starting,
        added: REASON,
        facts: { ...started, returnDate: '2026-04-14' },
      },
    ],
  },
  {
    patient: 'C',
    sex: 'F',
    birthdate: '1987-08-02',
    visits: [
      {
        day: '2026-04-01',
        form: 'adultInitial',
        answers: starting,
        added: REASON,
        facts: { ...started, returnDate: '2026-04-29' },
      },
    ],
  },
  {
    patient: 'D',
    sex: 'M',
    birthdate: '1984-01-21',
    visits: [
      {
        day: '2026-03-03',
        tried: { form: 'adultInitial', answers: starting },
        direct: 'the form refuses a return date that is not after the visit',
        facts: { ...started, returnDate: '2026-02-28' },
      },
    ],
  },
  {
    patient: 'E',
    sex: 'F',
    birthdate: '2017-12-06',
    visits: [
      {
        day: '2026-03-05',
        form: 'pedsInitial',
        answers: {
          transferInControl: YES,
          transferIn: arriving.transferIn,
          nonAmpathSpecify: arriving.nonAmpathSpecify,
          pastArtUse: YES,
          pastArvDrugsPed: [REGIMEN_PED],
          onArt: NO,
          arvPlan: PLANS['Start ARVs'],
          arvStartReason: [TEST_AND_TREAT],
          artStartedPed: [REGIMEN_PED],
        },
        added:
          'the form refuses "taken ART in the past" for a patient it is not told is a transfer in: so a transfer from an invented clinic outside AMPATH (7015); the reason to start, "Test and treat". It takes past treatment with no date, as the patients file has it',
        facts: {
          plan: PLANS['Start ARVs'],
          regimenStarted: REGIMEN_PED,
          reportedPast: REGIMEN_PED,
          returnDate: '2026-03-19',
        },
      },
    ],
  },
  {
    patient: 'F',
    sex: 'M',
    birthdate: '1976-09-14',
    visits: [
      {
        day: '2026-03-12',
        form: 'adultInitial',
        answers: {
          ...arriving,
          current_art_regimen_adult: [REGIMEN],
          arvPlan: PLANS.Continue,
        },
        added: TRANSFER,
        facts: {
          plan: PLANS.Continue,
          regimenCurrent: REGIMEN,
          returnDate: '2026-04-09',
        },
      },
    ],
  },
  {
    patient: 'G',
    sex: 'F',
    birthdate: '1993-11-03',
    visits: [
      {
        day: '2026-02-20',
        form: 'adultReturn',
        answers: { onArt: NO, arvPlan: PLANS['Not on ARVs'] },
        facts: { plan: PLANS['Not on ARVs'], returnDate: '2026-04-02' },
      },
      {
        day: '2026-04-02',
        form: 'adultReturn',
        answers: onArtSince('2026-03-28'),
        facts: {
          plan: PLANS.Continue,
          regimenCurrent: REGIMEN,
          startDate: '2026-03-28',
          returnDate: '2026-04-30',
        },
      },
    ],
  },
  {
    patient: 'H',
    sex: 'M',
    birthdate: '2007-12-01',
    visits: [
      {
        day: '2026-03-03',
        form: 'adultInitial',
        answers: starting,
        added: REASON,
        facts: { ...started, returnDate: '2026-03-20' },
      },
      {
        day: '2026-03-20',
        form: 'adultReturn',
        answers: onArtSince('2026-02-01'),
        facts: {
          plan: PLANS.Continue,
          regimenCurrent: REGIMEN,
          startDate: '2026-02-01',
          returnDate: '2026-04-17',
        },
      },
    ],
  },
  {
    patient: 'I',
    sex: 'F',
    birthdate: '1996-01-30',
    visits: [
      {
        day: '2026-03-02',
        form: 'adultInitial',
        answers: {
          ...arriving,
          current_art_regimen_adult: [REGIMEN],
          arvPlan: PLANS.Continue,
        },
        added: TRANSFER,
        facts: {
          plan: PLANS.Continue,
          regimenCurrent: REGIMEN,
          returnDate: '2026-03-16',
        },
      },
      {
        day: '2026-03-16',
        form: 'adultReturn',
        answers: onArtSince('2026-03-01'),
        facts: {
          plan: PLANS.Continue,
          regimenCurrent: REGIMEN,
          startDate: '2026-03-01',
          returnDate: '2026-04-13',
        },
      },
    ],
  },
  {
    patient: 'J',
    sex: 'F',
    birthdate: '2014-08-08',
    visits: [
      {
        day: '2026-03-08',
        form: 'pedsInitial',
        answers: {
          ...arriving,
          current_art_regimen_ped: [REGIMEN_PED],
          arvPlan: PLANS['Change regimen'],
          artStartedPed: [REGIMEN_PED_NEW],
        },
        added: TRANSFER,
        facts: {
          plan: PLANS['Change regimen'],
          regimenCurrent: REGIMEN_PED,
          regimenStarted: REGIMEN_PED_NEW,
          returnDate: '2026-04-05',
        },
      },
    ],
  },
];
