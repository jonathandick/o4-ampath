// A time of day, at the core (specs/o4-forms-s9-amendment.md, S9-Fa to Fe and Fg;
// the design note, section 22e, item 4, "A time of day"). Written from those;
// the engine's code was not read. What the server gives back for a time is trials 7 and 9 of the
// amendment. The patients and the clinics are made up.
import { describe, expect, test } from 'vitest';
import {
  STAND_IN,
  allQuestions,
  dictionary,
  formFiles,
  marks,
  read,
  readFile,
  type Finding,
} from '../support/forms.js';
import { ENC, PULSE, edited, stopsOf } from '../support/s6.js';
import {
  FP_GROUP,
  at7,
  differences7,
  edit7,
  fill7,
  groupOf,
  opened,
  openedAgain,
  plan7,
  planned7,
  type Answers,
} from '../support/s7.js';
import { at8, eightOf, hiddenWhen, num } from '../support/s8.js';
import {
  DIALYSIS,
  END_TIME,
  NOT_A_TIME,
  SGBV,
  SIGN_IN,
  SIGN_OUT,
  START_TIME,
  heldWithTimes,
  inZones,
  oneOf,
  readWith,
  timeQuestion,
} from '../support/s9.js';

const signIn = oneOf(SIGN_IN, 'anesthesiaDateTime');
const signOut = oneOf(SIGN_OUT, 'leavesDateTime');
const IN = 'anesthesiaDateTime';
const OUT = 'leavesDateTime';
/** "Sign in time:" and "Sign out time", both required, and a number. */
const checklist = () => opened(eightOf(signIn, signOut, num('q0'))).model;
const GIVEN: Answers = { ...ENC, [IN]: '10:30', [OUT]: '11:45', q0: 70 };
const rows = () =>
  opened(eightOf(num('q0'), groupOf('g', 'Rows', FP_GROUP, [timeQuestion('at')], 'repeating')))
    .model;

describe('a time of day, saved', () => {
  test(
    's9-Fa-same: "Sign in time" 10:30, held by the server as 1970-01-01T10:30, is told as saved; held as another time, it is not',
    marks('s9-Fa-same'),
    () => {
      const plan = planned7(fill7(checklist(), [GIVEN]));
      expect(plan.observations.map((o) => [o.path, o.value])).toEqual([
        [`o4-forms-${IN}`, '10:30'],
        [`o4-forms-${OUT}`, '11:45'],
        ['o4-forms-q0', 70],
      ]);
      const held = heldWithTimes(plan);
      expect(differences7(plan, held)).toEqual([]);
      const other = structuredClone(held);
      for (const o of other.observations)
        if (o.concept === START_TIME) o.value = '1970-01-01T10:31:00.000+0000';
      expect(differences7(plan, other).map((d) => [d.kind, d['path']])).toEqual([
        ['otherValue', `o4-forms-${IN}`],
      ]);
    },
  );
  test(
    's9-Fa-rows: two rows of one group, each with a time: told as saved, and each opened in its own row; the two times changed about are not told as saved',
    marks('s9-Fa-rows'),
    () => {
      const model = rows();
      const plan = planned7(fill7(model, [{ ...ENC, 'at#0': '10:30', 'at#1': '11:00' }]));
      const held = heldWithTimes(plan);
      expect(differences7(plan, held)).toEqual([]);
      expect(openedAgain(model, held)).toMatchObject({ 'at#0': '10:30', 'at#1': '11:00' });
      const about = structuredClone(held);
      const times = about.observations.filter((o) => o.concept === START_TIME);
      expect(times).toHaveLength(2);
      const [first, second] = times;
      if (first && second) [first.value, second.value] = [second.value, first.value];
      expect(differences7(plan, about).length).toBeGreaterThan(0);
    },
  );
  test(
    's9-Fb-opened: opened to edit the box holds 10:30; nothing changed sends nothing; 11:15 sends one answer, in the place of the old one',
    marks('s9-Fb-opened'),
    () => {
      const model = checklist();
      const held = heldWithTimes(planned7(fill7(model, [GIVEN])));
      expect(openedAgain(model, held)).toEqual(GIVEN);
      expect(edit7(model, held, []).result).toEqual({ nothingChanged: true });
      const edit = edited(edit7(model, held, [{ [IN]: '11:15' }]));
      const old = held.observations.find((o) => o.concept === START_TIME);
      expect(edit.replace).toMatchObject([
        { uuid: old?.uuid, path: `o4-forms-${IN}`, concept: START_TIME, value: '11:15' },
      ]);
      expect(edit.replace).toHaveLength(1);
      expect([edit.void, edit.add]).toEqual([[], []]);
      expect(edit.keep).toHaveLength(2);
    },
  );
  test(
    's9-Fb-rows: the second row’s time changed: that one alone is sent',
    marks('s9-Fb-rows'),
    () => {
      const model = rows();
      const plan = planned7(fill7(model, [{ ...ENC, 'at#0': '10:30', 'at#1': '11:00' }]));
      const held = heldWithTimes(plan);
      expect(edit7(model, held, []).result).toEqual({ nothingChanged: true });
      const edit = edited(edit7(model, held, [{ 'at#1': '11:05' }]));
      const old = held.observations.find((o) => o.path === 'o4-forms-at-1');
      expect(edit.replace).toMatchObject([{ uuid: old?.uuid, value: '11:05' }]);
      expect([edit.void, edit.add]).toEqual([[], []]);
    },
  );
  test(
    's9-Fc-zones: 00:05 and 23:59, with the clock in UTC, Nairobi and New York, and with a server that writes its times in Nairobi’s: the time that was typed, in all of them, and no day',
    marks('s9-Fc-zones'),
    () =>
      inZones((zone) => {
        const model = checklist();
        for (const typed of ['00:05', '23:59'])
          for (const offset of ['+0000', '+0300', '-0500']) {
            const where = `${typed}, ${zone}, ${offset}`;
            const given = { ...GIVEN, [IN]: typed };
            const plan = planned7(fill7(model, [given]));
            expect(plan.observations[0]?.value, where).toBe(typed);
            const held = heldWithTimes(plan, offset);
            expect(differences7(plan, held), where).toEqual([]);
            expect(openedAgain(model, held), where).toEqual(given);
            expect(edit7(model, held, []).result, where).toEqual({ nothingChanged: true });
          }
      }),
  );
});

describe('what is no time of day', () => {
  const WRONG = ['25:10', '24:00', 'half past', '10:', ':30', '10:60', '1970-01-01T10:30'];
  test(
    's9-Fd-refused: 25:10, 24:00, "half past" and a box half filled are refused at the question, with its own words, and nothing is planned; 00:00, 09:05 and 23:59 are not; an empty box is refused only as any other',
    marks('s9-Fd-refused'),
    () => {
      const model = opened(eightOf(signIn, timeQuestion('at', END_TIME))).model;
      for (const id of [IN, 'at'])
        for (const wrong of WRONG) {
          const w = fill7(model, [{ ...ENC, [IN]: '10:30', [id]: wrong }]);
          expect(at7(w, id).refused, `${id}: ${wrong}`).toEqual([
            { kind: 'time', message: NOT_A_TIME },
          ]);
          expect(w.state.canSave, wrong).toBe(false);
          expect(
            stopsOf(plan7(w)).map((s) => s.question),
            wrong,
          ).toEqual([id]);
        }
      for (const right of ['00:00', '09:05', '23:59']) {
        const w = fill7(model, [{ ...ENC, [IN]: right, at: right }]);
        expect([at7(w, IN).refused, at7(w, 'at').refused], right).toEqual([[], []]);
        expect(plan7(w).planned, right).toBe(true);
      }
      const empty = fill7(model, [ENC]);
      expect(at7(empty, IN).refused.map((r) => r.kind)).toEqual(['required']);
      expect(at7(empty, 'at').refused).toEqual([]);
    },
  );
  test(
    's9-Fd-edit: in an edit too: nothing is planned while the box holds 24:00',
    marks('s9-Fd-edit'),
    () => {
      const model = checklist();
      const held = heldWithTimes(planned7(fill7(model, [GIVEN])));
      const { result } = edit7(model, held, [{ [IN]: '24:00' }]);
      expect(stopsOf(result).map((s) => s.question)).toEqual([IN]);
    },
  );
});

describe('a time of day in a rule', () => {
  const PAIRS: [t1: string, t2: string][] = [
    ['09:05', '10:30'],
    ['10:30', '09:05'],
    ['10:30', '10:30'],
    ['00:00', '23:59'],
  ];
  const hides = (rule: string, answers: Answers): boolean => {
    const { model } = opened(
      eightOf(timeQuestion('t1'), timeQuestion('t2', END_TIME), num('q0', hiddenWhen(rule))),
    );
    return !at8(fill7(model, [{ ...ENC, ...answers }]), 'q0').shown;
  };
  test(
    's9-Fe: a time is compared with a time by the clock: 09:05 is before 10:30, in every zone; the form that asks it is not held',
    marks('s9-Fe'),
    () =>
      inZones((zone) => {
        for (const [t1, t2] of PAIRS) {
          const minutes = (t: string): number => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
          const by = minutes(t1) - minutes(t2);
          for (const [rule, yes] of [
            ['t1 < t2', by < 0],
            ['t1 > t2', by > 0],
            ['t1 <= t2', by <= 0],
            ['t1 >= t2', by >= 0],
          ] as const)
            expect(hides(rule, { t1, t2 }), `${rule}: ${t1}, ${t2}, ${zone}`).toBe(yes);
        }
      }),
  );
  test(
    's9-Fe-empty: a time is empty when its box is, and not when it holds one, midnight too; two times are the same when they are',
    marks('s9-Fe-empty'),
    () => {
      for (const [t1, empty] of [
        [null, true],
        ['00:00', false],
        ['10:30', false],
      ] as const) {
        expect(hides('isEmpty(t1)', { t1 }), String(t1)).toBe(empty);
        expect(hides('!isEmpty(t1)', { t1 }), String(t1)).toBe(!empty);
      }
      for (const [t1, t2] of PAIRS) {
        expect(hides('t1 === t2', { t1, t2 })).toBe(t1 === t2);
        expect(hides('t1 !== t2', { t1, t2 })).toBe(t1 !== t2);
      }
    },
  );
});

describe('a time of day on a concept that holds a number', () => {
  const SAYS = /asks a time of day and its concept holds a number/;
  const saying = (found: Finding[]): Finding[] => found.filter((f) => SAYS.test(f.what));
  test(
    's9-Fg: the form is held for it, at its question, and the report says why; on a concept that holds a time it is not; over the 125 forms no other form is held for it than one that asks a time so',
    marks('s9-Fg'),
    () => {
      const { report } = read(eightOf(timeQuestion('at', PULSE), num('q0')));
      expect(report.held.map((f) => f.where.question)).toEqual(['at']);
      expect(saying(report.held)).toHaveLength(1);
      expect(read(eightOf(timeQuestion('at'))).report.held).toEqual([]);
      const files = formFiles().filter((file) => saying(readFile(file).report.held).length > 0);
      expect(files.filter((file) => file !== DIALYSIS)).toEqual([]);
    },
  );
  test(
    's9-Fg-dialysis: intra-dialytic monitoring v1.0 is held, and its report says why at "Time (Mins):"',
    marks('s9-Fg-dialysis'),
    () => {
      const { report } = readFile(DIALYSIS);
      expect(saying(report.held).map((f) => f.where.question)).toEqual(['timeMins']);
    },
  );
  test(
    's9-Fg-stand-in: it is not asked of a concept that is only a stand-in in the dictionary handed: SGBV v1.0 opens, with its two times on one',
    marks('s9-Fg-stand-in'),
    () => {
      const { model, report } = readFile(SGBV);
      expect(report.held).toEqual([]);
      const times = (model ? allQuestions(model) : []).filter((x) => x.kind === 'time');
      expect(times.map((x) => [x.id, x.concept])).toEqual([
        ['arrivalTime', 'concept needed'],
        ['incidentTime', 'concept needed'],
      ]);
      expect(read(eightOf(timeQuestion('at', STAND_IN))).report.held).toEqual([]);
    },
  );
  test(
    's9-Fg-server: the same concept given by a server, as a number and no stand-in, holds the form',
    marks('s9-Fg-server'),
    () => {
      const { concepts } = dictionary as { concepts: Record<string, Record<string, unknown>> };
      const needed = 'concept needed';
      const form = eightOf(timeQuestion('at', needed));
      expect(read(form).report.held).toEqual([]);
      const given = { ...concepts, [needed]: { source: 'server', datatype: 'Numeric' } };
      const { report } = readWith(form, { concepts: given });
      expect(saying(report.held).map((f) => f.where.question)).toEqual(['at']);
    },
  );
});
