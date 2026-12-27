// The judges judged, without the engine: each passes a made-up result that is as the design predicts
// and refuses the same result with one planted fault, for the reason planted. So a pending check that
// is red today is red for what it says, and one that goes green later is looking.
import { describe, expect, test } from 'vitest';
import { marks } from '../support/interface.js';
import * as m from '../support/measure.js';

const Q = 'pages.sections.questions';
const entry = (question: string, key: string, what: string, cause = 'H1'): m.Finding => ({
  cause,
  where: { page: 'A page', section: 'A section', question, key },
  what,
});
const drawing = { banner: 'extension-widget', switch: 'content-switcher', screen: 'radio' };
const WIDGET = entry(
  'banner',
  `${Q}.questionOptions.rendering`,
  'The kind "extension-widget" is not carried.',
  'H2',
);
const SWITCHER = entry(
  'switch',
  `${Q}.questionOptions.rendering`,
  'The kind "content-switcher" is not carried.',
  'H2',
);
const INTENTS = entry(
  'screen',
  `${Q}.behaviours`,
  'The key `behaviours` (intents) is not carried.',
);
const reading = (file: string, held: m.Finding[] = [], reported: m.Finding[] = []): m.Reading => ({
  file,
  state: held.length > 0 ? 'held' : 'would open whole, nothing reported',
  dialect: 'o3',
  held,
  reported,
});
const feature = (key: string, what: string): m.Finding =>
  entry('any', key, `${what} is not carried.`);
const IDENTIFIER = feature(`${Q}.type`, 'The type "patientIdentifier"');
const META = feature('meta', 'The key `meta`');
const ACTION = feature('postSubmissionActions', 'The key `postSubmissionActions`');
const COMMENT = feature(`${Q}.questionOptions.showComment`, 'The key `showComment`');
const SIX = [WIDGET, SWITCHER, IDENTIFIER, META, ACTION, COMMENT];
const score = (question: string): m.Finding =>
  entry(
    question,
    `${Q}.questionOptions.calculate.calculateExpression`,
    'The helper `calcPHQ9Score` is not carried.',
    'H4',
  );
const SCORES = [score('phq2Score'), score('phq9TotalScore')];
const cookbook = (held = SIX, reported = [INTENTS]): m.Reading =>
  reading(m.COOKBOOK, held, reported);
const mental = (held = SCORES): m.Reading => reading(m.MENTAL_HEALTH, held);
const others = ['a.json', 'b.json', 'c.json'].map((file) => reading(file));
const right = [cookbook(), mental(), ...others];

describe('each judge passes what the design predicts and refuses a planted fault', () => {
  test(
    'fd-judge-open: a fourth form that opens, either of the two; a third that does not; a form missing',
    marks('fd-judge-open'),
    () => {
      expect(m.judgeOpen(right)).toEqual([]);
      expect(m.judgeOpen([cookbook(), mental([]), ...others])).toEqual([
        `${m.MENTAL_HEALTH}: would open whole, nothing reported`,
      ]);
      expect(m.judgeOpen([cookbook([]), mental(), ...others])).toEqual([
        `${m.COOKBOOK}: would open whole, nothing reported`,
      ]);
      expect(
        m.judgeOpen([cookbook(), mental(), ...others.slice(1), reading('a.json', [WIDGET])]),
      ).toEqual(['a.json: held']);
      expect(m.judgeOpen(right.slice(0, 4))).toEqual(['4 forms read, not 5']);
    },
  );

  test(
    'fd-judge-held: a thirteenth in the cookbook; a third, one missing or another in the mental health form; one in a third form',
    marks('fd-judge-held'),
    () => {
      const many = (n: number): m.Reading[] => [
        cookbook(Array<m.Finding>(n).fill(WIDGET)),
        mental(),
        ...others,
      ];
      expect(m.judgeHeld(right)).toEqual([]);
      expect(m.judgeHeld(many(12))).toEqual([]);
      expect(m.judgeHeld(many(13))).toEqual([`${m.COOKBOOK}: 13 entries held, not 12 or fewer`]);
      const inMental = (held: m.Finding[]): string[] =>
        m.judgeHeld([cookbook(), mental(held), ...others]);
      expect(inMental([...SCORES, META])).toEqual([m.say(m.MENTAL_HEALTH, META)]);
      expect(inMental([...SCORES, SCORES[0]!])).toEqual([
        `${m.MENTAL_HEALTH}: 2 entries held for the rule of phq2Score, not 1`,
      ]);
      expect(inMental(SCORES.slice(1))).toEqual([
        `${m.MENTAL_HEALTH}: 0 entries held for the rule of phq2Score, not 1`,
      ]);
      const otherCause = { ...SCORES[1]!, cause: 'H1' };
      expect(inMental([SCORES[0]!, otherCause])).toEqual([
        `${m.MENTAL_HEALTH}: 0 entries held for the rule of phq9TotalScore, not 1`,
        m.say(m.MENTAL_HEALTH, otherCause),
      ]);
      expect(m.judgeHeld([...right, reading('e.json', [META])])).toEqual([m.say('e.json', META)]);
    },
  );

  test(
    'fd-judge-named: an entry that does not say "not carried", or names nothing',
    marks('fd-judge-named'),
    () => {
      expect(m.judgeNamed(right)).toEqual([]);
      for (const fault of [
        { ...WIDGET, what: 'The kind "extension-widget" is not on the closed list.' },
        { ...WIDGET, what: 'This is not carried.' },
        { ...WIDGET, where: { question: 'banner' } },
      ])
        expect(m.judgeNamed([reading(m.COOKBOOK, [fault])])).toHaveLength(1);
    },
  );

  test(
    'fd-judge-features: a seventh feature; intents held; one of the six, or intents, told nowhere; a feature in the wrong form; a key held at the widget that is not its own',
    marks('fd-judge-features'),
    () => {
      const judge = (...readings: m.Reading[]): string[] => m.judgeFeatures(readings, drawing);
      expect(judge(...right)).toEqual([]);
      const seventh = feature('formOptions', 'The key `formOptions`');
      expect(judge(cookbook([...SIX, seventh]))).toEqual([m.say(m.COOKBOOK, seventh)]);
      expect(judge(cookbook([...SIX, INTENTS]))).toEqual([m.say(m.COOKBOOK, INTENTS)]);
      expect(judge(cookbook(), mental([...SCORES, INTENTS]))).toEqual([
        m.say(m.MENTAL_HEALTH, INTENTS),
      ]);
      m.FEATURES.forEach((name, i) => {
        const missing = `${m.COOKBOOK}: no held entry says that ${name} is "not carried"`;
        const without = SIX.filter((_, at) => at !== i);
        expect(judge(cookbook(without))).toEqual([missing]);
        // Reported is not enough: each of the six changes what is saved or shown.
        expect(judge(cookbook(without, [INTENTS, SIX[i]!]))).toEqual([missing]);
      });
      expect(judge(cookbook(SIX, []))).toEqual([
        `${m.COOKBOOK}: no reported entry says that intents are "not carried"`,
      ]);
      expect(judge(cookbook(), mental([...SCORES, META]))).toEqual([m.say(m.MENTAL_HEALTH, META)]);
      expect(judge(cookbook([...SIX, SCORES[0]!]))).toEqual([m.say(m.COOKBOOK, SCORES[0]!)]);
      const atWidget = entry('banner', `${Q}.disabled`, 'The key `disabled` is not carried.');
      expect(judge(cookbook([...SIX, atWidget]))).toEqual([m.say(m.COOKBOOK, atWidget)]);
    },
  );

  const row = (key: string, more: Partial<m.TableRow> = {}): m.TableRow => ({
    key,
    class: 'actedOn',
    reported: false,
    note: 'made up',
    ...more,
  });
  test(
    'fd-judge-classed: a key with no row, no class of the three, no reason, or two rows',
    marks('fd-judge-classed'),
    () => {
      const table = [row('name'), row('meta', { class: 'notCarried' })];
      const keys = ['name', 'meta', 'meta.programs'];
      expect(m.judgeClassed(keys, table)).toEqual([]);
      expect(m.judgeClassed([...keys, 'name.inner'], table)).toEqual(['name.inner: no row']);
      expect(m.judgeClassed(['name'], [row('name', { class: 'unknown' })])).toEqual([
        'name: classed "unknown"',
      ]);
      expect(m.judgeClassed(['name'], [row('name', { note: ' ' })])).toEqual(['name: no reason']);
      expect(m.judgeClassed(['name'], [row('name'), row('name')])).toEqual(['a key has two rows']);
    },
  );

  test(
    "fd-judge-shared: the design's planted fault, a shared row changed for one dialect",
    marks('fd-judge-shared'),
    () => {
      const ampath = [row('name'), row('hide'), row('alert')];
      expect(m.judgeShared(ampath, [row('name'), row('hide'), row('translations')])).toEqual([]);
      expect(m.judgeShared(ampath, [row('name'), row('hide', { class: 'notActedOn' })])).toEqual([
        "hide: class is notActedOn, and actedOn in AMPATH's",
      ]);
      const said = row('hide', { class: 'notActedOn', differs: 'made up: read another way' });
      expect(m.judgeShared(ampath, [row('name'), said])).toEqual([]);
      expect(m.judgeShared(ampath, [row('translations')])).toEqual(['the tables share no row']);
    },
  );

  test(
    'fd-judge-unmoved: a finding gone, a finding new, a state changed, a file missing',
    marks('fd-judge-unmoved'),
    () => {
      const kept: m.Kept = { a: { state: 'held', held: ['H1 x', 'H1 x'], reported: ['P1 y'] } };
      expect(m.judgeUnmoved(kept, structuredClone(kept))).toEqual([]);
      expect(
        m.judgeUnmoved(kept, { a: { state: 'held', held: ['H1 x'], reported: ['P1 z'] } }),
      ).toEqual(['a: held, gone: H1 x', 'a: reported, gone: P1 y', 'a: reported, new: P1 z']);
      expect(m.judgeUnmoved(kept, { a: { ...kept['a']!, state: 'open' } })).toEqual([
        'a: "held" is "open"',
      ]);
      expect(m.judgeUnmoved(kept, {})).toEqual(['a: no longer read']);
    },
  );
});
