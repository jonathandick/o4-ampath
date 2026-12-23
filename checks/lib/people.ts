// The five made-up patients and their histories, as part 4 of the spec words them, and what the
// test backend must hold for them. Used by scenario 4 (as the site stands) and scenario 13 (after
// ./start-over). Every person here is made up; "suppressed" is not verified by a clinician.
import { conceptOf, question, RETURN_FORM } from './answers.ts';
import {
  encountersOf,
  flat,
  patientsNamed,
  valueOf,
  visitsOf,
  type Encounter,
  type Obs,
} from './backend.ts';
import { json } from './repo.ts';

/** A viral load below this many copies a millilitre is taken as suppressed (the WHO's line). */
export const SUPPRESSED_BELOW = 1000;
/** The HIV return kind of visit, by the name the made-up data states for it. */
export const HIV_RETURN = /^adult HIV return visit$/i;
export const VIRAL_LOAD = /viral load/i;
export const CD4 = /CD4/i;

interface Person {
  name: string;
  gender: 'F' | 'M';
  age: number;
  visits: number;
}
export const PEOPLE: Person[] = [
  { name: 'Wanjiru Sample', gender: 'F', age: 34, visits: 3 },
  { name: 'Otieno Sample', gender: 'M', age: 41, visits: 2 },
  { name: 'Achieng Sample', gender: 'F', age: 27, visits: 1 },
  { name: 'Kiprop Sample', gender: 'M', age: 52, visits: 2 },
  { name: 'Njeri Sample', gender: 'F', age: 19, visits: 0 },
];

/** A day as the chart writes it, 23-Sep-2026; some browsers' English says Sept. */
export function written(day: string): RegExp {
  const [y, m, d] = day.split('-');
  const month = 'Jan Feb Mar Apr May Jun Jul Aug Sept? Oct Nov Dec'.split(' ')[Number(m) - 1] ?? '';
  return new RegExp(`\\b${d ?? ''}-${month}-${y ?? ''}\\b`);
}
export const today = (): string => new Date().toISOString().slice(0, 10);
export const dayOf = (instant: string): string => new Date(instant).toISOString().slice(0, 10);
/** The adult return forms saved before today: the history the script made, not what is entered. */
export const earlierForms = (all: Encounter[]): Encounter[] =>
  all.filter(
    (e) => e.form?.display.startsWith(RETURN_FORM) && dayOf(e.encounterDatetime) < today(),
  );
/** Results of a test among encounters, newest first: a number under a concept of that name. */
export function results(encounters: Encounter[], test: RegExp): { day: string; value: number }[] {
  return encounters.flatMap((e) =>
    flat(e.obs)
      .filter((o) => test.test(o.concept.display) && typeof o.value === 'number')
      .map((o) => ({ day: dayOf(e.encounterDatetime), value: o.value as number })),
  );
}
const answered = (e: Encounter, id: string): Obs[] =>
  flat(e.obs).filter((o) => o.concept.uuid === question(id).questionOptions?.concept);
const answers = (e: Encounter, id: string, label: string): boolean =>
  answered(e, id).some((o) => valueOf(o) === conceptOf(id, label));

/** What differs between the test backend and part 4 for one patient, in plain words; none is right. */
export async function differences(name: string): Promise<string[]> {
  const person = PEOPLE.find((p) => p.name === name);
  if (!person) throw new Error(`part 4 has no patient "${name}"`);
  const found = (await patientsNamed(name)).filter((p) => p.name === name);
  const one = found[0];
  if (found.length !== 1 || !one) return [`${String(found.length)} patients of this name, not one`];
  const wrong: string[] = [];
  const say = (right: boolean, words: string) => void (right || wrong.push(words));
  say(one.gender === person.gender, `recorded as ${one.gender}, not ${person.gender}`);
  say(one.age === person.age, `aged ${String(one.age)}, not ${String(person.age)}`);

  const encounters = await encountersOf(one.uuid);
  const earlier = encounters.filter((e) => dayOf(e.encounterDatetime) < today());
  const forms = earlierForms(encounters);
  const visits = (await visitsOf(one.uuid)).filter((v) => dayOf(v.startDatetime) < today());
  say(
    visits.length === person.visits,
    `${String(visits.length)} earlier visits, not ${String(person.visits)}`,
  );
  say(
    forms.length === person.visits,
    `${String(forms.length)} earlier adult return forms, not ${String(person.visits)}`,
  );
  say(
    new Set(forms.map((e) => e.visit?.uuid)).size === forms.length && forms.every((e) => e.visit),
    'two of the forms are in one visit, or one is in none',
  );
  for (const v of visits) {
    say(v.stopDatetime !== null, `the visit of ${dayOf(v.startDatetime)} was never ended`);
    // Part 4 says "HIV return visits" of Wanjiru and "return visits" of the others: a pregnant
    // woman's may be an antenatal one.
    const kind = name === 'Wanjiru Sample' ? HIV_RETURN : /\breturn\b/i;
    say(kind.test(v.visitType.display), `a visit is a "${v.visitType.display}"`);
  }
  for (const e of forms)
    say(
      flat(e.obs).length >= 20,
      `the form of ${dayOf(e.encounterDatetime)} holds only ${String(flat(e.obs).length)} answers`,
    );

  const loads = results(earlier, VIRAL_LOAD);
  const last = forms[0];
  if (name === 'Wanjiru Sample') {
    const days = forms.map((e) => Date.parse(e.encounterDatetime)).sort((a, b) => a - b);
    const months = (ms: number) => ms / (30.44 * 86_400_000);
    const first = days[0] ?? 0;
    say(
      months((days.at(-1) ?? 0) - first) <= 9.5 && months(Date.now() - first) >= 8.5,
      'the three visits are not spread over nine months',
    );
    say(loads.length > 0, 'no viral load is recorded');
    say(
      (loads[0]?.value ?? 0) < SUPPRESSED_BELOW,
      `the last viral load, ${String(loads[0]?.value)}, is not suppressed`,
    );
    say(results(earlier, CD4).length > 0, 'no CD4 count is recorded');
    say(last !== undefined && answers(last, 'onArt', 'Yes'), 'she is not recorded as on treatment');
    say(
      last !== undefined && answers(last, 'current_arv_line', 'Initial regimen'),
      'the line of treatment is not the first ("Initial regimen")',
    );
    say(
      last !== undefined && answered(last, 'current_art_regimen_adult').length > 0,
      'no regimen is recorded',
    );
  }
  if (name === 'Otieno Sample') {
    say(loads.length > 0, 'no viral load is recorded');
    say(
      (loads[0]?.value ?? 0) >= SUPPRESSED_BELOW,
      `the last viral load, ${String(loads[0]?.value)}, is suppressed`,
    );
  }
  if (name === 'Achieng Sample')
    say(
      last !== undefined && answers(last, 'pregnant', 'Pregnant'),
      'the pregnancy is not recorded',
    );
  if (name === 'Kiprop Sample') {
    say(
      forms.length > 0 &&
        forms.every((e) => answered(e, 'syst').length === 1 && answered(e, 'dias').length === 1),
      'a visit has no blood pressure',
    );
    say(
      last !== undefined && answers(last, 'comorbidIllness', 'Hypertension'),
      'hypertension is not among his other illnesses',
    );
  }
  if (name === 'Njeri Sample') say(earlier.length === 0, 'she has a history, and should have none');
  return wrong;
}

// ---- "The history equals what the script says it made": test-backend/patients.json, line by line.

interface Stated {
  uuid: string;
  daysAgo: number;
  answers: Record<string, unknown>;
  results?: { viralLoad?: number; cd4?: number };
}
/** What differs between the server and what the data file says was made for one patient. */
export async function notAsStated(name: string): Promise<string[]> {
  const stated = json('test-backend/patients.json') as {
    /** Given in every visit, unless the visit says otherwise. */
    everyVisit: Record<string, unknown>;
    patients: { uuid: string; givenName: string; familyName: string; visits: Stated[] }[];
  };
  const person = stated.patients.find((p) => `${p.givenName} ${p.familyName}` === name);
  if (!person) return [`the data file has no "${name}"`];
  const wrong: string[] = [];
  const encounters = await encountersOf(person.uuid);
  const starts: number[] = [];
  for (const v of person.visits) {
    const its = encounters.filter((e) => e.visit?.uuid === v.uuid);
    const form = its.find((e) => e.form?.display.startsWith(RETURN_FORM));
    if (!form) {
      wrong.push(`the visit of ${String(v.daysAgo)} days ago has no adult return form`);
      continue;
    }
    starts.push(Math.round(Date.parse(dayOf(form.encounterDatetime)) / 86_400_000) + v.daysAgo);
    for (const [id, answer] of Object.entries({ ...stated.everyVisit, ...v.answers })) {
      // Not compared: a line of a repeating group, whose concept is asked more than once, and the
      // date of a test ("date_..."), which is no question of its own.
      if (/[#@]|^date_/.test(id)) continue;
      const q = question(id);
      if (q.type !== 'obs' || !q.questionOptions?.concept) continue;
      const wanted = (Array.isArray(answer) ? (answer as unknown[]) : [answer]).map((one) => {
        if (one !== null && typeof one === 'object')
          return new Date(
            Date.parse(dayOf(form.encounterDatetime)) + (one as { days: number }).days * 86_400_000,
          )
            .toISOString()
            .slice(0, 10);
        return typeof one === 'string' && q.questionOptions?.answers?.length
          ? conceptOf(id, one)
          : String(one);
      });
      const there = answered(form, id).map(valueOf);
      for (const one of wanted)
        if (!there.includes(one))
          wrong.push(
            `${dayOf(form.encounterDatetime)}, ${id}: ${there.join() || 'nothing'}, not ${one}`,
          );
    }
    for (const [test, value] of [
      [VIRAL_LOAD, v.results?.viralLoad],
      [CD4, v.results?.cd4],
    ] as const) {
      const there = results(its, test).map((r) => r.value);
      const wanted = value === undefined ? [] : [value];
      if (String(there) !== String(wanted))
        wrong.push(
          `${dayOf(form.encounterDatetime)}, ${String(test)}: ${String(there) || 'nothing'}, not ${String(wanted) || 'nothing'}`,
        );
    }
  }
  if (new Set(starts).size > 1) wrong.push('the visits are not as many days apart as stated');
  return wrong;
}
