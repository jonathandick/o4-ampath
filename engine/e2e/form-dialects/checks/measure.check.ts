// The experiment's measure over the five O3 demo forms (docs/design/one-engine-many-schemas.md,
// part 5): how many open, what is held and why, and that nothing is passed over in silence.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import { allQuestions, repoRoot } from '../../forms/support/forms.js';
import {
  demoDir,
  drawings,
  filesIn,
  madeUpDictionary,
  readDemo,
  readJson,
} from '../support/dialects.mjs';
import { forms, marks } from '../support/interface.js';
import * as m from '../support/measure.js';

const MENTAL_HEALTH = 'mental_health_assessment_form-core_demo.json';
const textOf = (file: string): string => readFileSync(path.join(demoDir, file), 'utf8');
/** Every object of a file, with the key it is under. */
function walk(value: unknown, visit: (key: string, inner: unknown) => void): void {
  if (Array.isArray(value)) for (const one of value) walk(one, visit);
  else if (value !== null && typeof value === 'object')
    for (const [key, inner] of Object.entries(value)) {
      visit(key, inner);
      walk(inner, visit);
    }
}

describe('what the measure stands on', () => {
  test(
    'fd-forms-pinned: the five demo forms are byte for byte the files at the commit the design names',
    marks('fd-forms-pinned'),
    () => {
      const pinned = (readJson('../forms-sha256.json') as { files: Record<string, string> }).files;
      const now = filesIn(demoDir).map((file) => [
        file,
        createHash('sha256')
          .update(readFileSync(path.join(demoDir, file)))
          .digest('hex'),
      ]);
      expect(now).toHaveLength(5);
      expect(Object.fromEntries(now)).toEqual(pinned);
    },
  );

  test(
    'fd-dictionary-covers: the made-up dictionary has every concept the five forms name, says it is made up, and no form is held for a concept, with the mark or without',
    marks('fd-dictionary-covers'),
    () => {
      const named = new Set<string>();
      for (const file of filesIn(demoDir))
        walk(JSON.parse(textOf(file)), (key, inner) => {
          if (['concept', 'conceptSet'].includes(key) && typeof inner === 'string')
            named.add(inner);
        });
      expect(named.size).toBeGreaterThan(70);
      expect([...named].filter((id) => !(id in madeUpDictionary.concepts))).toEqual([]);
      const sources = new Set(Object.values(madeUpDictionary.concepts).map((one) => one.source));
      expect([...sources]).toEqual(['made-up']);
      for (const readings of [readDemo(forms), readDemo(forms, 'o3')])
        expect(m.heldByCause(readings)['H10'] ?? 0).toBe(0);
    },
  );
});

describe('the measure', () => {
  test(
    "fd-open-four: with the caller's mark, 4 of the 5 would open whole, and the one held is the cookbook",
    marks('fd-open-four'),
    () => {
      expect(m.judgeOpen(readDemo(forms, 'o3'))).toEqual([]);
    },
  );

  test(
    'fd-held-twelve: 12 or fewer entries are held, and every one is in the cookbook',
    marks('fd-held-twelve'),
    () => {
      expect(m.judgeHeld(readDemo(forms, 'o3'))).toEqual([]);
    },
  );

  test(
    'fd-held-named: every held entry says "not carried" and names its key and what was refused',
    marks('fd-held-named'),
    () => {
      expect(m.judgeNamed(readDemo(forms, 'o3'))).toEqual([]);
    },
  );

  test(
    'fd-three-features: every held entry is the widget, the content switcher or intents, and the cookbook is told that each of the three is "not carried"',
    marks('fd-three-features'),
    () => {
      expect(m.judgeFeatures(readDemo(forms, 'o3'), drawings())).toEqual([]);
    },
  );
});

describe('nothing is passed over in silence', () => {
  test(
    'fd-intents-told: the mental health form opens, and each of its 13 places with `behaviours`, and its `availableIntents`, is reported as "not carried"',
    marks('fd-intents-told'),
    () => {
      const reading = readDemo(forms, 'o3').find((one) => one.file === MENTAL_HEALTH);
      const text = JSON.parse(textOf(MENTAL_HEALTH)) as unknown;
      let places = 0;
      walk(text, (key) => (places += key === 'behaviours' ? 1 : 0));
      expect(places).toBe(13);
      const told = (last: string): Set<string> =>
        new Set(
          (reading?.reported ?? [])
            .filter((f) => m.saysNotCarried(f) && f.where.key?.split('.').at(-1) === last)
            .map((f) => f.where.question ?? f.where.page ?? 'the form'),
        );
      expect(told('behaviours').size).toBe(places);
      expect(told('availableIntents').size).toBe(1);
      expect(reading?.state).toBe('would open whole, with things reported');
    },
  );

  test(
    'fd-every-question: every question of the five files is in the model, once and in order, or is named by a held entry',
    marks('fd-every-question'),
    () => {
      const wrong: string[] = [];
      for (const file of filesIn(demoDir)) {
        const { model, report } = forms.readForm(textOf(file), madeUpDictionary, { dialect: 'o3' });
        const inModel = model === null ? [] : allQuestions(model).map((q) => q.id);
        const held = new Set(report.held.map((f) => f.where.question));
        const inFile: string[] = [];
        const ofQuestions = (questions: { id: string; questions?: never[] }[]): void => {
          for (const q of questions) {
            inFile.push(q.id);
            ofQuestions(q.questions ?? []);
          }
        };
        const form = JSON.parse(textOf(file)) as {
          pages: { sections?: { questions?: { id: string }[] }[] }[];
        };
        for (const page of form.pages)
          for (const section of page.sections ?? []) ofQuestions(section.questions ?? []);
        for (const id of inFile)
          if (!inModel.includes(id) && !held.has(id)) wrong.push(`${file}: ${id} is nowhere`);
        const kept = inFile.filter((id) => inModel.includes(id));
        if (JSON.stringify(kept) !== JSON.stringify(inModel))
          wrong.push(`${file}: order or number`);
      }
      expect(wrong).toEqual([]);
    },
  );

  test(
    "fd-calcedd: the cookbook's rule `calcEDD(lmp)` is typed as a rule of its question, and holds nothing",
    marks('fd-calcedd'),
    () => {
      const { model, report } = forms.readForm(textOf(m.COOKBOOK), madeUpDictionary, {
        dialect: 'o3',
      });
      expect(report.held.filter((f) => f.where.question === 'computedEdd')).toEqual([]);
      const question = model && allQuestions(model).find((q) => q.id === 'computedEdd');
      const rule = question?.rules.find((one) => one.text.includes('calcEDD(lmp)'));
      expect(rule?.tree).toBeTruthy();
      expect(rule?.acts).toBe(true);
    },
  );
});

describe('the command that prints the measure', () => {
  test(
    'fd-command: `npm run forms:dialects` prints the measure the checks take, the same twice',
    marks('fd-command'),
    () => {
      const run = (): string =>
        execFileSync('npm', ['run', '--silent', 'forms:dialects'], {
          cwd: repoRoot,
          encoding: 'utf8',
          maxBuffer: 64 * 1024 * 1024,
        });
      const printed = run();
      expect(run()).toBe(printed);
      const marked = readDemo(forms, 'o3');
      const held = marked.reduce((sum, one) => sum + one.held.length, 0);
      expect(printed).toContain(
        `Would open whole: ${String(marked.filter(m.isOpen).length)} of 5.`,
      );
      expect(printed).toContain(`Entries held: ${String(held)} `);
      expect(printed).toMatch(/AMPATH's census: \d+, \d+, \d+\./);
      expect(printed).toMatch(/AMPATH's findings that moved: \d+\./);
      for (const one of marked)
        for (const f of one.held) expect(printed).toContain(m.say(one.file, f));
    },
  );
});
