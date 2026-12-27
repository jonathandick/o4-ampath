// Values, order and days at the core (specs/o4-forms-s8-amendment.md, S8-Sa, Sg, Sh, Si, Te, Zd, Ze, Xc and Na, as mended in part 0c; the design note, section 22, items
// 2 to 6). Written from those and AMPATH's form files; the engine's code was not read. The same rows
// against the Docker backend are in e2e/forms-backend/checks/s8-forms.check.ts. Everyone is made up.
import { describe, expect, test } from 'vitest';
import {
  allQuestions,
  causesOf,
  codedQuestion,
  formFiles,
  formText,
  marks,
  numberQuestion,
  read,
  readFile,
} from '../support/forms.js';
import { GROUP_HOLD, heldFile, wronglyHeld } from '../support/holds.js';
import { ENC, MALARIA, PULSE, edited } from '../support/s6.js';
import {
  LAST_DAY,
  V21,
  at7,
  differences7,
  edit7,
  fill7,
  findingsWith,
  from21,
  held6,
  lastObs,
  lastVisit,
  opened,
  openedAgain,
  planned7,
  question,
  refusals,
  seven,
  without,
  wordsOf,
  type Json,
} from '../support/s7.js';
import { writtenQuestions } from '../support/s5.js';
import {
  DENTAL,
  IMMUNIZATION,
  PAEDIATRIC,
  PAEDIATRIC_AHD,
  PNC_RETURN,
  YOUTH_INITIAL,
  allLifted,
  at8,
  bare,
  eightOf,
  hiddenWhen,
  num,
  sharedIds,
  shownOf,
} from '../support/s8.js';
import { OPEN_BEFORE_8 } from '../support/s8-values.js';

// ---- M1: a list whose answers are numbers, on a concept that holds one.

const DOSE = 'bb1e6b95-0d35-4065-80cc-d774d1c9b964'; // CIEL 1418, by the dictionary file
/** "Dose received:" of the paediatric AHD form, less the two rules that name another question. */
const dose = (extra: Json = {}): Json => ({
  ...without(allLifted(PAEDIATRIC_AHD, 'dose')[0] ?? {}, 'hide', 'validators'),
  ...extra,
});
const CHOICES = [
  { value: 1, label: 'First dose' },
  { value: 2, label: 'Second dose' },
];

describe('the dose: an answer chosen by its label is the number', () => {
  test(
    's8-Sa-model: read as a choice whose answer is a number: its two choices by label in the form’s order; so in paediatric initial v2.0',
    marks('s8-Sa-model'),
    () => {
      for (const model of [opened(eightOf(dose())).model, readFile(PAEDIATRIC).model]) {
        if (!model) throw new Error('no model');
        const x = question(model, 'dose');
        expect([x.kind, x.valueType, x.answers, x.settings['numberChoices']]).toEqual([
          'select',
          'number',
          [],
          CHOICES,
        ]);
      }
    },
  );
  test(
    's8-Sa: the second dose chosen: a rule can compare it as a number, and one answer is sent, the number 2',
    marks('s8-Sa'),
    () => {
      const { model } = opened(
        eightOf(
          dose(),
          num('second', hiddenWhen('dose !== 2')),
          num('any', hiddenWhen('dose < 1')),
          num('sum', {
            questionOptions: {
              rendering: 'number',
              concept: PULSE,
              calculate: { calculateExpression: 'dose + 10' },
            },
          }),
        ),
      );
      const w = fill7(model, [{ ...ENC, dose: 2 }]);
      expect([at7(w, 'dose').value, at7(w, 'dose').refused]).toEqual([2, []]);
      expect(shownOf(w, ['second'])).toEqual(['second']);
      expect(at7(w, 'sum').value).toBe(12);
      expect(shownOf(fill7(model, [{ ...ENC, dose: 1 }]), ['second'])).toEqual([]);
      const sent = planned7(w).observations.filter((o) => o.concept === DOSE);
      expect(sent.map((o) => [o.kind, o.value])).toEqual([['number', 2]]);
    },
  );
  test(
    's8-Sf-core: saved and opened, it is the number again; changed to the first, one replacement',
    marks('s8-Sf-core'),
    () => {
      const { model } = opened(eightOf(dose()));
      const plan = planned7(fill7(model, [{ ...ENC, dose: 2 }]));
      const held = held6(plan);
      expect(differences7(plan, held)).toEqual([]);
      expect(openedAgain(model, held)).toEqual({ ...ENC, dose: 2 });
      expect(edit7(model, held, []).result).toEqual({ nothingChanged: true });
      const edit = edited(edit7(model, held, [{ dose: 1 }]));
      expect([edit.replace.length, edit.void, edit.add]).toEqual([1, [], []]);
      expect(JSON.stringify(edit.replace)).toContain(held.observations[0]?.uuid ?? 'none held');
    },
  );
  test(
    's8-Sg: a last visit of 1 is offered; one of 7, which is no choice, is not',
    marks('s8-Sg'),
    () => {
      const { model } = opened(eightOf(dose()));
      const offered = (value: number): unknown =>
        at7(fill7(model, [ENC], { facts: { lastVisit: lastVisit(lastObs(DOSE, value)) } }), 'dose')
          .lastValue ?? null;
      expect(offered(1)).toEqual({ value: 1, date: LAST_DAY });
      expect(offered(2)).toEqual({ value: 2, date: LAST_DAY });
      expect(offered(7)).toBeNull();
    },
  );
  test(
    's8-Sh: numbers for answers on a concept that is not a number, or numbers and ids in one list: held, as before',
    marks('s8-Sh'),
    () => {
      const heldFor = (form: Json): string[] => causesOf(read(form).report.held);
      const { concept: CODED_ONE } = codedQuestion('q1')['questionOptions'] as { concept: string };
      const answered = (concept: string, answers: unknown[]): Json => ({
        ...codedQuestion('q1'),
        questionOptions: { rendering: 'select', concept, answers },
      });
      const numbers = [
        { concept: 1, label: 'First dose' },
        { concept: 2, label: 'Second dose' },
      ];
      const mixed = [numbers[0], { concept: MALARIA, label: 'Malaria' }];
      expect(heldFor(eightOf(answered(CODED_ONE, numbers)))).toContain('H1');
      expect(heldFor(eightOf(answered(CODED_ONE, mixed)))).toContain('H1');
      expect(heldFor(eightOf(answered(DOSE, mixed)))).toContain('H1');
      // The same list on the concept that holds a number opens: nothing else is wrong with it.
      expect(heldFor(eightOf(answered(DOSE, numbers)))).toEqual([]);
    },
  );
});

// ---- M6: a limit written as an empty text.

describe('an empty limit', () => {
  const limited = (concept: string, min: unknown, max: unknown): Json => ({
    ...numberQuestion('q1'),
    questionOptions: { rendering: 'number', concept, min, max },
  });
  const refusedAt = (form: Json, value: number): boolean =>
    refusals(fill7(opened(form).model, [{ ...ENC, q1: value }]), 'q1').length > 0;
  test(
    's8-Si: no limit from the form, never 0; the dictionary’s limits still hold; reported',
    marks('s8-Si'),
    () => {
      const [written] = allLifted(IMMUNIZATION, 'sequenceNumber');
      const sequence = opened(eightOf({ ...bare(written ?? {}), id: 'q1' }));
      expect(findingsWith(sequence.report.reported, 'P3', 'q1').length).toBeGreaterThan(0);
      for (const value of [5, 0, 900])
        expect(refusals(fill7(sequence.model, [{ ...ENC, q1: value }]), 'q1')).toEqual([]);
      // Pulse: 0 to 230 by the dictionary. Each limit empty alone, the other the form's own.
      const pulse = eightOf(limited(PULSE, '', ''));
      expect([231, 230, 0, -1].map((v) => refusedAt(pulse, v))).toEqual([true, false, false, true]);
      const low = eightOf(limited(PULSE, '40', ''));
      expect([39, 40, 230, 231].map((v) => refusedAt(low, v))).toEqual([true, false, false, true]);
      const high = eightOf(limited(PULSE, '', '90'));
      expect([91, 90, 0].map((v) => refusedAt(high, v))).toEqual([true, false, false]);
    },
  );
  test(
    's8-Si-held: a limit that is neither empty nor a number holds the form',
    marks('s8-Si-held'),
    () => {
      for (const wrong of ['ten', '4o', '-'])
        for (const [min, max] of [
          [wrong, '9'],
          ['1', wrong],
        ])
          expect(causesOf(read(eightOf(limited(PULSE, min, max))).report.held), wrong).toEqual([
            'H1',
          ]);
    },
  );
});

// ---- Types that do not agree.

describe('a number and a text', () => {
  test(
    's8-Te: a number compared for equality with a number written as a text is compared as that number, and reported; an empty box is not 0',
    marks('s8-Te'),
    () => {
      const cases: [rule: string, hiddenAt: (value: number | null) => boolean][] = [
        ["q0 === '5'", (v) => v === 5],
        ["q0 !== '5'", (v) => v !== 5],
        ["q0 == '0'", (v) => v === 0],
        ["q0 != '0'", (v) => v !== 0],
        ["q0 === '-1.5'", (v) => v === -1.5],
      ];
      for (const [rule, hiddenAt] of cases) {
        const decimal = { ...numberQuestion('q0') };
        decimal['questionOptions'] = { rendering: 'decimal', concept: DECIMAL };
        const { model, report } = opened(eightOf(decimal, num('q2', hiddenWhen(rule))));
        expect(findingsWith(report.reported, 'P4', 'q2'), rule).toHaveLength(1);
        for (const value of [5, 0, -1.5, 7, null])
          expect(
            at8(fill7(model, [{ ...ENC, q0: value }]), 'q2').shown,
            `${rule} at ${String(value)}`,
          ).toBe(!hiddenAt(value));
      }
    },
  );
  test(
    's8-Te-held: a text that is no number, an order of a number and a text, and any other pair of unlike types: held, as before',
    marks('s8-Te-held'),
    () => {
      for (const rule of [
        "q0 == 'three'",
        "q0 !== '5 '",
        "q0 > '5'",
        "q0 <= '5'",
        `q0 === '${MALARIA}'`,
        'when === 5',
      ]) {
        const day = without(from21('rtc'), 'hide', 'validators', 'historicalExpression');
        const form = eightOf(num('q0'), { ...day, id: 'when' }, num('q2', hiddenWhen(rule)));
        const { held } = read(form).report;
        expect([rule, held.map((f) => [f.cause, f.where.question])]).toEqual([
          rule,
          [['H5', 'q2']],
        ]);
      }
    },
  );
});
/** Creatinine as v2.1 asks it: a number that takes decimals, with no limit below 0 in the file. */
const DECIMAL = (() => {
  const found = writtenQuestions(JSON.parse(formText(V21)))
    .map((x) => x['questionOptions'] as { rendering: string; concept: string; min?: string })
    .find((o) => o.rendering === 'decimal' && o.min === undefined);
  if (!found) throw new Error('v2.1 has no decimal question');
  return found.concept;
})();

// ---- The day of a date on a concept held with a time.

describe('the day of a date', () => {
  const TIMED = 'cercanDate';
  const conceptOfTimed = (from21(TIMED)['questionOptions'] as { concept: string }).concept;
  const facts = { conceptDatatypes: { [conceptOfTimed]: 'Datetime' } };
  const form = (): ReturnType<typeof opened>['model'] =>
    opened(
      seven([without(from21(TIMED), 'hide', 'validators', 'historicalExpression', 'required')]),
    ).model;
  const ZONES = ['UTC', 'Africa/Nairobi', 'America/New_York', 'Pacific/Kiritimati'];
  const inZone = (zone: string, fn: () => void): void => {
    const was = process.env['TZ'];
    process.env['TZ'] = zone;
    try {
      // The zone is really changed: its offset is what this machine now reckons with.
      expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe(zone);
      fn();
    } finally {
      if (was === undefined) delete process.env['TZ'];
      else process.env['TZ'] = was;
    }
  };
  test(
    's8-Zd-core: the 15th is planned as the 15th at 00:00:00 UTC, whatever the clock of the browser',
    marks('s8-Zd-core'),
    () => {
      for (const zone of ZONES)
        inZone(zone, () => {
          const w = fill7(form(), [{ ...ENC, [TIMED]: '2026-12-15' }], { facts });
          expect(
            planned7(w).observations.map((o) => o.value),
            zone,
          ).toEqual(['2026-12-15T00:00:00.000Z']);
        });
    },
  );
  test(
    's8-Ze-core: the day shown is the UTC day of the instant the server gives, in Nairobi and in New York, however the server writes it; an edit elsewhere sends nothing for it',
    marks('s8-Ze-core'),
    () => {
      const model = form();
      const plan = planned7(fill7(model, [{ ...ENC, [TIMED]: '2026-12-15' }], { facts }));
      for (const zone of ZONES)
        for (const instant of [
          '2026-12-15T00:00:00.000+0000',
          '2026-12-15T03:00:00.000+0300',
          '2026-12-14T19:00:00.000-0500',
        ])
          inZone(zone, () => {
            const held = held6(plan);
            for (const o of held.observations) o.value = instant;
            const where = `${zone}, ${instant}`;
            expect(openedAgain(model, held)[TIMED], where).toBe('2026-12-15');
            expect(edit7(model, held, [], { facts }).result, where).toEqual({
              nothingChanged: true,
            });
          });
    },
  );
});

// ---- The rule that sorts a return list, in the clinical folder.

test(
  's8-Xc: `returnDateUnit` is a function of the clinical package, and every list of the 125 forms has the unit it gives; its own tests are beside it',
  marks('s8-Xc'),
  async () => {
    const name = '@o4/clinical';
    const { returnDateUnit } = (await import(name)) as {
      returnDateUnit?: (numbers: number[]) => 'days' | 'weeks' | null;
    };
    if (typeof returnDateUnit !== 'function')
      throw new Error('@o4/clinical has no returnDateUnit (section 22, item 4, 5)');
    expect(returnDateUnit([15, 30])).toBe('days');
    expect(returnDateUnit([2, 4, 8])).toBe('weeks');
    expect(returnDateUnit([5, 7, 10])).toBeNull();
    let lists = 0;
    for (const file of formFiles()) {
      const { model } = readFile(file);
      for (const x of model ? allQuestions(model) : []) {
        const dates = x.settings['returnDates'] as { unit: string; numbers?: number[] } | undefined;
        if (dates?.numbers === undefined) continue;
        lists += 1;
        expect(dates.unit, `${file}: ${x.id}`).toBe(returnDateUnit(dates.numbers));
      }
    }
    expect(lists).toBe(53);
  },
);

// ---- The census.

describe('the census at the sprint’s end', () => {
  /** The eight that wait on no answer of the project owner's (the amendment, part 6; section 22a, 2). */
  const EIGHT = [
    PAEDIATRIC,
    PAEDIATRIC_AHD,
    YOUTH_INITIAL,
    'poc youth return encounter form v2.2.json',
    'poc youth ahd visit form v1.3.json',
    PNC_RETURN,
    DENTAL,
    IMMUNIZATION,
  ];
  test(
    's8-Na-eight: of the eight forms that hang on shared names, the dose and an empty limit, seven open and postnatal return v1.1 is held for its groups inside a group alone',
    marks('s8-Na-eight'),
    () => {
      expect(
        EIGHT.filter((file) => file !== PNC_RETURN)
          .map((file) => [file, readFile(file).report.held.map(wordsOf)])
          .filter(([, held]) => held?.length),
      ).toEqual([]);
      heldFile(PNC_RETURN, GROUP_HOLD);
    },
  );
  test(
    's8-Na-open: no form that opened before is held, but for those on the closed list, each for its one hold alone',
    marks('s8-Na-open'),
    () => {
      expect(OPEN_BEFORE_8).toHaveLength(69);
      expect(wronglyHeld(OPEN_BEFORE_8)).toEqual([]);
    },
  );
  test(
    's8-Na-shared: no form of the 125 is held for a shared name alone, and none for one at all',
    marks('s8-Na-shared'),
    () => {
      const held: string[] = [];
      for (const file of formFiles()) {
        const found = readFile(file).report.held.filter((f) => f.cause === 'H8');
        for (const [id] of sharedIds(file))
          held.push(...found.filter((f) => f.what.includes(`"${id}"`)).map(() => `${file}: ${id}`));
      }
      expect(held).toEqual([]);
    },
  );
});
