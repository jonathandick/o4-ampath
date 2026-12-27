// The core rows the project owner's answers of 21 Dec 2026 released (specs/o4-forms-s5-amendment.md,
// part 0a, "Answered by the project owner"): L16, `readonly`; the three settings that ask for an
// earlier value (section 18a, item 4 of the design note); `disable: "true"` (S5-20c, S5-20d).
// Written by session 5E from those texts alone; the engine's code was not read. The provider's
// rows, S5-P1 to P4, are not here: they are not written yet. Every patient is made up.
import { describe, expect, test } from 'vitest';
import { conceptOf } from '../support/save.js';
import { ANSWERED_KEYS } from '../support/amendment.js';
import {
  formFiles,
  formText,
  forms,
  madeUp,
  marks,
  numberQuestion,
  read,
  readFile,
} from '../support/forms.js';
import { TIME_HOLD, heldFile } from '../support/holds.js';
import { lifted, openModel, saysOf, work, writtenQuestions, type Json } from '../support/s5.js';
import { date, q, type Patient } from '../support/state.js';

const WOMAN: Patient = { sex: 'F', birthDate: date('1999-06-15') };
const Q = 'pages.sections.questions';
const reportedKeys = (form: unknown): string[] =>
  read(form).report.reported.map((f) => (f.where as { key?: string }).key ?? '');

describe('settings read since the owner answered', () => {
  test(
    's5-answered-key-table: the four keys are no longer unknown in KEY_TABLE, and each is reported',
    marks('s5-answered-key-table'),
    () => {
      const rows = forms.KEY_TABLE.filter((row) => ANSWERED_KEYS.includes(row.key));
      expect(rows).toHaveLength(4);
      for (const row of rows) {
        expect(row.class, row.key).not.toBe('unknown');
        expect(row.reported, row.key).toBe(true);
      }
    },
  );
  test(
    's5-L16-readonly: readonly in small letters on a question is read as readOnly: the same model, not to be typed in, one report line that says it does nothing today; critical assessment v1.0 opens',
    marks('s5-L16-readonly'),
    () => {
      const form = (key: string) => madeUp('L16', [numberQuestion('q1', { [key]: true })]);
      const { model, report } = openModel(form('readonly'));
      expect(saysOf(model)).toEqual(saysOf(openModel(form('readOnly')).model));
      expect(q(work(model, WOMAN, {}), 'q1').enterable).toBe(false);
      const lines = report.reported.filter(
        (f) => (f.where as { key?: string }).key === `${Q}.readonly`,
      );
      expect(lines).toHaveLength(1);
      expect(lines[0]?.what).toMatch(/readOnly/);
      expect(lines[0]?.what).toMatch(/today/);
      expect(readFile('poc critical assessment form v1.0.json').report.held).toEqual([]);
    },
  );
  test(
    's5-most-recent-shown: useMostRecentValue and autoPopulateWithMostRecentValue: the earlier value is beside the question with its date, never its answer and never offered as a fill; each reported; maternity admission 1.1 and mortuary discharge v1.1 open',
    marks('s5-most-recent-shown'),
    () => {
      const concept = conceptOf('height');
      const form = madeUp('most recent', [
        numberQuestion('q1', {
          questionOptions: {
            rendering: 'number',
            concept,
            useMostRecentValue: 'true',
            autoPopulateWithMostRecentValue: 'true',
          },
        }),
      ]);
      const { model } = openModel(form);
      const lastVisit = {
        uuid: 'encounter-made-up-earlier',
        instant: '2026-11-21T10:15:00.000+0000',
        encounterType: 'encounter-type-made-up',
        form: 'form-made-up-1',
        location: 'location-made-up-1',
        visit: 'visit-made-up-earlier',
        providers: [],
        observations: [
          {
            uuid: 'obs-made-up',
            namespace: 'o4-forms',
            path: 'o4-forms-q1',
            concept,
            value: 158,
            group: null,
          },
        ],
      };
      const state = q(work(model, WOMAN, {}, { lastVisit }), 'q1') as unknown as Json;
      expect(state['lastValue']).toEqual({ value: 158, date: '2026-11-21' });
      expect(state['value']).toBeNull();
      expect('fill' in state).toBe(false);
      for (const key of ['useMostRecentValue', 'autoPopulateWithMostRecentValue'])
        expect(reportedKeys(form)).toContain(`${Q}.questionOptions.${key}`);
      for (const file of [
        'poc maternity admission form 1.1.json',
        'poc mortuary discharge form v1.1.json',
      ])
        expect([file, readFile(file).report.held]).toEqual([file, []]);
    },
  );
  test(
    's5-enable-previous-value: enablePreviousValue is understood, does nothing more, and is reported',
    marks('s5-enable-previous-value'),
    () => {
      const options = { rendering: 'number', concept: conceptOf('height') };
      const form = (more: Json) =>
        madeUp('previous', [numberQuestion('q1', { questionOptions: { ...options, ...more } })]);
      const withIt = form({ enablePreviousValue: 'true' });
      expect(q(work(openModel(withIt).model, WOMAN, {}), 'q1')).toEqual(
        q(work(openModel(form({})).model, WOMAN, {}), 'q1'),
      );
      expect(reportedKeys(withIt)).toContain(`${Q}.questionOptions.enablePreviousValue`);
    },
  );
});

describe('disable: "true"', () => {
  test(
    "s5-20c-disabled-calculated: ANC clinical's delDate, word for word, with its last period 1 Dec 2026: 7 Sep 2027 (280 days), shown, not to be typed in",
    marks('s5-20c-disabled-calculated'),
    () => {
      const file = formFiles().find((name) => {
        const found = writtenQuestions(JSON.parse(formText(name))).find(
          (x) => x['id'] === 'delDate',
        );
        return found?.['disable'] === 'true' && /anc clinical/i.test(name);
      });
      if (!file) throw new Error('no ANC clinical form has delDate disabled');
      const delivery = lifted(file, 'delDate');
      const rule = JSON.stringify(delivery['questionOptions']);
      const period = writtenQuestions(JSON.parse(formText(file))).find(
        (x) => x['id'] !== 'delDate' && new RegExp(`\\b${String(x['id'])}\\b`).test(rule),
      );
      const lmp = String(period?.['id']);
      const { model } = openModel(
        madeUp('delivery date', [
          { ...lifted(file, lmp), hide: undefined, validators: [] },
          { ...delivery, hide: undefined },
        ]),
      );
      const state = q(work(model, WOMAN, { [lmp]: '2026-12-01' }), 'delDate');
      expect(state.shown).toBe(true);
      expect(state.enterable).toBe(false);
      expect(JSON.stringify(state.value)).toContain('2027-09-07');
    },
  );
  test(
    's5-20d-disabled-encounter: disable: "true" on the provider and the place: the form is not held, both keep the answer they are given and cannot be typed in; maternity admission v1.2 is held for its dates with a time alone',
    marks('s5-20d-disabled-encounter'),
    () => {
      const of = (id: string, type: string): Json => ({
        label: `Made-up ${id}`,
        type,
        id,
        disable: 'true',
        questionOptions: { rendering: 'ui-select-extended' },
      });
      const { model } = openModel(
        madeUp('disabled encounter questions', [
          of('encProvider', 'encounterProvider'),
          of('encLocation', 'encounterLocation'),
        ]),
      );
      const given = { encProvider: 'provider-made-up-1', encLocation: 'location-made-up-1' };
      const state = work(model, WOMAN, given);
      for (const [id, value] of Object.entries(given)) {
        expect(q(state, id).enterable, id).toBe(false);
        expect(q(state, id).value, id).toBe(value);
      }
      heldFile('poc maternity admission form v1.2.json', TIME_HOLD);
    },
  );
});
