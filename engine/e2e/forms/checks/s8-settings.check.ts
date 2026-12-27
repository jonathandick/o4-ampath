// The settings AMPATH's engine never reads, at the core (specs/o4-forms-s8-amendment.md, rows S8-Sb to
// Se, S8-Ta and Tb, and the mockups S8 80, 87 and 88; the design note, section
// 22, item 2 and question 2). Written from those and AMPATH's form files; the engine's code was not
// read. How the unit stands on the screen is in e2e/forms-screen/checks/s8-settings.scenario.ts.
// Everyone is made up.
import { describe, expect, test } from 'vitest';
import { SETTINGS_KEYS } from '../support/amendment.js';
import { codedQuestion, dictionary, forms, marks, read, type FormModel } from '../support/forms.js';
import { GROUP_HOLD, heldFile } from '../support/holds.js';
import { saysOf } from '../support/s5.js';
import { ENC, NAME_TYPE } from '../support/s6.js';
import {
  ENC_21,
  fill7,
  fillWhatRefuses,
  flat7,
  from21,
  opened,
  planned7,
  refusals,
  without,
  type Json,
} from '../support/s7.js';
import {
  allLifted,
  bare,
  eight,
  eightOf,
  hiddenWhen,
  num,
  openedFile,
  shownOf,
} from '../support/s8.js';
import {
  GROUP,
  REQUIRED,
  SIMPLE,
  UNITS,
  lineAt,
  settingsOf,
  wrongWith,
} from '../support/s8-settings.js';

const ADULT_INITIAL = 'poc adult initial encounter form v1.8.json';
const PEP = 'poc post exposure prophylaxis encounter form v1.0.json';
const MENTAL_HEALTH = 'poc mental health treatment form v1.0.json';
const AGE_FRIENDLY = 'poc age friendly encounter form v1.1.json';
const HAEMODIALYSIS = 'poc haemodialysis encounter form v1.0.json';
/** After the visit's day, as a return date must be. */
const LATER = '2027-01-22';
const one = (file: string, id: string): Json => {
  const [found] = allLifted(file, id);
  if (!found) throw new Error(`${file} has no ${id}`);
  return found;
};

describe('isSimpleValue on a detail of the person', () => {
  const NAME = one(ADULT_INITIAL, 'name');
  test(
    's8-Sb: the treatment supporter’s name: the form opens, the setting is reported, and the name is sent as typed',
    marks('s8-Sb'),
    () => {
      expect((NAME['questionOptions'] as Json)['isSimpleValue']).toBe(true);
      const { model, report } = opened(eightOf(bare(NAME)));
      expect(lineAt(report, SIMPLE).where.question).toBe('name');
      const typed = "Synthetic O'Supporter-008, of House 4";
      const plan = planned7(fill7(model, [{ ...ENC, name: typed }]), {});
      expect(plan.details).toEqual([{ question: 'name', attributeType: NAME_TYPE, value: typed }]);
      expect(plan.observations).toEqual([]);
    },
  );
  test(
    's8-Sb-elsewhere: the same key on any other question holds the form, as before',
    marks('s8-Sb-elsewhere'),
    () => {
      const day = without(from21('rtc'), 'hide', 'validators', 'historicalExpression');
      const text = {
        ...num('q1'),
        questionOptions: { ...optionsOf(num('q1')), rendering: 'text' },
      };
      for (const written of [num('q1'), text, { ...day, id: 'q1' }, codedQuestion('q1')]) {
        const options = { ...optionsOf(written), isSimpleValue: true };
        const { held } = read(eightOf({ ...written, questionOptions: options })).report;
        expect(
          held.map((f) => [f.cause, f.where.question, f.where.key]),
          JSON.stringify(options),
        ).toEqual([['H1', 'q1', SIMPLE]]);
      }
    },
  );
});
const optionsOf = (question: Json): Json => question['questionOptions'] as Json;

describe('a section written as a group', () => {
  const WRITTEN = {
    type: 'obsGroup',
    questionOptions: {
      rendering: 'group',
      concept: 'a8a1808c-1350-11df-a1f1-0026b9348838', // as "Type of Exposure" names it
    },
  };
  const two = [num('q1'), num('q2', { required: 'true' })];
  test(
    's8-Sc: the form opens; its questions are saved outside any group; the report says so and asks whether a group was meant',
    marks('s8-Sc'),
    () => {
      const label = 'Written as a group';
      const written = opened(eight([{ label, ...WRITTEN, questions: two }]));
      const plain = opened(eight([{ label, questions: two }]));
      expect(saysOf(written.model)).toEqual(saysOf(plain.model));
      const plan = planned7(fill7(written.model, [{ ...ENC, q1: 70, q2: 80 }]));
      expect(plan.observations.map((o) => [o.question, o.value, o.members ?? []])).toEqual([
        ['q1', 70, []],
        ['q2', 80, []],
      ]);
      const { where, says } = lineAt(written.report, GROUP);
      expect(where.section).toBe(label);
      expect(says).toMatch(/outside any group/i);
      expect(says).toMatch(/a group was meant/i);
    },
  );
  test(
    's8-Sc-hide: the section’s own hide rule still works, made up and in post exposure prophylaxis v1.0, whose answers go outside any group',
    marks('s8-Sc-hide'),
    () => {
      const hides = { ...WRITTEN, ...hiddenWhen('q0 > 3') };
      const { model } = opened(
        eight([
          { label: 'Before', questions: [num('q0')] },
          { label: 'Written as a group', ...hides, questions: two },
        ]),
      );
      for (const [q0, shown] of [
        [4, []],
        [3, ['q1', 'q2']],
      ] as const)
        expect(shownOf(fill7(model, [{ ...ENC, q0 }]), ['q1', 'q2']), String(q0)).toEqual(shown);

      const pep = openedFile(PEP).model;
      const [INITIAL, FOLLOW_UP] = [
        'ab202fa8-ad2b-487d-83f8-991f8fa109a1',
        'a8a4812e-1350-11df-a1f1-0026b9348838',
      ];
      const SEXUAL = 'a8933af4-1350-11df-a1f1-0026b9348838';
      const at = (pepVisitType: string) => fill7(pep, [{ ...ENC_21, pepVisitType }]);
      expect(shownOf(at(FOLLOW_UP), ['methodExposure'])).toEqual([]);
      expect(shownOf(at(INITIAL), ['methodExposure'])).toEqual(['methodExposure']);
      const plan = planned7(
        fillWhatRefuses(pep, [{ ...ENC_21, pepVisitType: INITIAL, methodExposure: SEXUAL }], {
          given: { returnClinic: LATER },
        }),
      );
      const method = plan.observations.filter((o) => o.question === 'methodExposure');
      expect(method.map((o) => o.value)).toEqual([SEXUAL]);
      expect(flat7(plan).map((o) => o.concept)).not.toContain(WRITTEN.questionOptions.concept);
    },
  );
});

describe('required on a section', () => {
  const requiredAt = (model: FormModel, enc: Json, id: string): string[] =>
    refusals(fill7(model, [enc as typeof ENC]), id);
  test(
    's8-Sd: the form opens and no question is made required by it; one that says so itself still is; the report asks whether the section’s questions were meant',
    marks('s8-Sd'),
    () => {
      const label = 'Marked as required';
      const questions = [num('q1'), num('q2', { required: 'true' })];
      const plain = opened(eight([{ label, questions }]));
      for (const required of ['true', true]) {
        const { model, report } = opened(eight([{ label, required, questions }]));
        expect(saysOf(model)).toEqual(saysOf(plain.model));
        expect(requiredAt(model, ENC, 'q1')).toEqual([]);
        expect(requiredAt(model, ENC, 'q2')).toHaveLength(1);
        const { where, says } = lineAt(report, REQUIRED);
        expect(where.section).toBe(label);
        expect(says).toMatch(/questions were meant/i);
      }
    },
  );
  test(
    's8-Sd-forms: mental health treatment v1.0, "Patient outcome": nothing in it is asked for, and the form can be planned without it',
    marks('s8-Sd-forms'),
    () => {
      const { model } = openedFile(MENTAL_HEALTH);
      const opening = fill7(model, [ENC]);
      expect(shownOf(opening, ['outcomePatient'])).toEqual(['outcomePatient']);
      expect(refusals(opening, 'outcomePatient')).toEqual([]);
      const plan = planned7(fillWhatRefuses(model, [ENC], { given: { returnDate: LATER } }));
      expect(flat7(plan).map((o) => o.question)).not.toContain('outcomePatient');
    },
  );
});

describe('units on a number', () => {
  const conductivity = (units: string): Json => {
    const written = one(HAEMODIALYSIS, 'conductivity');
    return { ...written, questionOptions: { ...optionsOf(written), units } };
  };
  test(
    's8-Se: the form opens and the unit is reported; the number alone is sent; where the dictionary’s unit differs, the report has both',
    marks('s8-Se'),
    () => {
      const concept = String(optionsOf(conductivity('mS/cm'))['concept']);
      expect((forms.findConcept(dictionary, concept) as { units?: string }).units).toBe('mS/cm');
      for (const [unit, both] of [
        ['mS/cm', ['mS/cm']],
        ['S/m', ['S/m', 'mS/cm']],
      ] as const) {
        const { model, report } = opened(eightOf(conductivity(unit)));
        const plan = planned7(fill7(model, [{ ...ENC, conductivity: 14 }]));
        expect(plan.observations.map((o) => [o.concept, o.kind, o.value])).toEqual([
          [concept, 'number', 14],
        ]);
        expect(JSON.stringify(plan)).not.toMatch(/mS\/cm|S\/m/);
        const { where, says } = lineAt(report, UNITS);
        expect(where.question).toBe('conductivity');
        for (const each of both) expect(says).toContain(each);
      }
    },
  );
});

describe('age friendly v1.1: 0 for yes, 1 for no', () => {
  const FOLLOW_UPS = {
    medication: ['noTablets', 'otherMeds'],
    otherIllness: ['comorList'],
  };
  test(
    's8-Ta: 0 given to "Are you taking any other medication…?" and to "Do you have any other illness…?": the follow-ups of that one are asked, and not the other’s',
    marks('s8-Ta'),
    () => {
      const { model } = openedFile(AGE_FRIENDLY);
      const all = Object.values(FOLLOW_UPS).flat();
      for (const [asked, followUps] of Object.entries(FOLLOW_UPS))
        expect(shownOf(fill7(model, [{ ...ENC_21, [asked]: 0 }]), all), asked).toEqual(followUps);
    },
  );
  test(
    's8-Tb: 1 given, then the box emptied: the follow-ups are asked neither time, nor before anything is given: an empty box is not 0',
    marks('s8-Tb'),
    () => {
      const { model } = openedFile(AGE_FRIENDLY);
      for (const [asked, followUps] of Object.entries(FOLLOW_UPS)) {
        const sets = [ENC_21, { [asked]: 1 }, { [asked]: null }];
        for (const n of [1, 2, 3])
          expect(
            shownOf(fill7(model, sets.slice(0, n)), followUps),
            `${asked}, ${String(n)}`,
          ).toEqual([]);
        // Emptied after 0 too: what was asked is asked no more.
        const emptied = [ENC_21, { [asked]: 0 }, { [asked]: null }];
        expect(shownOf(fill7(model, emptied), followUps), asked).toEqual([]);
      }
    },
  );
});

describe('the settings in the key table and in the forms', () => {
  test(
    's8-S-key-table: none of the six keys is unknown in KEY_TABLE any more, and the four that a report names are marked reported',
    marks('s8-S-key-table'),
    () => {
      const rows = new Map(forms.KEY_TABLE.map((row) => [row.key, row]));
      for (const key of SETTINGS_KEYS)
        expect([key, rows.get(key)?.class], key).not.toEqual([key, 'unknown']);
      for (const key of [SIMPLE, GROUP, REQUIRED, UNITS])
        expect([key, rows.get(key)?.reported]).toEqual([key, true]);
    },
  );
  test(
    's8-Na-settings: the eight forms in use that these settings held shut are held for them no more: five open and three are held for their groups inside a group alone, each with one line in its report for each setting it has',
    marks('s8-Na-settings'),
    () => {
      const settings: [string, number][] = [
        [ADULT_INITIAL, 1],
        ['poc anc initial visit form v1.0.json', 1],
        ['poc pnc initial visit form v1.0.json', 1],
        ['poc pediatric return encounter form v2.1.json', 1],
        [PEP, 1],
        [MENTAL_HEALTH, 1],
        [AGE_FRIENDLY, 1],
        [HAEMODIALYSIS, 8],
      ];
      // docs/forms/nested-groups-finding.md, section 8: shut for that alone, and reported as before.
      const GROUPED = [
        'poc anc initial visit form v1.0.json',
        'poc pnc initial visit form v1.0.json',
        'poc pediatric return encounter form v2.1.json',
      ];
      for (const [file, count] of settings) {
        const found = settingsOf(file);
        expect(found, file).toHaveLength(count);
        const { report } = GROUPED.includes(file) ? heldFile(file, GROUP_HOLD) : openedFile(file);
        expect(
          found.map((s) => wrongWith(report, s)).filter((wrong) => wrong !== null),
          file,
        ).toEqual([]);
      }
    },
  );
});
