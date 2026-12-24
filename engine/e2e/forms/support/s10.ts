// What sprint 10's core and backend checks need (specs/o4-forms-s10-amendment.md, its rows approved
// for sprint 10; the design note, section 22i, item 4), typed from those two
// alone; the engine's code was not read. A name section 22i states and nobody has built is asked for
// as it writes it, and its check is on e2e/forms/pending.json. Every person and place is made up.
import { answerForm, type Core } from '../../forms-count/support/answer.js';
import { allQuestions, forms, type Finding, type FormModel, type FormReport } from './forms.js';
import {
  DAY,
  MALARIA,
  NOW,
  PLACE,
  PROVIDER,
  WOMAN_A,
  engine,
  type Answers,
  type Plan6,
  type Work,
} from './s6.js';
import type { Json, With } from './s7.js';
import { api, date, type FormState } from './state.js';

export const MATERNITY_ADMISSION = 'poc maternity admission form v1.0.json';
export const PRE_AUTHORIZATION = 'poc pre authorization form v1.0.json';
export const OPHTHALMOLOGY = 'poc ophthamology clinical form v1.0.json';
export const POST_MORTEM = 'poc post moterm form v1.0.json';
export const IMMUNIZATION = 'poc immunization encounter form v1.0.json';
export const REFILL = 'poc medication refill encounter form v1.6.json';
export const PREP_INITIAL = 'poc pre exposure prophylaxis initial encounter form v1.4.json';
export const PRE_ANAESTHESIA = 'poc pre anaesthesia checklist v1.0.json';
export const PRE_OPERATION = 'poc pre operation checklist clinical form v1.0.json';

export const YESTERDAY = '2026-12-21';

// ---- What O4 fills by itself.

export interface Login {
  place?: { uuid: string; name: string };
  provider?: { uuid: string; name: string };
}
export const LOGIN = {
  place: { uuid: '10d00000-0000-4000-8000-0000000000c1', name: 'Made-up Outpatient Clinic' },
  provider: { uuid: '10d00000-0000-4000-8000-0000000000b1', name: 'Made-up Clinician' },
};
export interface FilledByO4 {
  what: 'date' | 'place' | 'provider';
  from: 'today' | 'login';
  name?: string;
}
/** `FormState.filled`: what O4 filled by itself; nothing where the form asks for all three. */
export const filledIn = (state: FormState): FilledByO4[] | undefined =>
  (state as unknown as { filled?: FilledByO4[] }).filled;
export const withLogin = (login: Login, facts: Json = {}): With => ({ facts: { ...facts, login } });
/**
 * One of the three forms filled whole, by the new count's rule of answering
 * (e2e/forms-count/support/answer.ts), with what a server might list made up.
 */
export function filledForm(model: FormModel, login: Login): Work {
  const got = answerForm({
    model,
    core: forms as unknown as Core,
    listed: {
      providers: [PROVIDER],
      places: [PLACE],
      drug: [MALARIA],
      problem: [MALARIA],
      diagnosis: [MALARIA],
      conceptAnswers: {},
      datatypes: {},
      holds: () => true,
    },
    days: { today: DAY, yesterday: YESTERDAY, visitBegan: YESTERDAY },
    input: { patient: WOMAN_A, login },
  });
  if ('cause' in got) throw new Error(`not filled: ${JSON.stringify(got)}`);
  return { model, state: got.state, answers: got.answers };
}
/** The answers to the form's own questions of the encounter's date, place and provider. */
export const encounterOf = (w: Work): Answers =>
  Object.fromEntries(
    Object.entries(w.answers).filter(([id]) =>
      /^encounter(Datetime|Location|Provider)$/.test(
        allQuestions(w.model).find((x) => x.id === id)?.save ?? '',
      ),
    ),
  );

// ---- An answer that is not kept.

export const notKept = (question: { settings: Json }): unknown => question.settings['notKept'];
/** The report's entries of cause P7 whose words match all the patterns. */
export const P7 = (report: FormReport, ...words: RegExp[]): Finding[] =>
  report.reported.filter(
    (f) => f.cause === 'P7' && words.every((w) => w.test(`${f.what} ${JSON.stringify(f.where)}`)),
  );

// ---- An answer the server cannot take.

export type Why = 'noAnswer' | 'textOnList' | 'numberOnList' | 'dateOnTime' | 'textOnNumber';
export function cannotTake(
  plan: Plan6,
  datatypes: Record<string, string>,
): { address: string; why: Why }[] {
  const f = (forms as unknown as Record<string, unknown>)['cannotTake'];
  if (typeof f !== 'function') throw new Error('@o4/forms has no cannotTake (section 22i, item 4)');
  return (f as (p: Plan6, d: Record<string, string>) => { address: string; why: Why }[])(
    plan,
    datatypes,
  );
}

// ---- Digits.

export const DIGITS_ONLY = 'This answer is kept as a number. Enter digits only, for example 30.';
/** What kind of answer the server holds each concept with, handed as the screen hands it. */
export const kinds = (conceptDatatypes: Record<string, string>): With => ({
  facts: { conceptDatatypes },
});

// ---- A saved form opened to edit with the login of today, nothing touched.

export function untouched(
  model: FormModel,
  held: Parameters<typeof engine.planEdit>[3],
  enc: Answers,
  login: Login,
  now = NOW,
): ReturnType<typeof engine.planEdit> {
  const answers = { ...engine.readAnswers(model, held), ...enc };
  const saved = { observations: held.observations };
  const state = api.workOut(model, {
    patient: WOMAN_A,
    encounterDate: date(held.instant.slice(0, 10)),
    answers,
    login,
    saved,
    fetched: { saved },
  } as unknown as Parameters<typeof api.workOut>[1]);
  return engine.planEdit(model, state, api.dropHidden(answers, state), held, now);
}
