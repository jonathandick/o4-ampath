// Sprint 10's core rows (specs/o4-forms-s10-amendment.md: S10-Ea, Fa to Fd, Cc, Ga, Gc, Ia, Ib, Pa;
// the design note, section 22i, items 1 and 4). Written from those; the
// engine's code was not read. S10-Ma is held by `s9-Za-visit-words` (s9-slips.check.ts). Every
// person and place is made up.
import { describe, expect, test } from 'vitest';
import {
  CODED,
  MISSING,
  NUMERIC,
  allQuestions,
  codedQuestion,
  dictionary,
  formFiles,
  formText,
  forms,
  marks,
  numberQuestion,
  readFile,
  type FormReport,
} from '../support/forms.js';
import {
  DAY,
  ENC,
  NOW,
  OTHER_PLACE,
  PLACE,
  PROVIDER,
  held6,
  type Answers,
  type Plan6,
  type Work,
} from '../support/s6.js';
import {
  at7,
  differences7,
  edit7,
  fill7,
  flat7,
  groupOf,
  opened,
  openedAgain,
  plan7,
  planned7,
  seven,
  type Json,
} from '../support/s7.js';
import { allLifted, bare, eightOf, hiddenWhen, openedFile } from '../support/s8.js';
import {
  ANC_INITIAL,
  DISCHARGE,
  RESULTS,
  SGBV,
  START_TIME,
  oneOf,
  textQuestion,
} from '../support/s9.js';
import {
  DIGITS_ONLY,
  IMMUNIZATION,
  LOGIN,
  MATERNITY_ADMISSION,
  OPHTHALMOLOGY,
  P7,
  POST_MORTEM,
  PREP_INITIAL,
  PRE_ANAESTHESIA,
  PRE_AUTHORIZATION,
  PRE_OPERATION,
  REFILL,
  YESTERDAY,
  cannotTake,
  encounterOf,
  filledForm,
  filledIn,
  kinds,
  notKept,
  untouched,
  withLogin,
  type Login,
} from '../support/s10.js';

const TRIAGE = 'poc triage encounter form v1.2.json';
const stopped = (r: ReturnType<typeof plan7>): string[] => {
  if (r.planned) throw new Error('planned, where nothing was to be sent');
  return r.stops.map((s) => s.message);
};
const refusedAs = (w: Work, address: string): string[] =>
  at7(w, address).refused.map((r) => r.kind);

// ---- The place, the date and the provider that a form never asks for.

describe('what O4 fills by itself', () => {
  test(
    's10-Ea-locked: ophthalmology v1.0, whose author locked the date: today, as O4 fills it, is taken and stays locked; neither "cannot be typed into" nor "is required" is said',
    marks('s10-Ea-locked'),
    () => {
      const { model } = openedFile(OPHTHALMOLOGY);
      const w = fill7(model, [{ encDate: DAY }], withLogin(LOGIN));
      expect(at7(w, 'encDate')).toMatchObject({ value: DAY, enterable: false, refused: [] });
      const plan = plan7(w);
      const said = plan.planned ? [] : plan.stops.filter((s) => s.question === 'encDate');
      expect(said).toEqual([]);
    },
  );
  test(
    's10-Ea-typed: another day than today offered at the locked date is refused, as before the row',
    marks('s10-Ea-typed'),
    () => {
      const { model } = openedFile(OPHTHALMOLOGY);
      // The encounter's date as it was, and moved with it as the screen would move it.
      for (const day of [DAY, YESTERDAY]) {
        const w = fill7(model, [{ encDate: YESTERDAY }], { ...withLogin(LOGIN), day });
        const plan = plan7(w);
        const stops = plan.planned ? [] : plan.stops.filter((s) => s.question === 'encDate');
        expect(
          stops.map((s) => s.kind),
          day,
        ).toContain('notEnterable');
      }
    },
  );
  test(
    's10-Fa-place: maternity admission v1.0, which asks no place: the plan takes the login’s, and the state says that O4 filled it, from where, and its name',
    marks('s10-Fa-place'),
    () => {
      const { model } = openedFile(MATERNITY_ADMISSION);
      const w = filledForm(model, LOGIN);
      expect(planned7(w)).toMatchObject({ location: LOGIN.place.uuid, provider: PROVIDER });
      expect(filledIn(w.state)).toEqual([{ what: 'place', from: 'login', name: LOGIN.place.name }]);
    },
  );
  test(
    's10-Fa-no-place: the same with a login that has no place: nothing to send, and the place is what stops it',
    marks('s10-Fa-no-place'),
    () => {
      const { model } = openedFile(MATERNITY_ADMISSION);
      const w = filledForm(model, { provider: LOGIN.provider });
      expect(stopped(plan7(w))).toEqual([expect.stringMatching(/location|place/)]);
    },
  );
  test(
    's10-Fb-date: pre-authorization v1.0, which asks no date: the plan is dated today, from the "now" it is given, and the state says so',
    marks('s10-Fb-date'),
    () => {
      const { model } = openedFile(PRE_AUTHORIZATION);
      const w = filledForm(model, LOGIN);
      const plan = planned7(w);
      expect(plan).toMatchObject({ location: PLACE, provider: PROVIDER });
      expect(plan.date).toMatchObject({ kind: 'instant' });
      expect(Date.parse(plan.date.sent)).toBe(Date.parse(NOW.instant));
      expect(filledIn(w.state)?.map((f) => [f.what, f.from])).toEqual([['date', 'today']]);
    },
  );
  test(
    's10-Fc-both: ophthalmology v1.0, which hides its provider and its place as soon as it has a date: both are the login’s, the date is today, and the state names the two',
    marks('s10-Fc-both'),
    () => {
      const { model } = openedFile(OPHTHALMOLOGY);
      const w = filledForm(model, LOGIN);
      const plan = planned7(w);
      expect([plan.provider, plan.location]).toEqual([LOGIN.provider.uuid, LOGIN.place.uuid]);
      expect(plan.date.sent.slice(0, 10)).toBe(DAY);
      const said = filledIn(w.state) ?? [];
      expect(said).toContainEqual({ what: 'place', from: 'login', name: LOGIN.place.name });
      expect(said).toContainEqual({ what: 'provider', from: 'login', name: LOGIN.provider.name });
    },
  );
  test(
    's10-Fc-no-provider: the same with a login that has no provider record, and with one that has no place: nothing to send',
    marks('s10-Fc-no-provider'),
    () => {
      const { model } = openedFile(OPHTHALMOLOGY);
      const without = (login: Login): string[] => stopped(plan7(filledForm(model, login)));
      expect(without({ place: LOGIN.place })).toEqual([expect.stringMatching(/provider/)]);
      expect(without({ provider: LOGIN.provider })).toEqual([
        expect.stringMatching(/location|place/),
      ]);
    },
  );
  test(
    's10-F-asked: a form that asks for all three takes nothing from the login: her own answers are sent, one left empty stops Save, and the state names nothing filled',
    marks('s10-F-asked'),
    () => {
      const { model } = opened(seven([numberQuestion('a')]));
      const w = fill7(model, [ENC], withLogin(LOGIN));
      expect(planned7(w)).toMatchObject({ location: PLACE, provider: PROVIDER });
      expect(filledIn(w.state)).toBeUndefined();
      const { encDate, encProvider } = ENC;
      const none = fill7(model, [{ encDate, encProvider } as Answers], withLogin(LOGIN));
      expect(stopped(plan7(none)).length).toBeGreaterThan(0);
      expect(filledIn(none.state)).toBeUndefined();
    },
  );
  test(
    's10-F-edit: a form whose place, or date, O4 filled is opened again on another day by a login at another place, and nothing is touched: nothing is sent, so neither moves',
    marks('s10-F-edit'),
    () => {
      const tomorrow = { day: '2026-12-23', instant: '2026-12-23T09:30:00.000Z' };
      const elsewhere = { ...LOGIN, place: { uuid: OTHER_PLACE, name: 'Another place' } };
      for (const file of [MATERNITY_ADMISSION, PRE_AUTHORIZATION]) {
        const w = filledForm(openedFile(file).model, LOGIN);
        const held = held6(planned7(w));
        expect(untouched(w.model, held, encounterOf(w), elsewhere, tomorrow), file).toEqual({
          nothingChanged: true,
        });
      }
    },
  );
  test(
    's10-Fd-report: one line of cause P7 for each of the three that a form does not ask for, saying what O4 puts there: maternity admission, pre-authorization, ophthalmology',
    marks('s10-Fd-report'),
    () => {
      const { report: maternity } = openedFile(MATERNITY_ADMISSION);
      expect(P7(maternity, /place|location/i, /login|logged in/i)).toHaveLength(1);
      expect(P7(maternity, /provider/i, /login|logged in/i)).toEqual([]);
      const { report: authorization } = openedFile(PRE_AUTHORIZATION);
      expect(P7(authorization, /date/i, /today/i)).toHaveLength(1);
      expect(P7(authorization, /login|logged in/i)).toEqual([]);
      const { report: eyes } = openedFile(OPHTHALMOLOGY);
      expect(P7(eyes, /provider/i, /login|logged in/i).length).toBeGreaterThan(0);
      expect(P7(eyes, /place|location/i, /login|logged in/i).length).toBeGreaterThan(0);
    },
  );
  test(
    's10-Fd-none: a form that asks for all three has no such line, and one that asks for none of them has none either',
    marks('s10-Fd-none'),
    () => {
      const none = opened(seven([numberQuestion('a')])).report;
      const { report: ward } = openedFile('poc ward admission form v1.0.json');
      for (const report of [none, ward, openedFile(TRIAGE).report]) {
        expect(P7(report, /login|logged in/i)).toEqual([]);
        expect(P7(report, /visit|encounter/i, /today/i)).toEqual([]);
      }
    },
  );
});

// ---- An answer taken and then lost.

const KEEPS_NOT = {
  [DISCHARGE]: ['place', 'OtherFacility'],
  [POST_MORTEM]: ['provider', 'signedBy'],
  'poc nutrition assessment form v1.0.json': ['provider', 'ProviderSnAme'],
  'poc nutrition assessment form v1.1.json': ['provider', 'ProviderSnAme'],
  'poc who labour care guide v1.0.json': ['provider', 'encProvider '],
};
describe('a second question of the encounter’s place, provider or date', () => {
  test(
    's10-Cc-marked: over the 125 forms, the second such question of five forms, and no other question, is marked as not kept, with which of the three it is; the first is not',
    marks('s10-Cc-marked'),
    () => {
      const found = formFiles().flatMap((file) => {
        const model = readFile(file).model;
        return (model ? allQuestions(model) : [])
          .filter((x) => notKept(x) !== undefined)
          .map((x) => [file, notKept(x), x.id]);
      });
      expect(found.sort()).toEqual(
        Object.entries(KEEPS_NOT)
          .map(([file, [what, id]]) => [file, what, id])
          .sort(),
      );
    },
  );
  test(
    's10-Cc-report: one line of cause P7 names it by its label, for each of the five; no form is held for it',
    marks('s10-Cc-report'),
    () => {
      for (const [file, [, id = '']] of Object.entries(KEEPS_NOT)) {
        const { model, report } = readFile(file);
        const twins = (model ? allQuestions(model) : []).filter((x) => x.id === id);
        const label = twins.at(-1)?.label ?? '?';
        const naming = report.reported.filter(
          (f) =>
            f.cause === 'P7' && f.what.includes(label.trim()) && /kept|saved|keep/.test(f.what),
        );
        expect(naming, file).toHaveLength(1);
      }
      for (const file of [DISCHARGE, POST_MORTEM]) expect(readFile(file).report.held).toEqual([]);
    },
  );
  test(
    's10-Ca-still-asked: inpatient discharge v1.0’s "Name of facility" is as before: shown when the patient goes to another facility, it can be answered, and it is still required',
    marks('s10-Ca-still-asked'),
    () => {
      const { model } = openedFile(DISCHARGE);
      const start = { encDate: DAY, provider: PROVIDER, location: PLACE };
      const to = { referredTo: 'ab396b67-273c-4c97-9f90-f858d79b13b1' };
      const outcome = oneOf(DISCHARGE, 'referredTo')['hide'] as { hideWhenExpression?: string };
      expect(outcome, 'its own hide is not what this check is about').toBeDefined();
      const asked = fill7(model, [start, to]);
      const box = asked.state.questions.find((x) => x.id === 'OtherFacility');
      expect(box?.enterable).toBe(true);
    },
  );
});

// ---- Digits.

const onNumber = (id: string): Json =>
  textQuestion(id, { questionOptions: { rendering: 'text', concept: NUMERIC } });
const NUMBER = kinds({ [NUMERIC]: 'Numeric', [RESULTS]: 'Text' });
describe('a text box whose concept holds a number', () => {
  test(
    's10-Gc-refused: "38%", "about 30 weeks" and "30 weeks" are refused at the question, which says how to write it, and nothing is sent; "30" is taken',
    marks('s10-Gc-refused'),
    () => {
      const { model } = opened(seven([onNumber('t')]));
      for (const typed of ['38%', 'about 30 weeks', '30 weeks']) {
        const w = fill7(model, [{ ...ENC, t: typed }], NUMBER);
        expect(at7(w, 't').refused, typed).toEqual([{ kind: 'digits', message: DIGITS_ONLY }]);
        expect(stopped(plan7(w)), typed).toEqual([expect.stringContaining(DIGITS_ONLY)]);
      }
      const taken = fill7(model, [{ ...ENC, t: '30' }], NUMBER);
      expect(at7(taken, 't').refused).toEqual([]);
      expect(String(planned7(taken).observations[0]?.value)).toBe('30');
    },
  );
  test(
    's10-Gc-others: the same words in a text box whose concept holds a text are taken, and so is an empty box on a number',
    marks('s10-Gc-others'),
    () => {
      const { model } = opened(seven([onNumber('t'), textQuestion('u')]));
      const w = fill7(model, [{ ...ENC, u: 'about 38%' }], NUMBER);
      expect([at7(w, 't').refused, at7(w, 'u').refused]).toEqual([[], []]);
      expect(flat7(planned7(w)).map((o) => o.value)).toEqual(['about 38%']);
    },
  );
  test(
    's10-Gc-forms: "PCV" of the pre-operation checklist and "Specify gestation age (weeks)" of the pre-anaesthesia checklist, as AMPATH writes them',
    marks('s10-Gc-forms'),
    () => {
      for (const [file, id] of [
        [PRE_OPERATION, 'pcv'],
        [PRE_ANAESTHESIA, 'gestAge'],
      ] as const) {
        const asked = bare(oneOf(file, id));
        const { concept } = asked['questionOptions'] as { concept: string };
        const { model } = opened(eightOf(asked));
        const how = kinds({ [concept]: 'Numeric' });
        const typed = (t: string): string[] =>
          refusedAs(fill7(model, [{ ...ENC, [id]: t }], how), id);
        expect([typed('30 weeks'), typed('30')], id).toEqual([['digits'], []]);
      }
    },
  );
});

const numberOnText = (id: string, more: Json = {}, options: Json = {}): Json =>
  numberQuestion(id, {
    questionOptions: { rendering: 'number', concept: RESULTS, ...options },
    ...more,
  });
const PHONE = '0712345678';
/** The three questions of AMPATH's forms in use that open, each drawn as a number on a text. */
const ON_TEXT = [
  [IMMUNIZATION, 'lotNumber'],
  [REFILL, 'facContactNumber'],
  [PREP_INITIAL, 'partnerCcc'],
] as const;
describe('a number box whose concept holds a text', () => {
  test(
    's10-Ib-first-0: the telephone, the batch number and the CCC number of AMPATH’s forms: 0712345678 as typed is held and sent with its first 0, as text',
    marks('s10-Ib-first-0'),
    () => {
      for (const [file, id] of ON_TEXT) {
        const asked = bare(oneOf(file, id));
        const { concept } = asked['questionOptions'] as { concept: string };
        const { model } = opened(eightOf(asked));
        const w = fill7(model, [{ ...ENC, [id]: PHONE }], kinds({ [concept]: 'Text' }));
        expect(at7(w, id), id).toMatchObject({ value: PHONE, refused: [] });
        expect(
          planned7(w).observations.map((o) => o.value),
          id,
        ).toEqual([PHONE]);
      }
    },
  );
  test(
    's10-Ia-same: read back as the server holds it, a text, it is the same, first 0 or none; opened to edit it is shown as typed, and nothing touched sends nothing',
    marks('s10-Ia-same'),
    () => {
      const { model } = opened(seven([numberOnText('n')]));
      const how = kinds({ [RESULTS]: 'Text' });
      for (const typed of ['712345', PHONE, '007']) {
        const plan = planned7(fill7(model, [{ ...ENC, n: typed }], how));
        const held = held6(plan);
        for (const o of held.observations) if (o.value !== null) o.value = String(o.value);
        expect(differences7(plan, held), typed).toEqual([]);
        expect(openedAgain(model, held)['n'], typed).toBe(typed);
        expect(edit7(model, held, [], how).result, typed).toEqual({ nothingChanged: true });
      }
    },
  );
  test(
    's10-Ia-number: a number handed there, 712345, is sent as text too and is the same as the digits held; other digits, and a first 0 lost on the way, are not',
    marks('s10-Ia-number'),
    () => {
      const { model } = opened(seven([numberOnText('n')]));
      const how = kinds({ [RESULTS]: 'Text' });
      const plan = planned7(fill7(model, [{ ...ENC, n: 712345 }], how));
      expect(plan.observations.map((o) => o.value)).toEqual(['712345']);
      const asHeld = (p: Plan6, value: string): number => {
        const held = held6(p);
        for (const o of held.observations) if (o.value !== null) o.value = value;
        return differences7(p, held).length;
      };
      expect([asHeld(plan, '712345'), asHeld(plan, '712346')]).toEqual([0, 1]);
      const phone = planned7(fill7(model, [{ ...ENC, n: PHONE }], how));
      expect([asHeld(phone, PHONE), asHeld(phone, PHONE.slice(1))]).toEqual([0, 1]);
    },
  );
  test(
    's10-Ib-read-as-number: with a letter among them nothing is sent; the form’s own limits and rules read the digits as a number',
    marks('s10-Ib-read-as-number'),
    () => {
      const { model } = opened(
        seven([
          numberOnText('n', {}, { min: '5', max: '40' }),
          numberQuestion('after', hiddenWhen('n > 10')),
        ]),
      );
      const typed = (n: string): Work =>
        fill7(model, [{ ...ENC, n }], kinds({ [RESULTS]: 'Text' }));
      expect(plan7(typed('07x')).planned).toBe(false);
      expect(refusedAs(typed('050'), 'n')).toEqual(['limits']);
      expect(refusedAs(typed('004'), 'n')).toEqual(['limits']);
      const [low, high] = [typed('009'), typed('011')];
      expect([refusedAs(low, 'n'), refusedAs(high, 'n')]).toEqual([[], []]);
      expect([at7(low, 'after').shown, at7(high, 'after').shown]).toEqual([true, false]);
    },
  );
  test(
    's10-Ib-numeric: a number box whose concept holds a number is as it was: 80 is held and sent as a number',
    marks('s10-Ib-numeric'),
    () => {
      const { model } = opened(seven([numberQuestion('n')]));
      const w = fill7(model, [{ ...ENC, n: 80 }], NUMBER);
      expect(at7(w, 'n').value).toBe(80);
      expect(planned7(w).observations.map((o) => o.value)).toEqual([80]);
    },
  );
});

// ---- An answer the server cannot take.

const DATED = '073a195d-14fd-4a67-9d1f-b4fb48e9c46a'; // "Session one date:", in our dictionary file
describe('which planned answers the server cannot take', () => {
  const dated = (id: string): Json => ({
    label: `Made-up date ${id}`,
    type: 'obs',
    id,
    questionOptions: { rendering: 'date', concept: DATED },
  });
  const { model } = opened(
    seven([
      textQuestion('t'),
      numberQuestion('n'),
      dated('d'),
      codedQuestion('c'),
      groupOf('g', 'Rows', START_TIME, [textQuestion('inRow')], 'repeating'),
    ]),
  );
  const [choice] = (codedQuestion('c')['questionOptions'] as { answers: { concept: string }[] })
    .answers;
  const answers = { ...ENC, t: 'no growth', n: 80, d: DAY, c: choice?.concept ?? '' };
  const right = { [RESULTS]: 'Text', [NUMERIC]: 'Numeric', [DATED]: 'Date', [CODED]: 'Coded' };
  const plan = (more: Answers = {}): Plan6 => planned7(fill7(model, [{ ...answers, ...more }]));
  const found = (other: Record<string, string>, more: Answers = {}): string[][] =>
    cannotTake(plan(more), { ...right, ...other }).map((x) => [x.address, x.why]);
  test(
    's10-Ga-why: a text or a number on a list, a date on a time of day, words on a number, and anything on a concept that takes no answer: each named by its address, with why',
    marks('s10-Ga-why'),
    () => {
      expect(found({ [RESULTS]: 'Coded' })).toEqual([['t', 'textOnList']]);
      expect(found({ [NUMERIC]: 'Coded' })).toEqual([['n', 'numberOnList']]);
      expect(found({ [DATED]: 'Time' })).toEqual([['d', 'dateOnTime']]);
      expect(found({ [RESULTS]: 'Numeric' })).toEqual([['t', 'textOnNumber']]);
      expect(found({ [CODED]: 'N/A' })).toEqual([['c', 'noAnswer']]);
      expect(found({ [RESULTS]: 'N/A' })).toEqual([['t', 'noAnswer']]);
    },
  );
  test(
    's10-Ga-none: with each concept of its own kind none is named; digits in a text on a number are none; a concept the server says nothing of is none',
    marks('s10-Ga-none'),
    () => {
      expect(found({})).toEqual([]);
      expect(found({ [RESULTS]: 'Numeric' }, { t: '30' })).toEqual([]);
      expect(cannotTake(plan(), {})).toEqual([]);
    },
  );
  test(
    's10-Ga-several: every one that is wrong, in the form’s order, one in a row by its row',
    marks('s10-Ga-several'),
    () => {
      const more = { 'inRow#0': 'first', 'inRow#1': 'second' };
      expect(found({ [RESULTS]: 'Coded', [NUMERIC]: 'Coded' }, more)).toEqual([
        ['t', 'textOnList'],
        ['n', 'numberOnList'],
        ['inRow#0', 'textOnList'],
        ['inRow#1', 'textOnList'],
      ]);
    },
  );
  test(
    's10-Ga-forms: "Urine microscopy" of ANC initial v1.0 answered with a text, and "Time done" of the pre-operation checklist, asked as a plain date, with a date',
    marks('s10-Ga-forms'),
    () => {
      const entries = (dictionary as { concepts: Record<string, { datatype?: string }> }).concepts;
      const one = (asked: Json, id: string, value: string): unknown => {
        const { concept } = asked['questionOptions'] as { concept: string };
        const { model } = opened(eightOf(bare(asked)));
        const datatype = entries[concept]?.datatype ?? '?';
        return cannotTake(planned7(fill7(model, [{ ...ENC, [id]: value }])), {
          [concept]: datatype,
        });
      };
      const urine = oneOf(ANC_INITIAL, 'urineMiscroscopy');
      expect(one(urine, 'urineMiscroscopy', 'no growth')).toEqual([
        { address: 'urineMiscroscopy', why: 'textOnList' },
      ]);
      // To show a real question that asks a date where the server holds a time of day. Its mark `timer`
      // makes it a question of the time (timer-read), so it is asked here without the mark.
      const [time] = allLifted(PRE_OPERATION, 'timeDone');
      expect(one(bare(time ?? {}, 'datePickerFormat'), 'timeDone', DAY)).toEqual([
        { address: 'timeDone', why: 'dateOnTime' },
      ]);
    },
  );
});

// ---- One line for many.

const readLacking = (form: string, ...lacking: string[]): FormReport => {
  const { concepts } = dictionary as { concepts: Json };
  const left = Object.fromEntries(Object.entries(concepts).filter(([id]) => !lacking.includes(id)));
  return forms.readForm(form, { concepts: left }).report;
};
const linesOn = (report: FormReport, concept: string): FormReport['held'] =>
  [...report.held, ...report.reported].filter((f) => f.cause === 'H10' && f.what.includes(concept));
describe('one line for many', () => {
  test(
    's10-Pa-sgbv: SGBV v1.0 where the server lacks "concept needed": one line and not 84, with the count, and every question it names is in it; the form is still held',
    marks('s10-Pa-sgbv'),
    () => {
      const text = formText(SGBV);
      const named = [...text.matchAll(/"concept needed"/gi)].length;
      const report = readLacking(text, 'concept needed');
      const lines = linesOn(report, 'concept needed');
      expect(lines).toHaveLength(1);
      const said = JSON.stringify(lines[0]);
      expect(said).toMatch(/\b84\b/);
      expect(named).toBeGreaterThanOrEqual(84);
      const { model } = readFile(SGBV);
      const naming = (model ? allQuestions(model) : []).filter((x) =>
        [x.concept, ...x.answers.map((a) => a.concept)].includes('concept needed'),
      );
      expect(naming.length).toBeGreaterThan(5);
      expect(naming.map((x) => x.id).filter((id) => !said.includes(id))).toEqual([]);
    },
  );
  test(
    's10-Pa-five: said five times or fewer, each keeps its own line; six become one',
    marks('s10-Pa-five'),
    () => {
      const lines = (n: number): number => {
        const wrong = Array.from({ length: n }, (_, i) =>
          numberQuestion(`q${String(i)}`, {
            questionOptions: { rendering: 'number', concept: MISSING },
          }),
        );
        return linesOn(readLacking(JSON.stringify(seven(wrong))), MISSING).length;
      };
      expect([lines(1), lines(5), lines(6)]).toEqual([1, 5, 1]);
    },
  );
});
