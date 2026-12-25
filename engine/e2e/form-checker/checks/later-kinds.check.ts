// The kinds the first slice does not look for yet: 4 to 15, by scenarios 6 to 17, 27 and 28
// (specs/form-checker.md, part 5). Each is on pending.json until a batch builds it. Where a
// scenario says that something gets no fault, the same check also asks for the fault that is due
// beside it, so that a tool that does not look for the kind at all cannot pass. Written from the
// spec and specs/form-checker-how.md; the tool's code was not read. Every form, concept and
// dictionary called made-up is made up here.
import { describe, expect, test } from 'vitest';
import { dictionary, formText } from '../../forms/support/forms.js';
import {
  at,
  filesWhere,
  parsed,
  rawQuestions,
  secondVisitFields,
  type Json,
  type RawQuestion,
} from '../support/files.js';
import {
  ANSWERS,
  HOLDS,
  LACKED,
  NAME,
  VISIT,
  check,
  dictionaryOf,
  formOf,
  group,
  listQuestion,
  marks,
  pointerTo,
  question,
  type Dictionary,
} from '../support/made-up.js';
import {
  EXPORT_NAME,
  FROM_FILE,
  PROBABLY,
  checker,
  ofKind,
  only,
  pointers,
  readWords,
  said,
  type Fault,
  type FormCheck,
} from '../support/tool.js';

const ampath = (file: string, given: unknown = dictionary): FormCheck =>
  checker.checkForm(formText(file), given, { fileName: file, dictionaryName: EXPORT_NAME });
const raw = (file: string): RawQuestion[] => rawQuestions(parsed(file));
const certain = { certainty: 'certain', against: FROM_FILE };
const underHeading = (result: FormCheck, heading: string): string[][] =>
  only(readWords(checker.printCheck(result)).forms, 'the words')
    .faults.filter((fault) => fault.heading === heading)
    .map((fault) => fault.fields['Kind'] ?? []);

describe('6: one id on two questions', () => {
  // Catches the second place dropped, or a fault for each place.
  test(
    'fc6-repeated-id: adult initial v1.8: one fault for medFreq, certain, with every question that has it; the result is "certain faults"',
    marks('fc6-repeated-id'),
    () => {
      const file = 'poc adult initial encounter form v1.8.json';
      const result = ampath(file);
      for (const id of ['medFreq', 'numberMg']) {
        const mine = raw(file).filter((q) => q.id === id);
        expect(mine.length).toBeGreaterThan(1);
        const about = ofKind(result, 'repeated-id').filter((f) => f.where.some((p) => p.id === id));
        const fault = only(about, `repeated-id for ${id}`);
        expect(fault).toMatchObject({ ...certain, meets: 'wrong or lost record' });
        expect(pointers([fault])).toEqual(mine.map((q) => q.pointer).sort());
      }
      expect(result.result).toBe('certain faults');
    },
  );
});

describe('7, 8, 27: two questions share one concept', () => {
  // Catches questions compared by their label, and one fault for each question.
  test(
    'fc7-consent: consent v1.2: one warning with two places, the phone question and the SMS question, not marked as probably meant and printed among the warnings proper',
    marks('fc7-consent'),
    () => {
      const result = ampath('poc consent form v1.2.json');
      const fault = only(ofKind(result, 'shared-concept'), 'shared-concept');
      expect(fault).toMatchObject({ certainty: 'warning', meets: 'wrong or lost record' });
      expect(fault.where.map((place) => place.id)).toEqual(['phonecallConsent', 'smsConsent']);
      expect(fault.probablyMeant ?? false).toBe(false);
      expect(underHeading(result, 'WARNINGS')).toContainEqual(['shared-concept']);
      expect(underHeading(result, PROBABLY)).toEqual([]);
    },
  );

  // Catches groups ignored: the last form has the fault, the first has the same questions without it.
  test(
    'fc8-groups: one concept in two different groups is not shared; twice in one group, or twice outside any, it is',
    marks('fc8-groups'),
    () => {
      const shared = (questions: Json[]): string[][] =>
        ofKind(check(formOf(questions)), 'shared-concept').map((fault) => pointers([fault]));
      const a = question('a', 'number', HOLDS.number);
      const b = question('b', 'number', HOLDS.number);
      const [one, two] = [ANSWERS[0]!, ANSWERS[1]!];
      expect(shared([group('g', one, [a]), group('h', two, [b])])).toEqual([]);
      expect(shared([group('g', one, [a, b])])).toEqual([
        [`${pointerTo(0)}/questions/0`, `${pointerTo(0)}/questions/1`],
      ]);
      expect(shared([a, b])).toEqual([[pointerTo(0), pointerTo(1)]]);
    },
  );

  // Catches the probably-meant one left out, printed among the others or before them, and a shared
  // concept printed as a line for each question.
  const sharing = (): FormCheck => {
    const hidden = (rule: string): Json => ({ hide: { hideWhenExpression: rule } });
    return check(
      formOf([
        question('a1', 'number', HOLDS.number),
        question('b1', 'text', HOLDS.text, hidden('age < 15')),
        question('a2', 'number', HOLDS.number),
        question('b2', 'text', HOLDS.text, hidden('age >= 15')),
        question('a3', 'number', HOLDS.number),
        listQuestion('c'),
      ]),
    );
  };
  test(
    'fc27-probably-meant: concept A on three questions with no rule between them, B on two that are never shown together, C on one: two warnings and no more; B is probably meant and printed last, under its own heading',
    marks('fc27-probably-meant'),
    () => {
      const result = sharing();
      const faults = ofKind(result, 'shared-concept');
      expect(faults.map((f) => [f.certainty, f.probablyMeant ?? false, pointers([f])])).toEqual([
        ['warning', false, [pointerTo(0), pointerTo(2), pointerTo(4)]],
        ['warning', true, [pointerTo(1), pointerTo(3)]],
      ]);
      expect(result.faults.at(-1)).toEqual(faults[1]);
      const words = only(readWords(checker.printCheck(result)).forms, 'the words');
      expect(words.headings).toEqual(['WARNINGS', PROBABLY]);
      expect(underHeading(result, PROBABLY)).toEqual([['shared-concept']]);
      expect(underHeading(result, 'WARNINGS')).toContainEqual(['shared-concept']);
    },
  );
});

describe('9: a setting in the wrong place', () => {
  // Catches a fault that does not say where the setting belongs.
  test(
    'fc9-rows: PNC initial v1.0: `rows` at babyCordStatusOther, certain, nothing a user sees, saying that it belongs in the question’s options',
    marks('fc9-rows'),
    () => {
      const about = ofKind(
        ampath('poc pnc initial visit form v1.0.json'),
        'setting-misplaced',
      ).filter((f) => f.where.some((p) => p.id === 'babyCordStatusOther'));
      const fault = only(about, 'setting-misplaced at babyCordStatusOther');
      expect(fault).toMatchObject({ ...certain, meets: 'nothing a user sees' });
      expect(`${fault.what} ${fault.facts?.setting ?? ''}`).toMatch(/\brows\b/);
      expect(said(fault)).toMatch(/options/i);
    },
  );
});

describe('10, 11: a concept the dictionary cannot supply', () => {
  const lacking = (id: string): Dictionary => {
    const { concepts } = dictionary as Dictionary;
    return {
      concepts: Object.fromEntries(
        Object.entries(concepts).filter(([key]) => key.toLowerCase() !== id),
      ),
    };
  };

  // Catches 84 faults, or 83 places. The dictionary kept here holds `concept needed` as a stand-in
  // made from the forms' own wording, which is a note and no fault (scenario 26); so it is taken out
  // first, as the engine's own waiting check s10-Pa-sgbv does.
  test(
    'fc10-sgbv: SGBV v1.0, where the dictionary lacks `concept needed`: one fault with 84 places, one for each time it is named, against the 2020 export',
    marks('fc10-sgbv'),
    () => {
      const file = 'poc sgbv encounter form v1.0.json';
      const about = ofKind(ampath(file, lacking('concept needed')), 'concept-missing').filter((f) =>
        `${f.what} ${f.facts?.concept ?? ''}`.includes('concept needed'),
      );
      const fault = only(about, 'concept-missing for `concept needed`');
      expect(fault).toMatchObject({
        certainty: 'against the dictionary',
        against: 'the dictionary given',
        meets: 'does not open',
      });
      expect(fault.what).toContain('against the 2020 export');
      expect(fault.where).toHaveLength(84);
      const naming = raw(file).flatMap((q) =>
        [q.concept, ...q.answers.map((a) => a['concept'])]
          .filter((concept) => concept === 'concept needed')
          .map(() => q.id),
      );
      expect(naming).toHaveLength(84);
      expect(fault.where.map((place) => place.id).sort()).toEqual(naming.sort());
    },
  );

  // Catches a tool that reads another dictionary than the one it is given.
  test(
    'fc11-dictionary-given: the same form against a dictionary that lacks its concept and one that has it: concept-missing, naming that dictionary, then none',
    marks('fc11-dictionary-given'),
    () => {
      const form = formOf([question('lacked', 'text', LACKED)]);
      const fault = only(ofKind(check(form), 'concept-missing'), 'concept-missing');
      expect(fault).toMatchObject({
        certainty: 'against the dictionary',
        against: 'the dictionary given',
      });
      expect(fault.what).toContain(`against ${NAME}`);
      expect(pointers([fault])).toEqual([pointerTo(0)]);
      const having = dictionaryOf({ [LACKED]: { source: 'made-up', datatype: 'Text' } });
      expect(check(form, having).faults).toEqual([]);
    },
  );
});

describe('12: a concept’s id that is not an id', () => {
  // Catches a tool that looks at the characters and not at the length.
  test(
    'fc12-short-id: newborn admission v1.0: at typeOfConvulsions, certain, giving the id as written and its length, 35; an id of 36 is not flagged',
    marks('fc12-short-id'),
    () => {
      const file = 'poc newborn admission form v1.0.json';
      const fault = only(ofKind(ampath(file), 'concept-id-malformed'), 'concept-id-malformed');
      expect(fault).toMatchObject({ ...certain, meets: 'cannot be saved' });
      expect(fault.where.map((place) => place.id)).toEqual(['typeOfConvulsions']);
      expect(fault.what).toContain('C6EC84F2-E451-4919-97ED-DE930325B33');
      expect(fault.what).toMatch(/\b35\b/);
    },
  );
});

describe('13: an identifier shown to the nurse', () => {
  const NAMED = 'tbMedPickupSite';

  // Catches a file missed, or a seventeenth.
  test(
    'fc13-16-files: every form: a warning for "tbMedPickupSite" in exactly the 16 files that show it',
    marks('fc13-16-files'),
    () => {
      const mine = filesWhere((questions) => questions.some((q) => q.label === NAMED));
      expect(mine).toHaveLength(16);
      for (const file of mine) {
        const places = raw(file)
          .filter((q) => q.label === NAMED)
          .map((q) => q.pointer);
        const found = ofKind(ampath(file), 'label-is-identifier').filter((f) =>
          f.where.some((p) => places.includes(p.pointer)),
        );
        expect(pointers(found), file).toEqual(expect.arrayContaining(places));
        for (const fault of found)
          expect(fault).toMatchObject({
            certainty: 'warning',
            against: FROM_FILE,
            meets: 'shown badly',
          });
      }
      const others = filesWhere((questions) => !questions.some((q) => q.label === NAMED));
      for (const file of others)
        expect(
          ofKind(ampath(file), 'label-is-identifier').filter((f) =>
            JSON.stringify(f).includes(NAMED),
          ),
          file,
        ).toEqual([]);
    },
  );

  // Catches any one-word heading flagged.
  test(
    'fc13-headings: a made-up form with the headings "HIV", "BMI" and "Next appointment" gets none; "madeUpHeading" and "made_up_label" beside them are found',
    marks('fc13-headings'),
    () => {
      const section = (label: string): Json => ({ label, questions: [] });
      const labelled = (id: string, label: string): Json =>
        question(id, 'text', HOLDS.text, { label });
      const found = (headings: string[], questions: Json[]): string[] =>
        ofKind(
          check({
            ...formOf([]),
            pages: [
              { label: 'BMI', sections: [...headings.map(section), { label: 'HIV', questions }] },
            ],
          }),
          'label-is-identifier',
        ).flatMap((f) => f.where.map((p) => p.pointer));
      expect(found(['HIV', 'BMI', 'Next appointment'], [labelled('a', 'Weight')])).toEqual([]);
      expect(found(['madeUpHeading'], [labelled('a', 'made_up_label')]).sort()).toEqual([
        '/pages/0/sections/0',
        '/pages/0/sections/1/questions/0',
      ]);
    },
  );
});

describe('14: a rule that names a question that is not there', () => {
  // Catches a question dropped from the list, a fault that does not say the name, and a name that is
  // there, or is the rules' own, taken for a missing one: the same rules use isEmpty, sex and age.
  test(
    'fc14-call-consent: telecare v1.4: hasCallConsent, certain, with each question whose rule names it and no other',
    marks('fc14-call-consent'),
    () => {
      const file = 'poc telecare form v1.4.json';
      const mine = raw(file).filter(({ raw: { questions, ...own } }) => {
        void questions;
        return JSON.stringify(own).includes('hasCallConsent');
      });
      expect(mine.length).toBeGreaterThan(5);
      const about = ofKind(ampath(file), 'rule-names-missing').filter((f) =>
        (f.facts?.names ?? [/`([^`]+)`/.exec(f.what)?.[1] ?? f.what])
          .join(' ')
          .includes('hasCallConsent'),
      );
      expect([...new Set(pointers(about))]).toEqual(mine.map((q) => q.pointer).sort());
      for (const fault of about)
        expect(fault).toMatchObject({ ...certain, meets: 'wrong or lost record' });
    },
  );

  // Catches a helper of the rules' own language taken for a question.
  test(
    'fc14-helpers: a made-up form whose rules use isEmpty, includes, sex and age gets none; one name that is not there, among them, is found',
    marks('fc14-helpers'),
    () => {
      const ruled = (rule: string): Fault[] =>
        ofKind(
          check(
            formOf([
              question('first', 'number', HOLDS.number),
              question('ruled', 'text', HOLDS.text, { hide: { hideWhenExpression: rule } }),
            ]),
          ),
          'rule-names-missing',
        );
      expect(ruled(`isEmpty(first) || sex === 'M' || age < 15`)).toEqual([]);
      const fault = only(ruled(`isEmpty(notThere) || sex === 'M' || age < 15`), 'the one name');
      expect(said(fault)).toContain('notThere');
      expect(pointers([fault])).toEqual([pointerTo(1)]);
    },
  );
});

describe('15: a list with no entries and no source', () => {
  // Catches the fault missed; the question lies in the section the spec names.
  test(
    'fc15-missed-visit: defaulter tracing v1.2, "Reason For Missed Visit": certain, does not open',
    marks('fc15-missed-visit'),
    () => {
      const file = 'poc defaulter tracing form v1.2.json';
      const fault = only(ofKind(ampath(file), 'list-without-source'), 'list-without-source');
      expect(fault).toMatchObject({ ...certain, meets: 'does not open' });
      const place = only(fault.where, 'its places');
      expect(place.section).toBe('Reason For Missed Visit');
      const options = (at(parsed(file), place.pointer) as Json)['questionOptions'] as Json;
      expect(options['answers'] ?? []).toEqual([]);
    },
  );

  // Catches a list with a source and no entries flagged: the visit's place and provider are such.
  test(
    'fc15-with-source: a list with a source and no entries is not flagged; the same list without one, beside it, is',
    marks('fc15-with-source'),
    () => {
      const empty = (id: string, more: Json = {}): Json =>
        listQuestion(id, HOLDS.list, { questionOptions: { answers: [], ...more } });
      const form = formOf([
        empty('withSource', { rendering: 'select-concept-answers' }),
        empty('without'),
      ]);
      expect(pointers(ofKind(check(form), 'list-without-source'))).toEqual([pointerTo(1)]);
    },
  );
});

describe('16: the same answer twice', () => {
  // Catches a list missed, by the checks' own reading of which concepts are written twice.
  test(
    'fc16-fever: newborn admission v1.0, "Baby presenting problems": certain, shown badly, naming "Fever"; and every other list that writes a concept twice',
    marks('fc16-fever'),
    () => {
      const file = 'poc newborn admission form v1.0.json';
      const found = ofKind(ampath(file), 'answer-twice');
      const mine = raw(file).filter((q) => {
        const ids = q.answers.map((a) => String(a['concept']).toLowerCase());
        return new Set(ids).size < ids.length;
      });
      expect([...new Set(pointers(found))]).toEqual(mine.map((q) => q.pointer).sort());
      const fever = only(
        found.filter((f) => f.where.some((p) => p.id === 'babyProblems')),
        'answer-twice at babyProblems',
      );
      expect(fever).toMatchObject({ ...certain, meets: 'shown badly' });
      expect(`${fever.what} ${(fever.facts?.names ?? []).join(' ')}`).toContain('Fever');
    },
  );

  // Catches answers compared by their label.
  test(
    'fc16-same-label: two answers with one label and different concepts are not flagged; one concept under two labels, beside them, is',
    marks('fc16-same-label'),
    () => {
      const answers = (...pairs: [string, string][]): Json => ({
        questionOptions: { answers: pairs.map(([concept, label]) => ({ concept, label })) },
      });
      const form = formOf([
        listQuestion(
          'sameLabel',
          HOLDS.list,
          answers([ANSWERS[0]!, 'Made up'], [ANSWERS[1]!, 'Made up']),
        ),
        listQuestion(
          'sameConcept',
          HOLDS.list,
          answers([ANSWERS[0]!, 'One'], [ANSWERS[0]!, 'Two']),
        ),
      ]);
      expect(pointers(ofKind(check(form), 'answer-twice'))).toEqual([pointerTo(1)]);
    },
  );
});

describe('17: a second question of the visit’s place, provider or date', () => {
  // Catches the first question flagged too, and a file missed.
  test(
    'fc17-five-files: exactly five files, on the second question only, certain, cannot be saved; inpatient discharge ("Name of facility") and post-mortem ("Signed by") among them',
    marks('fc17-five-files'),
    () => {
      const mine = filesWhere((questions) => secondVisitFields(questions).length > 0);
      expect(mine).toHaveLength(5);
      const labels: string[] = [];
      for (const file of filesWhere(() => true)) {
        const found = ofKind(ampath(file), 'second-visit-field');
        expect(pointers(found), file).toEqual(
          secondVisitFields(raw(file))
            .map((q) => q.pointer)
            .sort(),
        );
        for (const fault of found) {
          expect(fault).toMatchObject({ ...certain, meets: 'cannot be saved' });
          labels.push(...fault.where.map((p) => `${file}: ${p.label ?? ''}`));
        }
      }
      expect(labels.join('\n')).toMatch(/inpatient discharge form v1\.0\.json: Name of facility/);
      expect(labels.join('\n')).toMatch(/post moterm form v1\.0\.json: Signed by/);
    },
  );
});

describe('kinds 14 and 15, which part 5 gives no scenario: held by part 2’s table', () => {
  // Catches a form flagged that asks for all three, a warning that does not say what O4 puts there,
  // and a tool that looks only for a question that is not in the file: ophthalmology has all three
  // and hides the place and the provider as soon as it has a date (the engine's check s10-Fc-both).
  test(
    'fc-visit-field-not-asked: a warning, nothing a user sees, for maternity admission (the place: the login’s), pre-authorization (the date: today) and ophthalmology (place and provider: the login’s); a form that asks for all three gets none',
    marks('fc-visit-field-not-asked'),
    () => {
      for (const [file, words] of [
        ['poc maternity admission form v1.0.json', [/place|location/i, /log(ged)? ?in/i]],
        ['poc pre authorization form v1.0.json', [/date/i, /today/i]],
        [
          'poc ophthamology clinical form v1.0.json',
          [/place|location|provider/i, /log(ged)? ?in/i],
        ],
      ] as const) {
        const found = ofKind(ampath(file), 'visit-field-not-asked');
        expect(found.length, file).toBeGreaterThan(0);
        for (const fault of found) {
          expect(fault, file).toMatchObject({
            certainty: 'warning',
            against: FROM_FILE,
            meets: 'nothing a user sees',
          });
          for (const word of words) expect(said(fault), file).toMatch(word);
        }
      }
      expect(ofKind(check(formOf([])), 'visit-field-not-asked')).toEqual([]);
      const some = formOf([], {
        pages: [
          { label: 'Visit', sections: [{ label: 'The visit', questions: VISIT.slice(0, 2) }] },
        ],
      });
      expect(ofKind(check(some), 'visit-field-not-asked')).toHaveLength(1);
    },
  );

  // Catches a code drawn as a number passed over.
  test(
    'fc-code-as-number: medication refill v1.6, "Facility MFL code": a warning, a wrong record',
    marks('fc-code-as-number'),
    () => {
      const found = ofKind(
        ampath('poc medication refill encounter form v1.6.json'),
        'code-as-number',
      );
      const fault = only(
        found.filter((f) => f.where.some((p) => /MFL code/i.test(p.label ?? ''))),
        'code-as-number at the facility’s code',
      );
      expect(fault).toMatchObject({ certainty: 'warning', meets: 'wrong or lost record' });
    },
  );
});

describe('28, whole', () => {
  // Catches a fault that rests on the dictionary and is certain without the statement, or one of the
  // file alone that is not, or that names the dictionary.
  test(
    'fc28-five: no id, an answer twice, a repeated id, one of the five pairs and a lacked concept: without the statement the first three are certain and name no dictionary, the last two are against it, name it and are counted apart; with it all five are certain',
    marks('fc28-five'),
    () => {
      const { id, ...without } = question('named', 'number', HOLDS.number);
      expect(id).toBe('named');
      const twice = [0, 0].map((n, i) => ({ concept: ANSWERS[n], label: `Made-up ${String(i)}` }));
      const form = formOf([
        without,
        listQuestion('twice', HOLDS.list, { questionOptions: { answers: twice } }),
        question('again', 'text', HOLDS.text),
        question('again', 'date', HOLDS.date),
        question('numberOnList', 'number', HOLDS.list),
        question('lacked', 'text', LACKED),
      ]);
      const ofFile = ['no-id', 'answer-twice', 'repeated-id'];
      const ofDictionary = ['answer-kind', 'concept-missing'];
      const look = (result: FormCheck, kinds: string[]): [string, boolean][] =>
        kinds.map((kind) => {
          const fault = only(ofKind(result, kind), kind);
          return [fault.certainty, said(fault).includes(NAME)];
        });
      const plain = check(form);
      expect(look(plain, ofFile)).toEqual(Array(3).fill(['certain', false]));
      expect(look(plain, ofDictionary)).toEqual(Array(2).fill(['against the dictionary', true]));
      expect(checker.printCheck(plain)).toContain(`3 certain faults, 2 faults against ${NAME}`);
      const owners = check(form, dictionaryOf(), { ownersOwn: true });
      expect(look(owners, ofFile)).toEqual(Array(3).fill(['certain', false]));
      expect(look(owners, ofDictionary)).toEqual(Array(2).fill(['certain', true]));
      expect(checker.printCheck(owners)).toContain(`5 certain faults, 0 faults against ${NAME}`);
    },
  );
});
