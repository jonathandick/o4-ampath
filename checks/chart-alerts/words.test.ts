// What can be held before anything is built, with no site and no Docker: that the words these
// checks compare with are AMPATH's as the reminders page has them, that the design's scenarios and
// mockups say the same, and that the pending list is whole. Run by ./check chart-alerts.
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { root, text } from '../lib/repo.ts';
import { ALL_REMINDERS, CD4, COLOURS, CONTRACEPTION, TPT, type Reminder } from './ampath.ts';
import { WORKED_OUT_HERE } from './choices.ts';
import { pending } from './pending.ts';

const REMINDERS = text('docs/reports/ampath-predefined-reminders.md');
const DESIGN = text('docs/design/chart-from-the-replica.md');
const MOCKUPS = text('docs/design/chart-from-the-replica/mockups.html');

test('W1: the 25 titles, their types and their order are the reminders page’s own', () => {
  const list = REMINDERS.split('## The list')[1]?.split('## Each reminder')[0] ?? '';
  const rows = [...list.matchAll(/^\| (\d+) +\| (?:\*\*)?`([^`]+)`[^|]*\| ([^|]+)\|/gm)];
  assert.deepEqual(
    rows.map(([, , title, types = '']) => [
      title,
      ...[...types.matchAll(/`(\w+)`/g)].map((t) => t[1]),
    ]),
    ALL_REMINDERS,
  );
  assert.deepEqual(
    rows.map(([, n]) => Number(n)),
    ALL_REMINDERS.map((_, i) => i + 1),
  );
});

test('W2: the messages the checks compare with are the page’s, letter for letter, each under its title', () => {
  for (const r of [TPT, CONTRACEPTION, CD4]) {
    const n = ALL_REMINDERS.findIndex(([title]) => title === r.title) + 1;
    const [, own = ''] = REMINDERS.split(new RegExp(`^### ${String(n)}\\. .*$`, 'm'));
    const part = own.split(/^### /m)[0] ?? '';
    // The CD4 message is written there after a <SUSPECT> that is empty for a patient with no result.
    const written = r === CD4 ? `\`<SUSPECT>${r.message}\`` : `\n${r.message}\n`;
    assert.ok(part.includes(written), `${r.title}: "${r.message}"`);
    assert.deepEqual(ALL_REMINDERS[n - 1], [r.title, r.type]);
  }
});

test('W3: the colours are the page’s, and `ml` has none', () => {
  const table = REMINDERS.split('## What each kind looks like')[1]?.split('## The list')[0] ?? '';
  const rows = table.split('\n').filter((l) => /^\| `\w+`/.test(l));
  assert.equal(rows.length, 5);
  for (const row of rows) {
    const [, type = '', banner = '', popUp = ''] = row.split('|').map((c) => c.trim());
    const wanted = COLOURS[type.replaceAll('`', '')];
    const seen = [...banner.toLowerCase().matchAll(/#[0-9a-f]{6}/g)].map(([hex]) => hex);
    assert.deepEqual(seen, wanted?.line ?? [], type);
    if (/the same/.test(popUp)) assert.deepEqual(wanted?.popUp, wanted?.line, type);
    const rgb = /rgb\((\d+), (\d+), (\d+)\)/.exec(popUp)?.slice(1).map(Number);
    if (rgb) {
      const hex = `#${rgb.map((n) => n.toString(16).padStart(2, '0')).join('')}`;
      assert.deepEqual(wanted?.popUp, [hex, '#ffffff'], type);
    }
  }
});

test('W4: scenario 1 of the design still has these words, and a scenario still stands for each number', () => {
  const part8 = DESIGN.split('## 8. Acceptance scenarios')[1]?.split('### What changed')[0] ?? '';
  for (const r of [TPT, CONTRACEPTION])
    assert.ok(part8.includes(`"**${r.title}:** ${r.message}"`), r.title);
  for (const [n, opening] of [
    [1, 'AMPATH’s own reminders'],
    [2, 'The neighbours differ'],
    [3, 'Every chart says what its reminders rest on'],
    [4, 'Nobody could take the demonstration'],
    [5, 'When the stand-in is not answering'],
    [6, 'An old copy is said in stronger words'],
    [7, 'No table is not "no reminder"'],
    [8, 'Not logged in, no answer'],
    [9, 'It answers only what it knows'],
    [10, 'It only reads'],
  ] as const)
    assert.ok(
      part8.replaceAll("'", '’').includes(`\n${String(n)}. **${opening}`),
      `scenario ${String(n)}: ${opening}`,
    );
});

/** The screens drawn under a heading of the mockups page, each with its lines and pop-ups. */
function screensUnder(heading: RegExp): { lines: Reminder[]; popUps: Reminder[] }[] {
  const part = MOCKUPS.split(/<h2>/).find((p) => heading.test(p.replace(/\s+/g, ' ').trim()));
  assert.ok(part, `the mockups page has ${String(heading)}`);
  const plain = (html = '') =>
    html
      .replace(/<[^>]*>/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/^&nbsp;/, ' ');
  return part
    .split('<div class="screen"')
    .slice(1)
    .map((screen) => ({
      lines: [
        ...screen.matchAll(
          /<div class="banner (\w+)[^"]*">\s*<div class="t">([^<]*):<\/div>\s*<div class="m">([^<]*)<\/div>/g,
        ),
      ].map(([, type = '', title = '', message]) => ({ title, message: plain(message), type })),
      popUps: [
        ...screen.matchAll(/<div class="toast (\w+)">\s*<b>([^<]*)<\/b>([^<]*)<\/div>/g),
      ].map(([, type = '', title = '', message]) => ({ title, message: plain(message), type })),
    }));
}

test('W5: every state of the mockups draws the reminders these checks expect, and no other', () => {
  const both = [TPT, CONTRACEPTION];
  for (const [heading, wanted] of [
    [/^State 1\./, [both]],
    [/^State 2\./, [[TPT, CD4, CONTRACEPTION]]],
    [/^State 3\./, [[TPT], [TPT], []]],
    [/^State 4\./, [[]]],
    [/^State 5\./, [both]],
    [/^State 5b\./, [[]]],
    [/^State 5c\./, [[]]],
    [/^Q\./, [both, both, both]],
  ] as const)
    assert.deepEqual(
      screensUnder(heading).map((s) => s.lines),
      wanted,
      String(heading),
    );
  assert.deepEqual(screensUnder(/^State 1\./)[0]?.popUps, both);
  for (const heading of [/^State 4\./, /^State 5b\./])
    assert.match(
      MOCKUPS,
      /Error Getting Reminders<\/b><br \/>An error occurred while fetching\s+patient reminders/,
      String(heading),
    );
});

test('W6: what is worked out here is of AMPATH’s 25, none twice, and of those these checks know', () => {
  assert.ok(WORKED_OUT_HERE.length > 0);
  assert.equal(new Set(WORKED_OUT_HERE).size, WORKED_OUT_HERE.length);
  for (const title of WORKED_OUT_HERE)
    assert.ok([TPT.title, CONTRACEPTION.title].includes(title), title);
});

test('W7: every entry of the pending list is a check that exists, once, with its reason', () => {
  const folder = path.join(root, 'checks/chart-alerts');
  // In these files nothing but a check's id is a word in single quotes that begins like one.
  const written = readdirSync(folder)
    .filter((f) => f.endsWith('.spec.ts'))
    .flatMap((f) => [...text(`checks/chart-alerts/${f}`).matchAll(/'(ca\d+-[\w-]+)'/g)])
    .map(([, id]) => id);
  assert.equal(new Set(written).size, written.length, 'two checks of one name');
  assert.deepEqual([...new Set(written.map((id) => /^ca(\d+)/.exec(id ?? '')?.[1]))].length, 10);
  const listed = pending.map((e) => e.id);
  assert.equal(new Set(listed).size, listed.length, 'an entry twice');
  assert.deepEqual(
    listed.filter((id) => !written.includes(id)),
    [],
    'entries with no check',
  );
  for (const e of pending) assert.match(e.needs, /Red: \S.{15,}/, e.id);
});
