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
const others = ['a.json', 'b.json', 'c.json', 'd.json'].map((file) => reading(file));
const right = [reading(m.COOKBOOK, [WIDGET, SWITCHER, INTENTS]), ...others];

describe('each judge passes what the design predicts and refuses a planted fault', () => {
  test(
    'fd-judge-open: a fifth form that opens, a fourth that does not, a form missing',
    marks('fd-judge-open'),
    () => {
      expect(m.judgeOpen(right)).toEqual([]);
      expect(m.judgeOpen([reading(m.COOKBOOK), ...others])).toEqual([
        `${m.COOKBOOK}: would open whole, nothing reported`,
      ]);
      expect(m.judgeOpen([right[0]!, ...others.slice(1), reading('a.json', [WIDGET])])).toEqual([
        'a.json: held',
      ]);
      expect(m.judgeOpen(right.slice(0, 4))).toEqual(['4 forms read, not 5']);
    },
  );

  test(
    'fd-judge-held: twelve pass, a thirteenth does not, nor one in another form',
    marks('fd-judge-held'),
    () => {
      const many = (n: number): m.Reading[] => [
        reading(m.COOKBOOK, Array(n).fill(WIDGET)),
        ...others,
      ];
      expect(m.judgeHeld(many(12))).toEqual([]);
      expect(m.judgeHeld(many(13))).toEqual(['13 entries held, not 12 or fewer']);
      expect(m.judgeHeld([...right, reading('e.json', [INTENTS])])).toEqual([
        m.say('e.json', INTENTS),
      ]);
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
    'fd-judge-features: a fourth feature held, or one of the three told nowhere',
    marks('fd-judge-features'),
    () => {
      expect(m.judgeFeatures(right, drawing)).toEqual([]);
      const reportedOnly = [reading(m.COOKBOOK, [WIDGET, SWITCHER], [INTENTS]), ...others];
      expect(m.judgeFeatures(reportedOnly, drawing)).toEqual([]);
      const fourth = entry('id', `${Q}.type`, 'The type "patientIdentifier" is not carried.');
      expect(
        m.judgeFeatures([reading(m.COOKBOOK, [WIDGET, SWITCHER, INTENTS, fourth])], drawing),
      ).toEqual([m.say(m.COOKBOOK, fourth)]);
      expect(m.judgeFeatures([reading(m.COOKBOOK, [WIDGET, SWITCHER])], drawing)).toEqual([
        `${m.COOKBOOK}: intents is nowhere said to be "not carried"`,
      ]);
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
