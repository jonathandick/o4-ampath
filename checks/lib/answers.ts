// The adult return form filled for a stable adult woman on treatment, and what the server should
// hold afterwards. The answers are made up, plain, and not verified by a clinician. They are given
// by the words a person sees; the concept each stands for is read from AMPATH's own form file.
import { formFile, questionsOf, type Question } from './repo.ts';

export const RETURN_FORM = 'POC Adult Return Visit Form v2.1';
export const RETURN_FILE = 'poc adult return encounter form v2.1.json';
export const returnQuestions: Question[] = questionsOf(formFile(RETURN_FILE));

export type Given = string | string[] | number;
/** A day so many days from today, as a date field takes it. */
export function dayFrom(days: number): string {
  return new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
}

/**
 * In the order of the form. A question the form does not ask (another answer, or the kind of visit,
 * hides it) is passed over; a required one that is asked and has no answer here fails the check.
 */
export const STABLE_WOMAN: [question: string, answer: Given][] = [
  ['nhif', 'No'],
  ['__oLrvrLMn8', 'No'], // discordant couple
  ['__twDvp9zpt', 'N/A'], // at-risk population
  ['pwpServices', 'N/A'],
  ['menStatus', 'Menstruating'],
  ['lmpDate1', dayFrom(-10)],
  ['pregnant', 'Not pregnant'],
  ['reasonNotPreg', 'Pregnancy not suspected'],
  ['cervCanScreen', 'No'],
  ['physical', 'No'],
  ['emmotional', 'No'],
  ['sexual', 'No'],
  ['financial', 'No'],
  ['childBreFeeding', 'No'],
  ['onArt', 'Yes'],
  ['current_arv_line', 'Initial regimen'],
  ['current_art_regimen_adult', ['DTG50mg/3TC300mg/TDF300mg']],
  ['forget', 0], // the four Morisky questions: no missed doses
  ['notKeen', 0],
  ['feelWorse', 0],
  ['feelBetter', 0],
  ['pcpProphylaxisCurrent', 'None'],
  ['onTbProphylaxis', 'No'],
  ['onTbTreatment', 'No'],
  ['flucoProphy', 'None'],
  ['cryptCurrent', ['None']],
  ['pcpCurrent', 'None'],
  ['toxoCurrent', ['None']],
  ['kaposiCurrent', ['None']],
  ['currSideEffect', 'No'],
  ['syst', 118],
  ['dias', 76],
  ['pulse', 72],
  ['tbSymptoms', ['None']],
  ['tbstatus', 'Not TB presumptive'],
  ['stiScreening', ['None']],
  ['finalDiagnosisId', 'HIV positive'], // searched for; the first result is chosen
  ['arvPlan', 'Continue regimen'],
  ['pcpProphylaxisPlan', 'Not on PCP prophylaxis'],
  ['tbpropplan', 'Not on TB prophylaxis'],
  ['tbTreatmentPlan', 'Not on TB treatment'],
  ['flucoProphyPlan', 'None'],
  ['cryptoPlan', 'None'],
  ['pcpPlan', 'None'],
  ['toxoPlan', 'None'],
  ['kaposiPlan', 'None'],
  ['comorbidIllness', ['None']],
  ['dcCarePlan', 'Exit from DSD'],
  ['__HnKEzCuJE', ['N/A']], // positive health, dignity and prevention
  ['establishCategory', 'Established'],
  ['deliveryModel', 'Facility'],
  ['facilityModel', 'FT-Fast track'],
  ['rtc', dayFrom(28)],
];

export function question(id: string): Question {
  const found = returnQuestions.find((q) => q.id === id);
  if (!found) throw new Error(`${RETURN_FILE} has no question "${id}"`);
  return found;
}
/** What the form file calls the answer: its concept, or the value itself when it is not a choice. */
export function conceptOf(id: string, label: string): string {
  const answers = question(id).questionOptions?.answers ?? [];
  const found = answers.find((a) => a.label.trim() === label);
  if (!found) throw new Error(`"${id}" has no answer "${label}" in ${RETURN_FILE}`);
  return found.concept;
}
/** One line for each observation the server should hold for the answers given: question = value. */
export function expected(given: [string, Given][]): string[] {
  return given
    .flatMap(([id, answer]) => {
      const options = question(id).questionOptions;
      const concept = options?.concept;
      if (!concept) return []; // a diagnosis: held apart from the observations
      const each = Array.isArray(answer) ? answer : [answer];
      return each.map((one) => {
        const value =
          typeof one === 'string' && options.answers?.length ? conceptOf(id, one) : String(one);
        return `${concept} = ${value}`;
      });
    })
    .sort();
}
/** The concepts of the questions the form works out by itself (body-mass index, scores). */
export const worksOut = new Set(
  returnQuestions
    .filter((q) => JSON.stringify(q.questionOptions ?? {}).includes('calculate'))
    .map((q) => q.questionOptions?.concept)
    .filter((c): c is string => c !== undefined),
);
/** The kinds of visit the form's rules name, by their ids on the backend. */
export function kindsNamedByTheForm(): string[] {
  const ids = new Set<string>();
  const id = /[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/g;
  const naming =
    /\[([^\]]*)\]\s*,\s*visitType(?:Uuid|\.uuid)|visitType(?:Uuid|\.uuid)\s*[!=]==?\s*'([^']*)'/g;
  const rules = JSON.stringify(formFile(RETURN_FILE).pages);
  for (const rule of rules.matchAll(naming))
    for (const one of (rule[1] ?? rule[2] ?? '').match(id) ?? []) ids.add(one);
  return [...ids].sort();
}
