// The range a number was judged by, read back from the Docker backend for a number wherever it stands on
// the form (docs/forms/nested-groups-finding.md, at the top of the repository, section 20, part (1), way c;
// docs/forms/date-rejudges-trial.md). The warning before a changed date, and the alert on a held number,
// rest on that range. The screen's checks have a made-up server that holds the ranges, so they cannot see
// an engine that does not ask a real one for them: it did not, for any number inside a group.
//
// The concept is made up, with two ranges by age that REST cannot set: they are written into the database
// as date-rejudges-trial.mjs writes them, on the throwaway backend of openmrs/docker-compose.yml and no
// other; harness/reset.sh removes them. The server's clock cannot be moved, so the birth date is: the child
// is 5 when the form is saved and 6 afterwards. Every patient and answer is made up, and removed.
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { beforeAll, describe, expect, test } from 'vitest';
import { inRequests } from '../../forms/support/changed-answer.js';
import { dataNamed, fixture, nowForBackend, rest, restOk, unwrap, withPatient } from '../../forms/support/backend.js'; // prettier-ignore
import { NUMERIC, dictionary, forms, marks, numberQuestion, repoRoot, type FormModel } from '../../forms/support/forms.js'; // prettier-ignore
import { INNER, OUTER } from '../../forms/support/refused-edit.js';
import { type Answers, type Edit6, type Held6, type Json } from '../../forms/support/s6.js';
import { BACKEND, data6, fixtures6, readBack } from '../../forms/support/s6-backend.js';
import { fill7, groupOf, seven } from '../../forms/support/s7.js';
import { encounterAnswers, planEdit7, planOf7, saveAndTake, type Visit7 } from '../../forms/support/s7-backend.js'; // prettier-ignore
import { date, q, type Patient } from '../../forms/support/state.js';

// ---- The made-up number and its two ranges.

const NUMBER = '7d000000-0000-4000-8000-0000000a6e56';
const NUMERIC_DATATYPE = '8d4a4488-c2cc-11de-8d13-0010c6dffd0f';
const FINDING_CLASS = '8d4907b2-c2cc-11de-8d13-0010c6dffd0f';
interface Sides {
  lowNormal: number;
  hiNormal: number;
  lowCritical: number;
  hiCritical: number;
}
const AT_FIVE: Sides = { lowNormal: 80, hiNormal: 120, lowCritical: 60, hiCritical: 150 };
const AT_SIX: Sides = { lowNormal: 70, hiNormal: 110, lowCritical: 50, hiCritical: 130 };

/** Writes to the test backend's own database, in its container on this computer; never anywhere else. */
function sql(query: string): void {
  if (!['localhost', '127.0.0.1'].includes(new URL(BACKEND.base).hostname))
    throw new Error(`${BACKEND.base} is not the throwaway backend on this computer: nothing is written`); // prettier-ignore
  const compose =
    process.env['OPENMRS_COMPOSE_FILE'] ?? path.join(repoRoot, 'openmrs/docker-compose.yml');
  const mysql = ['mysql', '-uopenmrs', '-popenmrs', 'openmrs', '-e', query];
  execFileSync('docker', ['compose', '-f', compose, 'exec', '-T', 'db', ...mysql], {
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}
/** The concept and its ranges, each added only if it is not there. */
async function madeUpNumber(): Promise<void> {
  if ((await rest('GET', `/concept/${NUMBER}`)).status !== 200)
    await restOk('POST', '/concept', {
      uuid: NUMBER,
      names: [{ name: 'Synthetic number with ranges by age', locale: 'en', conceptNameType: 'FULLY_SPECIFIED' }], // prettier-ignore
      datatype: NUMERIC_DATATYPE,
      conceptClass: FINDING_CLASS,
      lowAbsolute: 0,
      hiAbsolute: 300,
    });
  const ranges: [string, Sides][] = [
    ['$patient.getAge() < 6', AT_FIVE],
    ['$patient.getAge() >= 6', AT_SIX],
  ];
  for (const [criteria, { lowNormal, hiNormal, lowCritical, hiCritical }] of ranges)
    sql(
      `insert into concept_reference_range (concept_id, criteria, low_absolute, low_critical, low_normal, hi_normal, hi_critical, hi_absolute, uuid)
       select c.concept_id, '${criteria}', 0, ${[lowCritical, lowNormal, hiNormal, hiCritical].join(', ')}, 300, uuid() from concept c
       where c.uuid = '${NUMBER}' and not exists (select 1 from concept_reference_range r where r.concept_id = c.concept_id and r.criteria = '${criteria}')`,
    );
}
beforeAll(madeUpNumber);

// ---- The form: the number outside any group, in a group, in a group inside it, and in rows.

const LABEL: Record<string, string> = {
  alone: 'Number alone',
  member: 'Number in a group',
  steady: 'Another in the group',
  deep: 'Number in a group inside it',
  again: 'Number in a row',
};
const labelOf = (address: string): string => LABEL[address.replace(/#\d+$/, '')] ?? address;
const num = (id: string): Json =>
  numberQuestion(id, { label: labelOf(id), questionOptions: { rendering: 'number', concept: NUMBER } }); // prettier-ignore
function formOf(): FormModel {
  const known = dictionary as { concepts: Record<string, Record<string, unknown>> };
  const { model, report } = forms.readForm(
    JSON.stringify(
      seven([
        num('alone'),
        groupOf('outer', 'Outer', OUTER, [
          num('member'),
          num('steady'),
          groupOf('inner', 'Inner', INNER, [num('deep')]),
        ]),
        groupOf('rows', 'Rows', INNER, [num('again')], 'repeating'),
      ]),
    ),
    {
      ...known,
      concepts: {
        ...known.concepts,
        [NUMBER]: { ...known.concepts[NUMERIC], limits: {}, allowDecimal: true },
      },
    },
  );
  if (!model || report.held.length > 0) throw new Error(JSON.stringify(report.held));
  return model;
}
const model = formOf();
/** In the form's order. By the two ranges `steady` and the second row keep their mark; the others do not. */
const NUMBERS = { alone: 115, member: 75, steady: 100, deep: 116, 'again#0': 135, 'again#1': 101 };
const PLACES = Object.keys(NUMBERS) as (keyof typeof NUMBERS)[];

const uuidAt = (held: Held6, address: string): string => {
  const at = `o4-forms-${address.replace('#', '-')}`;
  const found = held.observations.filter((o) => o.path === at);
  if (found.length !== 1 || !found[0]) throw new Error(`${String(found.length)} held at ${address}`); // prettier-ignore
  return found[0].uuid;
};

// ---- A made-up child, five years old when the form is saved, and then six.

const daysAgo = (n: number): string =>
  new Date(Date.parse(nowForBackend().day) - n * 86_400_000).toISOString().slice(0, 10);
const [FORM_DAY, NEW_DAY] = [daysAgo(4), daysAgo(7)];
function yearsAgo(years: number, days: number): string {
  const born = new Date(Date.parse(daysAgo(days)));
  born.setUTCFullYear(born.getUTCFullYear() - years);
  return born.toISOString().slice(0, 10);
}
const girl = (born: string): Patient => ({ sex: 'F', birthDate: date(born) });
/** Runs `fn` with the form saved for the child at five, and the child now six. */
async function savedAtFive(
  fn: (six: Visit7, uuid: string, first: Map<string, Judged>) => Promise<void>,
): Promise<void> {
  const [five, six] = [yearsAgo(5, 225), yearsAgo(6, 60)];
  // The fixture script makes and removes only patients of its own list of made-up names.
  const people = (fixture as unknown as { CASE_PATIENTS: Record<string, unknown> }).CASE_PATIENTS;
  people['ranges'] = { givenName: 'Synthetic', familyName: 'Formscaseranges', gender: 'F', birthdate: five }; // prettier-ignore
  const { slice } = await fixtures6();
  const enc: Answers = { ...(await encounterAnswers()), encDate: FORM_DAY };
  await withPatient('ranges', async (patient) => {
    const v: Visit7 = { patient, form: slice, model, enc, how: { patient: girl(five) } };
    const { uuid, held } = await saveAndTake(await planOf7(v, [NUMBERS]));
    // What the server judged each by, as the checks read it themselves: there to be read back.
    const first = await judgedAll(held);
    for (const address of PLACES)
      expect([address, first.get(address)?.range]).toEqual([address, AT_FIVE]);
    const { person } = await restOk<{ person: { uuid: string } }>(
      'GET',
      `/patient/${patient}?v=custom:(person:(uuid))`,
    );
    await restOk('POST', `/person/${person.uuid}`, { birthdate: six });
    await fn({ ...v, how: { patient: girl(six) } }, uuid, first);
  });
}

// ---- What the server holds with one number, by the checks' own request for that observation.

interface Judged {
  /** In the engine's words: "critically high" for CRITICALLY_HIGH. */
  mark: string;
  range: Sides | null;
}
const sidesOf = (r: Sides): Sides => ({ lowNormal: r.lowNormal, hiNormal: r.hiNormal, lowCritical: r.lowCritical, hiCritical: r.hiCritical }); // prettier-ignore
async function judgedAll(held: Held6): Promise<Map<string, Judged>> {
  const out = new Map<string, Judged>();
  for (const address of PLACES) {
    const o = await restOk<{ interpretation: string | null; referenceRange: Sides | null }>(
      'GET',
      `/obs/${uuidAt(held, address)}?v=custom:(uuid,interpretation,referenceRange)`,
    );
    out.set(address, {
      mark: (o.interpretation ?? 'none').toLowerCase().replace('_', ' '),
      range: o.referenceRange && sidesOf(o.referenceRange),
    });
  }
  return out;
}

// ---- The engine's own judging of a changed date.

interface JudgedAgain {
  label: string;
  value: number;
  now: string;
  then: string;
}
type JudgesAgain = (model: FormModel, edit: Edit6, held: Held6, today: unknown) => JudgedAgain[];
const { judgedAgain } = forms as unknown as { judgedAgain: JudgesAgain };
const rangesToday = async (v: Visit7): Promise<Sides[]> =>
  unwrap(await dataNamed('referenceRanges')(v.patient, [NUMBER], BACKEND), 'ranges') as Sides[];

describe('the range held with a number, read back', () => {
  test(
    'range-read-back: a number outside any group, one in a group, one in a group inside it and one in each row, saved for a child of five: the encounter read through the engine’s own read, the child now six, gives each the range the server judged it by at the visit, and not the one for six; so a number in a group that was normal then has no alert now. The faults: the engine asks for the range of a number outside any group only, or no deeper than the first group, and on a real server the others come back with none; or it gives the range of today',
    marks('range-read-back'),
    () =>
      savedAtFive(async (six, uuid) => {
        const held = await readBack(uuid);
        const given = PLACES.map((address) => {
          const { range } = held.observations.find((o) => o.uuid === uuidAt(held, address)) as { range?: Sides }; // prettier-ignore
          return [address, range === undefined ? 'no range' : sidesOf(range)];
        });
        expect(given).toEqual(PLACES.map((address) => [address, AT_FIVE]));

        const ranges = await rangesToday(six);
        expect(ranges.map(sidesOf), 'the range fetched today is another').toEqual([AT_SIX]);
        const facts = { ranges, saved: held };
        const { state } = fill7(model, [{ ...six.enc, ...NUMBERS }], { ...six.how, facts });
        const alerts = PLACES.map((address) => {
          const { alert } = q(state, address) as unknown as { alert?: { kind: string } | null };
          return [address, alert?.kind ?? null];
        });
        expect(alerts, 'the alerts, by the range held').toEqual([
          ['alone', null],
          ['member', 'normal'],
          ['steady', null],
          ['deep', null],
          ['again#0', 'normal'],
          ['again#1', null],
        ]);
      }),
  );
  test(
    'range-judged-again: the same form, the child now six and the date changed and nothing else: what the engine’s own judging says will be marked differently, from the encounter it read and the ranges it fetched, is what the server then marks differently: the number in the group, the one in the group inside it and the one in a row, each with the mark it had and the mark it gets; not the ones whose mark stays; and the number outside any group keeps its range and its mark. The faults: on a real server the judging has no range for a number in a group and foretells nothing; or it names a number that the server leaves, or another mark',
    marks('range-judged-again'),
    () =>
      savedAtFive(async (six, uuid, first) => {
        const { held, result } = await planEdit7(six, uuid, [{ encDate: NEW_DAY }]);
        if (!('planned' in result) || !result.planned) throw new Error(JSON.stringify(result));
        const foretold = judgedAgain(model, result.edit, held, await rangesToday(six));
        for (const edit of inRequests(result.edit, held))
          expect(await data6.editEncounter(uuid, edit, BACKEND)).toEqual({ ok: true });

        const after = await readBack(uuid);
        expect(after.instant.slice(0, 10)).toBe(NEW_DAY);
        const then = await judgedAll(after);
        const marked = PLACES.flatMap((address) => {
          const [was, is] = [first.get(address)?.mark ?? '', then.get(address)?.mark ?? ''];
          return was === is ? [] : [{ label: labelOf(address), value: NUMBERS[address], now: was, then: is }]; // prettier-ignore
        });
        // Something is there to be foretold, and the server did judge every number in a group again.
        expect(marked).toEqual([
          { label: LABEL['member'], value: 75, now: 'low', then: 'normal' },
          { label: LABEL['deep'], value: 116, now: 'normal', then: 'high' },
          { label: LABEL['again'], value: 135, now: 'high', then: 'critically high' },
        ]);
        expect(then.get('alone')).toEqual({ mark: 'normal', range: AT_FIVE });
        for (const address of PLACES.filter((each) => each !== 'alone'))
          expect([address, then.get(address)?.range]).toEqual([address, AT_SIX]);
        expect(foretold, 'what the engine foretold').toEqual(marked);
      }),
  );
});
