// Scenario 2 of specs/o4-forms-s1-amendment.md: every key has one class.
import { describe, expect, test } from 'vitest';
import { keyTable, onClosedList, ANSWERED_KEYS, SETTINGS_KEYS } from '../support/amendment.js';
import {
  causesOf,
  formFiles,
  formText,
  forms,
  keysMet,
  madeUp,
  marks,
  numberQuestion,
  read,
  readFile,
} from '../support/forms.js';
import { keysByPlace } from '../support/keys.js';
import { settingsOf, wrongWith } from '../support/s8-settings.js';

function filesByPlace(): { uses: Map<string, number>; forms: Map<string, number> } {
  const uses = new Map<string, number>();
  const inForms = new Map<string, number>();
  for (const file of formFiles()) {
    for (const [key, count] of keysByPlace(JSON.parse(formText(file)))) {
      uses.set(key, (uses.get(key) ?? 0) + count);
      inForms.set(key, (inForms.get(key) ?? 0) + 1);
    }
  }
  return { uses, forms: inForms };
}

describe('scenario 2: every key has one class', () => {
  test(
    's2-amendment-table: 174 rows, 97 acted on, 18 understood and not acted on, 59 unknown',
    marks('s2-amendment-table'),
    () => {
      expect(keyTable).toHaveLength(174);
      expect(new Set(keyTable.map((row) => row.key)).size).toBe(174);
      const by = (klass: string): number => keyTable.filter((row) => row.class === klass).length;
      expect([by('actedOn'), by('notActedOn'), by('unknown')]).toEqual([97, 18, 59]);
    },
  );

  test(
    "s2-files-equal-table: the 125 files hold exactly the table's keys, with its uses and forms",
    marks('s2-files-equal-table'),
    () => {
      expect(formFiles()).toHaveLength(125);
      const counted = filesByPlace();
      expect([...counted.uses.keys()].sort()).toEqual(keyTable.map((row) => row.key).sort());
      for (const row of keyTable) {
        expect([row.key, counted.uses.get(row.key), counted.forms.get(row.key)]).toEqual([
          row.key,
          row.uses,
          row.forms,
        ]);
      }
    },
  );

  test(
    "s2-code-table: KEY_TABLE equals the amendment's table, row for row; the closed list's rows (sprint 5's amendment, part 2) are there, their class held by s5-Le-key-table; so are the six of sprint 8's settings, their class held by s8-S-key-table",
    marks('s2-code-table'),
    () => {
      // Changed by session 5D: the owner's yes of 21 Dec 2026 covers the closed list and no more,
      // so 26 of the 174 rows are compared by key alone and the other 148 as before.
      const listed = keyTable.filter((row) => onClosedList(row.key));
      expect(listed).toHaveLength(26);
      // Session 5E: his four answers of the same day add four keys, compared by key alone too.
      expect(keyTable.filter((row) => ANSWERED_KEYS.includes(row.key))).toHaveLength(4);
      // Changed for sprint 8 with the project owner's yes (the decisions record, 23 Dec 2026), who was
      // told that seven checks change; and by part 4 of specs/o4-forms-s8-amendment.md, as approved,
      // this one changes with its table. The six keys of the settings (S8-Sb to Se) are compared by
      // key alone too; the other 138 rows as before.
      expect(keyTable.filter((row) => SETTINGS_KEYS.includes(row.key))).toHaveLength(6);
      const byKeyAlone = (key: string): boolean =>
        onClosedList(key) || ANSWERED_KEYS.includes(key) || SETTINGS_KEYS.includes(key);
      expect(keyTable.filter((row) => !byKeyAlone(row.key))).toHaveLength(138);
      const say = (row: { key: string; class: string; reported: boolean }): unknown[] =>
        byKeyAlone(row.key) ? [row.key] : [row.key, row.class, row.reported];
      expect(forms.KEY_TABLE.map(say).sort()).toEqual(keyTable.map(say).sort());
    },
  );

  test(
    's2-reader-all-forms: in every form the reader meets each key the file has, as often, and no other',
    marks('s2-reader-all-forms'),
    () => {
      const wrong: string[] = [];
      for (const file of formFiles()) {
        const met = keysMet(readFile(file).report);
        const expected = Object.fromEntries(keysByPlace(JSON.parse(formText(file))));
        if (
          JSON.stringify(Object.entries(met).sort()) !==
          JSON.stringify(Object.entries(expected).sort())
        ) {
          wrong.push(file);
        }
      }
      expect(wrong).toEqual([]);
    },
  );

  test(
    "s2-reader-equals-table: over all 125 forms the reader's keys are the table's, with its uses and forms",
    marks('s2-reader-equals-table'),
    () => {
      const uses = new Map<string, number>();
      const inForms = new Map<string, number>();
      for (const file of formFiles()) {
        for (const [key, count] of Object.entries(keysMet(readFile(file).report))) {
          uses.set(key, (uses.get(key) ?? 0) + count);
          inForms.set(key, (inForms.get(key) ?? 0) + 1);
        }
      }
      expect([...uses.keys()].sort()).toEqual(keyTable.map((row) => row.key).sort());
      for (const row of keyTable) {
        expect([row.key, uses.get(row.key), inForms.get(row.key)]).toEqual([
          row.key,
          row.uses,
          row.forms,
        ]);
      }
    },
  );

  test(
    "s2-unknown-held: every form using a key classed unknown, and not on sprint 5's closed list, is held for it (H1); a setting that AMPATH's engine never reads, where sprint 8's rows read it, holds no form and is reported, and anywhere else holds it",
    marks('s2-unknown-held'),
    () => {
      // Changed for sprint 8 with the project owner's yes (the decisions record, 23 Dec 2026): six of the
      // 29 keys are the settings of rows S8-Sb to Se. Until then each held every form that has it.
      const unknown = new Set(
        keyTable
          .filter(
            (row) =>
              row.class === 'unknown' &&
              !onClosedList(row.key) &&
              !ANSWERED_KEYS.includes(row.key) &&
              !SETTINGS_KEYS.includes(row.key),
          )
          .map((row) => row.key),
      );
      expect(unknown.size).toBe(23);
      const wrong: string[] = [];
      let read = 0;
      for (const file of formFiles()) {
        for (const setting of settingsOf(file)) {
          const { report } = readFile(file);
          const { key, section, opens } = setting;
          const problem = opens
            ? wrongWith(report, setting)
            : report.held.some((f) => f.cause === 'H1' && f.where.section === section)
              ? null
              : 'not held';
          if (opens) read += 1;
          if (problem) wrong.push(`${file}: ${key}, "${section}": ${problem}`);
        }
        const hasUnknown = [...keysByPlace(JSON.parse(formText(file))).keys()].some((key) =>
          unknown.has(key),
        );
        if (!hasUnknown) continue;
        const { report } = readFile(file);
        if (!report.held.some((f) => f.cause === 'H1')) wrong.push(file);
      }
      expect(wrong).toEqual([]);
      // isSimpleValue 4, units 8, a section written as a group 5, required on a plain section 2.
      expect(read).toBe(19);
    },
  );

  test(
    's2-made-up: hideWhenExpresion, a misspelling on no list, on a question holds the form (H1), naming the question',
    marks('s2-made-up'),
    () => {
      const { report } = read(
        madeUp('a key on no row', [
          numberQuestion('q1', { hide: { hideWhenExpresion: 'q2 > 3' } }),
          numberQuestion('q2'),
        ]),
      );
      expect(causesOf(report.held)).toEqual(['H1']);
      expect(report.held[0]?.where.question).toBe('q1');
      expect(report.state).toBe('held');
    },
  );
});
