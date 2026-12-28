// Kinds 1, 2 and 3 on made-up forms, and scenarios 1, 2, 3 and 5 as the spec words them
// (specs/form-checker.md, part 5). What is counted over every one of AMPATH's files is in
// every-form.check.ts. Written from the spec and specs/form-checker-how.md; the tool's code was not
// read. Every form, concept and dictionary called made-up is made up here.
import { describe, expect, test } from 'vitest';
import { dictionary, formText } from '../../forms/support/forms.js';
import { at, parsed, type Json } from '../support/files.js';
import {
  HOLDS,
  NAME,
  VISIT,
  check,
  dictionaryOf,
  formOf,
  listQuestion,
  marks,
  pointerTo,
  question,
} from '../support/made-up.js';
import { shelfOf, type SortedFault } from '../support/shelves.js';
import { EXPORT_NAME, FROM_FILE, checker, ofKind, only, pointers, said } from '../support/tool.js';

const NEWBORN = 'poc newborn admission form v1.0.json';
const TELECARE = 'poc telecare form v1.4.json';
const ampath = (file: string): ReturnType<typeof check> =>
  checker.checkForm(formText(file), dictionary, { fileName: file, dictionaryName: EXPORT_NAME });

describe('1, 2, 3: a kind of answer the concept cannot hold', () => {
  // Catches a tool that misses the number on a list, grades it certain, or does not say whose word
  // it is that the concept holds a list.
  test(
    'fc1-newborn: newborn admission, "Duration of fever?": one fault, against the 2020 export, cannot be saved; the form draws a number, the concept holds a list of four answers',
    marks('fc1-newborn'),
    () => {
      const here = ofKind(ampath(NEWBORN), 'answer-kind').filter((fault) =>
        fault.where.some((place) => place.id === 'durationOfFever'),
      );
      const fault = only(here, 'answer-kind at durationOfFever');
      expect(fault).toMatchObject({
        certainty: 'against the dictionary',
        against: 'the dictionary given',
        meets: 'cannot be saved',
        facts: {
          concept: 'a8a0c408-1350-11df-a1f1-0026b9348838',
          formDraws: 'a number',
          conceptHolds: 'a list of four answers',
        },
      });
      expect(fault.what).toMatch(/asks for a number/);
      expect(fault.what).toContain('against the 2020 export');
      expect(fault.what).toMatch(/holds a list of four answers/);
      const place = only(fault.where, 'its places');
      expect(place).toMatchObject({
        page: 'Newborn unit admission Form',
        section: 'Babies presenting problems',
        label: 'Duration of fever?',
      });
      expect((at(parsed(NEWBORN), place.pointer) as Json)['id']).toBe('durationOfFever');
    },
  );

  // Catches the planted fault of scenario 1: a list told only by one spelling of its name.
  test(
    'fc1-spelling: a list is a list however its kind is spelt: Coded, CODED, coded',
    marks('fc1-spelling'),
    () => {
      const found = ['Coded', 'CODED', 'coded'].map((datatype) => {
        const held = dictionaryOf({ [HOLDS.list]: { source: 'made-up', datatype, answers: [] } });
        const faults = ofKind(
          check(formOf([question('a', 'number', HOLDS.list)]), held),
          'answer-kind',
        );
        return faults.map((fault) => fault.certainty);
      });
      expect(found).toEqual(Array(3).fill(['against the dictionary']));
    },
  );

  // Catches a tool that leaves out one of the five pairs (a date on a time of day), calls one
  // certain, or cries wolf at a pair that matches.
  test(
    'fc2-five-pairs: one question for each of the five pairs: five faults, none certain, each naming what is drawn, what is held and the dictionary; none for a pair that matches',
    marks('fc2-five-pairs'),
    () => {
      const pairs = [
        {
          id: 'anyOnNone',
          q: listQuestion('anyOnNone', HOLDS.nothing),
          draws: 'a list',
          holds: 'no answer',
        },
        {
          id: 'textOnList',
          q: question('textOnList', 'text', HOLDS.list),
          draws: 'text',
          holds: 'a list of four answers',
        },
        {
          id: 'numberOnList',
          q: question('numberOnList', 'number', HOLDS.list),
          draws: 'a number',
          holds: 'a list of four answers',
        },
        {
          id: 'dateOnTime',
          q: question('dateOnTime', 'date', HOLDS.time),
          draws: 'a date',
          holds: 'a time of day',
        },
        {
          id: 'textOnNumber',
          q: question('textOnNumber', 'text', HOLDS.number),
          draws: 'text',
          holds: 'a number',
        },
      ];
      const matching = [
        question('numberOnNumber', 'number', HOLDS.number),
        question('textOnText', 'text', HOLDS.text),
        question('dateOnDate', 'date', HOLDS.date),
        question('dateOnDateAndTime', 'date', HOLDS.dateAndTime),
        question('timeOnTime', 'time', HOLDS.time),
        listQuestion('listOnList'),
      ];
      const found = ofKind(check(formOf([...pairs.map((p) => p.q), ...matching])), 'answer-kind');
      const byId = found.map((fault) => [only(fault.where, 'its places').id, fault.certainty]);
      expect(byId).toEqual(pairs.map((p) => [p.id, 'against the dictionary']));
      for (const [i, pair] of pairs.entries()) {
        const fault = found[i]!;
        expect(fault.against).toBe('the dictionary given');
        expect(fault.meets).toBe('cannot be saved');
        expect(fault.facts).toMatchObject({ formDraws: pair.draws, conceptHolds: pair.holds });
        for (const words of [pair.draws, pair.holds, `against ${NAME}`])
          expect(fault.what).toContain(words);
      }
    },
  );

  // Catches a tool that knows the first pair for a list only: the pair is "any answer".
  test(
    'fc2-any-answer: a concept that takes no answer is refused whatever is drawn: a number, text, a date, a time, a list',
    marks('fc2-any-answer'),
    () => {
      const drawn = [
        ...['number', 'text', 'date', 'time'].map((r) => question(`${r}OnNone`, r, HOLDS.nothing)),
        listQuestion('listOnNone', HOLDS.nothing),
      ];
      const found = ofKind(check(formOf(drawn)), 'answer-kind');
      expect(pointers(found)).toEqual(drawn.map((_, i) => pointerTo(i)));
      expect(new Set(found.map((fault) => fault.certainty))).toEqual(
        new Set(['against the dictionary']),
      );
    },
  );

  // Catches a tool that grades every mismatch as it grades the five pairs, or that turns a warning
  // into a certainty because the dictionary is the owner's.
  test(
    'fc3-list-on-number: a list on a concept that holds a number is one warning, whose words name the dictionary, and a warning still under the owner’s own dictionary',
    marks('fc3-list-on-number'),
    () => {
      const form = formOf([listQuestion('listOnNumber', HOLDS.number)]);
      for (const ownersOwn of [false, true]) {
        const fault = only(
          ofKind(check(form, dictionaryOf(), { ownersOwn }), 'answer-kind'),
          'answer-kind',
        );
        expect(fault.certainty).toBe('warning');
        expect(fault.against).toBe('the dictionary given');
        expect(fault.what).toContain(`against ${NAME}`);
        expect(pointers([fault])).toEqual([pointerTo(0)]);
      }
    },
  );
});

describe('4: the visit’s date, place or provider drawn as something else', () => {
  // Catches the planted fault of scenario 4. In all nine of AMPATH's files the visit's date is the
  // form's first question, so they cannot show it; here it is on the second page, after another.
  test(
    'fc4-not-first: the visit’s date written as a list is found where it is not the form’s first question',
    marks('fc4-not-first'),
    () => {
      const date = { ...VISIT[0], questionOptions: { rendering: 'ui-select-extended' } };
      const form = formOf([question('before', 'text', HOLDS.text), date], {});
      ((form['pages'] as Json[])[0]!['sections'] as Json[])[0]!['questions'] = VISIT.slice(1);
      const fault = only(ofKind(check(form), 'visit-field-kind'), 'visit-field-kind');
      expect(fault).toMatchObject({
        certainty: 'certain',
        against: FROM_FILE,
        meets: 'wrong or lost record',
      });
      expect(pointers([fault])).toEqual([pointerTo(1)]);
      expect(said(fault)).not.toContain('against ');
    },
  );

  // Catches a tool that looks at the date only, and one that flags the three when drawn rightly.
  test(
    'fc4-place-provider: the visit’s place or provider drawn as text is found, certain; the three drawn as they should be are not',
    marks('fc4-place-provider'),
    () => {
      const drawnAsText = (n: number): Json => ({
        ...VISIT[n],
        questionOptions: { rendering: 'text' },
      });
      const form = (visit: Json[]): Json => ({
        ...formOf([]),
        pages: [{ label: 'Visit', sections: [{ label: 'The visit', questions: visit }] }],
      });
      const wrong = ofKind(
        check(form([VISIT[0]!, drawnAsText(1), drawnAsText(2)])),
        'visit-field-kind',
      );
      expect(wrong.map((fault) => [fault.certainty, only(fault.where, 'places').id])).toEqual([
        ['certain', 'visitPlace'],
        ['certain', 'visitProvider'],
      ]);
      expect(ofKind(check(form(VISIT)), 'visit-field-kind')).toEqual([]);
    },
  );
});

describe('5: a question with no id', () => {
  // Telecare's three entries with no id have no kind either: each is a holder, a heading over its
  // questions (the project owner, 28 Dec 2026). Catches a tool that calls one a fault, says it
  // more than once, folds the three into one repeated empty id, or loses a label or a place.
  test(
    'fc5-telecare: telecare v1.4: its three holders are one warning (P3, shelf D), with each one’s label and a pointer to it, and no fault; none says the id "" is repeated',
    marks('fc5-telecare'),
    () => {
      const form = parsed(TELECARE);
      const result = ampath(TELECARE);
      expect(ofKind(result, 'no-id')).toEqual([]);
      const fault = only(
        ofKind(result, 'reader').filter((f) => f.where.some((place) => !('id' in place))),
        'the warning of the holders',
      );
      expect(fault.where.map((place) => place.label)).toEqual([
        'Reproductive and Breastfeeding History',
        'Child Breastfeeding History',
        'Next appointment',
      ]);
      expect(fault).toMatchObject({
        certainty: 'warning',
        against: FROM_FILE,
        meets: 'nothing a user sees',
        readerCause: 'P3',
      });
      expect(shelfOf(fault as SortedFault)).toBe('D');
      for (const place of fault.where) {
        const asked = at(form, place.pointer) as Json;
        expect(asked['label']).toBe(place.label);
        expect(asked['id']).toBeUndefined();
        expect('id' in place).toBe(false);
        expect(fault.what).toContain(`"${String(place.label)}": this entry has no id and no kind`);
        // Nothing else is said of it.
        const here = result.faults.filter((f) => f.where.some((p) => p.pointer === place.pointer));
        expect(here).toEqual([fault]);
      }
      expect(
        ofKind(result, 'repeated-id').flatMap((f) => f.where.map((p) => p.id ?? '')),
      ).not.toContain('');
      expect(result.faults.filter((fault) => /id [“"]{1,2}[”"]/.test(fault.what))).toEqual([]);
    },
  );

  // Catches a tool that sees a missing id only where there are several, or takes an id for none.
  test(
    'fc5-one: a single saved question with no id is one fault; with an id, none',
    marks('fc5-one'),
    () => {
      const { id, ...without } = question('named', 'number', HOLDS.number);
      expect(id).toBe('named');
      expect(pointers(ofKind(check(formOf([without])), 'no-id'))).toEqual([pointerTo(0)]);
      expect(ofKind(check(formOf([{ ...without, id }])), 'no-id')).toEqual([]);
    },
  );
});
